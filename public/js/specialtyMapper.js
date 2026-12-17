/* Keyword router: plain-language care need -> hospital department.
   This is a department match, not a diagnosis — it never assesses
   severity or suggests a treatment.
   Understands English, Hindi (Devanagari) and common Hinglish words. */

const SPECIALTY_KEYWORDS = [{specialty:"Sports Medicine",keywords:["sports medicine","sports injury"]},{specialty:"Physiotherapy",keywords:["physiotherapy"]},{specialty:"Endocrinology",keywords:["endocrinology"]},{specialty:"Gastroenterology",keywords:["gastroenterology"]},{specialty:"Dentistry",keywords:["dental","dentist","tooth","toothache","teeth","daant","दांत","दाँत"]},
  { specialty: "Cardiology", keywords: ["chest pain", "heart", "cardiac", "bp", "blood pressure", "palpitation", "breathless", "seene", "सीने", "दिल", "हृदय"] },
  { specialty: "Orthopedics", keywords: ["fracture", "broken", "bone", "joint", "knee", "back pain", "spine", "sprain", "arthritis", "haddi", "kamar dard", "ghutna", "हड्डी", "घुटन", "कमर दर्द", "जोड़"] },
  { specialty: "Pediatrics", keywords: ["child", "baby", "infant", "kid", "newborn", "vaccination", "bachcha", "bachha", "bacche", "bachche", "shishu", "बच्चा", "बच्चे", "शिशु", "टीकाकरण"] },
  { specialty: "Gynecology & Obstetrics", keywords: ["pregnan", "delivery", "maternity", "period", "menstrual", "gynae", "gynec", "women's health", "garbh", "mahwari", "prasav", "गर्भ", "माहवारी", "प्रसव", "डिलीवरी"] },
  { specialty: "ENT", keywords: ["ear", "nose", "throat", "sinus", "hearing", "tonsil", "kaan", "naak", "gala", "कान", "नाक", "गला"] },
  { specialty: "Ophthalmology", keywords: ["eye", "vision", "cataract", "sight", "aankh", "aankhon", "nazar", "आंख", "आँख", "नज़र", "मोतियाबिंद"] },
  { specialty: "Nephrology", keywords: ["kidney", "dialysis", "urine", "renal", "peshab", "gurda", "किडनी", "गुर्दा", "पेशाब"] },
  { specialty: "Urology", keywords: ["urology", "prostate", "bladder", "stone", "पथरी", "प्रोस्टेट"] },
  { specialty: "Oncology", keywords: ["cancer", "tumor", "tumour", "oncology", "chemo", "कैंसर", "ट्यूमर"] },
  { specialty: "Neurology", keywords: ["headache", "migraine", "seizure", "stroke", "numbness", "nerve", "sar dard", "sir dard", "sardard", "chakkar", "dizz", "paralysis", "lakwa", "सिर दर्द", "सरदर्द", "चक्कर", "लकवा", "दौरा", "माइग्रेन"] },
  { specialty: "Dermatology", keywords: ["skin", "rash", "allergy", "acne", "pimple", "khujli", "chamdi", "fungal", "त्वचा", "खुजली", "एलर्जी", "दाद"] },
  { specialty: "Psychiatry", keywords: ["mental health", "depression", "anxiety", "stress", "sleep problem", "tension", "addiction", "nasha", "तनाव", "डिप्रेशन", "नशा", "नींद"] },
  { specialty: "General Surgery", keywords: ["surgery", "operation", "hernia", "appendix", "gallbladder", "ऑपरेशन", "सर्जरी", "हर्निया"] },
  { specialty: "Emergency & Trauma", keywords: ["accident", "emergency", "trauma", "burn", "bleeding", "injury", "snake bite", "chot", "hadsa", "saanp", "चोट", "हादसा", "दुर्घटना", "खून बह", "साँप", "सांप"] },
  // Everyday illnesses: genuinely a care need, handled by General Medicine (so they are a real match, not "no match").
  { specialty: "General Medicine", keywords: ["fever", "cold", "cough", "flu", "viral", "infection", "diabet", "sugar", "thyroid", "weakness", "weak", "fatigue", "tired",
      "vomit", "nausea", "diarrh", "loose motion", "stomach", "gastric", "acidity", "gas", "jaundice", "typhoid", "malaria", "dengue", "chikungunya",
      "tb", "tuberculosis", "covid", "asthma", "cholesterol", "anemia", "anaemia", "hepatitis", "liver", "dehydration", "swelling", "body ache", "bodyache",
      "pain", "painful", "ache", "checkup", "check up", "health check", "consult", "doctor", "medicine", "treatment", "sick", "ill", "illness", "disease",
      "bukhar", "bukhaar", "khansi", "khasi", "zukam", "dard", "ulti", "dast", "pet dard", "pet", "kamzori", "bimar", "bimari", "ilaj", "sujan", "piliya",
      "बुखार", "खांसी", "खाँसी", "जुकाम", "सर्दी", "दर्द", "पेट", "उल्टी", "दस्त", "कमज़ोरी", "कमजोरी", "बीमार", "बीमारी", "इलाज", "सूजन", "पीलिया", "डायबिटीज", "शुगर", "थायराइड", "चेकअप", "जांच", "टीबी", "डेंगू", "मलेरिया"] }
];


/* Many more conditions, tests and procedures (English + Hinglish) so common diseases are recognised instantly, without a web check.
   They are added to the lists above, so the department order (Cardiology first ... General Medicine last) is unchanged. */
const EXTRA_KEYWORDS = {
  "Cardiology": ["heart attack", "hypertension", "angina", "cardio", "bypass", "angioplasty", "arrhythmia", "heart failure", "pacemaker", "high bp", "low bp", "cholesterol block", "dil ki", "दिल का दौरा"],
  "Orthopedics": ["osteo", "ligament", "slip disc", "slipped disc", "scoliosis", "hip replacement", "knee replacement", "shoulder", "neck pain", "tendon", "acl", "gout", "dislocat", "cervical spondylosis", "spondyl", "sciatica", "orthopedic", "orthopaedic", "plaster", "कंधा", "गर्दन दर्द"],
  "Pediatrics": ["pediatric", "paediatric", "polio", "rickets", "malnutrition", "growth problem", "toddler", "child fever", "bachon"],
  "Gynecology & Obstetrics": ["pcos", "pcod", "fibroid", "ovar", "uterus", "uterine", "cervical cancer", "breast pain", "endometriosis", "miscarriage", "abortion", "c section", "caesarean", "cesarean", "infertil", "menopause", "white discharge", "leucorrhoea", "vaginal", "labour", "labor pain", "ivf", "ladies doctor"],
  "ENT": ["earache", "ear pain", "sinusitis", "snoring", "nosebleed", "tinnitus", "deaf", "adenoid", "tonsillitis", "sore throat", "voice", "vertigo ear", "ear infection", "ent"],
  "Ophthalmology": ["glaucoma", "retina", "squint", "conjunctivitis", "red eye", "spectacle", "glasses", "lasik", "eyesight", "blurred", "blurry", "night blindness", "cornea"],
  "Nephrology": ["nephro", "creatinine", "kidney failure", "kidney transplant", "uremia", "nephrotic"],
  "Urology": ["uti", "urinary", "circumcision", "vasectomy", "erectile", "kidney stone", "burning urination", "testicle", "hydrocele", "phimosis"],
  "Oncology": ["leukemia", "leukaemia", "lymphoma", "melanoma", "carcinoma", "malignan", "biopsy", "radiotherapy", "radiation therapy", "blood cancer", "lump", "brain tumor", "brain tumour", "myeloma", "sarcoma", "metasta", "neoplasm", "cancerous", "ट्यूमर"],
  "Neurology": ["dizziness", "dizzy", "brain", "epilep", "parkinson", "alzheimer", "dementia", "meningitis", "neuro", "memory loss", "spinal cord", "vertigo", "tremor", "encephal", "fits", "convulsion", "bell's palsy", "bells palsy", "palsy", "neuralgia", "tingling", "dimag", "मिर्गी", "दिमाग"],
  "Dermatology": ["eczema", "psoriasis", "hair fall", "hair loss", "vitiligo", "scabies", "wart", "dandruff", "itching", "boil", "urticaria", "hives", "ringworm", "leprosy", "white patch", "skin infection", "baldness", "dermat"],
  "Psychiatry": ["schizophren", "bipolar", "ocd", "panic", "insomnia", "suicid", "mental", "psych", "ptsd", "alcohol", "drug abuse", "hallucinat", "mood", "sadness", "anger issue", "phobia", "sleeplessness"],
  "General Surgery": ["piles", "hemorrhoid", "haemorrhoid", "fistula", "fissure", "gallstone", "gall stone", "appendic", "varicose", "abscess", "bariatric", "thyroid nodule", "goitre", "goiter", "lipoma", "cyst", "ulcer surgery", "bawaseer", "बवासीर"],
  "Emergency & Trauma": ["poison", "overdose", "unconscious", "drowning", "electric shock", "heat stroke", "fainting", "head injury", "choking", "dog bite", "animal bite", "gunshot", "stab", "fall from", "road accident"],
  "General Medicine": ["pneumonia", "bronchitis", "copd", "lung", "respiratory", "breathing", "shortness of breath", "short of breath", "pleural", "emphysema", "oxygen", "ulcer", "gerd", "ibs", "colitis", "pancreatitis", "cirrhosis", "sepsis", "measles", "chickenpox", "chicken pox", "mumps", "cholera", "leptospirosis", "swine flu", "h1n1", "rabies", "hiv", "aids", "obesity", "vitamin", "lupus", "heat rash", "kidney infection", "food poisoning", "constipation", "indigestion", "loss of appetite", "weight loss", "weight gain", "sleepy", "fits of cough", "whooping", "tonsil", "sinus infection", "hypothyroid", "hyperthyroid", "pcr", "blood test", "fever chills", "seene mein jalan", "saans", "सांस", "निमोनिया", "फेफड़े", "दमा"]
};
SPECIALTY_KEYWORDS.forEach(e => { if (EXTRA_KEYWORDS[e.specialty]) e.keywords.push(...EXTRA_KEYWORDS[e.specialty]); });

const DEFAULT_SPECIALTY = "General Medicine";
const CARE_AI_KEY = "pmjay_care_ai";

const careKey = text => String(text || "").toLowerCase().replace(/\s+/g, " ").trim();

/** A care need the AI check already accepted earlier (stored in this browser) -> its department, else null. */
function aiCareLookup(text) {
  try { const m = JSON.parse(localStorage.getItem(CARE_AI_KEY)) || {}; return m[careKey(text)] || null; } catch (e) { return null; }
}
function rememberCareSpecialty(text, specialty) {
  try { const m = JSON.parse(localStorage.getItem(CARE_AI_KEY)) || {}; m[careKey(text)] = specialty; localStorage.setItem(CARE_AI_KEY, JSON.stringify(m)); } catch (e) {}
}

const escapeRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Does the keyword appear as a real word in the text?
    Short Latin keywords (4 letters or fewer, e.g. "ear", "eye", "bp") must be a whole word, so "year" or "early" don't match "ear".
    Longer Latin keywords may be the start of a word ("pregnan" -> "pregnant"). Devanagari keywords match anywhere. */
function keywordInText(text, kw) {
  if (/[^\x00-\x7f]/.test(kw)) return text.includes(kw);
  const body = escapeRe(kw);
  const re = kw.length <= 4 ? new RegExp("(^|[^a-z0-9])" + body + "(s|es)?($|[^a-z0-9])") : new RegExp("(^|[^a-z0-9])" + body);
  return re.test(text);
}


/** Typo tolerance for longer words: "tumaour" ~ "tumour", "pnemonia" ~ "pneumonia". Same first letter, 1 edit (2 for very long words). */
function editDistance(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++)
    { d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1); }   // swapped letters count as one edit
  return d[a.length][b.length];
}
function fuzzyKeywordMatch(text) {
  const words = (text.match(/[a-z]{6,}/g) || []);
  if (!words.length) return null;
  for (const entry of SPECIALTY_KEYWORDS) {
    for (const kw of entry.keywords) {
      if (!/^[a-z]{6,}$/.test(kw)) continue;                             // single Latin words of 6+ letters only
      const allow = kw.length >= 9 ? 2 : 1;
      for (const w of words) {
        if (w[0] !== kw[0] || Math.abs(w.length - kw.length) > 2) continue;
        if (editDistance(w, kw) <= allow || (w.length > kw.length && editDistance(w.slice(0, kw.length), kw) <= allow)) return { specialty: entry.specialty, kw };
      }
    }
  }
  return null;
}

/**
 * Map a plain-language care need to a hospital specialty.
 * @param {string} careNeedText
 * @returns {{specialty: string, matched: boolean, matchedKeyword: string|null}}
 */
function mapCareNeedToSpecialty(careNeedText) {
  const text = (careNeedText || "").toLowerCase().replace(/[\u2019]/g, "'").replace(/[-_]/g, " ").replace(/\s+/g, " ").trim();

  if (!text) {
    return { specialty: DEFAULT_SPECIALTY, matched: false, matchedKeyword: null };
  }

  const fuzzy = fuzzyKeywordMatch(text);
  let exact = null;
  for (const entry of SPECIALTY_KEYWORDS) {
    const kw = entry.keywords.find(k => keywordInText(text, k));
    if (kw) { exact = { specialty: entry.specialty, matched: true, matchedKeyword: kw }; break; }
  }
  const rank = sp => SPECIALTY_KEYWORDS.findIndex(e => e.specialty === sp);
  if (exact && !(fuzzy && rank(fuzzy.specialty) < rank(exact.specialty))) return exact;     // "brain tumaour" -> Oncology, like "brain tumour"
  if (fuzzy) return { specialty: fuzzy.specialty, matched: true, matchedKeyword: fuzzy.kw + " (spelling corrected)" };

  const fromAi = aiCareLookup(careNeedText);
  if (fromAi) return { specialty: fromAi, matched: true, matchedKeyword: "AI-assisted match" };

  return { specialty: DEFAULT_SPECIALTY, matched: false, matchedKeyword: null };
}

