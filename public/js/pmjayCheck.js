/* Web-search check of ONE hospital's Ayushman Bharat (PM-JAY) empanelment (on demand), via the Groq Search API.

   How it works
   - Searches the official PM-JAY pages first (hospitals.pmjay.gov.in, pmjay.gov.in, nha.gov.in), then the open web,
     for the hospital's name + city + "Ayushman Bharat PM-JAY empanelled".
   - A result counts as a match only if the hospital's distinctive name words appear in it. If that same result also
     talks about Ayushman / PM-JAY / empanelment the status is "listed"; if the hospital shows up with no such wording it is
     "unclear"; if the hospital doesn't show up at all it is "not_found".
       { status: "listed" | "not_found" | "unclear", evidence: "...", sources: [...] }
   - The result is shown with the source links, labelled "web search, not official".

   Important limits (also shown in the UI)
   - There is NO public API for the official PM-JAY hospital list, and search snippets can be wrong or out of date.
     "not_found" means "the search did not show it", NOT "not empanelled".
   - So a search result never turns a hospital into the green "PM-JAY verified" badge. That badge stays reserved for
     hospitals in data/hospitals.json. Always confirm with the hospital's Aarogya Mitra desk, the official locator, or 14555.

   Cost control: two searches per hospital per tap (free allowance), cached in localStorage for 7 days. */

const PMJAY_LOCATOR_URL = "https://hospitals.pmjay.gov.in/Search/empnlWorkFlow.htm?actionFlag=ViewRegisteredHosptlsNew";
const PMJAY_CHECK_CACHE_KEY = "pmjay_ai_check_v1";
const PMJAY_CHECK_TTL_MS = 7 * 24 * 60 * 60 * 1000;

function pmjayCheckCache() {
  try { return JSON.parse(localStorage.getItem(PMJAY_CHECK_CACHE_KEY) || "{}"); } catch (e) { return {}; }
}

function pmjayCheckGetCached(h) {
  const hit = pmjayCheckCache()[h.id];
  return hit && Date.now() - hit.t < PMJAY_CHECK_TTL_MS ? hit.result : null;
}

function pmjayCheckSave(h, result) {
  try {
    const all = pmjayCheckCache();
    all[h.id] = { t: Date.now(), result };
    const keys = Object.keys(all);
    if (keys.length > 60) delete all[keys.sort((a, b) => all[a].t - all[b].t)[0]];
    localStorage.setItem(PMJAY_CHECK_CACHE_KEY, JSON.stringify(all));
  } catch (e) { /* ignore */ }
}

const PMJAY_OFFICIAL_DOMAINS = ["hospitals.pmjay.gov.in", "pmjay.gov.in", "nha.gov.in", "beneficiary.nha.gov.in"];
const NAME_FILLER = new Set(["hospital", "hospitals", "medical", "centre", "center", "institute", "institutes", "research", "super", "speciality", "specialty",
  "multispeciality", "multispecialty", "private", "limited", "ltd", "pvt", "and", "the", "of", "clinic", "nursing", "home", "health", "care", "healthcare", "sciences", "trust", "college"]);
const PMJAY_WORDS = /pm-?jay|ayushman|empanel/i;

const hospitalNameTokens = name => String(name || "").toLowerCase().replace(/\(.*?\)/g, " ").split(/[^a-z0-9]+/).filter(w => w.length >= 3 && !NAME_FILLER.has(w));
function mentionsHospital(tokens, r) {
  if (!tokens.length) return false;
  const blob = (r.title + " " + r.snippet + " " + r.url).toLowerCase();
  return tokens.filter(t => blob.includes(t)).length >= Math.max(1, Math.ceil(tokens.length * 0.6));
}

/** @returns {Promise<{status:string, evidence:string, sources:string[], error?:string}>} */
async function pmjayCheckHospital(h, profile) {
  const cached = pmjayCheckGetCached(h);
  if (cached) return Object.assign({ fromCache: true }, cached);

  if (!groqHasKey()) {
    return { status: "error", evidence: "", sources: [], error: "The check isn't set up: configure Groq on the server." };
  }

  const city = h.city || (profile && profile.city) || "";
  const q = `"${h.name}" ${city} Ayushman Bharat PM-JAY empanelled hospital`;
  const [off, open] = await Promise.all([
    groqSearch(q, { include_domains: PMJAY_OFFICIAL_DOMAINS, purpose: "Check whether this hospital is listed as empanelled under Ayushman Bharat PM-JAY" }),
    groqSearch(q, { purpose: "Check whether this hospital is listed as empanelled under Ayushman Bharat PM-JAY" })
  ]);
  if (!off.ok && !open.ok) return { status: "error", evidence: "", sources: [], error: searchErrorText(open) };

  const seen = new Set(), all = [];
  [off, open].forEach(r => (r.ok ? r.results : []).forEach(x => { if (!seen.has(x.url)) { seen.add(x.url); all.push(x); } }));
  const tokens = hospitalNameTokens(h.name);
  const isOfficial = x => PMJAY_OFFICIAL_DOMAINS.some(d => { const host = sourceHost(x.url); return host === d || host.endsWith("." + d); });
  const named = all.filter(x => mentionsHospital(tokens, x));
  const listed = named.filter(x => PMJAY_WORDS.test(x.title + " " + x.snippet)).sort((a, b) => Number(isOfficial(b)) - Number(isOfficial(a)));

  let result;
  const short = t => String(t || "").replace(/\s+/g, " ").trim().slice(0, 230);
  if (listed.length) {
    const x = listed[0];
    result = { status: "listed", evidence: `${x.site || sourceHost(x.url)}: ${short(x.snippet || x.title)}`, sources: listed.slice(0, 5).map(y => y.url) };
  } else if (named.length) {
    const x = named[0];
    result = { status: "unclear", evidence: `The hospital appears on ${x.site || sourceHost(x.url)}, but the page doesn't clearly say it is empanelled.`, sources: named.slice(0, 5).map(y => y.url) };
  } else {
    result = { status: "not_found", evidence: "No search result mentioned this hospital together with an Ayushman Bharat / PM-JAY listing.", sources: [] };
  }
  pmjayCheckSave(h, result);
  return result;
}

/** HTML for the result box under a hospital card. `esc` = the page's escapeHtml. */
function pmjayCheckHtml(r, esc) {
  if (!r) return "";
  const links = (r.sources || []).map(u => {
    let host = u; try { host = new URL(u).hostname.replace(/^www\./, ""); } catch (e) {}
    return `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(host)}</a>`;
  }).join(" · ");
  const locator = `<a href="${PMJAY_LOCATOR_URL}" target="_blank" rel="noopener">official Ayushman Card hospital finder</a>`;
  if (r.status === "error") {
    return `<div class="ai-check ai-check-unclear">⚠ ${esc(r.error || "Couldn't check.")} Check the ${locator} yourself.</div>`;
  }
  const label = r.status === "listed" ? "Possible PM-JAY mention · confirm with the hospital"
              : r.status === "not_found" ? "Web search could not find an Ayushman Card listing — this does NOT mean it isn't empanelled"
              : "Search result unclear — the pages didn't clearly say";
  return `<div class="ai-check ai-check-${r.status}">
    <strong>${label}</strong>
    ${r.evidence ? `<div>${esc(r.evidence)}</div>` : ""}
    ${links ? `<div class="ai-check-src">Sources: ${links}</div>` : ""}
    <div class="ai-check-note">Web search (Groq)${r.fromCache ? " (saved result)" : ""}; it can be wrong or out of date. Confirm on the ${locator} or call <a href="tel:14555">14555</a>.</div>
  </div>`;
}
