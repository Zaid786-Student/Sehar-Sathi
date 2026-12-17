/* Matches free text (typed, or extracted from a scanned pack via OCR)
   against the curated medicine dataset. Deliberately simple/deterministic —
   pricing is never guessed by an LLM, only ever read from data/medicines.json. */

/** Strips dosage numbers/units and punctuation so "Crocin 650mg tablet" ~ "crocin". */
function normalizeMedText(text) {
  return (text || "")
    .toLowerCase()
    .replace(/\d+(\.\d+)?\s?(mg|ml|mcg|g|iu)\b/g, " ")
    .replace(/[^a-z\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * @param {string} queryText - typed or OCR text
 * @param {Array} medicines - parsed medicines.json
 * @returns {Array} matches, best first (each medicine plus a matchScore)
 */
function searchMedicines(queryText, medicines) {
  const query = normalizeMedText(queryText);
  if (!query) return [];

  const queryWords = query.split(" ").filter(w => w.length > 2);
  if (queryWords.length === 0) return [];

  const scored = medicines.map(med => {
    const candidates = [med.genericName, ...med.brandNames].map(normalizeMedText);
    let score = 0;

    candidates.forEach(candidate => {
      if (!candidate) return;
      if (candidate === query) score += 10;
      else if (candidate.includes(query) || query.includes(candidate)) score += 6;
      queryWords.forEach(qw => {
        if (candidate.includes(qw)) score += 2;
      });
    });

    return { med, score };
  });

  return scored
    .filter(s => s.score > 0)
    .sort((a, b) => b.score - a.score)
    .map(s => s.med);
}


/* Offline sanity check for TYPED medicine names (not OCR text). Returns an error message, or null if it could be a medicine. */
const NOT_A_MEDICINE = new Set(["hi", "hii", "hello", "hey", "helo", "test", "testing", "abc", "abcd", "asdf", "qwerty", "xyz", "none", "na", "nil", "nothing", "ok", "okay", "yes", "no", "medicine", "medicines", "dawai", "dawa", "tablet", "tablets", "syrup", "capsule", "demo", "sample", "aaa", "xxx"]);
function medicineTextProblem(text) {
  const n = String(text || "").toLowerCase().replace(/[^a-z0-9\s+]/g, " ").replace(/\s+/g, " ").trim();
  const msg = "Please enter the right medicine name, for example \"Crocin\", \"Pantoprazole 40\" or \"Dolo 650\".";
  if (n.replace(/[^a-z]/g, "").length < 3) return msg;
  const words = n.split(" ").filter(w => /[a-z]/.test(w));
  if (words.every(w => NOT_A_MEDICINE.has(w))) return msg;
  const junk = words.filter(w => (w.length >= 4 && !/[aeiouy]/.test(w)) || /^(.)\1{3,}$/.test(w) || /[^aeiouy\s\d]{6,}/.test(w));
  if (junk.length) return "\"" + junk[0] + "\" doesn't look like a medicine name. Please enter the right medicine name.";
  return null;
}
