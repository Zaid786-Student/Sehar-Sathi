/* Ranks the curated pharmacy dataset (Jan Aushadhi Kendras + private chains)
   by distance from the beneficiary. Reuses haversineKm() and resolveOrigin()
   from js/hospitalRanking.js — load that script first. */

/**
 * @param {Array} pharmacies - parsed pharmacies.json
 * @param {object} profile - Storage.getProfile()
 * @returns {Array} pharmacies with distanceKm, nearest first
 */
function rankPharmacies(pharmacies, profile) {
  const origin = resolveOrigin(profile);

  const anyRoad = typeof anyRoadDistance === "function" && anyRoadDistance(pharmacies, origin);
  const withDistance = pharmacies.map(p => {
    const d = typeof bestDistance === "function" ? bestDistance(p, origin, anyRoad)
      : { km: haversineKm(origin.lat, origin.lng, p.lat, p.lng), kind: "straight" };
    return Object.assign({}, p, { distanceKm: d.km, distKind: d.kind });
  });

  withDistance.sort((a, b) => a.distanceKm - b.distanceKm);
  return withDistance;
}
