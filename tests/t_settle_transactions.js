const path = require('node:path');
const { check, done, GAME, openFixture } = require('./lib.js');
const D = require(path.join(GAME, 'demog.js'));
const { Planet, OFF } = require(path.join(GAME, 'sim.js'));

function world(kin) {
  const p = Object.create(Planet.prototype);
  const line = id => ({ id, land: true, name: String(id), log: [], cover: new Float32Array(1), dem: { U: 0 } });
  const a = line(1), b = line(2), c = line(3);
  if (kin) b.peopleOf = { id: 1 };
  const t = { id: 1, sp: 1, name: 'Held', realm: 1, heldBy: { r: 1, since: 0 }, k: 0, dem: { res: 40, guest: { 2: 10, 3: 7 } }, size: 57 };
  Object.assign(p, { W: 1, H: 1, N: 1, year: 200, realms: [{ id: 1, sp: 2 }], animals: [a, b, c], settlements: [t] });
  return { p, t, a, b, c };
}

Planet.DEMOG = true;
const kin = world(true);
kin.p._absorb(new Map(kin.p.animals.map(sp => [sp.id, sp])));
check('Kin absorption promotes existing guests of the new owner and preserves every ancestry',
  kin.t.sp === 2 && kin.t.dem.res === 10 && kin.t.dem.guest[1] === 40 &&
  kin.t.dem.guest[3] === 7 && kin.t.dem.guest[2] === undefined && kin.t.size === 57);

const stranger = world(false);
const before = JSON.stringify([stranger.t.sp, stranger.t.dem.res, stranger.t.dem.guest, stranger.t.size]);
stranger.p._absorb(new Map(stranger.p.animals.map(sp => [sp.id, sp])));
check('Stranger assimilation happens without ancestry reassignment',
  stranger.t.absorbed === 200 && stranger.a.bil[2] === 1 &&
  before === JSON.stringify([stranger.t.sp, stranger.t.dem.res, stranger.t.dem.guest, stranger.t.size]));

const roster = world(true);
let constructed = 0;
roster.p.makeAnimal = () => { constructed++; throw new Error('Construction before preflight'); };
const snapshot = JSON.stringify(roster.p);
roster.p.foundAnimals();
check('Blocked roster replacement preflights before construction and leaves state untouched',
  constructed === 0 && snapshot === JSON.stringify(roster.p));
function predatorClear(sliced) {
  const old = [OFF.predators, Planet.DEMOG, D.retire];
  Planet.DEMOG = false;
  const p = openFixture('mature.s2w.txt').cur;
  p.flushYear();
  const predators = p.animals.filter(sp => sp.diet === 'carn');
  const ids = predators.map(sp => sp.id);
  for (const sp of predators) sp.dem = D.activate('forager', p.year);
  const calls = [];
  D.retire = (sp, ...args) => { calls.push(sp.id); return old[2](sp, ...args); };
  OFF.predators = true;
  Planet.DEMOG = true;
  try {
    if (sliced) {
      for (const part of p.growAnimalsGen(false, true)) { /* complete the production generator */ }
    } else p.growAnimals(false, true);
  } finally {
    [OFF.predators, Planet.DEMOG, D.retire] = old;
  }
  return ids.length > 0 && JSON.stringify(calls) === JSON.stringify(ids) &&
    ids.every(id => !p.animals.some(sp => sp.id === id));
}
check('Legacy wrapper clears and retires each predator exactly once', predatorClear(false));
check('Sliced generator clears and retires each predator exactly once', predatorClear(true));

function sackCase(mutant) {
  const { p, t } = world(true);
  const to = { sp: 2, dem: { res: 22, guest: {} }, size: 22 };
  const lineages = new Map(p.animals.map(sp => [String(sp.id), sp]));
  const total = () => p.animals.reduce((sum, sp) => sum + sp.dem.U, 0) + t.size + to.size;
  const before = total();
  const losses = D.sack(t, lineages, () => {
    if (mutant) D.remove(t, 8);
    else D.move(t, to, 8);
  });
  return { before, after: total(), deaths: losses.reduce((sum, [, n]) => sum + n, 0), destination: to.size };
}
const sack = sackCase(false);
const sackDefect = sackCase(true);
check('Sack population loss is exactly the rounded 10% deaths; refugees survive the transfer',
  sack.deaths === 6 && sack.destination === 30 && sack.after === sack.before - sack.deaths);
check('Sack oracle rejects migration counted as mortality', sackDefect.after !== sackDefect.before - sackDefect.deaths);
done();
