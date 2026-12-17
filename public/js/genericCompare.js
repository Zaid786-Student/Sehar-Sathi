/* Formula-first medicine comparison.
   1. Reads the scanned/typed text and works out the GENERIC FORMULA (salt + strength) -
      either from a salt printed on the pack ("Each tablet contains Pantoprazole IP 40 mg")
      or from a known brand name (Crocin -> Paracetamol).
   2. Lists many brands from different companies that share that same formula, sorted by
      price per tablet, with the Jan Aushadhi generic on top when we have it.
   3. Gives per-brand buy links to several e-pharmacy sites (search links, so the live price
      and stock are always read from the seller's own page).
   Deterministic: no AI involved in matching or in the listed prices. */
(function () {
  const norm = s => (s || "").toLowerCase().replace(/[^a-z0-9\s+]/g, " ").replace(/\s+/g, " ").trim();

  function lev(a, b) {
    if (Math.abs(a.length - b.length) > 2) return 9;
    const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
    for (let j = 1; j <= b.length; j++) d[0][j] = j;
    for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return d[a.length][b.length];
  }
  /* OCR-tolerant word test: exact, or 1 edit for words of 6+ letters (2 edits for 10+). */
  function hasWord(words, target) {
    const tol = target.length >= 10 ? 2 : target.length >= 6 ? 1 : 0;
    return words.some(w => w === target || (tol && w.length >= 5 && lev(w, target) <= tol));
  }
  function strengthsIn(text) {
    const out = []; const re = /(\d+(?:\.\d+)?)\s?(mg|mcg)\b/g; let m;
    while ((m = re.exec(text))) out.push(parseFloat(m[1]));
    return out;
  }

  /** @returns {{formula, via, brandHit}|null} */
  function detectFormula(text, data) {
    const t = norm(text); if (!t) return null;
    const words = t.split(" ");
    const strengths = strengthsIn(text.toLowerCase());
    let best = null;

    data.formulas.forEach(f => {
      let score = 0, via = null, brandHit = null;
      // (a) salts printed on the pack - ALL salts of a combination must be present
      if (f.salts.every(s => hasWord(words, s))) {
        score += 10 * f.salts.length; via = "composition";
        if (f.strength.every(s => strengths.includes(s))) score += 6;
        else if (strengths.length && !f.strength.some(s => strengths.includes(s))) score -= 8; // another strength printed
      }
      // (b) a known brand of this formula
      f.brands.forEach(b => {
        const bn = norm(b.name), parts = bn.replace(/\b\d+\b/g, "").trim().split(" ");
        if (t.includes(bn) && bn.length >= 4) { score += 12; via = via || "brand"; brandHit = brandHit || b.name; return; }
        if (parts.length === 1 && parts[0].length >= 4 && hasWord(words, parts[0])) {
          const numMatch = (bn.match(/\d+/) || [])[0];
          const ok = !numMatch || t.includes(numMatch) || !/\d/.test(t);   // bare brand name, no conflicting strength
          score += ok ? 8 : 3; via = via || "brand"; brandHit = brandHit || b.name;
        }
      });
      if (score > 0 && (!best || score > best.score)) best = { formula: f, via, brandHit, score };
    });
    return best && best.score >= 8 ? best : null;
  }

  function sellerLinks(query, data) {
    const q = encodeURIComponent(query);
    return data.sellers.map(s => ({ name: s.name, url: s.url.replace("{q}", q) }));
  }

  /** Rows for the comparison table, cheapest per-tablet first. */
  function buildRows(formula, med, data) {
    const rows = formula.brands.map(b => ({
      kind: "brand", name: b.name, company: b.company, packQty: b.packQty, price: b.mrp,
      perUnit: b.mrp / b.packQty, links: sellerLinks(b.name, data)
    }));
    rows.sort((a, b) => a.perUnit - b.perUnit);
    let ja = null;
    if (med && med.janAushadhiPrice) {
      const qty = parseInt((med.packSize.match(/\d+/) || [10])[0]);
      ja = { kind: "generic", name: formula.name + " (generic)", company: "Jan Aushadhi · PMBJP", packQty: qty,
             price: med.janAushadhiPrice, perUnit: med.janAushadhiPrice / qty, links: [] };
    }
    return { ja, rows };
  }

  window.GenericCompare = { detectFormula, buildRows, sellerLinks };
})();
