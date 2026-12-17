/* Medicine section - runs ONLY on Groq (js/groqClient.js, keys in the server). 
   Covers: typed medicine name -> generic formula, photo / prescription / bill reading (vision model),
   same-formula brand comparison with prices and buy links (Groq compound model with live web search),
   and the "check live price" button.
   Honesty rules: prices/links come only from pages the Groq web search actually opened, never invented;
   a link is marked verified (tick) only when that page really appeared in the search. */
(function () {
  const SELLERS = [
    { name: "Tata 1mg", url: "https://www.1mg.com/search/all?name={q}" },
    { name: "PharmEasy", url: "https://pharmeasy.in/search/all?name={q}" },
    { name: "Netmeds", url: "https://www.netmeds.com/catalogsearch/result?q={q}" },
    { name: "Apollo Pharmacy", url: "https://www.apollopharmacy.in/search-medicines/{q}" },
    { name: "Truemeds", url: "https://www.truemeds.in/search/{q}" }
  ];
  const OK_HOST = /(^|\.)(1mg\.com|pharmeasy\.in|netmeds\.com|apollopharmacy\.in|apollo247\.com|truemeds\.in|medplusmart\.com|wellnessforever\.com|janaushadhi\.gov\.in|amazon\.in|flipkart\.com|pharmacyonline\.in|healthkart\.com)$/i;
  const CACHE_KEY = "pmjay_ai_price_v3", TTL = 6 * 3600e3;
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const hi = () => window.PMJAY_LANG === "hi";

  /* ---------- helpers ---------- */
  function extractJson(text) {
    if (!text) return null;
    const t = String(text).replace(/```json|```/gi, "");
    const a = t.indexOf("{"), b = t.lastIndexOf("}");
    if (a < 0 || b <= a) return null;
    try { return JSON.parse(t.slice(a, b + 1)); } catch (e) { return null; }
  }
  function safeUrl(u) {
    try { const x = new URL(u); return /^https?:$/.test(x.protocol) && OK_HOST.test(x.hostname) ? x.href : null; } catch (e) { return null; }
  }
  const base = u => String(u).split(/[?#]/)[0].replace(/\/$/, "").toLowerCase();
  function cacheGet(k) { try { const c = JSON.parse(localStorage.getItem(CACHE_KEY)) || {}; const e = c[k]; return e && Date.now() - e.t < TTL ? e.v : null; } catch (e) { return null; } }
  function cacheSet(k, v) { try { const c = JSON.parse(localStorage.getItem(CACHE_KEY)) || {}; c[k] = { t: Date.now(), v }; const ks = Object.keys(c); if (ks.length > 40) delete c[ks.sort((x, y) => c[x].t - c[y].t)[0]]; localStorage.setItem(CACHE_KEY, JSON.stringify(c)); } catch (e) {} }

  /** One chat call through the key-failover client. Returns {ok, status, text, urls}. */
  async function chat(body) {
    const res = await groqRequest(body);
    if (!res.ok) { return { ok: false, status: res.status, text: await groqErrorText(res), urls: [] }; }
    const data = await res.json();
    const msg = data && data.choices && data.choices[0] && data.choices[0].message || {};
    const urls = new Set(); const re = /https?:\/\/[^\s"'<>)\]]+/g;
    const add = blob => (String(blob || "").match(re) || []).forEach(u => urls.add(u.replace(/[.,)\]\\]+$/, "")));
    (msg.executed_tools || []).forEach(t => add((t.output || "") + " " + JSON.stringify(t.search_results || t.browser_results || "")));
    (msg.annotations || []).forEach(a => add(JSON.stringify(a)));                  // url_citation annotations, when the model returns them
    return { ok: true, status: 200, text: (msg.content || "").trim(), urls };
  }
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const transient = st => st === 500 || st === 502 || st === 503 || st === 504;
  /** chat() that waits and retries when Groq says a model is busy (503 etc.). */
  async function chatRetry(body, tries) {
    let r;
    for (let i = 0; i < (tries || 3); i++) {
      r = await chat(body);
      if (r.ok || !transient(r.status)) return r;
      await sleep(1500 * (i + 1));
    }
    return r;
  }
  /** gpt-oss models are reasoning models: keep reasoning short so the JSON answer is not squeezed out. Other models don't take the parameter. */
  const isOss = m => /^openai\/gpt-oss/.test(m);
  const withEffort = (model, body) => isOss(model) ? Object.assign({ reasoning_effort: "low" }, body) : body;
  const pick = (cfg, def, pats) => groqPick((typeof cfg !== "undefined" && cfg && cfg.length) ? cfg : def, pats);

  /* ---------- 1. identify: typed text -> medicine names + generic formula (Groq text model) ---------- */
  const TEXT_SYS = "You help an Indian patient. The user typed one or more medicine names (brand or generic, possibly misspelled). " +
    "Reply ONLY with JSON: {\"items\":[{\"brand\":\"brand name with corrected spelling, or null if a generic name was typed\",\"salts\":\"generic salt(s) WITH strength, e.g. Pantoprazole 40 mg\",\"form\":\"tablet|capsule|syrup|injection|drops|cream|other|null\",\"confidence\":\"high|medium|low\"}]}. " +
    "The text may also be messy OCR text copied from a pack or prescription: pick out only the real medicine names. Never invent a medicine. If the text is not a medicine name, return items: []. Max 6 items.";

  async function identifyText(text) {
    const t = String(text || "").replace(/\s+/g, " ").trim();
    const parts = String(text || "").split(/[\n,;]+/).map(x => x.replace(/\s+/g, " ").trim()).filter(x => /[A-Za-z]{3,}/.test(x) && x.length <= 80);
    if (!/[A-Za-z]{3,}/.test(t) || t.length > 600) return { error: "I couldn't pick out a medicine name from that. Please type the medicine name, for example “Pantoprazole 40mg”." };
    const plain = parts.length ? { items: parts.slice(0, 6).map(x => ({ input: x, brand: null, salts: x, form: null })) } : { error: "I couldn't pick out a medicine name from that. Please type the medicine name, for example “Pantoprazole 40mg”." };
    if (!(window.groqHasKey && groqHasKey())) return plain;           // no Groq key: use the typed words as the formula
    const models = await pick(typeof GROQ_TEXT_MODELS !== "undefined" ? GROQ_TEXT_MODELS : null, ["openai/gpt-oss-20b", "openai/gpt-oss-120b"], [/gpt-oss-20b|llama-3\.3-70b|llama-3\.1-8b/i]);
    for (const model of models) {
      const r = await chatRetry(withEffort(model, { model, temperature: 0, max_tokens: 2000, response_format: { type: "json_object" },
        messages: [{ role: "system", content: TEXT_SYS }, { role: "user", content: t }] }), 2);
      if (!r.ok) { if (r.status === 401 || r.status === 402 || r.status === 429) break; continue; }
      const j = extractJson(r.text);
      if (j && Array.isArray(j.items)) {
        const items = j.items.filter(i => i && (i.salts || i.brand)).slice(0, 6);
        if (!items.length) return { error: "We couldn't find a medicine called \"" + t.slice(0, 80) + "\". Please enter the right medicine name (brand or salt, for example \"Crocin\" or \"Paracetamol 500\")." };
        return { items };
      }
    }
    return plain;
  }

  /* ---------- 1b. identify from a PHOTO (pack / strip / wrapper / prescription / bill) ---------- */
  const IMG_SYS = "You read photos for an Indian patient. The photo may be a medicine strip, wrapper, box or bottle, a doctor's prescription (printed or handwritten), or a pharmacy bill. " +
    "Extract EVERY medicine you can read. Reply ONLY with JSON: {\"docType\":\"pack|prescription|bill|other\",\"readable\":true|false,\"items\":[{\"brand\":\"brand name as printed or null\",\"salts\":\"generic salt(s) WITH strength (from the composition on the pack, or from your knowledge of the brand) or null\",\"form\":\"tablet|capsule|syrup|injection|drops|cream|other|null\",\"company\":\"manufacturer if printed else null\",\"printedMrp\":number|null,\"packSize\":\"as printed or null\",\"instruction\":\"dose/frequency exactly as written on a prescription, else null\",\"confidence\":\"high|medium|low\"}],\"notes\":\"one short line, e.g. why unreadable\"}. " +
    "Never invent a medicine that is not visible. Max 8 items. If nothing is readable return items: [].";

  function shrink(dataUrl, max) {
    return new Promise(res => { const img = new Image(); img.onload = () => { try { res(drawToJpeg(img, img.naturalWidth, img.naturalHeight, max)); } catch (e) { res(dataUrl); } }; img.onerror = () => res(dataUrl); img.src = dataUrl; });
  }
  async function identifyImage(dataUrl) {
    if(!confirm("Send this image to Groq? Use sample data only. / फ़ोटो Groq को भेजें?"))return {error:"Upload cancelled."};
    if (!(window.groqHasKey && groqHasKey())) return { error: "Reading a photo needs a Groq API key. Add GROQ_API_KEY in server configuration, or type the medicine name instead (on-device text reading is tried automatically)." };
    const models = await pick(typeof GROQ_VISION_MODELS !== "undefined" ? GROQ_VISION_MODELS : null, ["qwen/qwen3.8-27b", "qwen/qwen3.6-27b"], [/qwen\/qwen3\.\d+-27b|llama-4|vision|scout|maverick/i]);
    let lastErr = "", small = null;
    for (let round = 0; round < 2; round++) {                       // round 2 = same models with a smaller photo (fixes 400/413 "too large")
      const url = round ? (small = small || await shrink(dataUrl, 900)) : dataUrl;
      let hardStop = false;
      for (const model of models) {
        const r = await chatRetry(withEffort(model, { model, temperature: 0.1, max_tokens: 3000, response_format: { type: "json_object" },
          messages: [{ role: "system", content: IMG_SYS }, { role: "user", content: [
            { type: "text", text: "Read this photo and list the medicines." },
            { type: "image_url", image_url: { url } }] }] }), 3);   // busy (503) -> wait and retry the same model
        if (!r.ok) { lastErr = errMsg(r); if (r.status === 401 || r.status === 429 || r.status === 402) { hardStop = true; break; } continue; }   // model missing / bad request -> next model
        const j = extractJson(r.text);
        if (j && Array.isArray(j.items)) return { docType: j.docType || "other", readable: j.readable !== false, notes: j.notes || "", items: j.items.filter(i => i && (i.salts || i.brand)).slice(0, 8), model };
        lastErr = "The AI reply wasn't in the expected format.";
      }
      if (hardStop) break;
    }
    return { error: lastErr || "Photo analysis failed." };
  }

  function errMsg(r) {
    if (r.status === 401 || r.status === 403) return "Groq rejected the API key(s) in server configuration. " + (r.text || "");
    if (r.status === 429 || r.status === 402) return "All Groq keys are rate-limited or out of tokens right now. Try again in a few minutes, or ask the operator to check the Groq quota.";
    if (r.status === 404) return "Groq doesn't offer the configured model to your key (it may have been retired). Check the GROQ_*_MODELS lists in server configuration against console.groq.com/docs/models.";
    if (transient(r.status)) return "Groq's AI model is busy right now (error " + r.status + "). Please try again in a minute.";
    return "Groq error " + r.status + (r.text ? ": " + r.text : "");
  }

  /* ---------- 2. compare: formula -> brands of other companies + prices + links (Groq compound model with live web search) ---------- */
  const PHARMA = ["1mg.com", "pharmeasy.in", "netmeds.com", "apollopharmacy.in", "truemeds.in", "medplusmart.com"];
  const SELLER_OF = { "1mg.com": "Tata 1mg", "pharmeasy.in": "PharmEasy", "netmeds.com": "Netmeds", "apollopharmacy.in": "Apollo Pharmacy", "apollo247.com": "Apollo 24|7", "truemeds.in": "Truemeds", "medplusmart.com": "MedPlus", "janaushadhi.gov.in": "Jan Aushadhi (PMBJP)" };
  const hostOf = u => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch (e) { return ""; } };
  const sellerOf = u => { const h = hostOf(u), k = Object.keys(SELLER_OF).find(d => h === d || h.endsWith("." + d)); return k ? SELLER_OF[k] : h; };
  const num = v => { const n = typeof v === "number" ? v : parseFloat(String(v == null ? "" : v).replace(/[^0-9.]/g, "")); return n > 0 && n < 100000 ? n : null; };

  const SEARCH_SYS = "You are a medicine price lookup for Indian patients. Use web search on Indian e-pharmacies (1mg.com, pharmeasy.in, netmeds.com, apollopharmacy.in, truemeds.in, medplusmart.com) and on janaushadhi.gov.in. " +
    "Find brands from DIFFERENT companies that contain the SAME generic formula (same salt and strength) with their listed price in rupees. " +
    "Reply ONLY with JSON: {\"brands\":[{\"brand\":\"brand name\",\"company\":\"manufacturer or null\",\"packSize\":\"e.g. 15 tablets\",\"packQty\":number|null,\"price\":number,\"url\":\"exact page URL where you saw this price\"}],\"ja\":{\"price\":number,\"packSize\":\"as listed\",\"url\":\"page URL\"}|null}. " +
    "Include ONLY prices you actually saw on a page; copy the page URL exactly; never invent a brand, a price or a URL. Max 8 brands. If you find nothing reliable return {\"brands\":[],\"ja\":null}.";

  /** Groq web-search call with model fallbacks. gpt-oss models search with the "browser_search" tool; groq/compound* with search_settings.
      Returns {ok, text, urls} or {ok:false, status, text}. (Browser search can't be combined with JSON mode, so the JSON is asked for in the prompt.) */
  async function searchChat(system, user, domains) {
    const models = await pick(typeof GROQ_SEARCH_MODELS !== "undefined" ? GROQ_SEARCH_MODELS : null, ["openai/gpt-oss-120b", "openai/gpt-oss-20b"], [/^openai\/gpt-oss-(120b|20b)$/i, /compound/i]);
    const messages = [{ role: "system", content: system }, { role: "user", content: user }];
    let last = { ok: false, status: 0, text: "", urls: [] };
    for (const model of models) {
      let r;
      if (isOss(model)) r = await chatRetry(withEffort(model, { model, temperature: 0.1, max_tokens: 6000, tools: [{ type: "browser_search" }], tool_choice: "required", messages }), 2);
      else {
        const body = { model, temperature: 0.1, messages };
        r = await chatRetry(Object.assign({ search_settings: { include_domains: domains } }, body), 2);
        if (!r.ok && r.status === 400) r = await chatRetry(body, 2);                // this model doesn't take search_settings
      }
      if (r.ok) return r;
      if (r.status === 400 && isOss(model)) {                                      // maybe tool_choice isn't accepted: ask once more without it
        const r2 = await chatRetry(withEffort(model, { model, temperature: 0.1, max_tokens: 6000, tools: [{ type: "browser_search" }], messages }), 2);
        if (r2.ok) return r2; last = r2; continue;
      }
      last = r;
      if (r.status === 401 || r.status === 402 || r.status === 429) break;         // key problem: another model won't help
    }
    return last;
  }
  const seenUrl = (urls, u) => { const b = base(u || ""); return !!b && [...urls].some(x => base(x) === b); };

  async function compare(item) {
    const formula = [item.salts || item.brand, item.form && item.form !== "other" ? item.form : ""].filter(Boolean).join(" ").trim();
    const ck = formula.toLowerCase().replace(/\s+/g, " ");
    const cached = cacheGet(ck); if (cached) return Object.assign({ cached: true }, cached);
    if (!(window.groqHasKey && groqHasKey())) return { formula, brands: [], ja: null, error: "The medicine section needs a Groq API key. Restart using Start with AI.cmd with the original v49 configuration." };

    const r = await searchChat(SEARCH_SYS, `Generic formula: ${formula}${item.brand ? " (sold as " + item.brand + ")" : ""}. Find same-formula brands from other companies, with prices.`, PHARMA.concat(["janaushadhi.gov.in"]));
    if (!r.ok) return { formula, brands: [], ja: null, error: errMsg(r) };
    const j = extractJson(r.text) || {};

    const strict = r.urls.size > 0;                                // we can check pages against what the search really opened
    const seen = new Set();
    const brands = (Array.isArray(j.brands) ? j.brands : []).map(b => {
      const price = num(b && b.price), name = String((b && b.brand) || "").replace(/\s+/g, " ").trim().slice(0, 60);
      if (!price || name.length < 3) return null;
      const url = safeUrl(b.url), verified = !!url && seenUrl(r.urls, url);
      if (!url) return null;                                       // every price needs a link to an Indian pharmacy page
      if (strict && !verified) return null;                        // price not backed by a page the search opened -> drop it
      const qty = num(b.packQty) || (String(b.packSize || "").match(/(\d{1,3})\s*(?:'s|tablets?|capsules?|caps)\b/i) || [])[1] * 1 || null;
      return { brand: name, company: String(b.company || "").replace(/^null$/i, "").trim().slice(0, 60), packSize: String(b.packSize || (qty ? qty + " units" : "")).slice(0, 40), packQty: qty, price, seller: url ? sellerOf(url) : "", url, verified, perUnit: qty ? price / qty : null };
    }).filter(Boolean).filter(b => { const k = (b.brand + "|" + b.packQty + "|" + b.seller).toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, 8);
    brands.sort((a, b) => (a.perUnit ?? 1e9) - (b.perUnit ?? 1e9) || a.price - b.price);

    let jan = null;
    if (j.ja && num(j.ja.price)) {
      const url = safeUrl(j.ja.url);
      if (!strict || (url && seenUrl(r.urls, url))) jan = { price: num(j.ja.price), packSize: String(j.ja.packSize || "").slice(0, 40), url };
    }

    const out = { formula, brands, ja: jan, unverified: !strict && brands.length > 0,
      note: strict ? "Prices are read from live web search results (they can be a few days old and vary by city); open the link to confirm."
                   : "Groq did not list the pages it opened, so these prices could not be double-checked (no ✓). Open each link and confirm the price before buying.", model: "groq-browser-search" };
    if (brands.length) cacheSet(ck, out);
    return out;
  }

  /** Live price list for the "Check live price" button (Medicines tab). Returns {ok, rows:[{seller,name,price,packSize,url}], urls:[], error}. */
  const PRICE_SYS = "You are a medicine price lookup for Indian patients. Use web search on Indian e-pharmacies (1mg.com, pharmeasy.in, netmeds.com, apollopharmacy.in, apollo247.com, truemeds.in, medplusmart.com) and janaushadhi.gov.in. " +
    "Reply ONLY with JSON: {\"listings\":[{\"name\":\"product name as listed\",\"price\":number,\"packSize\":\"as listed or null\",\"url\":\"exact page URL where you saw this price\"}]}. " +
    "Include ONLY prices you actually saw on a page; copy the page URL exactly; never invent a price or URL. Max 8 listings; return {\"listings\":[]} if nothing reliable.";
  async function livePrices(medicineName, byFormula) {
    if (!(window.groqHasKey && groqHasKey())) return { ok: false, rows: [], urls: [], error: "Live price search needs a Groq API key. Restart using Start with AI.cmd with the original v49 configuration." };
    const q = byFormula ? `Current prices of different brands containing: ${medicineName}` : `Current price of: ${medicineName}`;
    const r = await searchChat(PRICE_SYS, q + " (India, in rupees).", PHARMA.concat(["apollo247.com", "janaushadhi.gov.in"]));
    if (!r.ok) return { ok: false, rows: [], urls: [], error: errMsg(r), status: r.status };
    const j = extractJson(r.text) || {}, strict = r.urls.size > 0, seen = new Set();
    const rows = (Array.isArray(j.listings) ? j.listings : []).map(l => {
      const price = num(l && l.price), url = safeUrl(l && l.url);
      if (!price || !url || (strict && !seenUrl(r.urls, url))) return null;
      return { seller: sellerOf(url), name: String(l.name || "").replace(/\s+/g, " ").trim().slice(0, 70), price, packSize: l.packSize && !/^null$/i.test(l.packSize) ? String(l.packSize).slice(0, 30) : "", url };
    }).filter(Boolean).filter(x => { const k = x.seller + "|" + x.price + "|" + x.name.toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true; });
    return { ok: true, rows, unverified: !strict && rows.length > 0, urls: [...r.urls].map(safeUrl).filter(Boolean).slice(0, 6) };
  }

  /* ---------- 3. render ---------- */
  function searchPills(q) {
    return SELLERS.map(s => `<a class="buy-link" href="${esc(s.url.replace("{q}", encodeURIComponent(q)))}" target="_blank" rel="noopener">${esc(s.name)}</a>`).join("");
  }
  const money = n => "₹" + (n < 10 ? n.toFixed(2) : n.toFixed(n % 1 ? 1 : 0));

  function renderResult(item, res) {
    const title = item.salts || item.brand || "Medicine";
    const seen = item.brand && item.salts ? `Scanned: <b>${esc(item.brand)}</b>${item.company ? " · " + esc(item.company) : ""} → generic formula <b>${esc(item.salts)}</b>` : `Formula: <b>${esc(title)}</b>`;
    const meta = [item.form, item.use, item.rx === true ? "Prescription needed" : item.rx === false ? "OTC" : "", item.printedMrp ? "Printed MRP ₹" + item.printedMrp + (item.packSize ? " (" + item.packSize + ")" : "") : ""].filter(Boolean).map(esc).join(" · ");
    const instr = item.instruction ? `<p class="med-note" style="margin:4px 0;">Doctor's instruction (as read): <b>${esc(item.instruction)}</b> — please confirm with your doctor.</p>` : "";
    const low = item.confidence === "low" ? `<p style="color:#b3261e;margin:4px 0;">⚠ Please check the name on the pack.</p>` : "";
    let body;
    if (res.error && !res.brands.length) {
      body = `<p style="color:#b3261e;margin:8px 0;">⚠ ${esc(res.error)}</p>`;
    } else if (!res.brands.length) {
      body = `<p class="lede" style="margin:8px 0;">The live search didn't find reliable prices for this formula. Check the sellers directly:</p>`;
    } else {
      const rows = (res.ja ? `<tr class="row-generic"><td><b>${esc(title)} (generic)</b><br><small>Jan Aushadhi · PMBJP</small></td><td>${esc(res.ja.packSize || "")}</td><td>${money(res.ja.price)}</td><td></td><td>${res.ja.url ? `<a class="buy-link" href="${esc(res.ja.url)}" target="_blank" rel="noopener">Open listing ↗</a>` : ""}<a class="buy-link" href="https://janaushadhi.gov.in/KendraDetails.aspx" target="_blank" rel="noopener">Find Jan Aushadhi Kendra</a></td></tr>` : "") +
        res.brands.map((b, i) => `<tr>
          <td><b>${esc(b.brand)}</b><br><small>${esc(b.company || "company n/a")}</small></td>
          <td>${esc(b.packSize)}</td>
          <td>${money(b.price)}</td>
          <td>${b.perUnit ? "<b>" + money(b.perUnit) + "</b>" : "—"}${i === 0 && b.perUnit ? ' <span class="badge badge-empanelled">cheapest</span>' : ""}</td>
          <td>${b.url ? `<a class="buy-link buy-direct" href="${esc(b.url)}" target="_blank" rel="noopener">Buy on ${esc(b.seller || "seller")} ↗</a>${b.verified ? '<span class="verified" title="This page appeared in the live search">✓</span>' : ""}<br>` : ""}<small>Other sellers:</small> ${searchPills(b.brand)}</td></tr>`).join("");
      body = `<div class="formula-table-wrap"><table class="formula-table"><thead><tr><th>Brand / company</th><th>Pack</th><th>Price</th><th>Per unit</th><th>Buy</th></tr></thead><tbody>${rows}</tbody></table></div>`;
    }
    return `<div class="card formula-card ai-med-card">
      <span class="ai-assistant-badge">⚡ Live web search (Groq)${res.cached ? " (saved ≤6 h ago)" : ""} — same formula, different companies</span>
      <p style="margin:8px 0 2px;">${seen}</p>
      ${meta ? `<p class="lede" style="margin:0 0 6px;">${meta}</p>` : ""}${instr}${low}${body}
      <p style="margin:10px 0 4px;"><b>Search "${esc(title)}" on:</b></p><div class="buy-row">${searchPills(title)}</div>
      ${res.note ? `<p class="lede" style="font-size:12px;margin:8px 0 0;">${esc(res.note)}</p>` : ""}
      <p class="lede" style="font-size:12px;margin:8px 0 0;">From live web search results — prices vary by city and change often; ✓ means that page appeared in the live search. Same formula is usually interchangeable, but ask your doctor or pharmacist before switching, and prescription medicines need a valid prescription.</p>
    </div>`;
  }

  /** Fill `container` with one card per item (sequential, to stay inside rate limits). */
  async function runInto(container, items, isStale) {
    const slots = items.map(it => { const d = document.createElement("div"); d.innerHTML = `<div class="card"><p class="scanner-status" style="margin:0;">🔎 Searching prices for <b>${esc(it.salts || it.brand)}</b>…</p></div>`; container.appendChild(d); return d; });
    for (let i = 0; i < items.length; i++) {
      if (isStale && isStale()) return;
      let res; try { res = await compare(items[i]); } catch (e) { res = { formula: items[i].salts, brands: [], error: "Search failed: " + (e && e.message || e) }; }
      if (isStale && isStale()) return;
      slots[i].innerHTML = renderResult(items[i], res);
    }
  }

  /* ---------- images ---------- */
  function drawToJpeg(src, w, h, max) {
    const k = Math.min(1, max / Math.max(w, h)), c = document.createElement("canvas");
    c.width = Math.round(w * k); c.height = Math.round(h * k);
    c.getContext("2d").drawImage(src, 0, 0, c.width, c.height);
    return c.toDataURL("image/jpeg", 0.85);
  }
  function fileToDataUrl(file, max) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file), img = new Image();
      img.onload = () => { try { resolve(drawToJpeg(img, img.naturalWidth, img.naturalHeight, max || 1400)); } catch (e) { reject(e); } URL.revokeObjectURL(url); };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("Could not open this image.")); };
      img.src = url;
    });
  }
  const videoToDataUrl = (v, max) => drawToJpeg(v, v.videoWidth, v.videoHeight, max || 1400);

  /* local formula hit (data/formulas.json) -> item without spending tokens */
  function localItem(text, formulaData) {
    if (!formulaData || !window.GenericCompare) return null;
    const d = GenericCompare.detectFormula(text, formulaData);
    return d && d.score >= 12 ? { brand: d.brandHit, salts: d.formula.name, form: d.formula.form } : null;
  }

  window.MedicineAI = { available: () => !!(window.groqHasKey && groqHasKey()), identifyText, identifyImage, compare, livePrices, runInto, renderResult, fileToDataUrl, videoToDataUrl, localItem };
})();

