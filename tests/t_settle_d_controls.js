'use strict';
const { GAME, S, Saves, openFixture, check, num, done } = require('./lib.js');
const D = require(GAME + '/demog.js');
const { total } = require('./settle-stage-d-observe.js');

function territory(residents, U = 0) {
  const W = 50, H = 15, N = W * H, k = 7 * W + 25;
  const sp = { id: 1, name: 'Foragers', land: true, wits: 1, share: .2, social: 1, cFood: 1,
    skills: { shelter: {}, language: {}, pottery: { q: .675 } }, log: [],
    dem: { ...D.activate('forager', 0), U }, cover: new Float32Array(N).fill(.5) };
  const t = { id: 1, sp: 1, k, size: residents, tier: 0, name: 'Donor', dem: { res: residents, guest: {} } };
  const p = Object.assign(Object.create(S.Planet.prototype), { W, H, N, _stId: 1, year: 1,
    settlements: [t], animals: [sp], species: [], p: { geo: 1 }, rand: () => .5,
    elev: new Float32Array(N).fill(1), npp: new Float32Array(N).fill(1), flow: new Float32Array(N) });
  return { p, sp, t };
}

function unbounded(mutant) {
  const { p, sp, t } = territory(35);
  const before = total(sp, p.settlements);
  if (mutant) delete t.dem; // Run the actual legacy food-target growth path.
  p.growSettlements('prepare');
  if (mutant) t.dem = { res: t.size, guest: {} };
  const byId = new Map([['1', sp]]);
  D.subyear(p, byId);
  return { before, after: total(sp, p.settlements), target: t.target, residents: t.dem.res };
}

function funding(residents, mutant) {
  const { p, sp, t } = territory(residents);
  p.growSettlements('prepare');
  const before = total(sp, p.settlements), fund = D.fund;
  if (mutant === 'no-debit') {
    D.fund = (dem, from, to, ...tail) => fund(dem, structuredClone(from), to, ...tail);
  }
  if (mutant === 'insufficient') {
    Object.defineProperty(t.dem, 'res', { configurable: true, get: () => 70 });
    D.fund = (dem, from, to, ...tail) => {
      Object.defineProperty(t.dem, 'res', { value: 70, configurable: true, writable: true, enumerable: true });
      const ok = fund(dem, from, to, ...tail);
      from.dem.res -= 70 - residents;
      from.size = from.dem.res;
      return ok;
    };
  }
  try { p.growSettlements('active'); } finally { D.fund = fund; }
  return { before, after: total(sp, p.settlements), donor: t.dem.res, targets: [t.target],
    daughter: p.settlements[1]?.size || 0, refused: sp.dem.refused || 0,
    founded: (p.ledger?.e || []).filter(e => e.k === 'founded').length };
}

function accelerated(mutant, pace) {
  const { p, sp, t } = territory(70);
  p.p.geo = pace;
  p.dem = { job: 1, sub: 0, span: pace };
  let attempts = 0;
  const grow = p.growSettlements;
  if (mutant) p.growSettlements = function (phase, ...rest) {
    if (phase === 'active' && ++attempts === 2) t.size = t.dem.res = 70;
    return grow.call(this, phase, ...rest);
  };
  for (const step of p._settlementDemography(true)) { /* drive the accelerated annual production stage */ }
  // The current K is high enough that the crowding term never pushes a rounded death over its next integer.
  let expectedP = 70, birthCarry = 0, deathCarry = 0;
  for (let i = 0; i < pace; i++) {
    const births = birthCarry + expectedP * .03275;
    const deaths = deathCarry + expectedP * .03;
    expectedP += Math.floor(births) - Math.floor(deaths);
    birthCarry = births % 1;
    deathCarry = deaths % 1;
  }
  return { sub: p.dem.sub, P: total(sp, p.settlements), expectedP, daughterCount: p.settlements.length - 1,
    founded: (p.ledger?.e || []).filter(e => e.k === 'founded').length };
}

function coverage(mutant) {
  const { p, sp, t } = territory(100);
  sp.pop = 1000000;
  const cached = sp.cover.slice();
  sp.cover.fill(0);
  const K = D.capacity(p, sp);
  if (mutant) sp.cover.set(cached);
  D.subyear(p, new Map([['1', sp]]));
  if (mutant) sp.cover.fill(0);
  return { K, stock: t.dem.res, fB: sp.dem.fB, P: total(sp, p.settlements), cachedPop: sp.pop };
}

function recovery() {
  const { p, sp, t } = territory(65, 100);
  const covered = sp.cover.slice(), byId = new Map([['1', sp]]);
  p.growSettlements('prepare');
  sp.cover.fill(0);
  D.subyear(p, byId);
  const depleted = { stock: t.size, total: total(sp, p.settlements) };
  sp.cover.set(covered);
  p.growSettlements('prepare');
  depleted.tier = t.tier;
  for (let year = 0; year < 8; year++) {
    p.year++;
    D.subyear(p, byId);
    p.growSettlements('prepare');
  }
  return { depleted, recovered: { stock: t.size, tier: t.tier, target: t.target } };
}

function split(mutant) {
  const { p, sp, t } = territory(70, 100);
  const extra = { ...t, id: 2, k: t.k + 5, dem: { res: 70, guest: {} } };
  const other = { id: 2, name: 'Other', land: true, cover: new Float32Array(p.N), dem: D.activate('forager', 0) };
  const haven = { ...t, id: 3, sp: other.id, k: t.k - 6, size: 80, dem: { res: 70, guest: { 1: 10 } } };
  p._spId = 2;
  p.animals.push(other);
  p.settlements.push(extra, haven);
  const before = total(sp, p.settlements);
  const original = D.split;
  if (mutant) D.split = (parent, child, towns, fraction) => {
    const oldU = parent.dem.U;
    original(parent, child, towns, fraction);
    child.dem.U = oldU;
  };
  let child;
  try { child = p._splitOff(sp, [t], 0); } finally { D.split = original; }
  return { before, after: total(sp, p.settlements) + total(child, p.settlements), childId: child.id,
    owner: t.sp, parentU: sp.dem.U, childU: child.dem.U, childGuests: haven.dem.guest[child.id] || 0 };
}

function legacy(mutant) {
  const restore = S.Planet.restore;
  const observedByPlanet = new WeakMap();
  S.Planet.restore = function (snap) {
    const observed = (snap.settlements || []).map(t => t.size);
    const p = restore.call(this, snap);
    observedByPlanet.set(p, observed);
    if (!mutant) return p;
    const towns = p.settlements.filter(t => t.size > 0);
    const residentTotal = towns.reduce((sum, t) => sum + t.size, 0);
    if (residentTotal > 3160) for (const t of towns) t.size = Math.floor(t.size * 3160 / residentTotal);
    return p;
  };
  try {
    const { cur: p } = openFixture('realms.s2w.txt');
    const observed = observedByPlanet.get(p), loaded = p.settlements.map(t => t.size);
    return { observed: observed.reduce((a, b) => a + b, 0),
      loaded: loaded.reduce((a, b) => a + b, 0), identical: Saves.hash({ observed }) === Saves.hash({ observed: loaded }),
      knownCensus: p.animals.some(sp => sp.dem?.U != null) };
  } finally { S.Planet.restore = restore; }
}

S.Planet.DEMOG = true;
try {
  const a = unbounded(false), aBad = unbounded(true);
  check('ST-A02/A10 clean stock stays within budget; legacy food-target growth fabricates residents',
    a.target === aBad.target && a.target > a.before && a.after === a.before && aBad.after > aBad.before);
  const debit = funding(70), debitBad = funding(70, 'no-debit');
  check('ST-A05/A06 clean 70-native donor pays F; no-debit mutant creates F',
    debit.donor === 35 && debit.daughter === 35 && debit.founded === 1 && debit.after === debit.before &&
    debitBad.daughter === 35 && debitBad.founded === 1 && debitBad.after === debitBad.before + 35);
  const refused = funding(69), refusedBad = funding(69, 'insufficient');
  check('ST-A07 clean 69-native donor refuses; weakened affordability mutates stock and founds',
    refused.refused === 1 && refused.founded === 0 && refused.donor === 69 && refused.after === refused.before &&
    refusedBad.founded === 1 && refusedBad.daughter > 0 && refusedBad.donor < 69);
  const paces = [1, 2, 5, 10, 30].map(pace => ({ pace, ...accelerated(false, pace) }));
  const replay = accelerated(true, 5);
  check('ST-A11/A19 clean history paces spend once; accelerated replay spends a donor budget twice',
    paces.every(r => r.sub === r.pace && r.P === r.expectedP && r.daughterCount === 1 && r.founded === 1) &&
    replay.sub === 5 && replay.P > replay.expectedP && replay.daughterCount > 1 && replay.founded > 1);
  const fresh = coverage(false), stale = coverage(true);
  check('ST-A18 clean verified-zero capacity is detected despite cached pop; stale cover masks mortality',
    fresh.K === 0 && stale.K === 0 && fresh.cachedPop === stale.cachedPop &&
    fresh.P === 75 && fresh.stock === 75 && fresh.fB === 0 && stale.P > fresh.P);
  const partition = split(false), duplicated = split(true);
  check('ST-A16 clean production split conserves; cloned U duplicates ancestry',
    partition.owner === partition.childId && partition.after === partition.before &&
    duplicated.owner === duplicated.childId && duplicated.after > duplicated.before);
  const old = legacy(false), rewritten = legacy(true);
  check('ST-A21 the over-budget fixture opens with original town sizes and unknown census; silent rewrite fails',
    old.observed > 3160 && old.identical && old.loaded === old.observed && !old.knownCensus &&
    rewritten.observed === old.observed && !rewritten.identical && rewritten.loaded < old.loaded);
  const revives = recovery();
  check('ST-A12–A14 verified-zero loss is followed by settlement recovery and reranking from actual population',
    revives.depleted.total === 124 && revives.depleted.stock < 60 && revives.depleted.tier === 0 &&
    revives.recovered.stock >= 60 && revives.recovered.tier === 1 && revives.recovered.target === 80);
  num('registered controls', { a, aBad, debit, debitBad, refused, refusedBad, paces, replay,
    fresh, stale, partition, duplicated, old, rewritten, revives });
} finally { S.Planet.DEMOG = false; }
done();
