/* Simple English <-> Hindi toggle. Covers the sidebar and the prescription card.
   Choice is saved in localStorage; window.PMJAY_LANG is read by the AI assistant and text-to-speech. */
(function () {
  const HI = {
    rx_title: "पर्ची (प्रिस्क्रिप्शन) पढ़ें",
    rx_intro: "डॉक्टर की पर्ची की फोटो डालें। हम फोन पर ही लिखावट पढ़ते हैं और बोलकर सुना सकते हैं। हाथ की लिखावट गलत पढ़ी जा सकती है, इसलिए टेक्स्ट जाँचकर सुधार लें।",
    rx_pick: "📄 पर्ची की फोटो चुनें",
    rx_ph: "पर्ची का टेक्स्ट यहाँ दिखेगा — आप इसे बदल सकते हैं।",
    rx_speak: "🔊 सुनें", rx_stop: "रोकें",
    rx_cmp_title: "जाँचें कि दुकान ने क्या दिया",
    rx_store_ph: "दुकान से मिली दवाइयों के नाम, हर लाइन में एक",
    rx_cmp: "नाम मिलाएँ",
    rx_warn: "यह सिर्फ़ दवा के नाम मिलाता है। खुराक की जाँच नहीं करता और डॉक्टर या फार्मासिस्ट की जगह नहीं लेता।"
  };
  const NAV = { overview: "AI सुझाव", hospitals: "अस्पताल", checklist: "मेरा अस्पताल",
    workflow: "अस्पताल में प्रक्रिया", arrival: "अस्पताल पहुँचने पर", medicines: "पर्चा", getcard: "कार्ड नहीं है? बनवाएँ", report: "मेरी रिपोर्ट", "ai-assistant": "AI सहायक" };

  function apply(lang) {
    window.PMJAY_LANG = lang;
    try { localStorage.setItem("pmjay_lang", lang); } catch (e) {}
    document.documentElement.lang = lang;
    document.querySelectorAll("[data-i18n]").forEach(el => {
      if (!el.dataset.en) el.dataset.en = el.textContent;
      el.textContent = lang === "hi" ? HI[el.dataset.i18n] : el.dataset.en;
    });
    document.querySelectorAll("[data-i18n-ph]").forEach(el => {
      if (!el.dataset.en) el.dataset.en = el.placeholder;
      el.placeholder = lang === "hi" ? HI[el.dataset.i18nPh] : el.dataset.en;
    });
    document.querySelectorAll("#sidebar-nav li[data-tab] button").forEach(btn => {
      const node = [...btn.childNodes].reverse().find(n => n.nodeType === 3);
      if (!node) return;
      if (!btn.dataset.en) btn.dataset.en = node.textContent;
      node.textContent = lang === "hi" ? " " + NAV[btn.parentElement.dataset.tab] : btn.dataset.en;
    });
    if (window.ArrivalAgent) ArrivalAgent.render();
    if (window.PMJAYHindi) PMJAYHindi.apply(lang);
    const t = document.getElementById("lang-toggle");
    if (t) t.textContent = lang === "hi" ? "English" : "हिन्दी";
  }

  document.addEventListener("DOMContentLoaded", () => {
    const nav = document.getElementById("sidebar-nav");
    if (nav) {
      const b = document.createElement("button");
      b.id = "lang-toggle"; b.type = "button"; b.className = "btn btn-secondary";
      b.style.margin = "12px 0";
      b.addEventListener("click", () => apply(window.PMJAY_LANG === "hi" ? "en" : "hi"));
      nav.after(b);
    }
    let saved = "en"; try { saved = localStorage.getItem("pmjay_lang") || "en"; } catch (e) {}
    apply(saved);
  });
})();
