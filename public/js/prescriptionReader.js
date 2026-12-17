/* Prescription reader: photo -> on-device OCR (Tesseract.js) -> editable text -> read aloud
   (browser speechSynthesis) -> compare medicine NAMES with what the store gave. No dosage checks. */
(function () {
  const $ = id => document.getElementById(id);
  const norm = s => s.toLowerCase().replace(/[^a-z\s]/g, " ").replace(/\b(tab|tablet|cap|capsule|syrup|mg|ml|inj|drops)\b/g, " ");

  function lev(a, b) {
    const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
    for (let j = 1; j <= b.length; j++) d[0][j] = j;
    for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return d[a.length][b.length];
  }
  const similar = (a, b) => a === b || (Math.min(a.length, b.length) >= 5 && lev(a, b) <= 1);

  document.addEventListener("DOMContentLoaded", () => {
    if (!$("rx-card")) return;

    $("rx-file").addEventListener("change", async e => {
      const file = e.target.files[0];
      if (!file) return;
      if (window.PMJAY_scanImageFile && window.MedicineAI && MedicineAI.available()) {
        $("rx-status").textContent = "🧠 AI is reading the prescription and comparing prices (see below)…";
        const out = await window.PMJAY_scanImageFile(file);
        if (out && out.text) { $("rx-text").value = out.text; $("rx-status").textContent = "Done. Check the medicine names, then see price comparison in the results below."; return; }
      }
      if (typeof Tesseract === "undefined") { $("rx-status").textContent = "OCR library did not load — check your internet connection."; return; }
      $("rx-status").textContent = "Reading text…";
      const worker = await Tesseract.createWorker("eng", 1, {
        logger: m => { if (m.status === "recognizing text") $("rx-status").textContent = "Reading text… " + Math.round(m.progress * 100) + "%"; }
      });
      try {
        const { data } = await worker.recognize(file);
        $("rx-text").value = (data.text || "").trim();
        $("rx-status").textContent = data.text.trim() ? "Done. Please check and correct the text." : "Could not read any text. Try a clearer, well-lit photo.";
      } catch (err) { $("rx-status").textContent = "Could not read the photo. Please try again."; }
      finally { await worker.terminate(); }
    });

    $("rx-speak").addEventListener("click", () => {
      const text = $("rx-text").value.trim();
      if (!text || !window.speechSynthesis) return;
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = window.PMJAY_LANG === "hi" ? "hi-IN" : "en-IN";
      u.rate = 0.9;
      speechSynthesis.speak(u);
    });
    $("rx-stop").addEventListener("click", () => window.speechSynthesis && speechSynthesis.cancel());

    $("rx-compare").addEventListener("click", () => {
      const rxWords = norm($("rx-text").value).split(/\s+/).filter(w => w.length >= 4);
      const lines = $("rx-store").value.split("\n").map(l => l.trim()).filter(Boolean);
      if (!rxWords.length || !lines.length) { $("rx-result").textContent = "Add the prescription text and the store's medicine names first."; return; }
      $("rx-result").innerHTML = lines.map(line => {
        const words = norm(line).split(/\s+/).filter(w => w.length >= 4);
        const ok = words.some(w => rxWords.some(r => similar(w, r)));
        const safe = line.replace(/[<>&]/g, "");
        return ok ? `<p>✅ <b>${safe}</b> — name found on the prescription.</p>`
                  : `<p>⚠️ <b>${safe}</b> — not found on the prescription. Please ask your doctor or pharmacist before using it.</p>`;
      }).join("");
    });
  });
})();
