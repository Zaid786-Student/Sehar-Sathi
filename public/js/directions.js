const OSRM_BASE = "https://router.project-osrm.org";
const ROAD_MAX_TARGETS = 30;          // nearest N places get a real road distance in one request
const ROAD_TIMEOUT_MS = 7000;
const ROAD_VALID_MS = 30 * 60 * 1000;   
const ROAD_CACHE_KEY = "ss_roaddist_v3";

/* ---------- Start point for directions ---------- */

/** The user's start point, or null when we only know their city (then Google uses live GPS). */
function validPoint(p){return !!p && Number.isFinite(p.lat)&&Number.isFinite(p.lng)&&Math.abs(p.lat)<=90&&Math.abs(p.lng)<=180}
function directionsOrigin(profile) {
  const p = profile || (typeof Storage !== "undefined" && Storage.getProfile ? Storage.getProfile() : null);
  if (!p || !validPoint(p.coords)) return null;
  const src = p.coordsSource;
  // A whole-city or fallback centre is NOT where the person is: let Google use their live location instead.
  if (src === "city-centre" || src === "approx") return null;
  // Explicit city selection uses the same centre as the displayed distance.
  return { lat: p.coords.lat, lng: p.coords.lng };
}

function _addrForMaps(h) {
  let addr = String(h.address || "");
  if (/not listed/i.test(addr)) addr = "";
  addr = addr.split(",").map(x => x.trim()).filter(Boolean).slice(0, 4).join(", ");
  if (h.city && !addr.toLowerCase().includes(String(h.city).toLowerCase())) addr = [addr, h.city].filter(Boolean).join(", ");
  return addr;
}

/** Google Maps turn-by-turn link: start = user's saved location, destination = the place, mode = driving.
 *  `place` = hospital/pharmacy object (name, address, city, lat, lng, placeId, source). */
function directionsUrl(place, profile) {
  const o = directionsOrigin(profile);
  let url = "https://www.google.com/maps/dir/?api=1&travelmode=driving";
  if (o) url += "&origin=" + o.lat.toFixed(6) + "," + o.lng.toFixed(6);

  const campuses = ['Dr Ram Manohar Lohia Institute of Medical Sciences, Vibhuti Khand',"King George's Medical University, Chowk",'SGPGI New OPD, Raebareli Road','Balrampur Hospital, Kaiserbagh','Dr Shyama Prasad Mukherjee Civil Hospital, Hazratganj','Charak Hospital, Dubagga','Apollomedics Super Speciality Hospital','Vivekananda Polyclinic and Institute of Medical Sciences, Nirala Nagar'];
  if (/^LKO-00[1-8]$/.test(place.id)) return url+'&destination='+encodeURIComponent(campuses[Number(place.id.slice(-1))-1]+', Lucknow');
  if (place.placeId && place.source !== "osm") {
    url += "&destination=" + encodeURIComponent(place.name) + "&destination_place_id=" + encodeURIComponent(place.placeId);
  } else if ((place.sitePin || place.source === "osm" || place.coordVerified || place.source === "curated+osm") && validPoint(place)) {
    // Coordinates we trust (OpenStreetMap / verified lookup): the route then ends exactly where our distance was measured.
    url += "&destination=" + place.lat.toFixed(6) + "," + place.lng.toFixed(6);
  } else {
    const q = [place.name, _addrForMaps(place)].filter(Boolean).join(", ");
    url += "&destination=" + encodeURIComponent(q || place.mapsSearchQuery || "");
  }
  return url;
}

/* ---------- Road distance ---------- */

function _roadCacheRead() { try { return JSON.parse(sessionStorage.getItem(ROAD_CACHE_KEY) || "{}") || {}; } catch (e) { return {}; } }
function _roadCacheWrite(c) { try { sessionStorage.setItem(ROAD_CACHE_KEY, JSON.stringify(c)); } catch (e) {} }
function roadOriginKey(o) { return o.lat.toFixed(6) + "," + o.lng.toFixed(6); }

function _straightKm(o, p) {
  return (typeof haversineKm === "function") ? haversineKm(o.lat, o.lng, p.lat, p.lng) : 0;
}

/** Ask OSRM for driving distance (km) from `origin` to up to ROAD_MAX_TARGETS places in ONE request.
 *  Sets, on each place: roadKm, roadKey (which origin it belongs to). Never throws; on any failure the app
 *  simply keeps using straight-line distance. Returns how many places got a real road distance. */
async function attachRoadDistances(places, origin) {
  if (!validPoint(origin) || !places || !places.length) return 0;
  const key = roadOriginKey(origin);
  const cache = _roadCacheRead();
  const valid = places.filter(p => validPoint(p) && _straightKm(origin,p)<=80);
  let ok = 0;

  // 1) reuse what we already know for this exact start point
  const todo = [];
  valid.forEach(p => {
    const ck = key + "|" + roadOriginKey(p);
    if (Number.isFinite(cache[ck]?.km) && Date.now()-cache[ck].at<ROAD_VALID_MS) { p.roadKm = cache[ck].km; p.roadKey = ck; p.roadAt=cache[ck].at; ok++; } else todo.push(p);
  });

  // 2) look up the nearest remaining ones
  const batch = todo.slice().sort((a, b) => _straightKm(origin, a) - _straightKm(origin, b)).slice(0, ROAD_MAX_TARGETS);
  if (batch.length) {
    const coords = [origin].concat(batch).map(p => p.lng.toFixed(6) + "," + p.lat.toFixed(6)).join(";");
    const url = OSRM_BASE + "/table/v1/driving/" + coords + "?sources=0&annotations=distance";
    const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), ROAD_TIMEOUT_MS);
    try {
      const res = await fetch(url, { signal: ctl.signal });
      if (res.ok) {
        const data = await res.json();
        const row = data && data.code === "Ok" && data.distances && data.distances[0];
        if (row) {
          batch.forEach((p, i) => {
            const m = row[i + 1];
            const snap=(data.destinations?.[i+1]?.distance||0)+(data.sources?.[0]?.distance||0);
            if (Number.isFinite(m) && m>=0 && snap<350 && m+snap+30>=1000*_straightKm(origin,p)) {
              p.roadKm = m / 1000; p.roadKey = key+"|"+roadOriginKey(p);p.roadAt=Date.now(); cache[p.roadKey] = {km:p.roadKm,at:p.roadAt}; ok++;
            }
          });
          _roadCacheWrite(cache);
        }
      }
    } catch (e) { /* offline / slow: keep straight-line */ } finally { clearTimeout(t); }
  }
  return ok;
}

/** Best distance for a place from `origin`: { km, kind } where kind = "road" | "estimate" | "straight".
 *  - road: real driving distance (matches Google Maps)
 *  - estimate: straight line x1.3 (used only for places beyond the looked-up set, so the list stays consistent)
 *  - straight: straight line (road lookup not available) */
function bestDistance(place, origin, anyRoad) {
  const straight = _straightKm(origin, place);
  if (Number.isFinite(place.roadKm) && Date.now()-place.roadAt<ROAD_VALID_MS && place.roadKey === roadOriginKey(origin)+"|"+roadOriginKey(place)) return { km: place.roadKm, kind: "road" };

  return { km: straight, kind: "straight" };
}

/** True when at least one place in the list has a road distance for this origin. */
function anyRoadDistance(places, origin) {
  const key = roadOriginKey(origin);
  return places.some(p => validPoint(p) && Number.isFinite(p.roadKm) && Date.now()-p.roadAt<ROAD_VALID_MS && p.roadKey === key+"|"+roadOriginKey(p));
}
