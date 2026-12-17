/* Location helpers: city centres, text -> coordinates (Nominatim), coordinates -> area name,
   and the device's GPS position. Used by index.html (intake) and dashboard.html. */

const GEOCODE_TIMEOUT_MS = 6000;

/* A city name typed on its own is measured from one fixed, central reference point of that city.
   To use a different starting point (for example a railway station), edit lat/lng here. */
const CITY_CENTRES = [
  { name: "Lucknow",       aliases: ["lucknow", "lko"],                     lat: 26.8467, lng: 80.9462 },
  { name: "Kanpur",        aliases: ["kanpur", "cawnpore"],                 lat: 26.4499, lng: 80.3319 },
  { name: "Delhi",         aliases: ["delhi", "new delhi"],                 lat: 28.6315, lng: 77.2167 },
  { name: "Noida",         aliases: ["noida"],                              lat: 28.5708, lng: 77.3261 },
  { name: "Greater Noida", aliases: ["greater noida"],                      lat: 28.4744, lng: 77.5030 },
  { name: "Ghaziabad",     aliases: ["ghaziabad"],                          lat: 28.6692, lng: 77.4538 },
  { name: "Gurugram",      aliases: ["gurugram", "gurgaon"],                lat: 28.4595, lng: 77.0266 },
  { name: "Varanasi",      aliases: ["varanasi", "banaras", "benaras", "kashi"], lat: 25.3176, lng: 82.9739 },
  { name: "Prayagraj",     aliases: ["prayagraj", "allahabad"],             lat: 25.4358, lng: 81.8463 }
];

function normPlace(text) {
  return String(text || "").toLowerCase().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
}

/** True distance in km between two lat/lng points (haversine). */
function geoDistanceKm(lat1, lng1, lat2, lng2) {
  const r = d => (d * Math.PI) / 180, R = 6371;
  const a = Math.sin(r(lat2 - lat1) / 2) ** 2 + Math.cos(r(lat1)) * Math.cos(r(lat2)) * Math.sin(r(lng2 - lng1) / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/** If the text is ONLY a known city (optionally with "UP" / "India"), return that city's centre; else null. */
function matchCityOnly(text) {
  const n = normPlace(text).replace(/\b(uttar pradesh|india|up|city|district|ncr)\b/g, " ").replace(/\s+/g, " ").trim();
  return CITY_CENTRES.find(c => c.aliases.includes(n)) || null;
}

/** If the text mentions a known city anywhere (longest alias first), return it; else null. */
function findKnownCity(text) {
  const n = " " + normPlace(text) + " ";
  const all = [];
  CITY_CENTRES.forEach(c => c.aliases.forEach(a => all.push([a, c])));
  all.sort((x, y) => y[0].length - x[0].length);
  const hit = all.find(([a]) => n.includes(" " + a + " "));
  return hit ? hit[1] : null;
}

function canonicalCity(name) {
  if (!name) return null;
  const known = findKnownCity(name);
  return known ? known.name : name;
}

function cityFromAddress(a) {
  if (!a) return null;
  return canonicalCity(a.city || a.town || a.municipality || a.village || a.state_district || a.county || null);
}

async function nominatim(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), GEOCODE_TIMEOUT_MS);
  try {
    const res = await fetch(url, { signal: controller.signal, headers: { "Accept": "application/json" } });
    return res.ok ? await res.json() : null;
  } catch (err) {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/** Typed text -> {lat, lng, displayName, city}, or null if not found / lookup failed. */
async function geocodeLocation(queryText) {
  const url = "https://nominatim.openstreetmap.org/search?format=json&limit=1&addressdetails=1&countrycodes=in&q=" + encodeURIComponent(queryText);
  const data = await nominatim(url);
  if (!Array.isArray(data) || !data.length) return null;
  const lat = parseFloat(data[0].lat), lng = parseFloat(data[0].lon);
  if (Number.isNaN(lat) || Number.isNaN(lng)) return null;
  return { lat, lng, displayName: data[0].display_name, city: cityFromAddress(data[0].address) };
}

/** Coordinates -> {label, city} such as {label: "Gomti Nagar, Lucknow", city: "Lucknow"}, or null. */
async function reverseGeocode(lat, lng) {
  const url = "https://nominatim.openstreetmap.org/reverse?format=jsonv2&addressdetails=1&zoom=16&lat=" + lat + "&lon=" + lng;
  const data = await nominatim(url);
  if (!data || data.error) return null;
  const a = data.address || {};
  const city = cityFromAddress(a);
  const area = a.suburb || a.neighbourhood || a.quarter || a.road || a.village || null;
  const label = [area, city].filter((v, i, arr) => v && arr.indexOf(v) === i).join(", ") || data.display_name || null;
  return label ? { label, city } : null;
}

/** The device's real GPS position: {lat, lng, accuracyM}. Rejects with the browser's error. */
function getDevicePosition() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) { reject({ code: 0 }); return; }
    navigator.geolocation.getCurrentPosition(
      pos => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude, accuracyM: pos.coords.accuracy }),
      err => reject(err),
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 }
    );
  });
}

function geoReason(err) {
  if (err && err.code === 1) return "permission denied";
  if (err && err.code === 3) return "timed out";
  return "position unavailable";
}


/* ---------------- Strict place validation ----------------
   Rejects things like "hi", "hello", "dlklkfs" before any map lookup, and only accepts a map result if
   it actually matches what was typed (Nominatim happily returns *something* for almost any text). */
const NOT_A_PLACE = new Set(["hi", "hii", "hello", "hey", "helo", "test", "testing", "abc", "abcd", "asdf", "qwerty", "xyz", "none", "na", "nil", "nothing", "ok", "okay", "yes", "no", "location", "place", "here", "my location", "area", "city", "address", "unknown", "demo", "sample", "aaa", "bbb", "xxx"]);
const PLACE_FILLER = new Set(["near", "nagar", "road", "street", "sector", "colony", "area", "city", "district", "india", "uttar", "pradesh", "the", "and", "opposite", "behind", "block", "ward", "village", "post", "market", "chowk", "marg", "lane", "phase", "plot", "house", "ho"]);

function editDistance(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++)
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}

/** Offline sanity check. Returns an error message string, or null if the text could be a real place. */
function placeTextProblem(text) {
  const raw = String(text || "").trim();
  const n = normPlace(raw);
  const msg = "Please enter a valid location, for example \"Gomti Nagar, Lucknow\" or just a city like \"Noida\".";
  if (/^\d{6}$/.test(n)) return null;                                   // an Indian PIN code
  const letters = n.replace(/[^a-z]/g, "");
  if (letters.length < 3) return msg;
  if (NOT_A_PLACE.has(n)) return msg;
  const words = n.split(" ").filter(w => /[a-z]/.test(w));
  if (words.every(w => NOT_A_PLACE.has(w))) return msg;
  // a word of 4+ letters with no vowel (dlklkfs, xzqpw) or the same letter repeated (aaaaaa) is not a place name
  const junk = words.filter(w => (w.length >= 4 && !/[aeiouy]/.test(w)) || /^(.)\1{3,}$/.test(w) || /[^aeiouy\s]{6,}/.test(w));
  if (junk.length) return "\"" + junk[0] + "\" doesn't look like a real place name. Please enter the right location.";
  return null;
}

/** "Luckno" -> known city "Lucknow" (edit distance <= 2), else null. */
function suggestCity(text) {
  const words = normPlace(text).split(" ").filter(w => w.length >= 4);
  for (const w of words) for (const c of CITY_CENTRES) for (const a of c.aliases)
    if (a.length >= 4 && a !== w && editDistance(a, w) <= 2) return c.name;
  return null;
}

/** Does a map result actually correspond to what was typed? (at least one significant typed word must appear in it) */
function resultMatchesQuery(queryText, hit) {
  const hay = normPlace([hit.display_name, hit.name].join(" ")).split(" ");
  const sig = normPlace(queryText).split(" ").filter(w => w.length >= 3 && /[a-z]/.test(w) && !PLACE_FILLER.has(w));
  if (!sig.length) return true;                                           // only filler words (e.g. "Noida city") - city logic handles it
  return sig.some(w => hay.some(h => h === w || (w.length >= 5 && h.length >= 5 && editDistance(w, h) <= 1)));
}

/**
 * Checked lookup. Resolves to
 *   {ok:true, lat, lng, displayName, city}                      real place found
 *   {ok:false, reason:"notfound"}                               the map has no such place
 *   {ok:false, reason:"network"}                                the lookup itself failed (offline / blocked)
 */
/** Simpler versions of a long typed address, tried in order when the full text finds nothing.
 *  approx=true means the specific place was dropped and only the area/city part was found. */
function geocodeQueryVariants(text) {
  const clean = x => String(x).replace(/&/g, " and ").replace(/\s+/g, " ").trim();
  const parts = String(text || "").split(",").map(x => x.trim()).filter(Boolean);
  const out = [];
  const add = (q, approx) => { q = clean(q); if (q && !out.some(o => o.q.toLowerCase() === q.toLowerCase())) out.push({ q, approx }); };
  add(text, false);                                           // exactly as typed
  if (/&/.test(text)) add(text, false);                      // same, with "&" written as "and"
  if (parts.length > 2) add(parts.slice(0, 2).join(", "), false);   // "KCC Institute ..., Greater Noida"
  if (parts.length > 1) add(parts[0] + " " + (findKnownCity(text) ? findKnownCity(text).name : parts[1]), false);
  for (let i = 1; i < parts.length; i++) {                   // last resort: just the area / city part
    const rest = parts.slice(i).join(", ");
    if (findKnownCity(rest)) add(rest, true);
  }
  return out;
}

/** 0..1: how well a map result matches the typed text. Words found in the place's own NAME count fully,
 *  words found only elsewhere in its address (city, state...) count 0.6. */
function placeMatchScore(queryText, hit) {
  const sig = normPlace(queryText).split(" ").filter(w => w.length >= 3 && /[a-z]/.test(w) && !PLACE_FILLER.has(w));
  if (!sig.length) return 1;
  const nameWords = normPlace(hit.name || "").split(" ");
  const allWords = normPlace([hit.display_name, hit.name].join(" ")).split(" ");
  const has = (arr, w) => arr.some(h => h === w || (w.length >= 5 && h.length >= 5 && editDistance(w, h) <= 1));
  let got = 0;
  sig.forEach(w => { if (has(nameWords, w)) got += 1; else if (has(allWords, w)) got += 0.6; });
  return got / sig.length;
}

/* ---------- Place search providers (best first) ----------
   Nominatim alone is weak at institute / hospital / landmark names, so a typed place is searched with:
   1. Google Places text search - only if a Google key is set in server configuration (best coverage of named places)
   2. Photon (OpenStreetMap data, fuzzy matching, free, allows browser requests)
   3. Nominatim (OpenStreetMap's own search)
   All return the same shape: {name, display_name, lat, lon, address:{city}}.  null = the request itself failed. */

async function googleSearchPlaces(q, bias) {
  if (typeof GOOGLE_MAPS_API_KEY !== "string" || GOOGLE_MAPS_API_KEY.length < 20 || /PASTE_YOUR/i.test(GOOGLE_MAPS_API_KEY)) return undefined;   // not configured
  const controller = new AbortController(), timer = setTimeout(() => controller.abort(), GEOCODE_TIMEOUT_MS);
  try {
    const body = { textQuery: q, regionCode: "IN", pageSize: 8 };
    if (bias) body.locationBias = { circle: { center: { latitude: bias.lat, longitude: bias.lng }, radius: 40000 } };
    const res = await fetch("https://places.googleapis.com/v1/places:searchText", {
      method: "POST", signal: controller.signal,
      headers: { "Content-Type": "application/json", "X-Goog-Api-Key": GOOGLE_MAPS_API_KEY, "X-Goog-FieldMask": "places.displayName,places.formattedAddress,places.location" },
      body: JSON.stringify(body)
    });
    if (!res.ok) return null;
    const data = await res.json();
    return (data.places || []).filter(p => p.location).map(p => ({
      name: (p.displayName && p.displayName.text) || "", display_name: [(p.displayName && p.displayName.text) || "", p.formattedAddress || ""].filter(Boolean).join(", "),
      lat: String(p.location.latitude), lon: String(p.location.longitude), address: {}
    }));
  } catch (e) { return null; } finally { clearTimeout(timer); }
}

async function photonSearchPlaces(q, bias) {
  const url = "https://photon.komoot.io/api/?limit=10&lang=en&q=" + encodeURIComponent(q + ", India") + (bias ? "&lat=" + bias.lat + "&lon=" + bias.lng : "");
  const data = await nominatim(url);                                   // plain JSON fetch with a timeout
  if (!data || !Array.isArray(data.features)) return null;
  return data.features
    .filter(f => f.geometry && Array.isArray(f.geometry.coordinates) && f.properties && (!f.properties.countrycode || f.properties.countrycode === "IN"))
    .map(f => {
      const pr = f.properties;
      return {
        name: pr.name || "", ptype: pr.type || "", lat: String(f.geometry.coordinates[1]), lon: String(f.geometry.coordinates[0]),
        display_name: [pr.name, pr.street, pr.district, pr.city || pr.county, pr.state, "India"].filter(Boolean).join(", "),
        address: { city: pr.city || pr.county || pr.district }
      };
    });
}

let lastNominatimAt = 0;
async function nominatimSearchPlaces(q) {
  const wait = 1100 - (Date.now() - lastNominatimAt);
  if (wait > 0) await new Promise(r => setTimeout(r, wait));            // Nominatim asks for at most ~1 request per second
  lastNominatimAt = Date.now();
  const data = await nominatim("https://nominatim.openstreetmap.org/search?format=json&limit=8&addressdetails=1&countrycodes=in&q=" + encodeURIComponent(q + ", India"));
  return Array.isArray(data) ? data : null;
}

/** First provider that returns something. null only if every provider that was tried failed to answer at all. */
async function searchPlacesAnywhere(q, bias) {
  let answered = false;
  for (const fn of [googleSearchPlaces, photonSearchPlaces, nominatimSearchPlaces]) {
    const list = await fn(q, bias);
    if (list === undefined) continue;          // provider not configured
    if (list === null) continue;               // provider failed - try the next
    answered = true;
    if (list.length) return list;
  }
  return answered ? [] : null;
}

async function geocodeLocationChecked(queryText) {
  const variants = geocodeQueryVariants(queryText);
  const known = findKnownCity(queryText);          // the city the person named, if any
  const bias = known ? { lat: known.lat, lng: known.lng } : null;
  for (let i = 0; i < variants.length; i++) {
    // Last resort (exact place not found anywhere): use the city's fixed centre. A search for just a city name
    // tends to land on some landmark that has the city in its name, which would put the pin at the wrong spot.
    if (variants[i].approx) {
      const c = findKnownCity(variants[i].q);
      if (c) return { ok: true, approx: true, score: 0, lat: c.lat, lng: c.lng, displayName: c.name + " (approximate area)", city: c.name };
      continue;
    }
    const data = await searchPlacesAnywhere(variants[i].q, bias);
    if (data === null) return { ok: false, reason: "network" };
    const need = 0.6;
    let best = null, bestScore = 0;
    data.forEach(h => {
      const lat = parseFloat(h.lat), lng = parseFloat(h.lon);
      if (Number.isNaN(lat) || Number.isNaN(lng) || !(lat > 6 && lat < 37.5 && lng > 68 && lng < 98)) return;
      // A result far from the city the person named is a different place with a similar name.
      if (known && geoDistanceKm(lat, lng, known.lat, known.lng) > 60) return;
      const sc = placeMatchScore(variants[i].q, h);
      if (sc > bestScore + 1e-9) { best = h; bestScore = sc; }          // ties keep the provider's own top result
    });
    if (best && bestScore >= need) return { ok: true, approx: false, score: bestScore, source: best.source, lat: parseFloat(best.lat), lng: parseFloat(best.lon), displayName: best.display_name, city: cityFromAddress(best.address) };
  }
  return { ok: false, reason: "notfound" };
}


/* ---------------- Search-and-select: place suggestions ----------------
   The intake form no longer geocodes whatever was typed (that picked the first hit, often an area's centre or the
   city centre, 4-5 km from the real spot). The person SEARCHES, sees a list of real places and PICKS one; the exact
   coordinates of the picked place are what is saved.
   - as-you-type suggestions use Google (if a key is set) or Photon only: Nominatim's usage policy forbids search-as-you-type.
   - an explicit search (Search button / Enter) may also use Nominatim and merges providers when the first has few results. */

const SUGGEST_MIN_LETTERS = 3;
const SUGGEST_MAX = 8;

/** "exact" = a specific place/street/building, "area" = the centre of a neighbourhood, "city" = a whole city/district. */
function placePrecision(h) {
  const prov = h._prov;
  if (prov === "google") return "exact";
  if (prov === "photon") {
    const t = String(h.ptype || "").toLowerCase();
    if (["city", "county", "state", "country"].includes(t)) return "city";
    if (["district", "locality"].includes(t)) return "area";
    return "exact";                                  // house, street, other (a named place)
  }
  const at = String(h.addresstype || h.type || "").toLowerCase();
  const cls = String(h.class || h.category || "").toLowerCase();
  const EXACT = ["house", "building", "road", "street", "amenity", "shop", "tourism", "office", "hospital", "clinic", "railway", "leisure", "healthcare", "man_made", "historic", "craft", "highway", "residential"];
  if (["city", "town", "municipality", "county", "state_district", "state", "district", "region", "country", "province"].includes(at)) return "city";
  if (["suburb", "neighbourhood", "neighborhood", "quarter", "village", "hamlet", "locality", "city_district", "borough", "postcode", "isolated_dwelling", "farm"].includes(at)) return "area";
  if ((cls === "place" || cls === "boundary") && !EXACT.includes(at)) return "area";
  return "exact";
}

function uniqueJoin(parts) {
  const out = [];
  parts.forEach(p => { p = String(p || "").trim(); if (p && !out.some(o => o.toLowerCase() === p.toLowerCase())) out.push(p); });
  return out.join(", ");
}

/** One provider result -> a suggestion the form can show and later save, or null if it can't be used. */
function toSuggestion(h) {
  const lat = parseFloat(h.lat), lng = parseFloat(h.lon);
  if (Number.isNaN(lat) || Number.isNaN(lng) || !(lat > 6 && lat < 37.5 && lng > 68 && lng < 98)) return null;   // India only
  const rawFull = String(h.display_name || h.name || "").replace(/,\s*India\s*$/i, "").trim();
  const parts = rawFull.split(",").map(x => x.trim()).filter((x, i, a) => x && a.findIndex(y => y.toLowerCase() === x.toLowerCase()) === i);   // "Lucknow, Lucknow, UP" -> "Lucknow, UP"
  const full = parts.join(", ");
  const name = String(h.name || "").trim() || parts[0] || "";
  if (!name) return null;
  let city = cityFromAddress(h.address);
  if (!city) { const k = findKnownCity(full); city = k ? k.name : null; }
  const rest = parts[0] && parts[0].toLowerCase() === name.toLowerCase() ? parts.slice(1) : parts;
  return {
    lat, lng, name, full: full || name, city,
    label: uniqueJoin([name, city || rest[0]]),                    // what goes into the box once picked
    sub: rest.join(", ").slice(0, 90),                             // second line in the list
    precision: placePrecision(h), source: h._prov || "map"
  };
}

const suggestCache = new Map();

/**
 * @param {string} q       what the person typed
 * @param {{explicit?:boolean, bias?:{lat,lng}}} opts  explicit = they pressed Search/Enter (Nominatim allowed)
 * @returns {Promise<{ok:true, items:Array}|{ok:false, reason:"network"|"short"|"junk", message?:string}>}
 */
async function searchPlaceSuggestions(q, opts) {
  opts = opts || {};
  const query = String(q || "").trim();
  if ((query.match(/[A-Za-z\u0900-\u097F]/g) || []).length < SUGGEST_MIN_LETTERS && !/^\d{6}$/.test(query)) return { ok: false, reason: "short" };
  const problem = placeTextProblem(query);
  if (problem) return { ok: false, reason: "junk", message: problem };

  const known = findKnownCity(query);
  const bias = opts.bias || (known ? { lat: known.lat, lng: known.lng } : null);
  const key = (opts.explicit ? "E|" : "A|") + normPlace(query) + "|" + (bias ? bias.lat.toFixed(1) + "," + bias.lng.toFixed(1) : "");
  if (suggestCache.has(key)) return suggestCache.get(key);

  const providers = [["google", googleSearchPlaces], ["photon", photonSearchPlaces]];
  if (opts.explicit) providers.push(["nominatim", nominatimSearchPlaces]);

  let answered = false, merged = [];
  for (const [tag, fn] of providers) {
    const list = await fn(query, bias);
    if (list === undefined || list === null) continue;           // not configured / failed: try the next one
    answered = true;
    list.forEach(h => { h._prov = tag; });
    merged = merged.concat(list);
    if (!opts.explicit && merged.length) break;                  // as-you-type: the first provider that answers is enough
    if (opts.explicit && merged.length >= 5) break;              // explicit: merge until there is a decent choice
  }
  if (!answered) return { ok: false, reason: "network" };         // not cached: try again next time

  const seen = new Set(), items = [];
  merged.forEach(h => {
    const it = toSuggestion(h);
    if (!it) return;
    const k = it.name.toLowerCase() + "|" + it.lat.toFixed(3) + "|" + it.lng.toFixed(3);
    if (seen.has(k)) return;
    seen.add(k); items.push(it);
  });
  if (known) {                                                   // places near the city that was named come first
    const near = it => geoDistanceKm(it.lat, it.lng, known.lat, known.lng) <= 60 ? 0 : 1;
    items.sort((a, b) => near(a) - near(b));
  }
  const result = { ok: true, items: items.slice(0, SUGGEST_MAX) };
  suggestCache.set(key, result);
  return result;
}
