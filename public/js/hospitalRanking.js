/* Filters the curated hospital dataset by specialty and ranks by distance.
   Distance uses the Haversine formula against either the beneficiary's
   live location or a city-centre fallback. */

// Built from CITY_CENTRES in js/geocode.js (single place to edit city reference points).
const CITY_COORDS = Object.fromEntries(CITY_CENTRES.map(c => [c.name, { lat: c.lat, lng: c.lng }]));

function toRad(deg) {
  return (deg * Math.PI) / 180;
}

/** Great-circle distance in km between two lat/lng points. */
function haversineKm(lat1, lng1, lat2, lng2) {
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

/**
 * Resolve a coordinate to rank distance from: prefers live geolocation
 * coords if supplied, otherwise falls back to the named city's centre,
 * otherwise defaults to Lucknow.
 */
function resolveOrigin(profile) {
  if (profile && validPoint(profile.coords)) {
    return profile.coords;
  }
  const city = (profile && profile.city) || "Lucknow";
  return CITY_COORDS[city] || CITY_COORDS["Lucknow"];   // only for old saved profiles that have no coordinates
}

// Only show hospitals within this radius by default...
const MAX_DISTANCE_KM = 50;
// ...but never show fewer than this many — if the 50km radius comes up
// short, we widen out to the nearest options instead of leaving the
// beneficiary with just one (or zero) choices.
const MIN_RESULTS = 2;
// With live Google results there can be dozens of hospitals; keep the list scannable.
const MAX_RESULTS = 40;   // used by aiInsights.js
// A hospital confirmed as PM-JAY empanelled (curated list) is treated as this many km
// "closer" when ranking, so a verified hospital 3 km away can outrank an unverified one 1 km away.
const VERIFIED_BONUS_KM = 2;

/**
 * Rank hospitals nearest-first, preferring specialty matches.
 * Input can be the curated list (all PM-JAY empanelled) and/or live Google results
 * (source: "google", pmjayStatus: "unverified" unless matched to the curated list).
 * Results are capped to a 50km radius, unless that leaves fewer than
 * MIN_RESULTS hospitals, in which case the nearest MIN_RESULTS are
 * returned regardless of distance.
 */
function filterAndRankHospitals(hospitals, specialty, profile) {
  const origin = resolveOrigin(profile);

  // Real road distance (same as Google Maps) when available; straight-line otherwise. See js/directions.js
  const anyRoad = typeof anyRoadDistance === "function" && anyRoadDistance(hospitals, origin);
  const withDistance = hospitals
    .filter(h => validPoint(h))
    .map(h => {
      const d = typeof bestDistance === "function" ? bestDistance(h, origin, anyRoad)
        : { km: haversineKm(origin.lat, origin.lng, h.lat, h.lng), kind: "straight" };
      const distanceKm = d.km;
      const verified = h.officialMatch?.conf==="high" && h.officialMatch.rec?.pm===1;
      // Hospitals verified from the official list carry no specialty list, so use the name/search hint for them.
      const specialtyMatch = h.specialties?.length && h.verifiedBy !== "official"
        ? (h.specialties || []).includes(specialty)
        : !!h.specialtyHint;
      return Object.assign({}, h, {
        distanceKm, distKind: d.kind, specialtyMatch,
        pmjayStatus: verified ? "verified" : "unverified",
        rankScore: distanceKm - (verified ? VERIFIED_BONUS_KM : 0),
        bonusVerifiedKm: verified ? VERIFIED_BONUS_KM : 0,
        bonusSpecialtyKm: 0
      });
    });

  // Live map data has no reliable specialty info, so a hard "specialty first" rule would let a
  // far-away curated hospital beat every nearby one. With live data, specialty is a distance bonus
  // instead; with curated-only data the original specialty-first ordering is kept.
  const liveMode = hospitals.some(h => h.source === "google" || h.source === "osm");
  withDistance.forEach(h => { if (h.specialtyMatch) { h.bonusSpecialtyKm = h.pmjayStatus === "verified" ? 6 : 3; h.rankScore -= h.bonusSpecialtyKm; } });
  withDistance.liveMode = liveMode;

  withDistance.sort((a, b) => {
    if (!liveMode && a.specialtyMatch !== b.specialtyMatch) {
      return a.specialtyMatch ? -1 : 1;
    }
    return a.rankScore - b.rankScore;
  });

  const withinRange = withDistance.filter(h => h.distanceKm <= MAX_DISTANCE_KM);

  if (withinRange.length >= MIN_RESULTS) {
    return withinRange;   // suggestion order (score); aiInsights caps and also builds the nearest-first list
  }
  // Not enough hospitals within 50km — widen to the nearest MIN_RESULTS
  // instead so there's always at least a couple of real options.
  // Sort purely by distance here: otherwise a specialty match 600 km away would beat a closer hospital.
  return withDistance.slice().sort((a, b) => a.distanceKm - b.distanceKm).slice(0, MIN_RESULTS);
}
