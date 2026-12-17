(() => {
  function SiteView({ geo }) {
    const [ang, A] = S(-0.32), [tilt, T] = S(0.68), [zoom, Z] = S(1), [pan, M] = S([0, 0]), [selected, F] = S(-1);
    const drag = Ref(null), moved = Ref(false);
    const c = Math.cos(ang), s = Math.sin(ang);
    const depth = ([x, y]) => x * s + y * c;
    const points = geo.outline?.length ? geo.outline : geo.shapes.flat();
    const range = (axis) => [Math.min(...points.map((p) => p[axis])), Math.max(...points.map((p) => p[axis]))];
    const [x1, x2] = range(0), [y1, y2] = range(1);
    const factor = zoom * Math.min(610 / ((x2 - x1) * Math.abs(c) + (y2 - y1) * Math.abs(s)), 300 / (((x2 - x1) * Math.abs(s) + (y2 - y1) * Math.abs(c)) * tilt));
    function proj([x, y], z = 0) {
      x -= (x1 + x2) / 2;
      y -= (y1 + y2) / 2;
      return [360 + pan[0] + factor * (x * c - y * s), 205 + pan[1] + factor * depth([x, y]) * tilt - z * Math.sqrt(1 - tilt * tilt)];
    }
    const path = (ps) => ps.map((p) => p.join(",")).join(" ");
    function tower({ ring, i }) {
      const picked = i === selected, base = ring.map((v) => proj(v));
      const h = Math.max(9, Math.min(54, 14 * factor));
      const roof = ring.map((v) => proj(v, h));
      return /* @__PURE__ */ React.createElement("g", { key: i, style: { cursor: "pointer" }, onClick: () => {
        if (!moved.current) F(picked ? -1 : i);
      } }, base.map((a, j) => {
        const n = (j + 1) % base.length, b = base[n];
        return { j, n, d: a[1] + b[1] };
      }).sort((a, b) => a.d - b.d).map(({ j, n }) => /* @__PURE__ */ React.createElement("polygon", { key: j, points: path([base[j], base[n], roof[n], roof[j]]), fill: picked ? "#bd7936" : roof[j][0] > roof[n][0] ? "#205364" : "#448090" })), /* @__PURE__ */ React.createElement("polygon", { points: path(roof), fill: picked ? "#ffd881" : "#8bccca", stroke: "#fff", strokeWidth: "1.4" }), /* @__PURE__ */ React.createElement("title", null, "Mapped outline ", i + 1));
    }
    const shapes = geo.shapes.map((ring, i) => ({ ring, i, d: ring.reduce((v, p) => v + depth(p), 0) / ring.length })).sort((a, b) => a.d - b.d);
    function reset() {
      A(-0.32);
      T(0.68);
      M([0, 0]);
      Z(1);
      F(-1);
    }
    return /* @__PURE__ */ React.createElement("div", { className: "modelSite" }, /* @__PURE__ */ React.createElement("div", { className: "atlasTop" }, /* @__PURE__ */ React.createElement("h3", null, "Site overview"), /* @__PURE__ */ React.createElement("small", null, geo.shapes.length, " MAPPED ", geo.shapes.length === 1 ? "OUTLINE" : "OUTLINES")), /* @__PURE__ */ React.createElement("p", null, geo.note, " Heights are illustrative."), /* @__PURE__ */ React.createElement("div", { className: "atlasView" }, /* @__PURE__ */ React.createElement("svg", { viewBox: "0 0 720 390", "aria-label": "Hospital site footprint model", onPointerDown: (e) => {
      moved.current = false;
      drag.current = [e.clientX, e.clientY, ang, tilt, ...pan];
    }, onPointerMove: (e) => {
      if (!drag.current || !e.buttons) return;
      let [x, y, a, t, u, v] = drag.current;
      let dx = e.clientX - x, dy = e.clientY - y;
      if (Math.hypot(dx, dy) < 4) return;
      moved.current = true;
      if (zoom > 1) {
        M([u + dx, v + dy]);
      } else {
        A(a + 0.01 * dx);
        T(Math.max(0.3, Math.min(0.99, t + 5e-3 * dy)));
      }
    }, onPointerUp: () => drag.current = null, onPointerCancel: () => drag.current = null }, geo.outline && /* @__PURE__ */ React.createElement("polygon", { points: path(geo.outline.map((v) => proj(v))), stroke: "#4f9288", strokeDasharray: "6 4", strokeWidth: "2", fill: "#cee6d8" }), shapes.map(tower)), /* @__PURE__ */ React.createElement("div", { className: "atlasTools" }, /* @__PURE__ */ React.createElement("button", { onClick: () => A(ang - 0.35) }, "\u21B6"), /* @__PURE__ */ React.createElement("button", { onClick: () => A(ang + 0.35) }, "\u21B7"), /* @__PURE__ */ React.createElement("button", { onClick: () => Z(Math.min(4, zoom + 0.5)) }, "+"), /* @__PURE__ */ React.createElement("button", { onClick: () => Z(Math.max(0.5, zoom - 0.5)) }, "\u2212"), /* @__PURE__ */ React.createElement("button", { onClick: () => {
      T(0.99);
      A(0);
      M([0, 0]);
    } }, "Top view"), /* @__PURE__ */ React.createElement("button", { onClick: reset }, "Reset"))), /* @__PURE__ */ React.createElement("p", null, selected >= 0 ? "Outline " + (selected + 1) + " selected. " : "", zoom > 1 ? "Drag to pan." : "Drag to rotate.", " ", /* @__PURE__ */ React.createElement("a", { href: geo.osm, target: "_blank", rel: "noreferrer" }, "\xA9 OpenStreetMap contributors \u2197"), " \xB7 ", /* @__PURE__ */ React.createElement("a", { href: "https://www.openstreetmap.org/copyright", target: "_blank", rel: "noreferrer" }, "ODbL"), geo.ms && /* @__PURE__ */ React.createElement(React.Fragment, null, " \xB7 ", /* @__PURE__ */ React.createElement("a", { href: "https://github.com/microsoft/GlobalMLBuildingFootprints", target: "_blank", rel: "noreferrer" }, "Microsoft building footprints \u2197"))));
  }
  function LocalGuide({ site, need, reason }) {
    const groups = site.groups;
    const match = groups.findIndex((g) => g.some((row) => row[0] === need));
    const [group, G] = S(Math.max(0, match)), [preview, B] = S(false);
    const rows = groups[group], found = rows.findIndex((row) => row[0] === need);
    const [active, U] = S(null);
    const idx = active ?? (found >= 0 ? found : 0);
    const dest = match < 0 ? null : groups[match].find((row) => row[0] === need);
    const [view, V] = S("Ground");
    return /* @__PURE__ */ React.createElement("div", { className: "atlas" }, /* @__PURE__ */ React.createElement("div", { className: "atlasTop" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("small", null, "LUCKNOW \xB7 HOSPITAL GUIDE"), /* @__PURE__ */ React.createElement("h2", null, site.title)), /* @__PURE__ */ React.createElement("a", { href: site.source, target: "_blank", rel: "noreferrer" }, "Hospital information \u2197")), /* @__PURE__ */ React.createElement("div", { className: "matchCard" }, /* @__PURE__ */ React.createElement("strong", null, reason), dest ? /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("h3", { className: "deptHit" }, dest[1]), /* @__PURE__ */ React.createElement("div", null, "Service match only. Confirm the correct building, floor and room at reception.")) : /* @__PURE__ */ React.createElement("p", null, "No matching service in this directory. Check with the hospital."), /* @__PURE__ */ React.createElement("button", { onClick: () => B(!preview) }, preview ? "Return to mapped exterior" : "Try simulated indoor route \u2192")), preview ? /* @__PURE__ */ React.createElement("div", { className: "interior" }, /* @__PURE__ */ React.createElement("small", null, "FICTIONAL TRAINING LAYOUT"), /* @__PURE__ */ React.createElement("h2", null, "Indoor navigation demo"), /* @__PURE__ */ React.createElement("p", { className: "notice" }, "The hospital has no verified floor plan in this app. These demo levels, rooms and paths are invented for testing. Do not follow them on site."), /* @__PURE__ */ React.createElement("label", null, "Simulated level ", /* @__PURE__ */ React.createElement("select", { value: view, onChange: (e) => V(e.target.value) }, ["Ground", "First", "Second"].map((x) => /* @__PURE__ */ React.createElement("option", { key: x }, x)))), /* @__PURE__ */ React.createElement("div", { className: "atlasChoices" }, groups.map((g, j) => /* @__PURE__ */ React.createElement("button", { key: j, "data-hot": group === j, onClick: () => {
      G(j);
      U(null);
    } }, g.map((v) => v[1]).join(" / ")))), /* @__PURE__ */ React.createElement(Interior, { key: group + view, building: site.title, floor: view, rooms: rows.map((v) => v[1]), active: idx, targets: [idx], onSelect: U }), /* @__PURE__ */ React.createElement("div", { className: "atlasChoices" }, rows.map((r, j) => /* @__PURE__ */ React.createElement("button", { key: j, "data-hot": idx === j, onClick: () => U(j) }, r[1])))) : /* @__PURE__ */ React.createElement(SiteView, { geo: site.geo }), /* @__PURE__ */ React.createElement("h3", null, "Service directory"), /* @__PURE__ */ React.createElement("p", null, "Red marks the service matching your intake. The list is partial. Choose a service to explore the demo."), /* @__PURE__ */ React.createElement("div", { className: "atlasChoices" }, groups.flatMap((g, i) => g.map(([code, name], j) => /* @__PURE__ */ React.createElement("button", { key: code, "data-hot": code === need, onClick: () => {
      G(i);
      U(j);
      B(true);
    } }, name)))));
  }
  function Arrows({ points, moving }) {
    const path = "M" + points.map((p) => p.join(" ")).join(" L");
    const total = points.slice(1).reduce((n, p, i) => n + Math.hypot(p[0] - points[i][0], p[1] - points[i][1]), 0);
    const count = Math.max(2, Math.round(total / 44)), time = Math.max(1.8, total / 58);
    const last = points.at(-1);
    return /* @__PURE__ */ React.createElement("g", { pointerEvents: "none", className: "routeArrows" }, /* @__PURE__ */ React.createElement("path", { d: path, fill: "none", stroke: "white", strokeWidth: "19", strokeLinejoin: "round", strokeLinecap: "round" }), /* @__PURE__ */ React.createElement("path", { d: path, fill: "none", stroke: "#2055d4", strokeWidth: "14", strokeLinejoin: "round", strokeLinecap: "round" }), moving ? Array.from({ length: count }, (_, i) => /* @__PURE__ */ React.createElement("path", { key: i, d: "M-4 -5 L2 0 L-4 5", stroke: "white", strokeWidth: "3", fill: "none" }, /* @__PURE__ */ React.createElement("animateMotion", { path, rotate: "auto", dur: time + "s", begin: -i * time / count + "s", repeatCount: "indefinite" }))) : points.slice(1).map(([x, y], i) => {
      const [a, b] = points[i];
      return /* @__PURE__ */ React.createElement("path", { key: i, d: "M-5 -5 L2 0 L-5 5", fill: "none", stroke: "white", strokeWidth: "3", transform: "translate(" + (a + x) / 2 + "," + (b + y) / 2 + ") rotate(" + Math.atan2(y - b, x - a) * 180 / Math.PI + ")" });
    }), /* @__PURE__ */ React.createElement("circle", { cx: points[0][0], cy: points[0][1], r: "10", fill: "#194aca", stroke: "white", strokeWidth: "3" }), /* @__PURE__ */ React.createElement("circle", { cx: last[0], cy: last[1], r: "8", fill: "#be1e36", stroke: "white", strokeWidth: "3" }));
  }
  function Journey({ floor, origin, setOrigin, goal, moving, toggle, right, building }) {
    const [hi, H] = S(document.documentElement.lang === "hi");
    const tr = (a, b) => hi ? b : a;
    const stairs = origin === "stairs", lobby = origin === "lobby", ground = floor === "Ground";
    const level = tr(floor + " floor", { Ground: "\u092D\u0942\u0924\u0932", Basement: "\u092C\u0947\u0938\u092E\u0947\u0902\u091F", First: "\u092A\u0939\u0932\u0940 \u092E\u0902\u091C\u093C\u093F\u0932", Second: "\u0926\u0942\u0938\u0930\u0940 \u092E\u0902\u091C\u093C\u093F\u0932", Third: "\u0924\u0940\u0938\u0930\u0940 \u092E\u0902\u091C\u093C\u093F\u0932", Fourth: "\u091A\u094C\u0925\u0940 \u092E\u0902\u091C\u093C\u093F\u0932", Fifth: "\u092A\u093E\u0901\u091A\u0935\u0940\u0902 \u092E\u0902\u091C\u093C\u093F\u0932" }[floor] || floor);
    const turn = right ? tr("right", "\u0926\u093E\u090F\u0901") : tr("left", "\u092C\u093E\u090F\u0901");
    const lift = tr("Lift A", "\u0932\u093F\u092B\u094D\u091F A");
    const start2 = stairs ? tr("stairs", "\u0938\u0940\u0922\u093C\u093F\u092F\u094B\u0902") : lift;
    return /* @__PURE__ */ React.createElement("div", { className: "journey" }, /* @__PURE__ */ React.createElement("div", { className: "jbar" }, /* @__PURE__ */ React.createElement("strong", null, tr("Route preview", "\u0930\u093E\u0938\u094D\u0924\u0947 \u0915\u093E \u0921\u0947\u092E\u094B")), /* @__PURE__ */ React.createElement("button", { onClick: () => H(!hi) }, hi ? "English" : "\u0939\u093F\u0928\u094D\u0926\u0940")), /* @__PURE__ */ React.createElement("p", null, tr("Simulation only. No indoor GPS. Select your starting point and confirm the real route at reception.", "\u092F\u0939 \u0915\u0947\u0935\u0932 \u0921\u0947\u092E\u094B \u0939\u0948\u0964 \u0907\u0928\u0921\u094B\u0930 GPS \u0909\u092A\u0932\u092C\u094D\u0927 \u0928\u0939\u0940\u0902 \u0939\u0948\u0964 \u0938\u0939\u0940 \u0930\u093E\u0938\u094D\u0924\u093E \u0930\u093F\u0938\u0947\u092A\u094D\u0936\u0928 \u0938\u0947 \u092A\u0942\u091B\u0947\u0902\u0964")), /* @__PURE__ */ React.createElement("label", null, tr("Starting landmark", "\u0936\u0941\u0930\u0941\u0906\u0924 \u0915\u0940 \u091C\u0917\u0939"), " ", /* @__PURE__ */ React.createElement("select", { id: "landmark", value: origin, onChange: (e) => setOrigin(e.target.value) }, /* @__PURE__ */ React.createElement("option", { value: "lobby" }, tr("Reception \xB7 Ground floor", "\u0930\u093F\u0938\u0947\u092A\u094D\u0936\u0928 \xB7 \u092D\u0942\u0924\u0932")), /* @__PURE__ */ React.createElement("option", { value: "lift" }, lift, " \xB7 ", level), /* @__PURE__ */ React.createElement("option", { value: "stairs" }, tr("Stairs", "\u0938\u0940\u0922\u093C\u093F\u092F\u093E\u0901"), " \xB7 ", level))), lobby && /* @__PURE__ */ React.createElement("div", { className: "lobby" }, /* @__PURE__ */ React.createElement("svg", { viewBox: "0 0 600 120", "aria-label": "Reception to lift simulation" }, /* @__PURE__ */ React.createElement("rect", { x: "8", y: "4", width: "584", height: "110", rx: "15", fill: "#deebe8" }), /* @__PURE__ */ React.createElement("path", { d: "M95 52H530M375 52V99", stroke: "#fff", strokeWidth: "34", fill: "none" }), /* @__PURE__ */ React.createElement("rect", { x: "19", y: "23", width: "97", height: "60", rx: "8", fill: "#164958" }), /* @__PURE__ */ React.createElement("text", { x: "67", y: "59", textAnchor: "middle", fill: "white", fontSize: "18" }, lift), /* @__PURE__ */ React.createElement("text", { x: "394", y: "102", fontSize: "17", fill: "#123f4c" }, tr("Reception", "\u0930\u093F\u0938\u0947\u092A\u094D\u0936\u0928")), /* @__PURE__ */ React.createElement(Arrows, { moving, points: [[375, 96], [375, 52], [120, 52]] }))), /* @__PURE__ */ React.createElement("ol", { "aria-live": "polite" }, lobby && /* @__PURE__ */ React.createElement("li", null, tr("From reception, go straight and turn left at the junction for Lift A.", "\u0930\u093F\u0938\u0947\u092A\u094D\u0936\u0928 \u0938\u0947 \u0938\u0940\u0927\u0947 \u091A\u0932\u0947\u0902 \u0914\u0930 \u092E\u094B\u0921\u093C \u092A\u0930 \u0932\u093F\u092B\u094D\u091F A \u0915\u0947 \u0932\u093F\u090F \u092C\u093E\u090F\u0901 \u092E\u0941\u0921\u093C\u0947\u0902\u0964")), lobby && !ground && /* @__PURE__ */ React.createElement("li", null, tr("Take Lift A " + (floor === "Basement" ? "down" : "up") + " to the " + level + ".", "\u0932\u093F\u092B\u094D\u091F A \u0938\u0947 " + level + " \u092A\u0930 \u091C\u093E\u090F\u0901\u0964")), lobby && ground && /* @__PURE__ */ React.createElement("li", null, tr("Stay on the ground floor. No lift ride needed.", "\u092D\u0942\u0924\u0932 \u092A\u0930 \u0939\u0940 \u0930\u0939\u0947\u0902\u0964 \u0932\u093F\u092B\u094D\u091F \u0932\u0947\u0928\u0947 \u0915\u0940 \u091C\u093C\u0930\u0942\u0930\u0924 \u0928\u0939\u0940\u0902 \u0939\u0948\u0964")), /* @__PURE__ */ React.createElement("li", null, tr("On the " + level + ", face the corridor from the " + start2 + ". Walk straight, then turn " + turn + " into ", level + " \u092A\u0930 " + start2 + " \u0938\u0947 \u0917\u0932\u093F\u092F\u093E\u0930\u0947 \u0915\u0940 \u0913\u0930 \u0938\u0940\u0927\u0947 \u091A\u0932\u0947\u0902, \u092B\u093F\u0930 " + turn + " \u092E\u0941\u0921\u093C\u0947\u0902\u0964 "), /* @__PURE__ */ React.createElement("b", null, goal))), /* @__PURE__ */ React.createElement("button", { className: "movement", onClick: toggle }, moving ? tr("Pause arrows", "\u0924\u0940\u0930 \u0930\u094B\u0915\u0947\u0902") : tr("Animate arrows", "\u0924\u0940\u0930 \u091A\u0932\u093E\u090F\u0901")));
  }
  function Interior({ rooms, active, targets, onSelect, floor, building }) {
    const [yaw, rotate] = S(-0.23), [pitch, tilt] = S(0.76), [zoom, scale] = S(1);
    const [origin, setOrigin] = S("lobby"), [moving, move] = S(!matchMedia("(prefers-reduced-motion: reduce)").matches);
    const index = targets.length === 1 ? targets[0] : targets.includes(active) ? active : -1;
    const stairs = origin === "stairs", sideSign = index % 2 === 0 ? -1 : 1;
    const right = stairs ? sideSign < 0 : sideSign > 0;
    let door;
    const drag = Ref(null), moved = Ref(false);
    const c = Math.cos(yaw), s = Math.sin(yaw), zScale = Math.sqrt(1 - pitch * pitch);
    const size = zoom * Math.min(745 / (15 * Math.abs(c) + 9 * Math.abs(s)), 410 / ((15 * Math.abs(s) + 9 * Math.abs(c)) * pitch + 1.9 * zScale));
    const depth = (x, y) => x * s + y * c;
    const p = (x, y, z = 0) => [410 + (x * c - y * s) * size, 245 + (depth(x, y) * pitch - z * zScale) * size];
    const pts = (arr) => arr.map((a) => a.join(",")).join(" ");
    const shapes = [], labels = [];
    function box(x, y, w, d, z, h, top, front = "#83a0ad", side = "#527483", room = -1) {
      const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [x + a * w / 2, y + b * d / 2]);
      const lo = corners.map((v) => p(...v, z)), hi = corners.map((v) => p(...v, z + h));
      shapes.push({ order: depth(x, y) + z * 0.1, node: /* @__PURE__ */ React.createElement("g", { key: shapes.length, onClick: () => {
        if (room >= 0 && !moved.current) onSelect(room);
      }, style: { cursor: room >= 0 ? "pointer" : "inherit" } }, corners.map(([u, v], j) => {
        const n = (j + 1) % 4, [a, b] = corners[n];
        return depth((u + a) / 2 - x, (v + b) / 2 - y) > 0 && /* @__PURE__ */ React.createElement("polygon", { key: j, points: pts([lo[j], lo[n], hi[n], hi[j]]), fill: j % 2 ? side : front });
      }), /* @__PURE__ */ React.createElement("polygon", { points: pts(hi), fill: top, stroke: "#ffffff", strokeWidth: ".65" })) });
    }
    function label(x, y, z, name, fill, room = -1) {
      const [u, v] = p(x, y, z), w = Math.max(60, Math.min(198, 20 + name.length * 9));
      labels.push(/* @__PURE__ */ React.createElement("g", { key: labels.length, transform: "translate(" + u + "," + v + ")", onClick: () => {
        if (room >= 0 && !moved.current) onSelect(room);
      }, "data-room": room >= 0 ? room : void 0, "data-match": targets.includes(room) }, /* @__PURE__ */ React.createElement("rect", { x: -w / 2, y: "-16", width: w, height: "32", rx: "9", fill, stroke: "white", strokeWidth: "1.5" }), /* @__PURE__ */ React.createElement("text", { y: "6", textAnchor: "middle", fontSize: "16", fontWeight: "700", fill: "white" }, name)));
    }
    const base = [[-7.35, -4.45], [7.35, -4.45], [7.35, 4.45], [-7.35, 4.45]];
    const plane = (coords, h, color) => /* @__PURE__ */ React.createElement("polygon", { points: pts(coords.map((v) => p(...v, h))), fill: color });
    const partitions = [], tiles = [];
    for (let side of [-1, 1]) {
      const indices = rooms.map((_, i) => i).filter((i) => (i % 2 ? 1 : -1) === side);
      const count = indices.length || 1, w = 10 / count;
      for (let j = 0; j < count; j++) {
        const i = indices[j] ?? -1, x = -5 + w * (j + 0.5), y = side * 2.66, hot = targets.includes(i), selected = i >= 0 && i === active;
        if (index >= 0 && i === index) door = x;
        const shade = hot ? "#ffb1aa" : selected ? "#88dacf" : i < 0 ? "#e3ecee" : "#d2e6ef";
        tiles.push(/* @__PURE__ */ React.createElement("polygon", { key: tiles.length, points: pts([[x - w / 2, side * 1], [x + w / 2, side * 1], [x + w / 2, side * 4.26], [x - w / 2, side * 4.26]].map((v) => p(...v))), fill: shade, stroke: hot ? "#bc2438" : "white", strokeWidth: "3", onClick: () => {
          if (i >= 0 && !moved.current) onSelect(i);
        } }));
        const wall = hot ? "#e95759" : "#f8fcff", facade = hot ? "#b42a40" : "#98b1bb";
        box(x, side * 4.23, w, 0.14, 0, 0.94, wall, facade);
        for (let end of [-1, 1]) {
          box(x + end * (w + 1.14) / 4, side * 1.05, (w - 1.14) / 2, 0.14, 0, 0.66, wall, facade);
          box(x + end * 0.57, side * 1.05, 0.09, 0.2, 0, 0.96, hot ? "#a52934" : "#17827b");
        }
        box(x - w / 2, y, 0.13, 3.22, 0, 0.84, wall, facade);
        if (j === count - 1) box(x + w / 2, y, 0.13, 3.22, 0, 0.84, wall, facade);
        if (i >= 0) {
          box(x - w * 0.29, side * 3.49, 1.29, 0.7, 0, 0.48, "#fafcfc", "#8bb1bb", "#4d858e");
          box(x - w * 0.29, side * 3.49, 0.75, 0.37, 0.49, 0.06, "#23566a");
          box(x + w * 0.31, side * 3.58, 0.75, 0.56, 0, 0.37, "#569e99");
          const parts = rooms[i].split(" \xB7 ");
          const name = /^\d+$/.test(parts[0]) ? "Room " + parts[0] : parts[0].length === 1 ? "Block " + parts[0] : parts[0].length > 18 ? "Listing " + (i + 1) : parts[0];
          label(x, y, 0.38, name, hot ? "#be1e36" : selected ? "#007469" : "#193f52", i);
        } else label(x, y, 0, "Waiting", "#617985");
      }
    }
    box(-6.12, 0, 1.91, 2.6, 0, 1.52, "#708b9a", "#345565", "#496d7b");
    for (const t of [-1, 1]) box(-5.13, t * 0.46, 0.08, 0.88, 0, 1.32, "#f0fbff", "#91a6b3", "#ccdce3");
    label(-6.12, 0, 1.63, "Lift A", "#174a5f");
    for (let j = 0; j < 9; j++) box(6.12, 1.6 - j * 0.39, 1.62, 0.38, 0, 0.14 * (j + 1), "#fcffff");
    label(6.15, 0, 1.1, "Stairs", "#174a5f");
    if (index < 0) label(0, 0, 0.02, "Corridor", "#52726e");
    const restore = () => {
      rotate(-0.23);
      tilt(0.76);
      scale(1);
    };
    return /* @__PURE__ */ React.createElement("div", { className: "modelFlow" }, index >= 0 ? /* @__PURE__ */ React.createElement(Journey, { floor, building, goal: rooms[index], origin, setOrigin, moving, toggle: () => move(!moving), right }) : targets.length > 1 ? /* @__PURE__ */ React.createElement("p", { className: "notice" }, "Multiple matches. Select your assigned room below or on the model to preview the route.") : null, /* @__PURE__ */ React.createElement("div", { className: "cutaway" }, /* @__PURE__ */ React.createElement("div", { className: "modelNote" }, "Illustrative 3D layout \xB7 Room positions, doors, lift and stairs are simulated. Confirm the route at reception."), /* @__PURE__ */ React.createElement("svg", { viewBox: "0 0 820 480", "aria-label": "Illustrative floor model. Drag to rotate.", onPointerDown: (e) => {
      moved.current = false;
      drag.current = [e.clientX, e.clientY, yaw, pitch];
    }, onPointerMove: (e) => {
      if (!drag.current || !e.buttons) return;
      const [x, y, a, b] = drag.current, dx = e.clientX - x, dy = e.clientY - y;
      if (Math.hypot(dx, dy) > 4) {
        moved.current = true;
        rotate(a + dx * 0.011);
        tilt(Math.max(0.42, Math.min(0.995, b + dy * 4e-3)));
      }
    }, onPointerUp: () => drag.current = null, onPointerCancel: () => drag.current = null }, plane(base, -0.38, "#577884"), plane(base, 0, "#eff7fa"), plane([[-5.1, -1], [5.1, -1], [5.1, 1], [-5.1, 1]], 0.01, "#b7ded5"), tiles, shapes.sort((a, b) => a.order - b.order).map((v) => v.node), index >= 0 && /* @__PURE__ */ React.createElement(Arrows, { moving, points: [p(stairs ? 5.04 : -5.04, 0, 0.06), p(door, 0, 0.06), p(door, sideSign * 1.55, 0.06)] }), labels), index >= 0 && /* @__PURE__ */ React.createElement("div", { className: "jlegend" }, "\u25CF Blue start \xB7 ", stairs ? "Stairs" : "Lift A", " \u2192 ", rooms[index], " \xB7 ", floor, " floor"), /* @__PURE__ */ React.createElement("div", { className: "atlasTools" }, /* @__PURE__ */ React.createElement("button", { onClick: () => rotate(yaw - 0.32) }, "\u21B6"), /* @__PURE__ */ React.createElement("button", { onClick: () => rotate(yaw + 0.32) }, "\u21B7"), /* @__PURE__ */ React.createElement("button", { onClick: () => scale(Math.min(1.65, zoom + 0.15)) }, "+"), /* @__PURE__ */ React.createElement("button", { onClick: () => scale(Math.max(0.65, zoom - 0.15)) }, "\u2212"), /* @__PURE__ */ React.createElement("button", { onClick: () => {
      rotate(0);
      tilt(0.995);
      scale(1);
    } }, "Top view"), /* @__PURE__ */ React.createElement("button", { onClick: restore }, "Reset"))));
  }
  const { useState: S, useEffect: E, useRef: Ref } = React;
  const directory = fetch("/data/campuses.json").then((r) => r.json()).catch(() => ({}));
  function intent(text) {
    if (/emergency|bleeding|stroke|chest pain|breathless|accident/i.test(text)) return null;
    const pairs = { sports: /sports medicine|sports injury/i, traumaopd: /trauma surgery opd/i, dental: /dental|dentist|tooth|teeth|daant|दांत|दाँत/i, heart: /cardiology|heart check/i, eye: /eye|ophthal/i, orthopaedics: /ortho|fracture|bone/i, child: /pediatr|child/i, neurology: /neurology/i, imaging: /\bmri|ct scan/i, ent: /\bent\b|ear pain/i, pharmacy: /pharmacy/i, lab: /pathology|cbc/i, urology: /urology|prostate/i, kidney: /nephrology|kidney/i, physio: /physiotherapy/i, endocrinology: /endocrinology/i, gastro: /gastroenterology/i, pulmonary: /pulmonary medicine/i, immunology: /immunology/i };
    const found = Object.keys(pairs).filter((k) => pairs[k].test(text));
    if (found.length) return found.length === 1 ? found[0] : null;
    const mapped = mapCareNeedToSpecialty(text);
    return mapped.matched ? { "General Medicine": "medicine", "General Surgery": "surgery", "Gynecology & Obstetrics": "gyn", Oncology: "oncology", Dermatology: "skin", Dentistry: "dental", Cardiology: "heart", Ophthalmology: "eye", Orthopedics: "orthopaedics", Pediatrics: "child", Neurology: "neurology", ENT: "ent", Nephrology: "kidney", Urology: "urology" }[mapped.specialty] : null;
  }
  function BuildingMap({ profile, request }) {
    const [data, load] = S(null);
    E(() => {
      directory.then(load);
    }, []);
    const h = profile.selectedDetails;
    if (!data) return /* @__PURE__ */ React.createElement("p", null, "Loading directory\u2026");
    const site = data[h.id];
    if (site?.geo) return /* @__PURE__ */ React.createElement(LocalGuide, { key: h.id, site, reason: request ? "Prescription selection" : profile.careNeed, need: request || intent(profile.careNeed) });
    if (!site?.buildings?.length) return /* @__PURE__ */ React.createElement("div", { className: "atlas" }, /* @__PURE__ */ React.createElement("small", null, "MY HOSPITAL"), /* @__PURE__ */ React.createElement("h2", null, "Indoor map unavailable"), /* @__PURE__ */ React.createElement("p", null, "Use Directions for the hospital entrance area. Ask reception for the correct building and room."), h.phone && /* @__PURE__ */ React.createElement("a", { className: "btn btn-secondary", href: "tel:" + h.phone }, "Call ", h.phone));
    return /* @__PURE__ */ React.createElement(Campus, { reason: request ? "Prescription selection" : profile.careNeed, site, need: request || intent(profile.careNeed) });
  }
  function Campus({ site, need, reason }) {
    const list = site.buildings, match = site.services?.[need], initial = Array.isArray(match) ? match : [match];
    const recommendations = initial[2] === void 0 ? [] : [initial[2]].flat();
    const recommended = list.find((b) => b[0] === initial[0]);
    const hit = recommended?.[6]?.[initial[1]];
    const single = recommendations.length === 1 ? recommendations[0] : -1;
    const [id, pick] = S(initial[0]), [focused, focus] = S(!!hit), [level, L] = S(initial[1] ?? -1), [unit, U] = S(single);
    const [angle, A] = S(-0.22), [tilt, T] = S(0.68), [zoom, Z] = S(1), drag = Ref(), moved = Ref(false);
    const chosen = list.find((b) => b[0] === id), floors = chosen?.[6] || [], current = floors[level];
    const info = site.info?.[id];
    const [inside, enter] = S(!!hit);
    const isDemo = current?.[3] === "demo";
    const matched = id === initial[0] && level === initial[1];
    const targets = matched ? recommendations : [];
    const source = current?.[3] === "eye" && unit !== 1 ? null : isDemo ? null : (Array.isArray(current?.[2]) ? current[2][unit] : current?.[2]) || site.source;
    const previewTargets = targets.length ? targets : unit >= 0 ? [unit] : [];
    const model = Ref();
    function reveal() {
      requestAnimationFrame(() => model.current?.querySelector(".cutaway")?.scrollIntoView({ block: "center", behavior: "smooth" }));
    }
    E(() => {
      if (hit) reveal();
    }, []);
    function floorClick(j) {
      L(j);
      U(id === initial[0] && j === initial[1] ? single : -1);
      enter(true);
      reveal();
    }
    function destination() {
      pick(initial[0]);
      L(initial[1] ?? -1);
      U(single);
      focus(true);
      enter(!!hit);
      Z(1);
      reveal();
    }
    const minX = Math.min(...list.map((b) => b[2] - b[4] / 2)), maxX = Math.max(...list.map((b) => b[2] + b[4] / 2));
    const minY = Math.min(...list.map((b) => b[3] - b[5] / 2)), maxY = Math.max(...list.map((b) => b[3] + b[5] / 2));
    const cx = (maxX + minX) / 2, cy = (maxY + minY) / 2, c = Math.cos(angle), s = Math.sin(angle);
    const width = maxX - minX, height = maxY - minY;
    const scale = Math.min(680 / (Math.abs(c) * width + Math.abs(s) * height), 310 / ((Math.abs(s) * width + Math.abs(c) * height) * tilt), 2.35);
    const [progress, P] = S(0), ref = Ref(0);
    E(() => {
      const from = ref.current, start2 = performance.now();
      let frame;
      function draw(t) {
        const u = Math.min(1, (t - start2) / 480);
        ref.current = from + ((focused ? 1 : 0) - from) * u * u * (3 - 2 * u);
        P(ref.current);
        if (u < 1) frame = requestAnimationFrame(draw);
      }
      frame = requestAnimationFrame(draw);
      return () => cancelAnimationFrame(frame);
    }, [focused]);
    function select(b, open = true) {
      enter(false);
      if (b[0] !== id) {
        L(b[0] === initial[0] ? initial[1] ?? -1 : -1);
        U(b[0] === initial[0] ? single : -1);
      }
      pick(b[0]);
      focus(open || !!b[6]?.length);
      Z(1);
    }
    function reset() {
      enter(false);
      focus(false);
      A(-0.22);
      T(0.68);
      Z(1);
    }
    const amount = chosen ? progress : 0;
    const k = zoom * (scale + (chosen ? Math.min(3, 220 / Math.max(chosen[4], chosen[5])) - scale : 0) * amount);
    const depth = (x, y) => s * x + c * y;
    function project(x, y, z) {
      x -= cx + ((chosen?.[2] ?? cx) - cx) * amount;
      y -= cy + ((chosen?.[3] ?? cy) - cy) * amount;
      return [370 + (c * x - s * y) * k, 227 + depth(x, y) * tilt * k - z];
    }
    const points = (ps) => ps.map((p) => p.join(",")).join(" ");
    function drawBlock([code, title, x, y, w, d, levels]) {
      const hot = id === code;
      if (hot && levels) d *= 1 - amount * 0.78;
      const base = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [x + a * w / 2, y + b * d / 2]);
      const count = levels?.length || 1;
      const step = Math.min(74, 274 / count), rise = hot ? amount : 0;
      const zShift = (count - 1) * step * rise / 2;
      return /* @__PURE__ */ React.createElement("g", { key: code, opacity: hot ? 1 : 1 - amount * 0.93, pointerEvents: focused && !hot ? "none" : "auto", onClick: () => {
        if (!moved.current) select(list.find((b) => b[0] === code));
      } }, Array.from({ length: count }, (_, j) => {
        const z = j * ((1 - rise) * 8 + rise * step) - zShift, h = levels ? 7 + rise * 6 : Math.min(40, Math.max(8, w * k * 0.27));
        const top = base.map((p) => project(...p, z + h)), low = base.map((p) => project(...p, z));
        const marked = hot && (level < 0 || j === level);
        return /* @__PURE__ */ React.createElement("g", { key: j, onClick: (e) => {
          if (focused && hot && levels && !moved.current) {
            e.stopPropagation();
            floorClick(j);
          }
        } }, base.map(([u, v], i) => {
          const n = (i + 1) % 4, [a, b] = base[n];
          if (depth((u + a) / 2 - x, (v + b) / 2 - y) <= 0) return null;
          return /* @__PURE__ */ React.createElement("g", { key: i }, /* @__PURE__ */ React.createElement("polygon", { points: points([low[i], low[n], top[n], top[i]]), fill: marked ? i % 2 ? "#952935" : "#bb4145" : i % 2 ? "#37657a" : "#6893a1" }), Math.hypot(top[i][0] - top[n][0], top[i][1] - top[n][1]) > 24 && /* @__PURE__ */ React.createElement("line", { x1: top[i][0], y1: top[i][1] + h * 0.5, x2: top[n][0], y2: top[n][1] + h * 0.5, stroke: "#193b52", strokeWidth: Math.max(2, h * 0.38), strokeDasharray: "5 4" }));
        }), /* @__PURE__ */ React.createElement("polygon", { points: points(top), stroke: "white", strokeWidth: "1.2", fill: marked ? "#fc7766" : "#a8ced5" }));
      }), hot && focused && levels?.map(([name], j) => /* @__PURE__ */ React.createElement("g", { key: name, transform: "translate(370," + (218 + zShift - step * j) + ")", onClick: (e) => {
        e.stopPropagation();
        if (!moved.current) {
          floorClick(j);
        }
      } }, /* @__PURE__ */ React.createElement("rect", { x: "-83", y: "-16", width: "166", height: "32", rx: "9", fill: level === j ? "#b72b36" : "#123e4a" }), /* @__PURE__ */ React.createElement("text", { y: "6", textAnchor: "middle", fill: "white", fontSize: "17" }, name))), /* @__PURE__ */ React.createElement("title", null, code, " \xB7 ", title));
    }
    const [px, py] = chosen ? project(chosen[2], chosen[3], chosen[6]?.length * 8 || Math.min(40, Math.max(8, chosen[4] * k * 0.27))) : [0, 0];
    const tx = Math.max(122, Math.min(618, px)), ty = Math.max(24, py - 44);
    return /* @__PURE__ */ React.createElement("div", { className: "atlas" }, /* @__PURE__ */ React.createElement("div", { className: "atlasTop" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("small", null, "MY HOSPITAL  /  ", list.length, " ", list.length === 1 ? "BUILDING" : "LOCATIONS", " INCLUDED"), /* @__PURE__ */ React.createElement("h2", null, site.title)), /* @__PURE__ */ React.createElement("a", { href: site.source, target: "_blank", rel: "noreferrer" }, "Official map or chart \u2197")), /* @__PURE__ */ React.createElement("p", { className: "notice" }, site.coverage), /* @__PURE__ */ React.createElement("div", { className: "matchCard" }, /* @__PURE__ */ React.createElement("strong", null, reason), recommended ? /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", null, recommended[1], hit ? " \u2192 " + hit[0] + " floor" : "", hit && recommendations.length ? " \u2192 " + recommendations.map((j) => hit[1][j]).join(" / ") : ""), hit?.[3] === "demo" ? "Example floor and destination only. Ask reception for the real location." : hit?.[3] === "eye" ? "Published floor \xB7 simulated room and route." : recommendations.length > 1 ? "Both rooms match. Confirm the assigned room at the desk." : hit ? "Red shows a directory match for your visit. Confirm it at reception." : "Building match only. Ask the desk for the patient floor and room.", /* @__PURE__ */ React.createElement("button", { onClick: destination }, hit ? "Show my 3D route \u2192" : "View matched building \u2192")) : /* @__PURE__ */ React.createElement("div", null, "No specific room match. Confirm with the hospital before choosing a destination.")), /* @__PURE__ */ React.createElement("div", { className: "atlasChoices", style: { marginBottom: 12 } }, /* @__PURE__ */ React.createElement("button", { onClick: reset }, "All buildings"), list.filter((b) => [67, 68, 71].includes(b[0])).map((b) => /* @__PURE__ */ React.createElement("button", { key: b[0], "data-hot": id === b[0], onClick: () => select(b) }, b[1]))), /* @__PURE__ */ React.createElement("label", null, "Explore inside ", /* @__PURE__ */ React.createElement("select", { id: "destination", value: id ?? "", onChange: (e) => select(list.find((b) => String(b[0]) === e.target.value), false) }, /* @__PURE__ */ React.createElement("option", { disabled: true, value: "" }, "Select a destination"), list.map((b) => /* @__PURE__ */ React.createElement("option", { key: b[0], value: b[0] }, b[0], " \xB7 ", b[1])))), /* @__PURE__ */ React.createElement("div", { className: "routebar", "aria-live": "polite" }, chosen ? /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("em", null), id, " \xB7 ", chosen[1], current ? " \u2192 " + current[0] : "", current?.[1][unit] ? " \u2192 " + current[1][unit] : "") : need ? "No confirmed match for this service. Check with reception." : "Select a location to highlight it."), focused && info && /* @__PURE__ */ React.createElement("p", { className: "notice" }, info[0], " ", /* @__PURE__ */ React.createElement("a", { target: "_blank", rel: "noreferrer", href: info[1] }, "Source \u2197")), focused && floors.length > 0 && /* @__PURE__ */ React.createElement("div", { className: "atlasChoices", style: { marginBottom: 12 } }, /* @__PURE__ */ React.createElement("b", null, "Floor"), floors.map(([name], j) => /* @__PURE__ */ React.createElement("button", { key: name, "data-hot": level === j, onClick: () => floorClick(j) }, name, floors[j][3] === "demo" ? " \xB7 demo" : ""))), inside && focused && current ? /* @__PURE__ */ React.createElement("div", { className: "interior" }, /* @__PURE__ */ React.createElement("button", { onClick: () => enter(false) }, "\u2190 Building view"), /* @__PURE__ */ React.createElement("small", null, isDemo ? "SIMULATED FLOOR \xB7 DEMO ONLY" : "3D FLOOR PREVIEW"), /* @__PURE__ */ React.createElement("h2", null, chosen[1], " \xB7 ", current[0], " floor"), /* @__PURE__ */ React.createElement("div", { ref: model, className: "modelAnchor" }, /* @__PURE__ */ React.createElement(Interior, { building: chosen[1], floor: current[0], key: id + "-" + level, rooms: current[1], active: unit, targets: previewTargets, onSelect: U })), /* @__PURE__ */ React.createElement("p", null, targets.length ? "Red highlights your visit match. Other listings are for reference." : "Select a listing to preview a simulated route."), /* @__PURE__ */ React.createElement("div", { className: "rooms" }, current[1].map((v, j) => /* @__PURE__ */ React.createElement("button", { key: j, "data-match": previewTargets.includes(j), "aria-pressed": unit === j, onClick: () => U(j) }, /* @__PURE__ */ React.createElement("span", null, v.split(" \xB7 ")[0]), v.split(" \xB7 ").slice(1).join(" \xB7 ") || "Select service", " \u2197"))), unit >= 0 && /* @__PURE__ */ React.createElement("div", { className: "roomDetail", "aria-live": "polite" }, /* @__PURE__ */ React.createElement("strong", null, current[1][unit]), /* @__PURE__ */ React.createElement("p", null, chosen[1], " \xB7 ", current[0], " floor"), source ? /* @__PURE__ */ React.createElement("a", { href: source, target: "_blank", rel: "noreferrer" }, "View published details \u2197") : /* @__PURE__ */ React.createElement("strong", null, "Simulated location only"))) : /* @__PURE__ */ React.createElement("div", { className: "atlasView" }, /* @__PURE__ */ React.createElement("svg", { viewBox: "0 0 740 440", "aria-label": "Interactive hospital directory", onPointerDown: (e) => {
      drag.current = [e.clientX, e.clientY, angle, tilt];
      moved.current = false;
    }, onPointerMove: (e) => {
      if (!drag.current || !e.buttons) return;
      const [x, y, a, t] = drag.current, dx = e.clientX - x, dy = e.clientY - y;
      if (Math.hypot(dx, dy) > 5) {
        moved.current = true;
        A(a + dx * 0.01);
        T(Math.min(0.94, Math.max(0.25, t + dy * 3e-3)));
      }
    }, onPointerUp: () => drag.current = null, onPointerCancel: () => drag.current = null }, /* @__PURE__ */ React.createElement("polygon", { points: points([[minX - 16, minY - 16], [maxX + 16, minY - 16], [maxX + 16, maxY + 16], [minX - 16, maxY + 16]].map((v) => project(...v, 0))), fill: "#d5e9df" }), site.roads?.map((road, i) => /* @__PURE__ */ React.createElement("polyline", { key: i, points: points(road.map(([x, y]) => project(x, y, 0))), fill: "none", stroke: "white", strokeWidth: 9 * k, strokeLinejoin: "round" })), [...list].sort((a, b) => depth(a[2] - b[2], a[3] - b[3])).map(drawBlock), chosen && !(focused && floors.length > 0) && /* @__PURE__ */ React.createElement("g", { onClick: () => {
      if (!moved.current) select(chosen);
    } }, /* @__PURE__ */ React.createElement("line", { x1: px, y1: py, x2: tx, y2: ty, stroke: "#b32f36", strokeWidth: "3" }), /* @__PURE__ */ React.createElement("circle", { cx: px, cy: py, r: "6", fill: "#af2031", stroke: "white" }), /* @__PURE__ */ React.createElement("rect", { x: tx - 119, y: ty - 19, width: "238", height: "38", rx: "10", fill: "#a92733" }), /* @__PURE__ */ React.createElement("text", { x: tx, y: ty + 6, textAnchor: "middle", fill: "white", fontSize: "16" }, id, " \xB7 ", chosen[1]))), /* @__PURE__ */ React.createElement("div", { className: "atlasTools" }, /* @__PURE__ */ React.createElement("button", { onClick: () => A(angle - 0.32) }, "\u21B6"), /* @__PURE__ */ React.createElement("button", { onClick: () => A(angle + 0.32) }, "\u21B7"), /* @__PURE__ */ React.createElement("button", { onClick: () => Z(Math.min(2, zoom + 0.2)) }, "+"), /* @__PURE__ */ React.createElement("button", { onClick: () => Z(Math.max(0.6, zoom - 0.2)) }, "\u2212"), /* @__PURE__ */ React.createElement("button", { onClick: reset }, "Reset"))), !inside && /* @__PURE__ */ React.createElement("p", null, "Drag to rotate and tilt. ", focused && floors.length ? "Select a floor label or a layer to open the directory." : "Select a building to zoom in."), focused && !floors.length && /* @__PURE__ */ React.createElement("p", null, "Floor and room details unavailable. Confirm your destination at the desk. ", /* @__PURE__ */ React.createElement("button", { onClick: reset }, "\u2190 Campus")), !focused && chosen && /* @__PURE__ */ React.createElement("button", { onClick: () => select(chosen) }, "Explore ", chosen[1], " \u2192"), !focused && /* @__PURE__ */ React.createElement("div", { className: "atlasChoices", style: { maxHeight: 175, overflow: "auto", marginTop: 14 } }, list.map((b) => /* @__PURE__ */ React.createElement("button", { "data-hot": b[0] === id, key: b[0], onClick: () => select(b) }, b[0], " \xB7 ", b[1]))));
  }
  const spots = [
    ["Main gate", "\u092E\u0941\u0916\u094D\u092F \u0926\u094D\u0935\u093E\u0930", 0, 4, "hospital entrance"],
    ["OPD", "\u0913\u092A\u0940\u0921\u0940", -3, -1, "outpatient department"],
    ["Pathology", "\u092A\u0948\u0925\u094B\u0932\u0949\u091C\u0940", 0, -1, "pathology laboratory"],
    ["Radiology", "\u0930\u0947\u0921\u093F\u092F\u094B\u0932\u0949\u091C\u0940", 3, -1, "radiology centre"],
    ["Pharmacy", "\u0926\u0935\u093E \u0915\u0940 \u0926\u0941\u0915\u093E\u0928", 3, 1, "pharmacy"],
    ["Dental", "\u0926\u0902\u0924 \u0935\u093F\u092D\u093E\u0917", -3, 1, "dental clinic"],
    ["Help desk", "\u0938\u0939\u093E\u092F\u0924\u093E \u0915\u0947\u0902\u0926\u094D\u0930", 0, 1, "hospital help desk"]
  ];
  const terms = [
    [/\bcbc\b|complete blood count|सीबीसी/i, "CBC", "\u092A\u0942\u0930\u094D\u0923 \u0930\u0915\u094D\u0924 \u0917\u0923\u0928\u093E", 2],
    [/x[ -]?ray|एक्स.?रे/i, "X-ray", "\u090F\u0915\u094D\u0938-\u0930\u0947", 3],
    [/\bmri\b|एमआरआई/i, "MRI", "\u090F\u092E\u0906\u0930\u0906\u0908", 3],
    [/\bct scan\b|सीटी स्कैन/i, "CT scan", "\u0938\u0940\u091F\u0940 \u0938\u094D\u0915\u0948\u0928", 3],
    [/\b(tab(let)?s?|caps?(ule)?s?|pharmacy|medicin(es|e)|syrup|mg|rx)\b|दवा|गोली/i, "Medicine reference", "\u0926\u0935\u093E \u0915\u093E \u0909\u0932\u094D\u0932\u0947\u0916", 4],
    [/dental|dentist|दंत/i, "Dental", "\u0926\u0902\u0924 \u091A\u093F\u0915\u093F\u0924\u094D\u0938\u093E", 5],
    [/follow[ -]?up|opd|ओपीडी/i, "OPD / follow-up", "\u0913\u092A\u0940\u0921\u0940 \u092F\u093E \u0905\u0917\u0932\u0940 \u092E\u0941\u0932\u093E\u0915\u093E\u0924", 1],
    [/help desk|सहायता/i, "Help desk", "\u0938\u0939\u093E\u092F\u0924\u093E \u0915\u0947\u0902\u0926\u094D\u0930", 6]
  ];
  function App() {
    const [hi, H] = S(false), [text, V] = S(""), [busy, B] = S(false), [msg, M] = S(""), [a, A] = S(0), [b, D] = S(4), [ready, R] = S(false), [preview, P] = S(""), [code, K] = S(""), [qr, Q] = S(""), [voice, W] = S(""), [target, U] = S(""), [exam, setExam] = S(null);
    const t = (en, h) => hi ? h : en;
    const name = (i) => spots[i][+hi];
    const matches = terms.filter(([re]) => re.test(text));
    const file = Ref(), cam = Ref(), map = Ref();
    function stop() {
      window.speechSynthesis?.cancel();
      W("");
    }
    function say(line, lang = hi) {
      stop();
      if (!window.speechSynthesis) return W(t("Voice unavailable", "\u0906\u0935\u093E\u091C\u093C \u0909\u092A\u0932\u092C\u094D\u0927 \u0928\u0939\u0940\u0902 \u0939\u0948"));
      const u = new SpeechSynthesisUtterance(line);
      u.lang = lang ? "hi-IN" : "en-IN";
      u.rate = 0.87;
      const local = speechSynthesis.getVoices().find((v) => v.localService && v.lang.startsWith(lang ? "hi" : "en"));
      if (local) u.voice = local;
      u.onerror = () => W(t("Check your device speech settings.", "\u0906\u0935\u093E\u091C\u093C \u0915\u0940 \u0938\u0947\u091F\u093F\u0902\u0917 \u091C\u093E\u0901\u091A\u0947\u0902\u0964"));
      speechSynthesis.speak(u);
    }
    function change(v) {
      stop();
      R(false);
      V(v);
    }
    async function scan(f) {
      if (!f || !confirm(t("Send this image to Groq for transcription? Use a sample without personal details.", "\u0907\u0938 \u092B\u093C\u094B\u091F\u094B \u0915\u094B \u092A\u0922\u093C\u0928\u0947 \u0915\u0947 \u0932\u093F\u090F Groq \u0915\u094B \u092D\u0947\u091C\u0947\u0902? \u0928\u093F\u091C\u0940 \u091C\u093E\u0928\u0915\u093E\u0930\u0940 \u0935\u093E\u0932\u0940 \u092B\u093C\u094B\u091F\u094B \u0928 \u092D\u0947\u091C\u0947\u0902\u0964"))) return;
      if (!f) return;
      B(true);
      change("");
      P("");
      M(t("Reading with Groq\u2026", "Groq \u0938\u0947 \u092A\u0922\u093C \u0930\u0939\u0947 \u0939\u0948\u0902\u2026"));
      try {
        if (f.size > 16e6) throw Error();
        const pic = await createImageBitmap(f), canvas = document.createElement("canvas");
        const r = Math.min(1, 2400 / Math.max(pic.width, pic.height));
        canvas.width = pic.width * r;
        canvas.height = pic.height * r;
        const ctx = canvas.getContext("2d");
        ctx.fillStyle = "#fff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(pic, 0, 0, canvas.width, canvas.height);
        pic.close();
        P(canvas.toDataURL("image/jpeg", 0.9));
        const body = await new Promise((done) => canvas.toBlob(done, "image/jpeg", 0.9));
        const res = await fetch("/scan", { method: "POST", body });
        if (!res.ok) throw Error();
        const lines = (await res.text()).trim();
        V(lines);
        M(lines ? t("Check every line against the image.", "\u0939\u0930 \u092A\u0902\u0915\u094D\u0924\u093F \u092E\u0942\u0932 \u092B\u093C\u094B\u091F\u094B \u0938\u0947 \u092E\u093F\u0932\u093E\u090F\u0901\u0964") : t("No readable text. Type below.", "\u092A\u093E\u0920 \u0928\u0939\u0940\u0902 \u092E\u093F\u0932\u093E\u0964 \u0928\u0940\u091A\u0947 \u0932\u093F\u0916\u0947\u0902\u0964"));
      } catch {
        M(t("Scan unavailable. Use a clear image under 16 MB or type below.", "\u0938\u094D\u0915\u0948\u0928 \u0928\u0939\u0940\u0902 \u0939\u0941\u0906\u0964 \u091B\u094B\u091F\u0940 \u0938\u093E\u092B\u093C \u092B\u093C\u094B\u091F\u094B \u091A\u0941\u0928\u0947\u0902 \u092F\u093E \u0928\u0940\u091A\u0947 \u0932\u093F\u0916\u0947\u0902\u0964"));
      } finally {
        B(false);
      }
    }
    function locate(v) {
      const m = /^(?:SS-DEMO-)?([0-6])$/i.exec(v.trim());
      if (!m) return Q(t("Use a demo marker 0\u20136.", "\u0966 \u0938\u0947 \u096C \u0924\u0915 \u0915\u093E \u0915\u094B\u0921 \u0921\u093E\u0932\u0947\u0902\u0964"));
      A(+m[1]);
      K("");
      Q(t("Start updated", "\u0936\u0941\u0930\u0941\u0906\u0924 \u092C\u0926\u0932\u0940") + " \xB7 " + name(+m[1]));
    }
    async function readQR(f) {
      if (!f) return;
      try {
        const detector = new BarcodeDetector({ formats: ["qr_code"] });
        const [item] = await detector.detect(f);
        locate(item.rawValue);
      } catch {
        Q(t("Enter the number printed under the QR.", "QR \u0915\u0947 \u0928\u0940\u091A\u0947 \u0915\u093E \u0928\u0902\u092C\u0930 \u0932\u093F\u0916\u0947\u0902\u0964"));
      }
    }
    const dest = target.trim() || spots[b][4] + " near me";
    E(() => {
      document.querySelector("#rx-text").value = ready ? text : "";
      document.querySelector("#rx-result").textContent = "";
    }, [ready, text]);
    E(() => {
      const sync = () => H(document.documentElement.lang === "hi");
      sync();
      const observer = new MutationObserver(sync);
      observer.observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
      return () => observer.disconnect();
    }, []);
    return /* @__PURE__ */ React.createElement("div", { className: "rxplus" }, /* @__PURE__ */ React.createElement("button", { onClick: () => {
      stop();
      H(!hi);
    } }, hi ? "English" : "\u0939\u093F\u0928\u094D\u0926\u0940"), /* @__PURE__ */ React.createElement("div", { className: "grid" }, /* @__PURE__ */ React.createElement("section", null, /* @__PURE__ */ React.createElement("h2", null, /* @__PURE__ */ React.createElement("b", null, "1"), t("Read prescription", "\u092A\u0930\u094D\u091A\u093E \u092A\u0922\u093C\u0947\u0902")), /* @__PURE__ */ React.createElement("div", { className: "row" }, /* @__PURE__ */ React.createElement("button", { className: "primary", disabled: busy, onClick: () => cam.current.click() }, t("Take photo", "\u092B\u093C\u094B\u091F\u094B \u0932\u0947\u0902")), /* @__PURE__ */ React.createElement("button", { disabled: busy, onClick: () => file.current.click() }, t("Upload image", "\u092B\u093C\u094B\u091F\u094B \u091A\u0941\u0928\u0947\u0902")), /* @__PURE__ */ React.createElement("button", { disabled: busy, onClick: async () => scan(await (await fetch("sample.jpg")).blob()) }, t("Try sample", "\u0928\u092E\u0942\u0928\u093E \u0926\u0947\u0916\u0947\u0902"))), [file, cam].map((ref, i) => /* @__PURE__ */ React.createElement("input", { key: i, hidden: true, ref, type: "file", accept: "image/*", capture: i ? "environment" : void 0, onChange: (e) => {
      scan(e.target.files[0]);
      e.target.value = "";
    } })), /* @__PURE__ */ React.createElement("p", null, t("Scans send your image to Groq. Use a demo image or type below. Check every line before use.", "\u0938\u094D\u0915\u0948\u0928 \u0915\u0947 \u0932\u093F\u090F \u092B\u093C\u094B\u091F\u094B Groq \u0915\u094B \u092D\u0947\u091C\u0940 \u091C\u093E\u090F\u0917\u0940\u0964 \u0928\u092E\u0942\u0928\u093E \u091A\u0941\u0928\u0947\u0902 \u092F\u093E \u0928\u0940\u091A\u0947 \u0932\u093F\u0916\u0947\u0902\u0964 \u0939\u0930 \u092A\u0902\u0915\u094D\u0924\u093F \u091C\u093E\u0901\u091A\u0947\u0902\u0964")), preview && /* @__PURE__ */ React.createElement("details", null, /* @__PURE__ */ React.createElement("summary", null, t("View original image", "\u092E\u0942\u0932 \u092B\u093C\u094B\u091F\u094B \u0926\u0947\u0916\u0947\u0902")), /* @__PURE__ */ React.createElement("img", { src: preview, width: "100%" })), /* @__PURE__ */ React.createElement("p", { role: "status" }, msg), /* @__PURE__ */ React.createElement("textarea", { "aria-label": "Prescription", disabled: busy, value: text, placeholder: t("Or type prescription text here\u2026", "\u092F\u093E \u092A\u0930\u094D\u091A\u0947 \u0915\u0940 \u091C\u093E\u0928\u0915\u093E\u0930\u0940 \u092F\u0939\u093E\u0901 \u0932\u093F\u0916\u0947\u0902\u2026"), onChange: (e) => change(e.target.value) }), /* @__PURE__ */ React.createElement("div", { className: "row" }, /* @__PURE__ */ React.createElement("button", { disabled: busy, onClick: () => {
      change("");
      P("");
      M("");
    } }, t("Clear scan", "\u092E\u093F\u091F\u093E\u090F\u0901")), /* @__PURE__ */ React.createElement("button", { disabled: !text.trim(), onClick: () => R(true), className: "primary" }, t("I checked the text", "\u092E\u0948\u0902\u0928\u0947 \u091C\u093E\u0901\u091A \u0932\u093F\u092F\u093E"))), ready && /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("p", null, t("Read-back uses your device voice. Only play checked text.", "\u0906\u0935\u093E\u091C\u093C \u0906\u092A\u0915\u0947 \u0921\u093F\u0935\u093E\u0907\u0938 \u0938\u0947 \u0906\u0924\u0940 \u0939\u0948\u0964 \u0915\u0947\u0935\u0932 \u091C\u093E\u0901\u091A\u093E \u0939\u0941\u0906 \u092A\u093E\u0920 \u0938\u0941\u0928\u0947\u0902\u0964")), /* @__PURE__ */ React.createElement("button", { onClick: () => say(text, /[\u0900-\u097F]/.test(text)) }, t("Listen to original", "\u092E\u0942\u0932 \u092A\u093E\u0920 \u0938\u0941\u0928\u0947\u0902"), " \u266B"), /* @__PURE__ */ React.createElement("button", { onClick: stop }, t("Stop", "\u0930\u094B\u0915\u0947\u0902"))), /* @__PURE__ */ React.createElement("hr", null), /* @__PURE__ */ React.createElement("h2", null, /* @__PURE__ */ React.createElement("b", null, "2"), t("Recognized services", "\u092A\u0939\u091A\u093E\u0928\u0940 \u0917\u0908 \u0938\u0947\u0935\u093E\u090F\u0901")), /* @__PURE__ */ React.createElement("p", null, t("Keywords only, including possible past or cancelled tests. Confirm orders and doses with your clinician.", "\u0915\u0947\u0935\u0932 \u0936\u092C\u094D\u0926\u094B\u0902 \u0915\u093E \u092E\u093F\u0932\u093E\u0928 \u0939\u0948\u0964 \u092A\u0941\u0930\u093E\u0928\u0947 \u092F\u093E \u0930\u0926\u094D\u0926 \u091F\u0947\u0938\u094D\u091F \u092D\u0940 \u0926\u093F\u0916 \u0938\u0915\u0924\u0947 \u0939\u0948\u0902\u0964 \u091C\u093E\u0901\u091A \u0914\u0930 \u0926\u0935\u093E \u0915\u0940 \u092E\u093E\u0924\u094D\u0930\u093E \u0921\u0949\u0915\u094D\u091F\u0930 \u0938\u0947 \u092A\u0942\u091B\u0947\u0902\u0964")), !ready ? /* @__PURE__ */ React.createElement("p", null, t("Review the text to unlock matches.", "\u0938\u0947\u0935\u093E\u090F\u0901 \u0926\u0947\u0916\u0928\u0947 \u0915\u0947 \u0932\u093F\u090F \u092A\u093E\u0920 \u0915\u0940 \u091C\u093E\u0901\u091A \u0915\u0930\u0947\u0902\u0964")) : /* @__PURE__ */ React.createElement(React.Fragment, null, !matches.length && /* @__PURE__ */ React.createElement("p", null, t("No known keywords. Select a destination manually.", "\u092E\u093F\u0932\u093E\u0928 \u0928\u0939\u0940\u0902 \u092E\u093F\u0932\u093E\u0964 \u091C\u0917\u0939 \u0916\u0941\u0926 \u091A\u0941\u0928\u0947\u0902\u0964")), matches.map(([re, en, h, i]) => /* @__PURE__ */ React.createElement("article", { key: en }, /* @__PURE__ */ React.createElement("strong", null, en, " \xB7 ", h), /* @__PURE__ */ React.createElement("p", null, text.split("\n").filter((v) => re.test(v)).join(" \u2022 ")), /* @__PURE__ */ React.createElement("button", { onClick: () => {
      D(i);
      setExam(en);
      U("");
      map.current.scrollIntoView({ behavior: "smooth" });
    } }, name(i), " \u2197"))), !!matches.length && /* @__PURE__ */ React.createElement("button", { onClick: () => say(matches.map((row) => row[hi ? 2 : 1] + ". " + name(row[3])).join(". ")) }, t("Listen to services", "\u0938\u0947\u0935\u093E\u090F\u0901 \u0938\u0941\u0928\u0947\u0902"), " \u266B"))), /* @__PURE__ */ React.createElement("section", { ref: map }, /* @__PURE__ */ React.createElement("h2", null, /* @__PURE__ */ React.createElement("b", null, "3"), t("Find your way", "\u0930\u093E\u0938\u094D\u0924\u093E \u0916\u094B\u091C\u0947\u0902")), /* @__PURE__ */ React.createElement("div", { className: "warn" }, t("Directory coverage varies. Confirm the exact location at the desk.", "\u0938\u0939\u0940 \u0938\u094D\u0925\u093E\u0928 \u0915\u0940 \u092A\u0941\u0937\u094D\u091F\u093F \u0905\u0938\u094D\u092A\u0924\u093E\u0932 \u092E\u0947\u0902 \u0915\u0930\u0947\u0902\u0964")), /* @__PURE__ */ React.createElement("div", { className: "pair" }, [a, b].map((v, i) => /* @__PURE__ */ React.createElement("label", { key: i }, i ? t("Destination", "\u092E\u0902\u091C\u093C\u093F\u0932") : t("Starting point", "\u0936\u0941\u0930\u0941\u0906\u0924"), /* @__PURE__ */ React.createElement("select", { value: v, onChange: (e) => {
      if (i) {
        D(+e.target.value);
        setExam(null);
        U("");
      } else A(+e.target.value);
    } }, spots.map((_, j) => i === 1 && j === 0 ? null : /* @__PURE__ */ React.createElement("option", { key: j, value: j }, name(j))))))), /* @__PURE__ */ React.createElement("button", { className: "primary", onClick: () => previewService(b, a, exam) }, t("Open hospital guide", "\u0905\u0938\u094D\u092A\u0924\u093E\u0932 \u0917\u093E\u0907\u0921"), " \u2197"), /* @__PURE__ */ React.createElement("button", { onClick: () => say(t("Selected destination: " + name(b), "\u091A\u0941\u0928\u0940 \u0939\u0941\u0908 \u091C\u0917\u0939 " + name(b))) }, t("Listen", "\u0938\u0941\u0928\u0947\u0902"), " \u266B"), /* @__PURE__ */ React.createElement("button", { onClick: stop }, "\u25A0"), /* @__PURE__ */ React.createElement("p", { role: "status" }, voice), /* @__PURE__ */ React.createElement("details", null, /* @__PURE__ */ React.createElement("summary", null, t("Set start with a QR marker", "QR \u0938\u0947 \u0936\u0941\u0930\u0941\u0906\u0924 \u091A\u0941\u0928\u0947\u0902")), /* @__PURE__ */ React.createElement("input", { type: "file", accept: "image/*", capture: "environment", onChange: (e) => {
      readQR(e.target.files[0]);
      e.target.value = "";
    } }), /* @__PURE__ */ React.createElement("div", { className: "row" }, /* @__PURE__ */ React.createElement("input", { placeholder: "SS-DEMO-1", value: code, onChange: (e) => K(e.target.value) }), /* @__PURE__ */ React.createElement("button", { onClick: () => locate(code) }, "OK")), /* @__PURE__ */ React.createElement("p", null, qr), /* @__PURE__ */ React.createElement("button", { onClick: () => window.print() }, t("Print demo markers", "\u0921\u0947\u092E\u094B \u0915\u094B\u0921 \u092A\u094D\u0930\u093F\u0902\u091F \u0915\u0930\u0947\u0902"))), /* @__PURE__ */ React.createElement("hr", null), /* @__PURE__ */ React.createElement("h2", null, t("Real-world directions", "\u0905\u0938\u0932\u0940 \u0930\u093E\u0938\u094D\u0924\u093E")), /* @__PURE__ */ React.createElement("p", null, t("Google Maps uses your location if permitted. Enter an exact place or choose a nearby result in Maps. No prescription is sent.", "\u0905\u0928\u0941\u092E\u0924\u093F \u092E\u093F\u0932\u0928\u0947 \u092A\u0930 Google Maps \u0906\u092A\u0915\u0940 \u091C\u0917\u0939 \u0907\u0938\u094D\u0924\u0947\u092E\u093E\u0932 \u0915\u0930\u0947\u0917\u093E\u0964 \u0938\u0939\u0940 \u092A\u0924\u093E \u0932\u093F\u0916\u0947\u0902 \u092F\u093E \u092A\u093E\u0938 \u0915\u0940 \u091C\u0917\u0939 \u091A\u0941\u0928\u0947\u0902\u0964 \u092A\u0930\u094D\u091A\u093E \u0928\u0939\u0940\u0902 \u092D\u0947\u091C\u093E \u091C\u093E\u090F\u0917\u093E\u0964")), /* @__PURE__ */ React.createElement("input", { className: "full", "aria-label": "Place", value: target, placeholder: dest, onChange: (e) => U(e.target.value) }), /* @__PURE__ */ React.createElement("div", { className: "row" }, /* @__PURE__ */ React.createElement("a", { className: "primary", href: "https://www.google.com/maps/dir/?api=1&travelmode=walking&destination=" + encodeURIComponent(dest), target: "_blank", rel: "noreferrer" }, t("Walking directions", "\u092A\u0948\u0926\u0932 \u0930\u093E\u0938\u094D\u0924\u093E"), " \u2197"), /* @__PURE__ */ React.createElement("a", { href: "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(dest), target: "_blank", rel: "noreferrer" }, t("Find nearby", "\u092A\u093E\u0938 \u092E\u0947\u0902 \u0916\u094B\u091C\u0947\u0902"), " \u2197")))), /* @__PURE__ */ React.createElement("div", { className: "print" }, codes.map((rows, i) => /* @__PURE__ */ React.createElement("div", { key: i }, /* @__PURE__ */ React.createElement("svg", { viewBox: "-4 -4 29 29" }, rows.map((line, y) => line.map((black, x) => black && /* @__PURE__ */ React.createElement("rect", { key: x, x, y, width: "1", height: "1" })))), spots[i][0], " \xB7 SS-DEMO-", i))));
  }
  const root = ReactDOM.createRoot(document.querySelector("#campus-root"));
  let pending = null;
  let version = 0;
  let start = 0;
  function previewService(b, a, exam) {
    if (!Storage.getProfile()?.selectedDetails) {
      document.querySelector('li[data-tab="hospitals"] button').click();
      return;
    }
    pending = b === 3 && ["MRI", "CT scan"].includes(exam) ? "imaging" : ["gate", "opd", "lab", "xray", "pharmacy", "dental", "help"][b];
    start = a;
    version++;
    document.querySelector('li[data-tab="checklist"] button').click();
  }
  window.openGuide = (profile) => {
    const h = profile.selectedDetails;
    root.render(h ? /* @__PURE__ */ React.createElement(BuildingMap, { key: h.id + "-" + version, profile, request: pending, start: pending ? start : 0 }) : null);
    pending = null;
  };
  if (location.hash === "#checklist" && Storage.getProfile()) window.openGuide(Storage.getProfile());
  ReactDOM.createRoot(document.querySelector("#reader-root")).render(/* @__PURE__ */ React.createElement(App, null));
})();
