/* In-app map (Leaflet + OpenStreetMap tiles) for the Hospitals tab. Needs internet for tiles. */
(function () {
  let map, layer;
  /* Red pin = where the person is (distances are counted from here). Hospitals keep the default blue pin. */
  function youAreHereIcon() {
    return L.divIcon({
      className: "origin-pin",
      html: '<svg width="34" height="46" viewBox="0 0 34 46" xmlns="http://www.w3.org/2000/svg"><path d="M17 1C8.2 1 1 8 1 16.7 1 28.5 17 45 17 45s16-16.5 16-28.3C33 8 25.8 1 17 1z" fill="#dc2626" stroke="#fff" stroke-width="2.5"/><circle cx="17" cy="16.5" r="6" fill="#fff"/></svg>',
      iconSize: [34, 46], iconAnchor: [17, 45], popupAnchor: [0, -40]
    });
  }
  window.PMJAYMap = {
    show(hospitals, origin, originLabel, onMove) {
      const el = document.getElementById("hosp-map");
      if (!el || typeof L === "undefined" || !hospitals.length) { if (el) el.style.display = "none"; return; }
      el.style.display = "block";
      if (!map) {
        map = L.map(el);
        L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 18, attribution: "&copy; OpenStreetMap contributors" }).addTo(map);
        layer = L.layerGroup().addTo(map);
        document.querySelector('[data-tab="hospitals"]').addEventListener("click", () => setTimeout(() => map.invalidateSize(), 100));
      }
      layer.clearLayers();
      const pts = [];
      if (origin && typeof origin.lat === "number") {
        const label = originLabel || "You are here";
        const pin = L.marker([origin.lat, origin.lng], { icon: youAreHereIcon(), zIndexOffset: 1000, title: label, draggable: typeof onMove === "function" })
          .addTo(layer)
          .bindTooltip("Start point", { permanent: true, direction: "top", offset: [0, -34], className: "origin-tip" })
          .bindPopup("<b>" + label.replace(/[<>&]/g, "") + "</b><br>All distances are measured from this red pin." + (typeof onMove === "function" ? "<br><i>Not the right spot? Drag the pin to it.</i>" : ""));
        if (typeof onMove === "function") pin.on("dragend", () => { const ll = pin.getLatLng(); onMove(ll.lat, ll.lng); });
        pts.push([origin.lat, origin.lng]);
      }
      hospitals.forEach((h, i) => {
        if (typeof h.lat !== "number" || typeof h.lng !== "number") return;
        const name = String(h.name).replace(/[<>&]/g, "");
        L.marker([h.lat, h.lng]).addTo(layer).bindPopup(`<b>${i + 1}. ${name}</b><br>${h.distanceKm.toFixed(1)} km${h.distKind === "road" ? " by road" : " straight line"} away<br><a target="_blank" rel="noopener" href="${directionsUrl(h)}">Directions</a>`);
        pts.push([h.lat, h.lng]);
      });
      if (pts.length) map.fitBounds(pts, { padding: [30, 30], maxZoom: 14 });
      setTimeout(() => map.invalidateSize(), 200);
    }
  };
})();
