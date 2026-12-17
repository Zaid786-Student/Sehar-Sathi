/* Visit-time reminder: the beneficiary enters the hospital visit time BEFORE ticking any document.
   When the visit time arrives, an alarm (sound + popup + browser notification + vibration) lists every
   document that is still NOT ticked. All data stays on the device (localStorage).
   Note: a web page can only ring while it is open (or installed/kept in background). */
(function () {
  const RETICK_MIN = 2;                        // after "I'll tick now": ring again in 2 min if still unticked
  const SNOOZE_MIN = 5;                        // snooze length
  const NEXT_KEY = "pmjay_alarm_next_v2";      // when the alarm should ring next (ms timestamp)
  let items = [], beepTimer = null, audioCtx = null;
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  function getVisit() { const p = Storage.getProfile() || {}; return p.visitTime ? new Date(p.visitTime) : null; }
  function missing() { const st = Storage.getChecklistState() || {}; return items.filter(i => !st[i.id]); }
  function getNext() { try { const v = Number(localStorage.getItem(NEXT_KEY)); return v > 0 ? v : null; } catch (e) { return null; } }
  function setNext(ts) { try { ts ? localStorage.setItem(NEXT_KEY, String(ts)) : localStorage.removeItem(NEXT_KEY); } catch (e) {} }
  function fmtLeft(ms) {
    if (ms <= 0) return "visit time has arrived";
    const m = Math.round(ms / 60000), h = Math.floor(m / 60);
    return (h ? h + " h " : "") + (m % 60) + " min left";
  }
  function fmtDate(d) { return d.toLocaleString([], { dateStyle: "medium", timeStyle: "short" }); }

  /* ---------- alarm ---------- */
  function beepOnce() {
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      [880, 660, 880].forEach((f, i) => {
        const o = audioCtx.createOscillator(), g = audioCtx.createGain();
        o.frequency.value = f; o.type = "square"; g.gain.value = 0.15;
        o.connect(g); g.connect(audioCtx.destination);
        o.start(audioCtx.currentTime + i * 0.35); o.stop(audioCtx.currentTime + i * 0.35 + 0.25);
      });
    } catch (e) {}
    try { navigator.vibrate && navigator.vibrate([300, 150, 300]); } catch (e) {}
  }
  function stopAlarm() { clearInterval(beepTimer); beepTimer = null; const m = $("rem-modal"); if (m) m.remove(); }

  function ring(visit, miss) {
    stopAlarm(); setNext(null);
    const left = fmtLeft(visit - Date.now());
    const names = miss.map(i => i.item.replace(/\s*\(.*?\)/g, ""));
    const m = document.createElement("div");
    m.id = "rem-modal"; m.setAttribute("role", "alertdialog"); m.setAttribute("aria-modal", "true");
    m.style.cssText = "position:fixed;inset:0;background:rgba(0,0,0,.6);z-index:99999;display:flex;align-items:center;justify-content:center;padding:16px;";
    m.innerHTML = `<div style="background:#fff;border-radius:14px;max-width:440px;width:100%;padding:20px;box-shadow:0 10px 40px rgba(0,0,0,.4);">
      <h2 style="margin:0 0 6px;color:#b3261e;">⏰ Hospital visit reminder</h2>
      <p style="margin:0 0 10px;"><b>${esc(left)}</b> — ${esc(fmtDate(visit))}</p>
      <p style="margin:0 0 6px;"><b>These documents are still NOT packed:</b></p>
      <ul style="margin:0 0 14px;padding-left:20px;">${names.map(n => `<li>${esc(n)}</li>`).join("")}</ul>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <button type="button" class="btn btn-primary" id="rem-go">✅ Tick karne jaa raha hoon</button>
        <button type="button" class="btn btn-secondary" id="rem-snooze">😴 Snooze ${SNOOZE_MIN} min</button>
      </div></div>`;
    document.body.appendChild(m);
    beepOnce(); beepTimer = setInterval(beepOnce, 4000);
    Storage.logActivity("alarm", "Alarm rang — " + miss.length + " document(s) not ticked");
    // Option 1: go tick the documents -> alarm rings again after 2 min if anything is still unticked
    $("rem-go").onclick = () => { Storage.logActivity("alarm", "Alarm: chose “Tick karne jaa raha hoon”"); stopAlarm(); setNext(Date.now() + RETICK_MIN * 60000); location.hash = "#checklist"; if (window.showTab) showTab("checklist"); };
    // Option 2: snooze
    $("rem-snooze").onclick = () => { Storage.logActivity("alarm", "Alarm: snoozed " + SNOOZE_MIN + " min"); stopAlarm(); setNext(Date.now() + SNOOZE_MIN * 60000); };

    try {
      if ("Notification" in window && Notification.permission === "granted")
        new Notification("Ayushman Card: documents missing (" + left + ")", { body: names.join(", "), tag: "pmjay-reminder", requireInteraction: true });
    } catch (e) {}
  }

  /* ---------- scheduler ---------- */
  /* The alarm rings ONLY when the visit time arrives (never while the user is still setting
     the time / ticking). After that it repeats only via the two popup buttons. */
  function check() {
    renderStatus();
    const visit = getVisit(); if (!visit) return;
    if (!missing().length) { stopAlarm(); setNext(null); return; }
    const next = getNext();
    if (!next || Date.now() < next) return;
    if ($("rem-modal")) return;                               // already ringing
    ring(visit, missing());
  }

  /* ---------- UI card on the checklist tab ---------- */
  function renderStatus() {
    const el = $("visit-status"); if (!el) return;
    const v = getVisit(), miss = missing();
    if (window.PMJAY_refreshStats) PMJAY_refreshStats();
    if (!v) { el.innerHTML = "⚠ Set the visit time first — then you can tick documents."; el.style.color = "#b3261e"; return; }
    el.style.color = "";
    el.innerHTML = `<b>${esc(fmtDate(v))}</b> · ${esc(fmtLeft(v - Date.now()))} · ` +
      (miss.length ? `<b style="color:#b3261e;">${miss.length} not ticked — alarm at visit time</b>` : `<b style="color:#1b7f3b;">all ticked ✅</b>`);
  }
  function initCard() {
    const inp = $("visit-time"), btn = $("visit-save"); if (!inp) return;
    const pad = n => String(n).padStart(2, "0"), n = new Date();
    inp.min = `${n.getFullYear()}-${pad(n.getMonth() + 1)}-${pad(n.getDate())}T${pad(n.getHours())}:${pad(n.getMinutes())}`;
    const v = getVisit(); if (v) inp.value = `${v.getFullYear()}-${pad(v.getMonth() + 1)}-${pad(v.getDate())}T${pad(v.getHours())}:${pad(v.getMinutes())}`;
    btn.onclick = () => {
      if (!inp.value) { inp.focus(); return; }
      const d = new Date(inp.value);
      if (isNaN(d) || d < new Date()) { alert("Please choose a future date and time."); inp.focus(); return; }
      Storage.saveProfile({ visitTime: d.toISOString() });
      Storage.logActivity("visit", "Set hospital visit time: " + fmtDate(d));
      setNext(d.getTime());                                   // ring exactly at the visit time
      if ("Notification" in window && Notification.permission === "default") Notification.requestPermission();
      beepAudioUnlock(); renderStatus(); check();
      btn.textContent = "Saved ✓"; setTimeout(() => btn.textContent = "Save time", 1500);
    };
  }
  function beepAudioUnlock() { try { audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)(); audioCtx.resume(); } catch (e) {} }

  /* Gate: no ticking until a visit time exists. Returns true if tick is allowed. */
  function requireVisitTime() {
    if (getVisit()) return true;
    const inp = $("visit-time"); renderStatus();
    if (inp) { inp.scrollIntoView({ behavior: "smooth", block: "center" }); inp.focus(); }
    alert("Please enter your hospital visit time first, then tick your documents.");
    return false;
  }

  window.Reminder = {
    setItems(list) { items = list || []; renderStatus(); check(); },
    requireVisitTime, refresh() { renderStatus(); check(); }
  };
  document.addEventListener("DOMContentLoaded", () => { initCard(); renderStatus(); });
  setInterval(check, 30000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) check(); });
})();
