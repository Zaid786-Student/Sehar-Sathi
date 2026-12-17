/* Groq search with source filtering. */

const OFFICIAL_SCHEME_DOMAINS = ["pmjay.gov.in", "nha.gov.in", "beneficiary.nha.gov.in", "mera.pmjay.gov.in", "india.gov.in", "mohfw.gov.in", "nhp.gov.in"];

/* Things this tool must not answer from random web pages (kept from the original safety rules). */
const AI_BLOCKED_TOPIC = /\b(dose|dosage|how many (tablets?|pills?|mg|ml)|how much (to take|medicine)|diagnos|do i have|am i (sick|eligible)|claim amount|how much (will|does) (the )?(claim|cover)|price of|cost of (the )?(medicine|tablet))\b/i;

const aiHi = () => window.PMJAY_LANG === "hi";
const cleanMd = s => String(s || "").replace(/[*_`\[\]()<>]/g, " ").replace(/\s+/g, " ").trim();
const clip = (s, n) => { s = cleanMd(s); return s.length > n ? s.slice(0, n - 1).replace(/\s+\S*$/, "") + "…" : s; };

/**
 * @param {string} userText - what the beneficiary typed
 * @param {object} profile - Storage.getProfile(), for light context
 * @returns {Promise<string>} the assistant's reply text (markdown)
 */
async function askAiAssistant(userText, profile) {
  if (!groqHasKey()) {
    return "The AI Assistant isn't set up yet. configure Groq on the server to turn it on.";
  }
  if (AI_BLOCKED_TOPIC.test(userText)) {
    return aiHi()
      ? "- मैं खुराक, बीमारी की पहचान, पात्रता, क्लेम राशि या दवा की कीमत नहीं बता सकता।\n- इसके लिए अस्पताल के आयुष्मान डेस्क (आरोग्य मित्र), अपने डॉक्टर/फार्मासिस्ट या नज़दीकी CSC से पूछें।\n- दवा की कीमत के लिए ऐप का Medicines टैब देखें।"
      : "- I can't give dosage, diagnosis, eligibility rulings, claim amounts or medicine prices.\n- Please ask the hospital's Ayushman desk (Aarogya Mitra), your doctor/pharmacist, or your nearest CSC.\n- For medicine prices, use the Medicines tab in this app.";
  }

  const q = userText.trim() + " Ayushman Bharat PM-JAY";
  const opts = { language: aiHi() ? "hi" : "en", purpose: "Help a beneficiary of India's Ayushman Bharat PM-JAY scheme prepare for a hospital visit" };

  const official = await groqSearch(q, Object.assign({ include_domains: OFFICIAL_SCHEME_DOMAINS }, opts));
  let results = official.ok ? official.results.slice() : [];
  let failure = official.ok ? null : official;
  let usedOpenWeb = false;

  if (results.length < 3) {                                  // not enough official pages: widen to the open web
    const open = await groqSearch(q, opts);
    if (open.ok) {
      usedOpenWeb = true;
      const seen = new Set(results.map(r => r.url));
      open.results.forEach(r => { if (!seen.has(r.url)) results.push(r); });
      failure = null;
    } else if (!results.length) failure = failure || open;
  }

  if (!results.length) {
    return failure
      ? "⚠️ " + searchErrorText(failure)
      : "- I couldn't find a reliable page for that.\n- Please ask the hospital's Ayushman desk (Aarogya Mitra), call **14555**, or visit your nearest CSC.";
  }

  const officialSet = new Set(OFFICIAL_SCHEME_DOMAINS);
  const isOfficial = r => { const h = sourceHost(r.url); return [...officialSet].some(d => h === d || h.endsWith("." + d)); };
  results.sort((a, b) => Number(isOfficial(b)) - Number(isOfficial(a)));

  const lines = results.slice(0, 4).map(r => {
    const snip = clip(r.snippet || "", 190);
    return `- **${clip(r.title, 90) || r.site}** — ${snip ? snip + " " : ""}([${r.site || sourceHost(r.url)}](${r.url}))${isOfficial(r) ? " ✓ official" : ""}`;
  });
  const intro = aiHi()
    ? (usedOpenWeb ? "इन पेजों में यह मिला (आधिकारिक + वेब):" : "आधिकारिक पेजों में यह मिला:")
    : (usedOpenWeb ? "Groq summaries of web results · check the linked sources:" : "Groq summaries · check the linked official pages:");
  const outro = aiHi()
    ? "यह वेब सर्च है, मेडिकल या कानूनी सलाह नहीं — अस्पताल के आयुष्मान डेस्क या **14555** पर पुष्टि करें।"
    : "This is a web search, not medical or legal advice — confirm with the hospital's Ayushman desk or call **14555**.";
  return intro + "\n" + lines.join("\n") + "\n\n" + outro;
}

/* ---------------------------------------------------------------------
   LIVE MEDICINE PRICE SEARCH (Medicines tab) - runs on GROQ (via MedicineAI.livePrices in js/medicineAI.js)
   ---------------------------------------------------------------------
   Groq's web-search model reads Indian e-pharmacy pages and returns the prices it saw. Only prices on pages that
   really appeared in that search are shown. It is NOT a guaranteed price feed: pages go stale, and prices vary by
   city. Every line links to the page it came from so the person can check it.
   --------------------------------------------------------------------- */

const money2 = n => "₹" + (n % 1 ? n.toFixed(2) : n);

/**
 * @param {string} medicineName
 * @param {object} profile - Storage.getProfile(), for city context
 * @returns {Promise<{ text: string, sources: string[], working: boolean }>}
 */
async function fetchLiveMedicinePrice(medicineName, profile, byFormula) {
  if (!(window.MedicineAI && MedicineAI.available())) {
    return { working: false, text: "Live price search isn't set up yet. Add your Groq API key (GROQ_API_KEY) in server configuration to turn it on.", sources: [] };
  }

  const r = await MedicineAI.livePrices(medicineName, byFormula);
  if (!r.ok && (r.status === 401 || r.status === 402 || r.status === 429)) return { working: true, text: "⚠️ " + r.error, sources: [] };

  const rows = (r.rows || []).slice(0, byFormula ? 8 : 6).map(x =>
    `- **${x.seller}** — ${money2(x.price)}${x.packSize ? " (" + x.packSize + ")" : ""}${x.name ? " — " + clip(x.name, 70) : ""} — [source](${x.url})`);

  if (rows.length) {
    return {
      working: true,
      text: rows.join("\n") + "\n\n" + (r.unverified ? "Groq did not list the pages it opened, so these prices could not be double-checked — " : "Prices are read from live web search results; ") + "they vary by city and store and change often — open each link and confirm the price before buying.",
      sources: r.urls || []
    };
  }

  // Nothing with a readable price: give honest direct links instead of guessing.
  const qq = encodeURIComponent(medicineName);
  return {
    working: false,
    text:
      (r.ok ? "The live search didn't show a reliable price for this medicine, so here are direct links to check current prices yourself:\n"
            : "⚠️ " + r.error + " Here are direct links to check current prices yourself:\n") +
      `- **Tata 1mg** — [search ${medicineName}](https://www.1mg.com/search/all?name=${qq})\n` +
      `- **PharmEasy** — [search ${medicineName}](https://pharmeasy.in/search/all?name=${qq})\n` +
      `- **Netmeds** — [search ${medicineName}](https://www.netmeds.com/catalogsearch/result/${qq}/all)\n` +
      `- **Apollo Pharmacy** — [search ${medicineName}](https://www.apollopharmacy.in/search-medicines/${qq})\n` +
      "- **Jan Aushadhi** (generic) — [Kendra and product details](https://janaushadhi.gov.in/)\n" +
      "Prices vary by city and store and change often, so confirm before buying.",
    sources: []
  };
}
