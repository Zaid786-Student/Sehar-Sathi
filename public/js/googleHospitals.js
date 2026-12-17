/* Live hospital lookup from Google Maps (Places API "New", REST).

   What it does
   - Finds real hospitals around the beneficiary's origin (GPS / geocoded address / city centre).
   - Runs up to 2 searches: (1) nearest hospitals, (2) hospitals matching the needed specialty
     (e.g. "Cardiology hospital"), merges them by Google place id.
   - Cross-checks every result against the curated data/hospitals.json. A Google result that
     matches a curated entry (same place, similar name) is marked pmjayStatus = "verified" and
     inherits the curated specialties / Ayushman Card desk. Everything else is "unverified".
   - Caches results in localStorage for 6 hours so refreshes don't cost API calls.

   What Google CANNOT tell us
   - Google Maps has no Ayushman Card empanelment data and no reliable department list. So live results
     are shown as "Hospital near you — confirm Ayushman Card empanelment", never as "Empanelled", unless
     they match the curated list. The UI makes this explicit.

   Setup: put your key in server configuration (GOOGLE_MAPS_API_KEY) and restrict it in Google Cloud
   (HTTP referrers + "Places API (New)" only). See README. */

const PLACES_BASE = "https://places.googleapis.com/v1/places";
const PLACES_CACHE_KEY = "pmjay_places_cache_v4";
const PLACES_CACHE_TTL_MS = 6 * 60 * 60 * 1000;
const PLACES_TIMEOUT_MS = 8000;
const PLACES_MIN_GOOD_RESULTS = 5;       // if fewer than this in the first radius, widen once
const PLACES_RADII_M = [10000, 30000];   // 10 km, then 30 km

/* Fields we ask for. Basic fields (id, name, address, location) are the cheapest tier;
   rating / phone / opening hours are billed at a higher tier — delete them from here
   if you want the lowest possible cost. */
const PLACES_FIELD_MASK = [
  "places.id", "places.displayName", "places.formattedAddress", "places.location",
  "places.googleMapsUri", "places.businessStatus", "places.types",
  "places.nationalPhoneNumber", "places.rating", "places.userRatingCount",
  "places.regularOpeningHours.openNow", "places.photos"
].join(",");

function googleKeyConfigured() {
  return typeof GOOGLE_MAPS_API_KEY === "string" &&
    GOOGLE_MAPS_API_KEY.length > 20 &&
    !/PASTE_YOUR/i.test(GOOGLE_MAPS_API_KEY);
}

async function placesPost(endpoint, body) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), PLACES_TIMEOUT_MS);
  try {
    const res = await fetch(PLACES_BASE + endpoint, {
      method: "POST",
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        "X-Goog-Api-Key": GOOGLE_MAPS_API_KEY,
        "X-Goog-FieldMask": PLACES_FIELD_MASK
      },
      body: JSON.stringify(body)
    });
    if (!res.ok) {
      let msg = "";
      try { msg = (await res.json()).error.message; } catch (e) {}
      throw new Error("Places API " + res.status + (msg ? ": " + msg : ""));
    }
    return (await res.json()).places || [];
  } finally {
    clearTimeout(timer);
  }
}

function circle(origin, radiusM) {
  return { circle: { center: { latitude: origin.lat, longitude: origin.lng }, radius: radiusM } };
}

/** Nearest hospitals (Google returns max 20 per call). */
function searchNearbyHospitals(origin, radiusM) {
  return placesPost(":searchNearby", {
    includedTypes: ["hospital"],
    maxResultCount: 20,
    rankPreference: "DISTANCE",
    languageCode: "en",
    regionCode: "IN",
    locationRestriction: circle(origin, radiusM)
  });
}

/** Specialty-aware search, e.g. "Cardiology hospital". Biased (not restricted) to the area. */
function searchSpecialtyHospitals(origin, radiusM, specialty) {
  const q = specialty && specialty !== "General Medicine"
    ? specialty.replace("&", "and") + " hospital"
    : "government hospital";
  return placesPost(":searchText", {
    textQuery: q,
    includedType: "hospital",
    strictTypeFiltering: true,
    pageSize: 20,
    languageCode: "en",
    regionCode: "IN",
    locationBias: circle(origin, radiusM)
  });
}

/* ---------- matching Google results to the curated PM-JAY list ---------- */

const NAME_STOPWORDS = new Set(["hospital", "hospitals", "the", "and", "of", "centre", "center",
  "institute", "medical", "sciences", "research", "super", "speciality", "specialty", "multispeciality",
  "multispecialty", "clinic", "nursing", "home", "pvt", "ltd", "private", "limited"]);

function nameTokens(name) {
  return String(name || "").toLowerCase().replace(/[^a-z0-9\s]/g, " ").split(/\s+/)
    .filter(t => t.length > 1 && !NAME_STOPWORDS.has(t));
}

function nameSimilarity(a, b) {
  const A = new Set(nameTokens(a)), B = new Set(nameTokens(b));
  if (!A.size || !B.size) return 0;
  let common = 0;
  A.forEach(t => { if (B.has(t)) common++; });
  return common / Math.min(A.size, B.size);
}

/** Find the curated hospital that this Google place is (within ~600 m and a similar name). */
function findCuratedMatch(place, curated) {
  let best = null, bestScore = 0;
  for (const c of curated) {
    const d = haversineKm(place.lat, place.lng, c.lat, c.lng);
    if (d > 0.6) continue;
    const s = nameSimilarity(place.name, c.name);
    if (s >= 0.5 && s > bestScore) { best = c; bestScore = s; }
  }
  return best;
}

/** Cheap name-based hint that a hospital probably offers a specialty. */
const SPECIALTY_NAME_HINTS = {
  "Cardiology": ["heart", "cardi"], "Orthopedics": ["ortho", "bone", "joint", "spine"],
  "Pediatrics": ["child", "children", "paed", "pedia", "baby"],
  "Gynecology & Obstetrics": ["maternity", "women", "mother", "gyna", "obst", "janana", "mahila"],
  "ENT": ["ent ", "ear "], "Ophthalmology": ["eye", "netra", "ophthal"],
  "Nephrology": ["kidney", "renal", "nephro", "dialysis"], "Urology": ["urolog"],
  "Oncology": ["cancer", "onco"], "Neurology": ["neuro", "brain"],
  "Dermatology": ["skin", "derma"], "Psychiatry": ["mental", "psych", "mind"],
  "Emergency & Trauma": ["trauma", "emergency", "accident"]
};

function nameSuggestsSpecialty(name, specialty) {
  const n = " " + String(name || "").toLowerCase() + " ";
  return (SPECIALTY_NAME_HINTS[specialty] || []).some(h => n.includes(h));
}

/* ---------- Google place -> the hospital object shape the rest of the app already uses ---------- */

function toHospital(place, specialty, fromSpecialtySearch, curated) {
  const lat = place.location && place.location.latitude, lng = place.location && place.location.longitude;
  const h = {
    id: "G-" + place.id,
    placeId: place._src === "osm" ? null : place.id,
    source: place._src === "osm" ? "osm" : "google",
    name: (place.displayName && place.displayName.text) || "Hospital",
    address: place.formattedAddress || "",
    city: null,
    lat, lng,
    type: "Hospital",
    pmjayEmpanelled: false,
    pmjayStatus: "unverified",
    specialties: [],
    phone: place.nationalPhoneNumber || "",
    pmjayDesk: null,
    rating: place.rating || null,
    ratingCount: place.userRatingCount || 0,
    openNow: place.regularOpeningHours ? place.regularOpeningHours.openNow : null,
    googleMapsUri: place.googleMapsUri || null,
    photoUrl: place.photoUrl || (place.photos && place.photos[0] && place.photos[0].name && typeof GOOGLE_MAPS_API_KEY !== "undefined"
      ? "https://places.googleapis.com/v1/" + place.photos[0].name + "/media?maxWidthPx=420&key=" + encodeURIComponent(GOOGLE_MAPS_API_KEY) : null),
    // Not authoritative — "Google ranked it for this specialty search" or the name says so.
    specialtyHint: !!(fromSpecialtySearch || nameSuggestsSpecialty(place.displayName && place.displayName.text, specialty))
  };

  const match = findCuratedMatch(h, curated);
  if (match) {
    // The curated record is the trusted source for empanelment, specialties and desk info.
    Object.assign(h, {
      id: match.id, source: place._src==="osm"?"curated+osm":"curated+google", officialMatch:match.officialMatch, pmjayEmpanelled:match.officialMatch?.conf==="high",
      specialties: match.specialties, type: match.type || h.type, pmjayDesk: match.pmjayDesk || null,
      city: match.city, phone: match.phone || h.phone, name: match.name
    });
  } else if (typeof matchOfficial === "function") {
    // Not on the curated list: check the official PM-JAY list (data/pmjay-official.json, see js/officialList.js).
    const om = matchOfficial({ name: h.name, address: h.address, phone: h.phone, lat: h.lat, lng: h.lng });
    if (om) {
      h.officialMatch = om;
      // Only a confident match earns the verified badge; "possible" and "not PM-JAY" are shown as notes.
      if (om.conf === "high") { h.pmjayEmpanelled = true; h.pmjayStatus = "verified"; h.verifiedBy = "official"; }
    }
  }
  return h;
}

/* ---------- OpenStreetMap (Overpass) — free, no key; used when Google is unavailable ---------- */

const OVERPASS_URLS = [
  "https://overpass-api.de/api/interpreter",
  "https://overpass.openstreetmap.fr/api/interpreter"
];
const OSM_RADII_M = [8000, 25000];
const OSM_MAX_PLACES = 120;

async function overpassQuery(query) {
  // Ask every mirror at once and take the first good answer: one overloaded or blocked server
  // (common: 429 / 504 / no CORS headers on errors) no longer decides the outcome.
  const controllers = [];
  const attempts = OVERPASS_URLS.map(async url => {
    const controller = new AbortController();
    controllers.push(controller);
    const timer = setTimeout(() => controller.abort(), 20000);
    try {
      const res = await fetch(url, {
        method: "POST", signal: controller.signal,
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: "data=" + encodeURIComponent(query)
      });
      if (!res.ok) throw new Error(new URL(url).hostname + " HTTP " + res.status);
      const data = await res.json();
      // Overloaded servers sometimes answer 200 with an empty result and a "remark" about a timeout.
      if (data.remark && /error|timed out|out of memory/i.test(data.remark) && !(data.elements || []).length) {
        throw new Error(new URL(url).hostname + ": " + data.remark);
      }
      return data.elements || [];
    } catch (e) {
      throw new Error(e && e.name === "AbortError" ? new URL(url).hostname + " timed out" : (e && e.message) || "network error");
    } finally { clearTimeout(timer); }
  });
  try {
    const elements = await Promise.any(attempts);
    controllers.forEach(c => { try { c.abort(); } catch (e) {} });
    return elements;
  } catch (agg) {
    const reasons = ((agg && agg.errors) || []).map(e => e && e.message).filter(Boolean);
    throw new Error(reasons.length ? reasons.join("; ") : "OpenStreetMap unreachable");
  }
}

/** OSM element -> the same shape as a Google place, so toHospital() handles both. */
function osmToPlace(el, specialty) {
  const t = el.tags || {};
  const name = t["name:en"] || t.name;
  const lat = el.lat !== undefined ? el.lat : el.center && el.center.lat;
  const lng = el.lon !== undefined ? el.lon : el.center && el.center.lon;
  if (!name || typeof lat !== "number" || typeof lng !== "number") return null;
  const addr = [t["addr:housenumber"], t["addr:street"], t["addr:suburb"], t["addr:city"] || t["addr:district"], t["addr:postcode"]]
    .filter(Boolean).join(", ");
  const spec = String(t["healthcare:speciality"] || "").toLowerCase();
  const govt = /government|public/i.test(t["operator:type"] || "") || /government|govt|civil|district|ESIC/i.test(name);
  return {
    id: "osm-" + el.type + "-" + el.id, _src: "osm",
    displayName: { text: name }, formattedAddress: addr || "Address not listed on OpenStreetMap",
    location: { latitude: lat, longitude: lng },
    nationalPhoneNumber: t.phone || t["contact:phone"] || "",
    businessStatus: t["disused:amenity"] || t["abandoned:amenity"] ? "CLOSED_PERMANENTLY" : "OPERATIONAL",
    photoUrl: window.PlaceImg ? PlaceImg.osmPhoto(t) : null,
    _govt: govt,
    _spec: !!(specialty && spec && spec.split(/[;,]/).some(x => specialty.toLowerCase().includes(x.trim().replace(/_/g, " ")) && x.trim()))
  };
}

async function searchOverpassHospitals(origin, specialty) {
  for (const r of OSM_RADII_M) {
    const around = `(around:${r},${origin.lat},${origin.lng})`;
    const q = `[out:json][timeout:20];(nwr["amenity"="hospital"]${around};nwr["healthcare"="hospital"]${around};);out center tags;`;
    const places = (await overpassQuery(q)).map(el => osmToPlace(el, specialty)).filter(Boolean);
    // OSM sometimes maps the same hospital as several objects: keep one per name within 300 m.
    const unique = [];
    places.forEach(p => {
      const dup = unique.some(u => haversineKm(u.location.latitude, u.location.longitude, p.location.latitude, p.location.longitude) < 0.3 &&
        nameSimilarity(u.displayName.text, p.displayName.text) >= 0.5);
      if (!dup) unique.push(p);
    });
    unique.sort((a, b) =>
      haversineKm(origin.lat, origin.lng, a.location.latitude, a.location.longitude) -
      haversineKm(origin.lat, origin.lng, b.location.latitude, b.location.longitude));
    if (unique.length >= PLACES_MIN_GOOD_RESULTS || r === OSM_RADII_M[OSM_RADII_M.length - 1]) return unique.slice(0, OSM_MAX_PLACES);
  }
  return [];
}

/* ---------- Nominatim fallback (OpenStreetMap's search API: allows browser requests, unlike busy Overpass mirrors) ---------- */

const NOMINATIM_SEARCH_URL = "https://nominatim.openstreetmap.org/search";

async function searchNominatimHospitals(origin) {
  const d = 0.13;   // about 14 km each way
  const viewbox = [origin.lng - d, origin.lat + d, origin.lng + d, origin.lat - d].join(",");
  const found = new Map();
  let lastErr = null;
  const terms = ["hospital", "nursing home"];
  for (let i = 0; i < terms.length; i++) {
    if (i) await new Promise(r => setTimeout(r, 1100));   // Nominatim asks for at most ~1 request per second
    const url = `${NOMINATIM_SEARCH_URL}?format=jsonv2&limit=50&bounded=1&viewbox=${viewbox}&extratags=1&namedetails=1&q=${encodeURIComponent(terms[i])}`;
    try {
      const res = await fetch(url, { headers: { Accept: "application/json" } });
      if (!res.ok) throw new Error("nominatim HTTP " + res.status);
      (await res.json()).forEach(r => {
        const nd = r.namedetails || {};
        const name = nd["name:en"] || nd.name || r.name || String(r.display_name || "").split(",")[0];
        const lat = parseFloat(r.lat), lng = parseFloat(r.lon);
        if (!name || !isFinite(lat) || !isFinite(lng)) return;
        const looksLikeHospital = ["hospital", "clinic", "nursing_home", "doctors"].includes(r.type) || /hospital|nursing|netralaya|maternity/i.test(name);
        if (!looksLikeHospital) return;
        const t = r.extratags || {};
        found.set(r.osm_type + r.osm_id, {
          id: "nom-" + r.osm_type + "-" + r.osm_id, _src: "osm",
          displayName: { text: name }, formattedAddress: r.display_name || "Address not listed on OpenStreetMap",
          location: { latitude: lat, longitude: lng },
          nationalPhoneNumber: t.phone || t["contact:phone"] || "",
          businessStatus: "OPERATIONAL",
          _govt: /government|govt|civil|district|ESIC/i.test(name), _spec: false
        });
      });
    } catch (e) { lastErr = e; }
  }
  if (!found.size && lastErr) throw lastErr;
  const places = Array.from(found.values());
  places.sort((a, b) =>
    haversineKm(origin.lat, origin.lng, a.location.latitude, a.location.longitude) -
    haversineKm(origin.lat, origin.lng, b.location.latitude, b.location.longitude));
  return places.slice(0, OSM_MAX_PLACES);
}

/** OpenStreetMap hospitals: Overpass first (richer), then Nominatim if Overpass is down or empty. */
async function searchOsmHospitals(origin, specialty) {
  let overpassErr = null, places = [];
  try { places = await searchOverpassHospitals(origin, specialty); } catch (e) { overpassErr = e; }
  if (places.length) return places;
  try {
    places = await searchNominatimHospitals(origin);
    if (places.length) return places;
  } catch (e2) {
    throw new Error((overpassErr ? "Overpass: " + overpassErr.message + " | " : "") + "Nominatim: " + (e2 && e2.message || "network error"));
  }
  if (overpassErr) throw new Error("Overpass: " + overpassErr.message + " | Nominatim: no hospitals found");
  return [];
}

/* ---------- cache ---------- */

function cacheKey(origin, specialty, provider) {
  return [provider, origin.lat.toFixed(2), origin.lng.toFixed(2), specialty].join("|");   // ~1 km cells
}

function readCache(key) {
  try {
    const all = JSON.parse(localStorage.getItem(PLACES_CACHE_KEY) || "{}");
    const hit = all[key];
    return hit && Date.now() - hit.t < PLACES_CACHE_TTL_MS ? hit.places : null;
  } catch (e) { return null; }
}

function writeCache(key, places) {
  try {
    const all = JSON.parse(localStorage.getItem(PLACES_CACHE_KEY) || "{}");
    const keys = Object.keys(all);
    if (keys.length > 8) delete all[keys.sort((a, b) => all[a].t - all[b].t)[0]];   // keep it small
    all[key] = { t: Date.now(), places };
    localStorage.setItem(PLACES_CACHE_KEY, JSON.stringify(all));
  } catch (e) { /* storage full / blocked: just skip caching */ }
}

/* ---------- public entry point ---------- */

/* Provider choice:
   - A Google key in server configuration  -> Google Places (best data; needs a Google Cloud billing account).
   - No key                        -> OpenStreetMap / Overpass: free, no account, no key.
   The curated list (data/hospitals.json) is used ONLY when the chosen live provider fails;
   the reason is shown on the Hospitals tab and logged to the console.
   Set ENABLE_OSM_FALLBACK = true to also try OpenStreetMap when a Google call fails. */
const ENABLE_OSM_FALLBACK = false;

/**
 * Returns { hospitals, source, cached, note }.
 *  source: "google" | "osm" (live data merged with the curated list) | "curated" (live provider failed)
 */
/** Curated hospitals keep their own verified status; we only add the official-list note when it is certain. */
function annotateCuratedWithOfficial(curated) {
  if (typeof matchOfficial !== "function") return;
  curated.forEach(c => {
    if(c.snapshotId && PMJAY_OFFICIAL){
      const rec=PMJAY_OFFICIAL.hospitals.find(h=>h.id===c.snapshotId && h.d===c.city && h.pm===1);
      if(rec){c.officialMatch={conf:"high",rec,how:"saved directory ID"};return}
    }
    if (c.officialMatch !== undefined) return;
    const m = matchOfficial({ name: c.name, address: [c.address, c.city].filter(Boolean).join(", "), phone: c.phone, lat: c.lat, lng: c.lng });
    c.officialMatch = m && (m.conf === "high" || m.conf === "notPmjay") ? m : null;
  });
}

async function loadNearbyHospitals(origin, specialty, curated) {
  annotateCuratedWithOfficial(curated);
  const useGoogle = googleKeyConfigured();
  const provider = useGoogle ? "google" : "osm";
  const key = cacheKey(origin, specialty, provider);
  let raw = readCache(key), cached = !!raw, failure = null;

  if (!raw) {
    try {
      if (useGoogle) {
        const byId = new Map();
        for (const radius of PLACES_RADII_M) {
          const [nearby, special] = await Promise.all([
            searchNearbyHospitals(origin, radius),
            searchSpecialtyHospitals(origin, radius, specialty).catch(() => [])   // specialty search is a bonus
          ]);
          special.forEach(p => byId.set(p.id, Object.assign({}, p, { _spec: true })));
          nearby.forEach(p => byId.set(p.id, Object.assign({}, byId.get(p.id) || p)));
          if (byId.size >= PLACES_MIN_GOOD_RESULTS) break;
        }
        raw = Array.from(byId.values());
      } else {
        raw = await searchOsmHospitals(origin, specialty);
      }
      if (!raw.length) failure = (useGoogle ? "Google Maps" : "OpenStreetMap") + " returned no hospitals near this location.";
      else writeCache(key, raw);
    } catch (err) {
      failure = (useGoogle ? "Google Maps API call failed (" : "OpenStreetMap lookup failed (") + (err && err.message ? err.message : "network error") + ").";
    }

    if (failure && useGoogle && ENABLE_OSM_FALLBACK) {
      try { raw = await searchOsmHospitals(origin, specialty); if (raw.length) failure = null; } catch (e) {}
    }
    if (failure) {
      console.error("[hospitals] " + failure);
      return { hospitals: curated, source: "curated", cached: false,
        note: failure + " Showing our small curated Ayushman Card list instead, which may not cover your area." };
    }
  }

  const live = raw
    .filter(p => p.location && p.businessStatus !== "CLOSED_PERMANENTLY" && p.businessStatus !== "CLOSED_TEMPORARILY")
    .map(p => {
      const h = toHospital(p, specialty, !!p._spec, curated);
      if (h.source === "osm" && p._govt) h.type = "Government";
      return h;
    });
  const source = raw.some(p => p._src === "osm") ? "osm" : "google";

  // Keep curated PM-JAY hospitals that live data didn't return, without duplicating the ones it did.
  const seen = new Set(live.map(h => h.id));
  const extras = curated.filter(c => !seen.has(c.id));
  return { hospitals: live.concat(extras), source, cached, note: null };
}
