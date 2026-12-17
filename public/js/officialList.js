/* Official PM-JAY empanelment list (data/pmjay-official.json) — matcher for map results.

   Where the data comes from
   - Downloaded by hand from the official finder, hospitals.pmjay.gov.in, one district at a time
     (State -> District -> Search). Covered districts are listed in the file's "meta.districts".
   - Only records whose Empanelment Type includes PMJAY count as Ayushman Card (pm = 1). Records that are on
     the portal for "Only CGHS", "Only CAPF" or "State Specific Empanelment" are kept with pm = 0 so we
     can warn "listed for CGHS only — NOT Ayushman Card" instead of silently showing nothing.
   - The list is a snapshot ("meta.asOf"). A hospital can be suspended or de-empanelled afterwards, so the
     UI always says "as of <date>" and still points to the helpline 14555.

   How a map place is matched (matchOfficial)
   - It only tries districts we have data for: the one named in the place's address, or (when the address has
     no city, as with many OpenStreetMap places) the one the place's coordinates fall in. A place in any other
     district gets NO answer (null) — "not in our data" is not "not empanelled".
   - "high"      phone number matches AND the names are similar; or the names are similar on 2+ distinctive
                 words and exactly one official record fits. Only "high" earns the green verified badge.
   - "possible"  only one word matches, or several official hospitals fit equally well. Shown as
                 "possible match — confirm", never as verified.
   - "notPmjay"  the best match is a CGHS/CAPF/state-only record. Shown as a warning.
   Hindi-only names can only be matched by phone number. */

let PMJAY_OFFICIAL = null;   // { meta, hospitals, byRegion }

/* The portal files hospitals by district. We match by "region": Delhi's 11 districts are one region and the
   portal still calls Prayagraj "Allahabad". */
function officialRegionOf(district) {
  const d = String(district || "");
  if (/delhi$/i.test(d) || /^shahdara$/i.test(d)) return "Delhi";
  if (/^allahabad$/i.test(d)) return "Prayagraj";
  return d;
}
const OFFICIAL_REGION_LABELS = { "Delhi": "Delhi (NCT)", "Prayagraj": "Prayagraj (Allahabad)", "Gurugram": "Gurugram",
  "Gautam Buddha Nagar": "Noida / Greater Noida (Gautam Buddha Nagar)", "Kanpur Nagar": "Kanpur" };

const OFFICIAL_DISTRICT_ALIASES = {
  "Lucknow": /\blucknow\b/i,
  "Kanpur Nagar": /\bkanpur\b(?!\s+dehat)/i,
  "Gautam Buddha Nagar": /\b(noida|greater noida|gautam\s*buddh?a\s*nagar|dadri|jewar)\b/i,
  "Ghaziabad": /\b(ghaziabad|indirapuram|vaishali|vasundhara|sahibabad|loni|modinagar|muradnagar)\b/i,
  "Varanasi": /\b(varanasi|banaras|benares|kashi)\b/i,
  "Prayagraj": /\b(prayagraj|allahabad|naini|jhunsi|phaphamau)\b/i,
  "Gurugram": /\b(gurugram|gurgaon|manesar|sohna|farrukhnagar)\b/i,
  "Delhi": /\b(delhi|dwarka|rohini|saket|janakpuri|pitampura|shahdara)\b/i
};

/* Map places (especially OpenStreetMap ones) often have no city in their address, so fall back to where the
   place is. Approximate district centres + radius in km; overlapping areas (Noida / Ghaziabad) simply give two
   candidate districts, and the name/phone checks decide. */
const OFFICIAL_DISTRICT_CENTRES = {
  "Lucknow": { lat: 26.8467, lng: 80.9462, km: 18 },
  "Kanpur Nagar": { lat: 26.4499, lng: 80.3319, km: 18 },
  "Gautam Buddha Nagar": { lat: 28.5000, lng: 77.4500, km: 26 },
  "Ghaziabad": { lat: 28.6692, lng: 77.4538, km: 15 },
  "Varanasi": { lat: 25.3176, lng: 82.9739, km: 15 },
  "Prayagraj": { lat: 25.4358, lng: 81.8463, km: 15 },
  "Gurugram": { lat: 28.4595, lng: 77.0266, km: 18 },
  "Delhi": { lat: 28.6139, lng: 77.2090, km: 25 }
};

function officialKm(lat1, lng1, lat2, lng2) {
  const R = 6371, rad = x => x * Math.PI / 180;
  const a = Math.sin(rad(lat2 - lat1) / 2) ** 2 +
    Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(rad(lng2 - lng1) / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

function officialDistrictsNear(lat, lng) {
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return [];
  return Object.keys(OFFICIAL_DISTRICT_CENTRES).filter(d => {
    const c = OFFICIAL_DISTRICT_CENTRES[d];
    return officialKm(lat, lng, c.lat, c.lng) <= c.km;
  });
}

const OFFICIAL_STOPWORDS = new Set(["hospital", "hospitals", "the", "and", "of", "centre", "center", "pvt", "ltd",
  "private", "limited", "llp", "unit", "a", "an", "lucknow", "kanpur", "noida", "ghaziabad", "varanasi", "nagar",
  "uttar", "pradesh", "up", "nursing", "home", "clinic", "multispeciality", "multispecialty", "speciality",
  "specialty", "super", "medical", "research", "institute", "dr", "shri", "sri", "smt"]);

/* Words so common in hospital names that sharing them proves nothing ("Mother And Child Care Hospital"). */
const OFFICIAL_GENERIC = new Set(["care", "child", "children", "mother", "women", "woman", "general", "city", "new",
  "life", "heart", "eye", "maternity", "trauma", "health", "healthcare", "community", "primary", "district",
  "combined", "civil", "government", "govt", "mahila", "female", "male", "memorial", "charitable", "seva", "sewa",
  "global", "modern", "royal", "star", "sai", "ortho", "orthopaedic", "orthopedic", "cancer", "kidney", "dental",
  "diagnostic", "diagnostics", "pathology", "polyclinic", "urban", "rural", "associated", "teaching", "college"]);

function officialTokens(name) {
  return String(name || "").toLowerCase().replace(/&/g, " and ").replace(/post[\s-]+graduate/g, "postgraduate")
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/).filter(t => t.length > 1 && !OFFICIAL_STOPWORDS.has(t));
}

function officialPhone(p) {
  const d = String(p || "").replace(/\D/g, "");
  return d.length >= 10 ? d.slice(-10) : "";
}

function officialSimilarity(a, b) {
  const A = new Set(a), B = new Set(b);
  if (!A.size || !B.size) return { sim: 0, common: 0 };
  let common = 0;
  let distinct = 0;
  A.forEach(t => { if (B.has(t)) { common++; if (!OFFICIAL_GENERIC.has(t)) distinct++; } });
  return { sim: common / Math.max(A.size, B.size), common, distinct };
}

function officialDistrictsFor(address) {
  const text = String(address || "");
  return Object.keys(OFFICIAL_DISTRICT_ALIASES).filter(d => OFFICIAL_DISTRICT_ALIASES[d].test(text));
}

/** Loads the official list once. Resolves to null (and the app carries on) if the file is missing. */
async function loadOfficialList() {
  if (PMJAY_OFFICIAL) return PMJAY_OFFICIAL;
  try {
    const res = await fetch("data/pmjay-official.json");
    if (!res.ok) throw new Error("HTTP " + res.status);
    const data = await res.json();
    const byRegion = {};
    (data.hospitals || []).forEach(h => {
      h._tok = officialTokens(h.n);
      h.rg = officialRegionOf(h.d);
      (byRegion[h.rg] = byRegion[h.rg] || []).push(h);
    });
    PMJAY_OFFICIAL = { meta: data.meta || {}, hospitals: data.hospitals || [], byRegion };
  } catch (e) {
    PMJAY_OFFICIAL = null;
  }
  return PMJAY_OFFICIAL;
}

function officialAsOfLabel() {
  const d = PMJAY_OFFICIAL && PMJAY_OFFICIAL.meta && PMJAY_OFFICIAL.meta.asOf;
  if (!d) return "";
  const dt = new Date(d + "T00:00:00");
  return isNaN(dt) ? d : dt.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

/** Regions we have data for: [{region, label, count}] (count = PM-JAY hospitals), A-Z. */
function officialRegions() {
  if (!PMJAY_OFFICIAL) return [];
  return Object.keys(PMJAY_OFFICIAL.byRegion).map(r => ({
    region: r, label: OFFICIAL_REGION_LABELS[r] || r,
    count: PMJAY_OFFICIAL.byRegion[r].filter(h => h.pm).length
  })).sort((a, b) => a.label.localeCompare(b.label));
}

/** Which region is this person in? Looks at the city/address they typed, then at their coordinates. */
function officialRegionForProfile(profile, origin) {
  const text = [profile && profile.city, profile && profile.address, profile && profile.locationLabel].filter(Boolean).join(" ");
  const byText = officialDistrictsFor(text);
  if (byText.length) return byText[0];
  const c = origin || (profile && profile.coords);
  const near = c ? officialDistrictsNear(Number(c.lat), Number(c.lng)) : [];
  return near.length ? near[0] : null;
}

/** PM-JAY hospitals of a region, optionally filtered by a search text (name, phone, district, address), A-Z. */
function officialDirectory(region, query) {
  if (!PMJAY_OFFICIAL) return [];
  const q = String(query || "").toLowerCase().trim();
  return (PMJAY_OFFICIAL.byRegion[region] || []).filter(h => h.pm && (!q ||
    h.n.toLowerCase().includes(q) || h.d.toLowerCase().includes(q) || (h.ph && h.ph.includes(q)) ||
    (h.a || "").toLowerCase().includes(q))).sort((a, b) => a.n.localeCompare(b.n));
}

/** @param {{name:string,address?:string,phone?:string,lat?:number,lng?:number}} place
 *  @returns {null | {conf:"high"|"possible"|"notPmjay", rec:object, how:string}} */
function matchOfficial(place) {
  if (!PMJAY_OFFICIAL) return null;
  // The address wins if it names a district we have; otherwise use where the place is.
  let districts = officialDistrictsFor(place.address);
  if (!districts.length) districts = officialDistrictsNear(place.lat, place.lng);
  if (!districts.length) return null;

  const tok = officialTokens(place.name);
  const phone = officialPhone(place.phone);
  const pin = (String(place.address || "").match(/\b\d{6}\b/) || [])[0] || "";
  const hasLatin = /[a-z]/i.test(String(place.name || ""));

  const cands = [];
  districts.forEach(d => (PMJAY_OFFICIAL.byRegion[d] || []).forEach(rec => {
    const s = officialSimilarity(tok, rec._tok);
    const phoneHit = !!phone && rec.ph === phone;
    cands.push({ rec, sim: s.sim, common: s.common, distinct: s.distinct, phoneHit, pinHit: !!pin && rec.pin === pin });
  }));

  // 1) Phone number + a similar name (or a non-Latin name where only the phone can be compared).
  const byPhone = cands.filter(c => c.phoneHit && (c.sim >= 0.34 || !hasLatin));
  // 2) Name only: 2+ shared words (at least one of them not generic) and most of the words agree;
  //    or an identical name plus the same pincode.
  const byName = cands.filter(c => c.distinct >= 1 && c.sim >= 0.67 && (c.common >= 2 || (c.sim > 0.99 && c.pinHit)));
  // 3) Weak (PM-JAY records only): the same single distinctive word, or most words agree.
  const weak = cands.filter(c => c.rec.pm && c.distinct >= 1 && c.sim >= 0.67);

  const rank = (a, b) => (b.phoneHit - a.phoneHit) || (b.pinHit - a.pinHit) || (b.sim - a.sim) || (b.common - a.common)
    || (b.rec.pm - a.rec.pm);
  const pick = (list) => list.slice().sort(rank);

  if (byPhone.length) {
    const best = pick(byPhone)[0];
    // Two different hospitals sharing one phone number and equally similar names -> don't guess.
    // (The same hospital registered twice, e.g. a PM-JAY record plus a CGHS record, has identical name words.)
    const key = c => c.rec._tok.slice().sort().join(" ");
    const tie = byPhone.filter(c => c.rec.id !== best.rec.id && c.sim === best.sim && key(c) !== key(best)).length;
    if (!tie) return finish(best, "high", "phone + name");
  }
  if (byName.length) {
    const sorted = pick(byName);
    const best = sorted[0];
    // The portal often lists one hospital twice (a PM-JAY record plus a CGHS record, or a duplicate with the
    // same phone). Those are the same hospital, not rivals.
    const rivals = sorted.filter(c => c.rec.id !== best.rec.id && c.sim >= best.sim - 0.001 && c.pinHit === best.pinHit
      && !(best.rec.pm && !c.rec.pm) && !(c.rec.ph && c.rec.ph === best.rec.ph));
    if (!rivals.length) return finish(best, "high", best.pinHit ? "name + pincode" : "name");
    // Several equally good names: only worth mentioning if one of them really is a PM-JAY hospital.
    const pmBest = sorted.find(c => c.rec.pm);
    return pmBest ? finish(pmBest, "possible", "several similar names") : null;
  }
  if (weak.length) return finish(pick(weak)[0], "possible", "partial name");
  return null;

  function finish(c, conf, how) {
    // A CGHS/CAPF/state-only record is never "verified" for PM-JAY; it is reported only when we are sure
    // it is the same hospital.
    if (!c.rec.pm) return conf === "high" ? { conf: "notPmjay", rec: c.rec, how } : null;
    return { conf, rec: c.rec, how };
  }
}

/** Small HTML note for a hospital card, or "" when there's nothing to say. `esc` = the page's escapeHtml. */
function officialMatchHtml(h, esc) {
  const m = h && h.officialMatch;
  if (!m) return "";
  const asOf = officialAsOfLabel();
  const rec = m.rec;
  if (m.conf === "high") {
    return `<div class="official-note official-ok">PM-JAY snapshot · ${esc(rec.id)} · ${esc(rec.n)}${asOf ? " (" + esc(asOf) + ")" : ""} · status can change — confirm on <a href="tel:14555">14555</a></div>`;
  }
  if (m.conf === "possible") {
    return `<div class="official-note official-maybe">Possible match on the official list: <strong>${esc(rec.n)}</strong>${rec.a ? " (" + esc(rec.a) + ")" : ""} — not confirmed. Check with the hospital or <a href="tel:14555">14555</a>.</div>`;
  }
  if (m.conf === "notPmjay") {
    return `<div class="official-note official-warn"><strong>Not Ayushman Card:</strong> listed as <em>${esc(rec.e)}</em> only — your Ayushman card may not work here. Confirm before you go.</div>`;
  }
  return "";
}
