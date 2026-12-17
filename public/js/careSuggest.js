/* "What do you need care for?" - suggestions while typing (first page), the same idea as the location suggestions.
   Entirely on this device: nothing is sent anywhere. Matches the start of the name or of any alias (English, Hindi,
   Hinglish), and tolerates small spelling mistakes ("pnemonia" -> Pneumonia).
   The department tag on each suggestion comes from mapCareNeedToSpecialty() in js/specialtyMapper.js, so what you see is
   exactly the department the plan will use. Needs js/specialtyMapper.js loaded first (uses editDistance()).
   Free text is still allowed: a rarer problem that is not in this list is checked online when the form is submitted. */
(function () {
  // [name shown, aliases (comma separated; extra words people may type)]
  const LIST = [
    // Heart
    ["Chest pain", "seene mein dard, सीने में दर्द, heart pain"], ["Heart attack", "cardiac arrest, dil ka daura"], ["High blood pressure", "hypertension, bp, high bp"],
    ["Low blood pressure", "low bp, hypotension"], ["Palpitations", "irregular heartbeat, fast heartbeat"], ["Heart failure", "swollen legs heart"],
    ["Heart checkup", "cardiac checkup, ecg"], ["Angioplasty / bypass", "heart surgery, stent"],
    // Bones
    ["Broken arm", "fracture, haddi tootna, हड्डी टूटना"], ["Broken leg", "fracture, haddi tootna"], ["Fracture", "broken bone, haddi"], ["Back pain", "kamar dard, कमर दर्द, lower back"],
    ["Knee pain", "ghutne mein dard, घुटने का दर्द"], ["Joint pain", "jodon ka dard, जोड़ों का दर्द"], ["Arthritis", "gathiya, गठिया, joint swelling"], ["Neck pain", "gardan dard, गर्दन दर्द, cervical"],
    ["Shoulder pain", "kandha dard, frozen shoulder"], ["Slipped disc", "slip disc, disc problem"], ["Sprain", "twisted ankle, muscle pull"], ["Knee replacement", "knee surgery"],
    ["Hip replacement", "hip surgery"], ["Sciatica", "leg nerve pain"], ["Osteoporosis", "weak bones"], ["Spine problem", "spondylosis, spondylitis"],
    // Children
    ["Child fever", "bachche ko bukhar, baby fever"], ["Child vaccination", "baby vaccine, tikakaran, टीकाकरण"], ["Newborn checkup", "new baby, shishu"], ["Child cough and cold", "bachche ko khansi"],
    ["Child not eating", "malnutrition, kuposhan"], ["Baby jaundice", "newborn jaundice, piliya"],
    // Women
    ["Pregnancy checkup", "garbh, गर्भावस्था, antenatal, pregnant"], ["Delivery", "prasav, प्रसव, childbirth, labour"], ["C-section", "caesarean, cesarean"], ["Periods problem", "menstrual, mahwari, irregular periods"],
    ["PCOS", "pcod, ovary cyst"], ["Fibroids", "uterus lump, uterine"], ["Miscarriage", "abortion, bleeding pregnancy"], ["Menopause", "hot flashes"], ["Infertility", "not able to conceive, ivf"],
    // Ear nose throat
    ["Ear pain", "earache, kaan dard, कान दर्द, ear infection"], ["Hearing loss", "deaf, kam sunai dena, tinnitus"], ["Sinusitis", "blocked nose, sinus"], ["Tonsillitis", "tonsil, swollen tonsils"],
    ["Sore throat", "gala dard, गले में दर्द, throat pain"], ["Nosebleed", "naak se khoon"],
    // Eyes
    ["Eye checkup", "aankh ki jaanch, आँखों की जाँच, eye test, vision test"], ["Cataract", "motiyabind, मोतियाबिंद"], ["Blurred vision", "blurry eyes, dhundhla dikhna"], ["Glaucoma", "eye pressure"],
    ["Red eye", "conjunctivitis, eye infection"], ["Eye pain", "aankh dard, आँख दर्द"],
    // Kidney / urine
    ["Kidney failure", "gurda kharab, किडनी"], ["Dialysis", "kidney dialysis"], ["Kidney stone", "pathri, पथरी, renal stone"], ["Urine infection", "uti, burning urination, peshab mein jalan"],
    ["Prostate problem", "enlarged prostate"],
    // Cancer
    ["Cancer", "कैंसर, tumor, tumour, chemotherapy"], ["Brain tumour", "brain tumor, tumor in brain"], ["Breast cancer", "breast lump"], ["Lung cancer", "cancer in lungs"], ["Blood cancer", "leukemia, leukaemia, lymphoma"],
    ["Mouth cancer", "oral cancer, tobacco cancer"], ["Cervical cancer", "cancer of cervix"], ["Chemotherapy", "chemo, radiation therapy"], ["Lump in body", "gaanth, गांठ, swelling lump"],
    // Brain and nerves
    ["Headache", "sar dard, सिर दर्द, sir dard, head pain"], ["Migraine", "माइग्रेन, one side headache"], ["Epilepsy", "fits, seizure, mirgi, मिर्गी"], ["Stroke", "brain stroke, lakwa, लकवा, paralysis"],
    ["Paralysis", "lakwa, लकवा, cannot move"], ["Dizziness", "chakkar, चक्कर, vertigo"], ["Numbness", "tingling, sunn hona"], ["Parkinson's disease", "tremor, shaking hands"], ["Memory loss", "dementia, alzheimer"],
    // Skin
    ["Skin rash", "rashes, daane, chamdi, त्वचा"], ["Skin allergy", "allergy, एलर्जी, hives"], ["Itching", "khujli, खुजली"], ["Acne", "pimples, muhase"], ["Hair fall", "hair loss, baldness"],
    ["Fungal infection", "ringworm, daad, दाद"], ["Psoriasis", "scaly skin"], ["Eczema", "dry itchy skin"], ["Vitiligo", "white patches, safed daag"],
    // Mind
    ["Depression", "डिप्रेशन, sadness, low mood"], ["Anxiety", "tension, ghabrahat, panic"], ["Stress", "तनाव, mental stress"], ["Sleep problem", "insomnia, neend nahi aati, नींद"], ["Addiction", "nasha, नशा, alcohol, drug abuse"],
    // Surgery
    ["Hernia", "हर्निया, swelling in groin"], ["Appendicitis", "appendix, pain right lower stomach"], ["Gallstones", "gallbladder stone, pitte ki pathri"], ["Piles", "bawaseer, बवासीर, hemorrhoids"],
    ["Surgery / operation", "operation, ऑपरेशन, सर्जरी"], ["Goitre", "thyroid swelling, neck swelling"], ["Varicose veins", "swollen veins leg"],
    // Emergency
    ["Accident", "road accident, hadsa, हादसा"], ["Burn injury", "jalna, burn, aag"], ["Snake bite", "saanp, साँप, सांप काटना"], ["Dog bite", "kutta kaatna, rabies"], ["Heavy bleeding", "khoon beh raha, bleeding"],
    ["Poisoning", "zeher, overdose"], ["Head injury", "sir pe chot, fall on head"], ["Unconscious", "fainting, behosh"],
    // Everyday illnesses
    ["Fever", "bukhar, बुखार, high temperature"], ["Viral fever", "flu, body ache fever"], ["Cold and cough", "khansi, खांसी, zukam, जुकाम, sardi, सर्दी"], ["Pneumonia", "lung infection, chest infection, निमोनिया"],
    ["Bronchitis", "chest congestion"], ["Asthma", "dama, दमा, wheezing"], ["Breathing problem", "saans lene mein takleef, सांस, shortness of breath, breathless"], ["Tuberculosis (TB)", "tb, टीबी, kshay"],
    ["Diabetes", "sugar, शुगर, डायबिटीज, high sugar"], ["Thyroid problem", "thyroid, थायराइड, hypothyroid"], ["Typhoid", "enteric fever"], ["Malaria", "मलेरिया, fever with chills"], ["Dengue", "डेंगू, platelets low"],
    ["Chikungunya", "joint pain fever"], ["Jaundice", "piliya, पीलिया, yellow eyes"], ["Hepatitis", "liver infection"], ["Fatty liver", "liver problem"], ["Stomach pain", "pet dard, पेट दर्द, abdominal pain"],
    ["Vomiting", "ulti, उल्टी, nausea"], ["Loose motions", "dast, दस्त, diarrhoea, diarrhea"], ["Acidity", "gastric, gas, seene mein jalan, acid reflux"], ["Constipation", "kabz, hard stool"],
    ["Body ache", "badan dard, body pain"], ["Weakness", "kamzori, कमजोरी, tiredness, fatigue"], ["Anaemia", "anemia, low hemoglobin, khoon ki kami"], ["COVID-19", "corona, covid"],
    ["Cholesterol", "high cholesterol, lipid"], ["Chickenpox", "chicken pox, mata"], ["Measles", "khasra"], ["General checkup", "health checkup, full body checkup, चेकअप"], ["Swelling", "sujan, सूजन, swollen feet"]
  ];

  const ICON = { "Cardiology": "❤️", "Orthopedics": "🦴", "Pediatrics": "🧒", "Gynecology & Obstetrics": "🤰", "ENT": "👂", "Ophthalmology": "👁️", "Nephrology": "💧", "Urology": "💧",
    "Oncology": "🎗️", "Neurology": "🧠", "Dermatology": "🧴", "Psychiatry": "💭", "General Surgery": "🩹", "Emergency & Trauma": "🚑", "General Medicine": "🩺" };

  const WORD = /[a-z0-9\u0900-\u097F]+/g;
  const words = s => String(s).toLowerCase().match(WORD) || [];
  const DATA = LIST.map(([name, alias]) => ({
    name, alias, nameLow: name.toLowerCase(), aliasLow: alias.toLowerCase(),
    nameWords: words(name), allWords: words(name + " " + alias),
    aliasList: alias.toLowerCase().split(",").map(a => a.trim())
  }));

  /** token t is the start of word w, or (t >= 4 letters) one small slip away from the start of w (a wrong, missing or extra letter) */
  function prefixHit(t, w) {
    if (w.startsWith(t)) return 1;
    if (t.length < 4 || !/^[a-z]+$/.test(t) || typeof editDistance !== "function") return 0;
    const allow = t.length >= 7 ? 2 : 1;
    for (let n = t.length - 1; n <= t.length + 1; n++) if (n >= 3 && w.length >= n && editDistance(t, w.slice(0, n)) <= allow) return 2;
    return 0;
  }

  function score(e, q, tokens) {
    if (e.nameLow.startsWith(q)) return 0;
    if (e.aliasList.some(a => a.startsWith(q))) return 1;
    let worst = 0;
    for (const t of tokens) {                                   // every typed word must begin some word of the name / aliases
      let best = 0;
      for (const w of e.allWords) { const h = prefixHit(t, w); if (h && (!best || h < best)) best = h; if (best === 1) break; }
      if (!best) return -1;
      worst = Math.max(worst, best);
    }
    return worst === 1 ? 2 : 4;                                 // 2 = typed words start name/alias words, 4 = needed spelling tolerance
  }

  /** Up to `max` suggestions for what the person has typed so far: [{name, dept, icon, hint}] */
  window.suggestCareNeeds = function (text, max) {
    const q = String(text || "").toLowerCase().replace(/\s+/g, " ").trim();
    if (q.length < 2) return [];
    const tokens = words(q);
    if (!tokens.length) return [];
    const out = [];
    DATA.forEach(e => { const s = score(e, q, tokens); if (s >= 0) out.push({ e, s }); });
    const exact = out.filter(x => x.s <= 2);                    // spelling-tolerant matches only help when nothing matches as typed (otherwise they are noise)
    const use = exact.length ? exact : out;
    use.sort((a, b) => a.s - b.s || a.e.name.length - b.e.name.length);
    return use.slice(0, max || 7).map(({ e }) => {
      const m = typeof mapCareNeedToSpecialty === "function" ? mapCareNeedToSpecialty(e.name) : { specialty: "General Medicine" };
      return { name: e.name, dept: m.specialty, icon: ICON[m.specialty] || "🩺", hint: e.aliasList.filter(a => /^[a-z' ]+$/.test(a)).slice(0, 2).join(" · ") };
    });
  };
  window.CARE_SUGGEST_COUNT = DATA.length;
})();
