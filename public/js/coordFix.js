/* Real hospital locations for the curated list.
   The lat/lng typed into data/hospitals.json are approximate and often off, so:
   1. "See location" / "Directions" open Google Maps by hospital NAME + ADDRESS (Google finds the real pin).
   2. Map markers + distances use coordinates looked up once from OpenStreetMap (Nominatim),
      checked to be near the right city, and cached in this browser. */

const COORDFIX_KEY = "ss_coordfix_v1";
const COORDFIX_MAX_KM = 35;   // a lookup further than this from the city centre is treated as wrong

function coordFixRead() {
  try { return JSON.parse(localStorage.getItem(COORDFIX_KEY) || "{}") || {}; } catch (e) { return {}; }
}
function coordFixWrite(c) { try { localStorage.setItem(COORDFIX_KEY, JSON.stringify(c)); } catch (e) {} }

/** Google Maps link for a hospital. Always searches by NAME so Google shows the real, labelled place
 *  (a bare lat,lng link only drops an unnamed pin, which is what looked "random").
 *  Coordinates, when trustworthy, are used only to centre the search on the right neighbourhood. */
function hospitalMapsUrl(h) {
  if (h.googleMapsUri) return h.googleMapsUri;
  if (h.source === "google" && h.placeId) {
    return "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(h.name) + "&query_place_id=" + encodeURIComponent(h.placeId);
  }
  let addr = String(h.address || "");
  if (/not listed/i.test(addr)) addr = "";
  addr = addr.split(",").map(x => x.trim()).filter(Boolean).slice(0, 4).join(", ");
  if (h.city && !addr.toLowerCase().includes(String(h.city).toLowerCase())) addr = [addr, h.city].filter(Boolean).join(", ");
  const q = encodeURIComponent([h.name, addr].filter(Boolean).join(", "));
  if (h.source === "osm" && Number.isFinite(h.lat) && Number.isFinite(h.lng)) {
    return "https://www.google.com/maps/search/" + q + "/@" + h.lat + "," + h.lng + ",16z";
  }
  return "https://www.google.com/maps/search/?api=1&query=" + q;
}

/** Apply coordinates already looked up earlier (instant, no network). Returns how many were applied. */
function applyCoordFixes(list) {
  const cache = coordFixRead();
  let n = 0;
  list.forEach(h => {
    if(h.sitePin)return;
    const c = cache[h.id];
    if (c && Number.isFinite(c.lat) && Number.isFinite(c.lng)) { h.lat = c.lat; h.lng = c.lng; h.coordVerified = true; n++; }
  });
  return n;
}

function coordFixCityCentre(city) {
  const c = (typeof CITY_CENTRES !== "undefined" ? CITY_CENTRES : []).find(x => x.name.toLowerCase() === String(city || "").toLowerCase());
  return c || null;
}

async function coordFixLookup(q, centre) {
  const url = "https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&countrycodes=in&q=" + encodeURIComponent(q);
  const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 8000);
  try {
    const res = await fetch(url, { signal: ctl.signal, headers: { "Accept-Language": "en" } });
    if (!res.ok) return null;
    const rows = await res.json();
    for (const r of rows) {
      const lat = parseFloat(r.lat), lng = parseFloat(r.lon);
      if (!isFinite(lat) || !isFinite(lng)) continue;
      if (!centre || geoDistanceKm(lat, lng, centre.lat, centre.lng) <= COORDFIX_MAX_KM) return { lat, lng };
    }
    return null;
  } catch (e) { return null; } finally { clearTimeout(t); }
}

/** Look up the real position of every curated hospital not yet fixed. ~1 request/second (Nominatim policy).
 *  Resolves to the number of hospitals newly fixed. */
async function resolveCuratedCoords(list) {
  const cache = coordFixRead();
  let fixed = 0;
  for (const h of list) {
    if (h.sitePin || cache[h.id]) continue;
    const centre = coordFixCityCentre(h.city);
    const base = String(h.name).replace(/\s*\(.*?\)\s*/g, " ").trim();
    const tries = [h.name + ", " + h.city, base + ", " + h.city, base + ", " + (h.address || "")];
    let pos = null;
    for (const q of tries) {
      pos = await coordFixLookup(q, centre);
      await new Promise(r => setTimeout(r, 1100));
      if (pos) break;
    }
    if (pos) { cache[h.id] = pos; coordFixWrite(cache); fixed++; }
  }
  if (fixed) applyCoordFixes(list);
  return fixed;
}
