/* Turns the beneficiary's intake profile into a single "AI analysis" bundle
   for the dashboard Overview tab: matched specialty, ranked hospitals, a
   generated checklist, gaps to flag, and an urgency check.

   This is deliberately rule-based (same engines as the rest of the app), so
   it's predictable and auditable. It's written as one bundling function so
   that later this can be swapped for a real LLM call (e.g. Groq) that takes
   the same profile + retrieved data and returns the same shape of summary,
   without changing how the Overview tab renders it. */

// If the nearest empanelled hospital in our dataset is farther than this,
// treat the person as being outside our current city coverage (see
// README "Now covers 5 cities" for the list) and say so plainly instead of
// presenting a distant hospital as if it were a normal nearby match.
const COVERAGE_RADIUS_KM = 50;

const EMERGENCY_KEYWORDS = [
  "accident", "emergency", "trauma", "burn", "bleeding", "heavy bleeding",
  "unconscious", "unconsciousness", "can't breathe", "cant breathe",
  "not breathing", "severe chest pain", "stroke", "seizure", "poisoning",
  "snake bite", "road accident", "fell from"
];

function detectUrgency(careNeedText) {
  const text = (careNeedText || "").toLowerCase();
  return EMERGENCY_KEYWORDS.some(kw => text.includes(kw));
}

/**
 * @param {object} profile - Storage.getProfile()
 * @param {Array} hospitals - parsed hospitals.json
 * @param {object} rulesData - parsed checklist-rules.json
 * @returns {object} insight bundle consumed by renderOverview()
 */
function buildAiInsights(profile, hospitals, rulesData) {
  const mapped = mapCareNeedToSpecialty(profile.careNeed);
  // filterAndRankHospitals returns the "AI suggestion" order: distance, adjusted by bonuses for a verified
  // Ayushman Card hospital and a specialty match. The Hospitals tab instead lists strictly nearest-first.
  const scored = filterAndRankHospitals(hospitals, mapped.specialty, profile);
  const suggested = scored.slice(0, 3);
  const byDistance = scored.slice().sort((a, b) => a.distanceKm - b.distanceKm);
  const ranked = byDistance.slice(0, MAX_RESULTS);
  suggested.forEach(h => { if (!ranked.includes(h)) ranked.push(h); });
  ranked.sort((a, b) => a.distanceKm - b.distanceKm);
  const topHospital = ranked[0] || null;   // truly the nearest
  const checklistItems = generateChecklist(rulesData, {
    hasEcard: profile.hasEcard,
    hasReferral: profile.hasReferral,
    visitType: profile.visitType
  });

  const gaps = [];
  if (!profile.hasEcard) {
    gaps.push("You don't have your Ayushman Card yet — carry alternate ID proof (ration card / SECC letter) so the Aarogya Mitra can still verify you on the spot.");
  }
  if (!profile.hasReferral && profile.visitType === "first") {
    gaps.push("No referral letter on file — most first visits don't need one, but if your case is complex, ask your local CSC or ASHA worker for one beforehand.");
  }
  if (profile.visitType === "followup") {
    gaps.push("This is a follow-up visit — bring every previous prescription, discharge summary and test report so the doctor has full history.");
  }

  const urgent = detectUrgency(profile.careNeed);
  const outOfCoverage = !!(topHospital && topHospital.distanceKm > COVERAGE_RADIUS_KM);

  return { profile, mapped, ranked, suggested, topHospital, checklistItems, gaps, urgent, outOfCoverage };
}
