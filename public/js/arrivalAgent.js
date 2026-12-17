/* "On Arrival" tab: a visual journey through the hospital desks.
   Shows how ready you are (ring), one dot per document at each desk (green = ticked, red = missing),
   and a one-line script for the help desk. Rule-based (no AI call), so it works offline. */
(function () {
  const HI = window.PMJAY_ARRIVAL_HI = {
    ready: "तैयार", missing: "कमी", allSet: "सब तैयार ✅", none: "इस डेस्क पर कुछ नहीं चाहिए",
    later: "आगे ज़रूरी", script: "हेल्प डेस्क पर कहें", docs: "दस्तावेज़",
    names: ["हेल्प डेस्क", "पहचान जाँच", "OPD", "डॉक्टर"],
    hints: ["प्रवेश के पास आरोग्य मित्र डेस्क खोजें।", "आधार और ई-कार्ड जाँचे जाते हैं।", "फोटो, फ़ोन (OTP), रेफ़रल पत्र।", "पुराने पर्चे और रिपोर्ट दिखाएँ।"]
  };
  const STEPS = [
    { n: 1, ico: "🪧", name: "Help desk",   hint: "Find the Aarogya Mitra desk near the entrance.", match: () => false },
    { n: 2, ico: "🪪", name: "ID check",    hint: "Aadhaar and e-card are verified.",                match: t => /aadhaar|e-card|ration|eligib|card/i.test(t) },
    { n: 3, ico: "🎫", name: "OPD",         hint: "Photo, phone (OTP), referral if any.",            match: t => /photo|phone|referral|opd/i.test(t) },
    { n: 4, ico: "🩺", name: "Doctor",      hint: "Show old prescriptions and reports.",              match: t => /prescription|report|discharge|test|history|medical/i.test(t) }
  ];
  let items = [], step = 1;
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const hi = () => window.PMJAY_LANG === "hi";
  const short = t => String(t).replace(/\s*\(.*?\)/g, "");
  try { step = parseInt(localStorage.getItem("pmjay_arrival_step")) || 1; } catch (e) {}

  function stepOf(item) { const s = STEPS.find(x => x.match(item.item + " " + (item.note || ""))); return s ? s.n : 2; }
  function state() { try { return Storage.getChecklistState() || {}; } catch (e) { return {}; } }

  function ring(pct) {
    const r = 34, c = 2 * Math.PI * r, off = c * (1 - pct / 100);
    return `<svg class="arr-ring" viewBox="0 0 80 80" aria-hidden="true">
      <circle cx="40" cy="40" r="${r}" fill="none" stroke="var(--line)" stroke-width="8"/>
      <circle cx="40" cy="40" r="${r}" fill="none" stroke="var(--success)" stroke-width="8" stroke-linecap="round"
        stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${off.toFixed(1)}" transform="rotate(-90 40 40)"/>
      <text x="40" y="45" text-anchor="middle" class="arr-ring-t">${pct}%</text></svg>`;
  }

  function render() {
    const root = $("arrival-root");
    if (!root) return;
    if (!items.length) { root.innerHTML = '<div class="card empty-state">Complete the intake first.</div>'; return; }
    const st = state();
    const have = items.filter(i => st[i.id]), miss = items.filter(i => !st[i.id]);
    const pct = Math.round(have.length / items.length * 100);
    const by = n => items.filter(i => stepOf(i) === n);
    const cur = STEPS.find(s => s.n === step) || STEPS[0];
    const dueNow = miss.filter(i => stepOf(i) === step);
    const later = miss.filter(i => stepOf(i) > step).length;
    const L = hi();

    const script = miss.length
      ? `Namaste. I am an Ayushman Card beneficiary. I don't have: ${miss.map(i => short(i.item)).join("; ")}. What can I use instead?`
      : "Namaste. I am an Ayushman Card beneficiary and all my documents are ready. Please guide me.";

    const path = STEPS.map((s, idx) => {
      const docs = by(s.n), m = docs.filter(i => !st[i.id]).length;
      const status = docs.length === 0 ? "none" : (m ? "miss" : "ok");
      const dots = docs.length ? docs.map(i => `<i class="${st[i.id] ? "on" : "off"}"></i>`).join("") : '<i class="nil"></i>';
      return `${idx ? `<span class="arr-link ${s.n <= step ? "done" : ""}"></span>` : ""}
        <button type="button" class="arr-node ${status} ${s.n === step ? "cur" : ""} js-arr-step" data-n="${s.n}">
          <span class="arr-ico">${s.ico}</span>
          <span class="arr-name">${L ? HI.names[idx] : s.name}</span>
          <span class="arr-dots">${dots}</span>
          ${m ? `<span class="arr-badge">${m}</span>` : ""}
        </button>`;
    }).join("");

    root.innerHTML = `
      <div class="card arr-top">
        ${ring(pct)}
        <div><div class="arr-big">${have.length}<small>/${items.length}</small></div>
          <div class="arr-sub">${L ? HI.docs : "documents ticked"}${miss.length ? "" : " · " + (L ? HI.allSet : "all set ✅")}</div></div>
      </div>
      <div class="card"><div class="arr-path">${path}</div></div>
      <div class="card">
        <p class="arr-hint"><b>${cur.ico} ${L ? HI.names[cur.n - 1] : esc(cur.name)}</b> — ${L ? HI.hints[cur.n - 1] : esc(cur.hint)}</p>
        <div class="arr-chips">${dueNow.length
          ? dueNow.map(i => `<span class="arr-chip miss" title="${esc(i.note || "")}">✗ ${esc(short(i.item))}</span>`).join("")
          : `<span class="arr-chip ok">✓ ${L ? HI.none : (by(cur.n).length ? "Everything here is ticked" : "No documents needed here")}</span>`}
          ${later ? `<span class="arr-chip later">+${later} ${L ? HI.later : "needed later"}</span>` : ""}</div>
      </div>
      <div class="card arr-say">
        <p class="arr-say-t">💬 ${L ? HI.script : "Say at the help desk"}</p>
        <p class="arr-quote">${esc(script)}</p>
        <div class="actions no-print">
          <button type="button" class="btn btn-secondary" id="arr-copy">Copy</button>
          <button type="button" class="btn btn-secondary" id="arr-speak">🔊</button>
        </div>
      </div>`;

    root.querySelectorAll(".js-arr-step").forEach(b => b.onclick = () => {
      step = +b.dataset.n; try { localStorage.setItem("pmjay_arrival_step", step); } catch (e) {} render();
    });
    $("arr-copy").onclick = () => { if (navigator.clipboard) navigator.clipboard.writeText(script); $("arr-copy").textContent = "Copied ✓"; };
    $("arr-speak").onclick = () => {
      if (!window.speechSynthesis) return;
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(script); u.lang = hi() ? "hi-IN" : "en-IN"; u.rate = 0.9; speechSynthesis.speak(u);
    };
  }

  window.ArrivalAgent = { setItems(list) { items = list || []; render(); }, render };
  document.addEventListener("change", e => { if (e.target.closest && e.target.closest("#checklist-container")) render(); });
  document.addEventListener("DOMContentLoaded", () => {
    const li = document.querySelector('[data-tab="arrival"]');
    if (li) li.addEventListener("click", render);
  });
})();
