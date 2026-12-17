/* Pictures for hospital / pharmacy cards (shown on the right side of each card).
   Order of preference:
     1. a photo that came with the place itself (Google Places photo, or the OpenStreetMap "image" /
        "wikimedia_commons" tag),
     2. a Wikipedia lead image for that exact institution (only accepted when the article title clearly
        matches the name - a wrong picture is worse than none),
     3. an illustrated placeholder (always drawn first, so cards never jump or show a broken image).
   Lookups are cached in this browser; misses are cached too, so the network is only asked once per place. */
(function () {
  const KEY = "pmjay_img_v3", GENERIC = new Set(["hospital", "hospitals", "medical", "medicare", "centre", "center", "research", "institute", "of", "the", "and", "pvt", "ltd", "private", "limited", "super", "speciality", "specialty", "multispeciality", "multispecialty", "multi", "care", "health", "clinic", "nursing", "home", "trust", "charitable", "sciences", "sanstha", "mission", "general", "district", "city", "new", "dr", "shri", "smt", "college", "pharmacy", "store", "stores", "kendra", "campus", "branch", "chain", "chains"]);
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const norm = s => String(s || "").toLowerCase().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
  const hash = s => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
  let cache = {}; try { cache = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) {}
  const save = () => { try { const ks = Object.keys(cache); if (ks.length > 300) ks.slice(0, 100).forEach(k => delete cache[k]); localStorage.setItem(KEY, JSON.stringify(cache)); } catch (e) {} };

  /* ---------- illustrated placeholder ---------- */
  const PAL = {
    govt:     [["#d9efe1", "#7fc59a"], ["#e3f2e8", "#5fae7e"]],
    private:  [["#dbe8f7", "#86aee0"], ["#e4eefb", "#6f9ad6"]],
    trust:    [["#f7ecd2", "#e0bc66"], ["#fbf2dc", "#d3ab4a"]],
    pharmacy: [["#d8f0ee", "#6cc3bb"], ["#e2f5f3", "#58b3aa"]]
  };
  function svg(kind, name) {
    const h = hash(name), pal = PAL[kind] || PAL.private, [bg, fg] = pal[h % pal.length];
    const cross = kind === "pharmacy" ? "#1b7f3b" : "#c2352b";
    const wins = [0, 1, 2].map(r => [0, 1, 2, 3].map(c => `<rect x="${86 + c * 36}" y="${64 + r * 30}" width="18" height="16" rx="2" fill="#fff" opacity="${(h >> (r * 4 + c)) & 1 ? .95 : .55}"/>`).join("")).join("");
    const body = kind === "pharmacy"
      ? `<rect x="70" y="84" width="180" height="92" rx="6" fill="#fff"/><path d="M62 84h196l-14-26H76z" fill="${fg}"/><path d="M62 84h196" stroke="#fff" stroke-width="3"/>
         <rect x="94" y="110" width="40" height="66" fill="${bg}"/><rect x="152" y="104" width="74" height="40" rx="4" fill="${bg}"/>
         <g transform="translate(189 124)"><rect x="-4" y="-14" width="8" height="28" rx="2" fill="${cross}"/><rect x="-14" y="-4" width="28" height="8" rx="2" fill="${cross}"/></g>`
      : `<rect x="76" y="46" width="168" height="130" rx="6" fill="${fg}"/><rect x="134" y="30" width="52" height="26" rx="4" fill="${fg}"/>
         <g transform="translate(160 43)"><rect x="-3" y="-9" width="6" height="18" rx="1.5" fill="#fff"/><rect x="-9" y="-3" width="18" height="6" rx="1.5" fill="#fff"/></g>${wins}
         <rect x="148" y="136" width="24" height="40" rx="2" fill="#fff"/><g transform="translate(160 118)"><rect x="-3" y="-8" width="6" height="16" rx="1.5" fill="${cross}"/><rect x="-8" y="-3" width="16" height="6" rx="1.5" fill="${cross}"/></g>`;
    return `<svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${esc(kind)} illustration"><rect width="320" height="200" fill="${bg}"/>
      <circle cx="${40 + h % 60}" cy="${34 + h % 18}" r="${14 + h % 6}" fill="#fff" opacity=".55"/><circle cx="${260 - h % 50}" cy="${48 + h % 14}" r="10" fill="#fff" opacity=".4"/>
      ${body}<rect x="0" y="176" width="320" height="24" fill="${fg}" opacity=".35"/></svg>`;
  }

  function kindOf(p, forced) {
    if (forced) return forced;
    const t = String((p && (p.type || p.t)) || "") + " " + String((p && p.name) || "");
    if (/pharm|jan aushadhi|medical store|chemist/i.test(t)) return "pharmacy";
    if (/govern|govt|civil|district|aiims|medical university|sanjay gandhi|lohia|esic/i.test(t)) return "govt";
    if (/trust|charit|mission|sanstha/i.test(t)) return "trust";
    return "private";
  }

  /** Markup for the picture slot (placeholder now, real photo swapped in by hydrate()). */
  function html(place, forcedKind) {
    const kind = kindOf(place, forcedKind), name = place.name || "";
    return `<div class="place-img place-${kind}" data-img-name="${esc(name)}" data-img-url="${esc(place.photoUrl || "")}" data-img-kind="${kind}">${svg(kind, name)}</div>`;
  }

  /* ---------- real photo lookup ---------- */
  function distinctive(name) {
    return norm(String(name).split(/ — | - |\(|,/)[0]).split(" ").filter(w => w.length > 2 && !GENERIC.has(w));
  }
  function titleMatches(name, title) {
    const q = distinctive(name), t = new Set(norm(title).split(" "));
    if (!q.length) return false;
    const hit = q.filter(w => t.has(w) || [...t].some(x => x.length > 4 && w.length > 4 && x.startsWith(w.slice(0, 5)) && Math.abs(x.length - w.length) <= 2)).length;
    if (q.length === 1) return hit === 1 && q[0].length >= 6;
    return hit / q.length >= 0.75 && hit >= 2;
  }
  async function wikiThumb(name) {
    const q = String(name).split(/ — | - |\(/)[0].trim();
    const url = "https://en.wikipedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrlimit=4&redirects=1&prop=pageimages&piprop=thumbnail&pithumbsize=420&gsrsearch=" + encodeURIComponent(q + " India");
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 6000);
    try {
      const r = await fetch(url, { signal: ctl.signal }); if (!r.ok) return null;
      const pages = Object.values(((await r.json()).query || {}).pages || {}).sort((a, b) => (a.index || 9) - (b.index || 9));
      const hit = pages.find(p => p.thumbnail && titleMatches(name, p.title));
      return hit ? hit.thumbnail.source : null;
    } catch (e) { return null; } finally { clearTimeout(t); }
  }
  /** Wikimedia Commons photo whose FILE NAME clearly matches the hospital (a wrong picture is worse than the placeholder). */
  async function commonsThumb(name) {
    const q = String(name).split(/ — | - |\(/)[0].trim();
    const url = "https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrnamespace=6&gsrlimit=8&prop=imageinfo&iiprop=url&iiurlwidth=420&gsrsearch=" + encodeURIComponent(q + " India");
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 6000);
    try {
      const r = await fetch(url, { signal: ctl.signal }); if (!r.ok) return null;
      const pages = Object.values(((await r.json()).query || {}).pages || {}).sort((a, b) => (a.index || 9) - (b.index || 9));
      const hit = pages.find(p => p.imageinfo && p.imageinfo[0] && p.imageinfo[0].thumburl &&
        /\.(jpe?g|png|webp)$/i.test(p.title) && !/logo|map|flag|signature/i.test(p.title) &&
        titleMatches(name, p.title.replace(/^File:/i, "").replace(/\.\w+$/, "")));
      return hit ? hit.imageinfo[0].thumburl : null;
    } catch (e) { return null; } finally { clearTimeout(t); }
  }
  function show(el, url) {
    const img = new Image(); img.alt = el.dataset.imgName || ""; img.referrerPolicy = "no-referrer";
    img.onload = () => { el.innerHTML = ""; el.appendChild(img); el.classList.add("has-photo"); };
    img.onerror = () => { cache[el.dataset.imgName] = ""; save(); };      // keep the placeholder
    img.src = url;
  }
  const queue = []; let running = 0;
  function pump() {
    while (running < 3 && queue.length) {
      const el = queue.shift(); running++;
      (async () => {
        const name = el.dataset.imgName, direct = el.dataset.imgUrl;
        let url = direct || cache[name];
        if (url === undefined && !direct) { url = (await wikiThumb(name)) || (await commonsThumb(name)); cache[name] = url || ""; save(); }
        if (url && el.isConnected) show(el, url);
      })().finally(() => { running--; pump(); });
    }
  }
  function hydrate(root) {
    (root || document).querySelectorAll(".place-img[data-img-name]:not([data-hydrated])").forEach(el => {
      el.dataset.hydrated = "1";
      if (!el.dataset.imgName) return;
      if (cache[el.dataset.imgName] === "" && !el.dataset.imgUrl) return;        // known miss
      queue.push(el);
    });
    pump();
  }

  /** OpenStreetMap tags -> direct photo URL (if the mapper attached one). */
  function osmPhoto(t) {
    t = t || {};
    const c = t.wikimedia_commons || "";
    if (/^File:/i.test(c)) return "https://commons.wikimedia.org/wiki/Special:FilePath/" + encodeURIComponent(c.replace(/^File:/i, "")) + "?width=420";
    const im = t.image || "";
    if (/^https:\/\/(upload|commons)\.wikimedia\.org\//i.test(im)) return im;
    return null;
  }

  window.PlaceImg = { html, hydrate, osmPhoto, svg, kindOf };
})();
