const { check, num, done, fp, roundTrip, openFixture } = require('./lib.js');
const { Planet } = globalThis.PlanetSim;

function world() {
  const p = openFixture('mature.s2w.txt').cur;
  Planet.DEMOG = false;
  p.flushYear();
  Planet.DEMOG = true;
  const owner = p.animals.find(sp => p.settlements.some(t => t.sp === sp.id));
  owner.dem = { U: 3160, fB: 0, fD: 0, way: 'farmer', on: p.year };
  for (const town of p.settlements.filter(t => t.sp === owner.id)) { town.dem = { res: town.size, guest: {} }; }
  p.sliced = true;
  p.p.geo = 4;
  return p;
}
function waitFor(p, test) {
  for (let i = 0; i < 96; i++) {
    if (test(p)) return;
    p.step();
  }
  throw new Error('Fixture failed to reach requested annual boundary');
}
function finish(p, steps) {
  for (let i = 0; i < steps; i++) p.step();
  return p;
}

Planet.DEMOG = true;
const p = world();
waitFor(p, q => q.dem?.job === 1 && q.dem.sub === 2 && q._jd?.v === 62);
check('Four-subyear job reached a save point after two subyears', p.dem.span === 4 && p.dem.prepared);
p.p.geo = 2;
const resumed = roundTrip(p);
const mutant = roundTrip(p);
mutant.dem.sub = 0;
check('Pace change and save/load preserve the active job and cursor', resumed.dem.job === 1 &&
  resumed.dem.sub === 2 && resumed.dem.span === 4 && resumed.p.geo === 2);
for (const q of [p, resumed, mutant]) q.flushYear();
check('Existing job completes its captured span exactly once', [p, resumed].every(q =>
  q.dem.job === 1 && q.dem.sub === 4 && q.dem.span === 4));
check('Resumed authoritative world equals uninterrupted world', fp(p) === fp(resumed));
check('Restarting the cursor diverges from the uninterrupted world', fp(p) !== fp(mutant));
for (const q of [p, resumed]) finish(q, 48);
check('Following job uses new pace and advances the stable identifier', p.dem.job === 2 && p.dem.span === 2 && fp(p) === fp(resumed));
check('Annual resource pass preserves both resource objects and demographic integer stocks',
  p.settlements.some(t => t.res && typeof t.res === 'object' && Number.isSafeInteger(t.dem?.res)));
function disabled(demog, offTowns) {
  Planet.DEMOG = demog;
  Planet.OFF_TOWNS = offTowns;
  const q = openFixture('mature.s2w.txt').cur;
  finish(q, 96).flushYear();
  const loaded = roundTrip(q);
  const clean = x => !Object.hasOwn(x, 'dem') && [...x.animals, ...x.settlements]
    .every(item => !Object.hasOwn(item, 'dem'));
  return { clean: clean(q) && clean(loaded), digest: fp(loaded) };
}
const legacy = disabled(false, false);
const off = disabled(false, true);
const bypass = disabled(true, true);
check('Disabled and OFF_TOWNS runs and restores omit demographic keys', legacy.clean && off.clean && bypass.clean);
check('OFF_TOWNS retains identical state with or without the experiment flag', off.digest === bypass.digest);
num('job', p.dem);
done();
