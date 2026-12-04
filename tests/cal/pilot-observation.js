'use strict';

const coverage = {
  'PO-G02': { status: 'measured', basis: 'Town-backed realm-calendar-years at completed updates. Numerator uses active declared realm-vs-realm wars, counting each realm once.' },
  'DM-G01/DM-G02/PA-G05': { status: 'measured', basis: 'Baseline and committed endpoint town count and population with explicit undefined ratios for zero baselines.' },
  rawSettlementYears: { status: 'measured', basis: 'All extant settlement-calendar-years, without raid or donor eligibility filtering.' },
  rawSettlementPopulationYears: { status: 'measured', basis: 'Pre-update settlement headcount times elapsed calendar years. Excludes wildlife population.' },
  rawLineageYears: { status: 'measured', basis: 'Extant animal-lineage-calendar-years, without skill eligibility filtering.' },
  recordedLedger: { status: 'recorded-only', basis: 'Captured at append; absence of a record does not establish absence of an event.' },
  'PO-A01/PA-G01': { status: 'unmeasured', reason: 'Exact declaration risk set is internal to diplomacy, including changing grievances during the update.' },
  'PO-E01/PA-G02': { status: 'unmeasured', reason: 'Implemented raid eligibility is not observed at its decision site.' },
  'PO-E04': { status: 'unmeasured', reason: 'Trade, alliances and peaceful exchanges do not share a verified eligibility predicate.' },
  'PA-G03': { status: 'unmeasured', reason: 'Raw lineage-years are not eligible research-lineage-years.' },
  'DM-E01/PA-G04': { status: 'unmeasured', reason: 'The authorized SETTLE donor accounting is absent from the pinned model.' },
  'DM-S02/PO-E03': { status: 'unmeasured', reason: 'Modeled birth, death and transfers are not fully observable as distinct quantities. Ledger events and net size deltas do not supply those quantities.' },
  ecologicalTransitions: { status: 'unmeasured', reason: 'Ledger omits some transitions. Life-state observations are endpoint samples only.' }
};

function lifeState(planet, previouslyOccupied = false) {
  const macroLineages = planet.species.length + planet.fungi.length + planet.animals.length;
  const plankton = planet.plank?.some(value => value > 0) ?? null;
  const succession = Boolean(planet.succ && !(planet.succ.stage >= 8));
  const lifeEnabled = planet.life === true;
  const observedOccupied = previouslyOccupied || macroLineages > 0 || plankton === true;
  return {
    macroLineages, plankton, succession, lifeEnabled, observedOccupied,
    terminal: observedOccupied && planet.life === false && macroLineages === 0 && plankton === false && !succession
  };
}

function riskSnapshot(planet) {
  const towns = planet.settlements || [];
  const claimed = new Set(towns.map(town => town.realm));
  const realmKeys = new Set((planet.realms || []).filter(realm => claimed.has(realm.id)).map(realm => 'r' + realm.id));
  const atWar = new Set();
  for (const war of planet.wars || []) {
    if (war.ended || !war.declared || war.a === war.b || !realmKeys.has(war.a) || !realmKeys.has(war.b)) continue;
    atWar.add(war.a);
    atWar.add(war.b);
  }
  return {
    settlements: towns.length,
    settlementPopulation: towns.reduce((sum, town) => sum + town.size, 0),
    lineages: planet.animals.length,
    realms: realmKeys.size,
    realmsAtWar: atWar.size
  };
}

function exposures(risk, calendarYears) {
  return {
    settlementYears: risk.settlements * calendarYears,
    settlementPopulationYears: risk.settlementPopulation * calendarYears,
    animalLineageYears: risk.lineages * calendarYears,
    realmYears: risk.realms * calendarYears,
    realmYearsAtWar: risk.realmsAtWar * calendarYears
  };
}

function demographicEndpoints(before, after) {
  return {
    initialSettlements: before.settlements,
    finalSettlements: after.settlements,
    settlementCountRatio: before.settlements > 0 ? after.settlements / before.settlements : null,
    initialSettlementPopulation: before.settlementPopulation,
    finalSettlementPopulation: after.settlementPopulation,
    settlementPopulationRatio: before.settlementPopulation > 0 ? after.settlementPopulation / before.settlementPopulation : null
  };
}

module.exports = { coverage, lifeState, riskSnapshot, exposures, demographicEndpoints };
