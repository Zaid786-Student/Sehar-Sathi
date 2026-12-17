/* Deterministic rule engine: profile flags -> checklist items.
   Every rule is a plain condition -> item pair defined in
   data/checklist-rules.json. Nothing here is model-generated,
   so the list is predictable and auditable. */

function ruleMatches(when, profile) {
  return Object.keys(when).every(key => when[key] === profile[key]);
}

/**
 * @param {object} rulesData - parsed checklist-rules.json
 * @param {object} profile - { hasEcard, hasReferral, visitType }
 * @returns {Array<{id: string, item: string, note: string}>}
 */
function generateChecklist(rulesData, profile) {
  const items = [...rulesData.alwaysInclude];

  for (const rule of rulesData.conditionalRules) {
    if (ruleMatches(rule.when, profile)) {
      items.push({ id: rule.id, item: rule.item, note: rule.note });
    }
  }

  return items;
}
