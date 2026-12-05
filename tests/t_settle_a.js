const path = require('node:path');
const { GAME, check, done } = require('./lib.js');
const D = require(path.join(GAME, 'demog.js'));
const { Planet } = globalThis.PlanetSim;

const lineage = (id, U) => ({ id, name: 'Lineage ' + id, land: true, wits: 1,
  skills: { shelter: {}, language: {} }, dem: { ...D.activate('forager', 0), U }, log: [] });
const town = (id, owner, res, guest = {}) => ({ id, sp: owner,
  dem: { res, guest }, size: res + Object.values(guest).reduce((a, b) => a + b, 0) });
const index = (...lineages) => new Map(lineages.map(sp => [String(sp.id), sp]));
const total = (id, lineages, towns) => lineages.get(String(id)).dem.U +
  towns.reduce((sum, st) => sum + (st.sp === id ? st.dem.res : st.dem.guest[id] || 0), 0);

const a = lineage(1, 100), b = lineage(2, 0);
a.cover = new Float32Array([0, 0]);
const p = { H: 1, W: 2, elev: [1, -1], npp: [1, 1] };
check('Verified zero capacity and unavailable mask are distinct',
  D.capacity(p, a) === 0 && D.capacity({ ...p, npp: [0, 0] }, a) === null);
const absent = D.flow(a.dem, [100], null);
const zero = D.flow(a.dem, [100], 0);
const tiny = D.flow({ ...a.dem, fD: 0.6 }, [35, 65], Number.MIN_VALUE);
check('Failed-capacity classification would change zero-capacity deaths',
  zero.births === 0 && zero.deaths === 25 && absent.births === 3 && absent.deaths === 3);
check('Tiny capacity caps deaths at start-of-year stock and clears death carry',
  tiny.deaths === 100 && tiny.stocks.reduce((sum, n) => sum + n, 0) === tiny.births && tiny.fD === 0);
const newbornDefect = { ...tiny, stocks: [0, 0] };
check('Same-subyear death cap detects a mutant that also deletes newborns',
  newbornDefect.stocks.reduce((sum, n) => sum + n, 0) !== 100 + tiny.births - tiny.deaths);
const empty = D.flow({ ...a.dem, fB: 0.9, fD: 0.9 }, [0], null);
check('Extinct stock clears both carries and stays empty', empty.stocks[0] === 0 && empty.fB === 0 && empty.fD === 0);

const original = town(1, 1, 20, { 2: 10 }), haven = town(2, 2, 20);
const byId = index(a, b);
const before = [total(1, byId, [original, haven]), total(2, byId, [original, haven])];
D.move(original, haven, 9);
check('Mixed flight keeps native and guest population totals',
  haven.dem.guest[1] === 6 && haven.dem.res === 23 && before.every((n, i) => total(i + 1, byId, [original, haven]) === n));
let reports = 0;
const unmapped = { sp: 3, size: 19 };
const held = JSON.stringify(haven);
check('Flight across mapped/unmapped boundary is blocked without moving either stock',
  !D.flight(haven, unmapped, 7, b, 'flood', () => reports++) && reports === 1 &&
  b.dem.blocked.flood === 1 && held === JSON.stringify(haven) && unmapped.size === 19);
D.abandon(original, byId);
check('Abandonment returns guests and natives to their respective U',
  original.size === 0 && b.dem.U === 7 && before.every((n, i) => total(i + 1, byId, [original, haven]) === n));
let rejected = false;
try { D.assertStocks(byId, [{ ...haven, size: haven.size + 1 }]); } catch { rejected = true; }
check('Invariant rejects a planted derived-size write', rejected);

const parent = lineage(1, 100), resident = lineage(2, 20);
parent.cover = new Float32Array([1, 0]);
parent.dem.fB = 0.3;
const splitTown = Object.assign(town(1, 1, 50), { name: 'South', k: 0 });
const guestTown = Object.assign(town(2, 2, 70, { 1: 10 }), { k: 1 });
const splitWorld = Object.assign(Object.create(Planet.prototype), {
  _spId: 2, W: 2, H: 1, N: 2, year: 1, animals: [parent, resident], settlements: [splitTown, guestTown],
});
Planet.DEMOG = true;
const child = splitWorld._splitOff(parent, [splitTown], 0);
const splitById = index(parent, resident, child);
const sum = () => total(1, splitById, splitWorld.settlements) + total(3, splitById, splitWorld.settlements);
check('Production split changes town membership and partitions U and foreign guests',
  splitTown.sp === child.id && sum() === 160 && guestTown.dem.guest[child.id] === 10 &&
  child.dem.fB === 0 && parent.dem.fB === 0.3);
child.dem.U += 100;
check('Old cloning defect would create duplicate unsettled stock', sum() !== 160);
function landFounding({ funded = true, failSite = false, wrongProximity = false, skipDebit = false } = {}) {
  const W = 60, H = 5, row = 2 * W;
  const sp = lineage(1, 100);
  sp.skills.farming = { q: 0.5 };
  sp.cover = new Float32Array(W * H);
  const adopted = Object.assign(town(1, 1, funded ? 80 : 69), { k: row + 10, target: funded ? 80 : 69 });
  const alternate = Object.assign(town(2, 1, 90), { k: row + 33, target: 100 });
  if (!failSite) sp.cover[row + (wrongProximity ? 39 : 16)] = 0.8;
  let draws = 0;
  const world = Object.assign(Object.create(Planet.prototype), {
    W, H, N: W * H, year: 1, _stId: 2, animals: [sp], settlements: [adopted, alternate],
    elev: new Float32Array(W * H).fill(1), flow: new Float32Array(W * H), rand: () => { draws++; return 0.5; },
  });
  const byId = index(sp), before = total(sp.id, byId, world.settlements);
  const fund = D.fund;
  if (skipDebit) D.fund = (dem, source, daughter, ...args) => fund(dem, structuredClone(source), daughter, ...args);
  try { world.growSettlements('active'); } finally { D.fund = fund; }
  return { adopted, alternate, colony: world.settlements[2], draws, U: sp.dem.U, refused: sp.dem.refused || 0,
    before, after: total(sp.id, byId, world.settlements), ledger: world.ledger?.e || [] };
}
const established = landFounding(), denied = landFounding({ funded: false });
const badSite = landFounding({ failSite: true }), wrongDonor = landFounding({ wrongProximity: true });
const missingDebit = landFounding({ skipDebit: true });
const F = D.DEFAULTS.party;
const daughterLedgered = row => row.colony?.sp === 1 && row.colony.dem.res === F && row.colony.size === F &&
  row.ledger.filter(e => e.k === 'founded').length === 1 &&
  row.ledger.some(e => e.k === 'founded' && e.p === 1 && e.t === row.colony.id);
const daughterConserved = row => row.adopted.dem.res === 80 - F && row.adopted.size === 80 - F &&
  row.alternate.dem.res === 90 && row.U === 100 && row.after === row.before;
check('Land daughter debits the adopted donor only after a valid site',
  daughterLedgered(established) && daughterConserved(established) && established.draws === 4);
check('Ledgered daughter with a planted missed donor debit fails the conservation oracle',
  daughterLedgered(missingDebit) && !daughterConserved(missingDebit) && missingDebit.after === missingDebit.before + F);
check('Land affordability refuses before RNG despite an affordable alternate',
  denied.refused === 1 && denied.draws === 0 && !denied.colony && denied.adopted.dem.res === 69);
check('Failed land site leaves donor untouched', !badSite.colony && badSite.adopted.dem.res === 80);
check('A site near the alternate alone consumes no draw and debits neither donor',
  !wrongDonor.colony && wrongDonor.draws === 0 && wrongDonor.adopted.dem.res === 80 && wrongDonor.alternate.dem.res === 90, "no draw or debit", JSON.stringify(wrongDonor));
const flowOwner = lineage(4, 0), flowGuest = lineage(5, 0);
flowOwner.cover = new Float32Array([0]);
flowGuest.cover = new Float32Array([0]);
const flowTown = town(1, 4, 100, { 5: 100 });
flowTown.target = 150;
const flowMap = index(flowOwner, flowGuest);
D.subyear({ year: 1, W: 1, H: 1, elev: [1], npp: [1], settlements: [flowTown] }, flowMap);
check('Verified-zero capacity applies separate lineage deaths in shared town',
  flowTown.dem.res === 75 && flowTown.dem.guest[5] === 75 && flowTown.size === 150);
flowTown.target = 0;
D.subyear({ year: 2, W: 1, H: 1, elev: [1], npp: [1], settlements: [flowTown] }, flowMap);
check('Leaving apportions natives and guests to their separate U pools',
  flowOwner.dem.U > 0 && flowGuest.dem.U > 0 &&
  total(4, flowMap, [flowTown]) === 57 && total(5, flowMap, [flowTown]) === 57);
flowTown.target = 1000;
const guestU = flowGuest.dem.U;
D.subyear({ year: 3, W: 1, H: 1, elev: [1], npp: [0], settlements: [flowTown] }, flowMap);
check('Settling in draws from the owner, not from foreign unsettled residents',
  flowOwner.dem.U === 0 && flowGuest.dem.U >= guestU - 1);

const starter = lineage(6, 0);
delete starter.dem;
starter.cover = new Float32Array([0.1]);
const startWorld = { year: 100, W: 1, H: 1, elev: [1], npp: [0], settlements: [] };
D.subyear(startWorld, index(starter));
const initial = starter.dem.U;
starter.skills = { herding: {} };
D.subyear(startWorld, index(starter));
check('Activated lineage keeps its prior mapped density when its way becomes unmapped',
  starter.dem.stale && starter.dem.way === 'forager' && initial >= 3160 && starter.dem.on === 100);
starter.dem.U = 0;
D.subyear(startWorld, index(starter));
check('A previously activated lineage with no people is never reseeded', starter.dem.U === 0);
for (const cause of ['extinct', 'displaced', 'cleared']) {
  const doomed = lineage(7, 20), neighbor = lineage(8, 5);
  const home = town(1, 7, 15, { 8: 10 });
  const abroad = town(2, 8, 30, cause === 'extinct' ? { 7: 7 } : {});
  const retirement = Object.assign(Object.create(Planet.prototype), {
    year: 1, animals: [doomed, neighbor], settlements: [home, abroad],
  });
  const expected = cause === 'extinct' ? 42 : 35;
  check(cause + ' retirement reconciles guests and records only its own deaths',
    retirement._retireAnimals([doomed], cause) && !doomed.dem &&
    retirement.settlements.length === 1 && neighbor.dem.U === 15 &&
    D.size(abroad) === 30 && retirement.ledger.e.at(-1).d.deaths === expected);
}
const oldLine = lineage(9, 0);
delete oldLine.dem;
oldLine.cover = new Float32Array([1]);
const oldTown = { sp: 9, id: 1, size: 120, res: { ore: 3 } };
D.subyear({ W: 1, H: 1, elev: [1], npp: [1], year: 1, settlements: [oldTown] }, index(oldLine));
check('Old town retains observed size and resources while unsettled people are unknown',
  oldLine.dem?.legacy && oldLine.dem.U === null && oldTown.size === 120 &&
  !oldTown.dem && oldTown.res.ore === 3);

function geologicalJob(geo) {
  const array = () => new Float32Array(1);
  const p = Object.assign(Object.create(Planet.prototype), {
    year: 0, W: 1, H: 1, N: 1, p: { geo }, settlements: [], animals: [],
    sliced: false, Tmean: array(), Tmin: array(), Tmax: array(), rain: array(),
    _accT: array(), _accR: array(), _mn: array(), _mx: array(), elev: array(), npp: array(),
    _yearStages() { return [() => {
      for (const tick of this._settlementDemography(true)) { /* isolate annual demographic work */ }
    }]; },
  });
  p.endYear();
  return p.dem;
}
check('Actual annual entry captures 30-history-year span and a single geological subyear',
  geologicalJob(30).sub === 30 && geologicalJob(1e6).sub === 1);
done();
