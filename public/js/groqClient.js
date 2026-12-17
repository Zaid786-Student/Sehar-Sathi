/* Shared Groq client with multi-key failover.
   Put one or more keys in server configuration (GROQ_API_KEY, GROQ_API_KEY_2, ...). Every Groq call in the app
   goes through groqFetch(): it uses the first key that is not cooling down, and when a key runs out of
   tokens / hits a rate limit / is rejected, it silently retries the SAME request with the next key.
   Exhausted keys are parked for a while (per browser) and tried again later. */
(function () {
  const COOL_KEY = "pmjay_groq_cooldown_v1";
  const ENDPOINT = () => (typeof GROQ_ENDPOINT !== "undefined" ? GROQ_ENDPOINT : "/api/chat/completions");

  function keys(){return typeof GROQ_API_KEY!=='undefined' && GROQ_API_KEY ? ['server-side']:[]}
  function cool() { try { return JSON.parse(localStorage.getItem(COOL_KEY)) || {}; } catch (e) { return {}; } }
  function park(k, ms) { const c = cool(); c[k.slice(-8)] = Date.now() + ms; try { localStorage.setItem(COOL_KEY, JSON.stringify(c)); } catch (e) {} }

  /* Is this response a "this KEY is the problem" failure (as opposed to a bad request / unknown model)? */
  async function keyProblem(res) {
    if (res.ok) return 0;
    if (res.status === 401 || res.status === 403) return 24 * 3600e3;        // rejected / org blocked
    if (res.status === 402) return 6 * 3600e3;                                // billing / quota
    if (res.status === 429) {
      let msg = ""; try { msg = await res.clone().text(); } catch (e) {}
      const ra = parseFloat(res.headers.get("retry-after"));
      if (/per day|TPD|RPD|daily|quota|exceeded your/i.test(msg) && !(ra && ra < 120)) return 30 * 60e3;   // daily tokens finished
      return (ra && ra > 0 ? ra * 1000 : 60e3) + 1000;                       // per-minute limit
    }
    return 0;
  }

  /* Failures that are about THIS key's access to THIS model (other keys/accounts may have it). */
  const MODEL_BAD = "pmjay_groq_modelbad_v1";
  function badCombos() { try { const o = JSON.parse(sessionStorage.getItem(MODEL_BAD)) || {}; const n = Date.now(); Object.keys(o).forEach(k => { if (o[k] < n) delete o[k]; }); return o; } catch (e) { return {}; } }
  function markBad(k, model) { const o = badCombos(); o[k.slice(-8) + "|" + model] = Date.now() + 30 * 60e3; try { sessionStorage.setItem(MODEL_BAD, JSON.stringify(o)); } catch (e) {} }
  async function modelAccessProblem(res) {
    if (res.ok) return false;
    if (res.status === 404 || res.status === 503 || res.status >= 500) return true;
    if (res.status === 400 || res.status === 403) {
      let m = ""; try { m = await res.clone().text(); } catch (e) {}
      if (/response_format|reasoning|parameter|property|schema|unsupported|temperature|max_tokens|too large|reduce the length/i.test(m) && !/model_not_found|does not exist|access/i.test(m)) return false;   // request-shape problem: caller must change the request
      return /model|terms|access|decommission|not found|not supported|permission|organization/i.test(m);
    }
    return false;
  }

  /** Drop-in for fetch(GROQ_ENDPOINT, ...): pass the JSON body object. Tries every key; returns a Response (the last failure if all fail). */
  async function groqFetch(body, opts) {
    const all = keys();
    if (!all.length) return new Response(JSON.stringify({ error: { message: "No Groq API key set in server configuration" } }), { status: 401 });
    const c = cool(), now = Date.now(), bad = badCombos();
    // ready keys first (config order), then keys whose cooldown ends soonest; combos known to lack this model go last
    const ready = all.filter(k => !(c[k.slice(-8)] > now));
    const waiting = all.filter(k => c[k.slice(-8)] > now).sort((a, b) => c[a.slice(-8)] - c[b.slice(-8)]);
    const order = ready.concat(waiting);
    const good = order.filter(k => !bad[k.slice(-8) + "|" + body.model]), notGood = order.filter(k => bad[k.slice(-8) + "|" + body.model]);
    let last = null, lastModelFail = null;
    for (const k of good.concat(notGood)) {
      const n = all.indexOf(k) + 1;
      try {
        const res = await fetch(ENDPOINT(), {
          method: "POST", signal: opts && opts.signal,
          headers: { "Content-Type": "application/json", "Authorization": "Bearer " + k },
          body: JSON.stringify(body)
        });
        if (res.ok) { window.PMJAY_GROQ_LAST_KEY = n; return res; }
        const ms = await keyProblem(res);
        if (ms) { park(k, ms); last = last || res; console.warn("Groq key #" + n + " out of tokens / limited / rejected (" + res.status + ") - switching to next key"); continue; }
        if (await modelAccessProblem(res)) { if (res.status < 500) markBad(k, body.model); lastModelFail = res; last = last || res; console.warn(res.status >= 500 ? "Groq model " + body.model + " is busy (" + res.status + ") - will retry" : "Groq key #" + n + " can't use model " + body.model + " (" + res.status + ") - trying next key"); continue; }
        return res;            // a request-shape problem (e.g. 400 bad parameter): another key won't help, let the caller adjust the request
      } catch (err) {
        if (err && err.name === "AbortError") throw err;
        last = new Response(JSON.stringify({ error: { message: "Network error: " + err } }), { status: 503 });
      }
    }
    // If any key could simply not serve this MODEL (404/400), report that - so the caller moves on to the next model -
    // rather than a 429 from a different, exhausted key, which would wrongly look like 'everything is out of tokens'.
    return lastModelFail || last;
  }

  /** groqFetch + automatic request downgrades: if a 400 says a parameter isn't supported, retry without the optional ones. */
  async function groqRequest(body, opts) {
    const v1 = Object.assign({}, body); delete v1.reasoning_effort; delete v1.response_format;
    const v2 = Object.assign({}, v1); delete v2.temperature; delete v2.max_tokens; delete v2.max_completion_tokens;
    const variants = [body];
    [v1, v2].forEach(v => { if (JSON.stringify(v) !== JSON.stringify(variants[variants.length - 1])) variants.push(v); });
    let res;
    for (const v of variants) {
      res = await groqFetch(v, opts);
      if (res.ok || res.status !== 400) return res;
      const why = await groqErrorText(res);
      if (!/response_format|reasoning|parameter|property|unsupported|temperature|max_tokens|schema|json/i.test(why)) return res;   // not a parameter problem: retrying the same request is pointless
    }
    return res;
  }

  /** Human-readable reason from a failed Response. */
  async function groqErrorText(res) {
    let m = ""; try { const t = await res.clone().text(); try { m = JSON.parse(t).error.message; } catch (e) { m = t; } } catch (e) {}
    return String(m || "").replace(/\s+/g, " ").slice(0, 200);
  }


  /* ---- Which models can this key really use? (Groq retires models; asking beats guessing.) ----
     groqPick(preferred, patterns): keeps the preferred models that exist (in order), then adds any other live model matching a pattern.
     If the list can't be fetched, the preferred list is returned unchanged. Cached for an hour per browser tab. */
  const MODELS_KEY = "pmjay_groq_models_v1";
  async function groqModels() {
    try { const c = JSON.parse(sessionStorage.getItem(MODELS_KEY)); if (c && Date.now() - c.t < 3600e3 && c.ids && c.ids.length) return c.ids; } catch (e) {}
    const url = ENDPOINT().replace(/\/chat\/completions\/?$/, "/models");
    for (const k of keys()) {
      try {
        const res = await fetch(url, { headers: { "Authorization": "Bearer " + k } });
        if (!res.ok) continue;
        const j = await res.json();
        const ids = ((j && j.data) || []).map(m => m && m.id).filter(Boolean);
        if (ids.length) { try { sessionStorage.setItem(MODELS_KEY, JSON.stringify({ t: Date.now(), ids })); } catch (e) {} return ids; }
      } catch (e) {}
    }
    return [];
  }
  async function groqPick(preferred, patterns) {
    const ids = await groqModels();
    if (!ids.length) return preferred;
    const have = new Set(ids), out = preferred.filter(m => have.has(m));
    (patterns || []).forEach(re => ids.forEach(id => { if (re.test(id) && !out.includes(id)) out.push(id); }));
    return out.length ? out : preferred;
  }

  window.groqModels = groqModels;
  window.groqPick = groqPick;
  window.groqFetch = groqFetch;
  window.groqRequest = groqRequest;
  window.groqErrorText = groqErrorText;
  window.groqKeyCount = () => keys().length;
  window.groqHasKey = () => keys().length > 0;
})();
