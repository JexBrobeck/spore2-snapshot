// Health on every fixture world: no NaN or Infinity in any field, covers within 0..1, no runaway growth, saves under a size ceiling,
// and every fixture reads back exactly (round trip). Expectations are invariants, never numbers taken from the code under test.
const T = require('./lib.js'), { check, num, done, openFixture, fixtures, invariants, counts, fp, roundTrip, steps, tier } = T;
const YEARS = tier === 'quick' ? 1 : tier === 'full' ? 10 : 40, CEIL = 20e6;
const list = fixtures().filter(f => tier !== 'quick' || /young|living|settled/.test(f));
if (!list.length) check('Fixture worlds present', false, 'tests/fixtures/*.s2w', 'none');
for (const f of list) {
  const t0 = Date.now(); let o; try { o = openFixture(f); } catch (e) { check(`${f}: opens`, false, 'a valid world', e.message); continue; }
  const p = o.cur, name = f.replace('.s2w.txt', '');
  check(`${name}: file size under ${CEIL / 1e6} MB`, o.bytes < CEIL, '< ' + CEIL / 1e6 + ' MB', (o.bytes / 1e6).toFixed(2) + ' MB');
  let bad = invariants(p); check(`${name}: no NaN, Infinity or impossible cover at load`, !bad.length, 'none', bad.slice(0, 3).join('; ') || 'none');
  check(`${name}: reads back exactly`, fp(roundTrip(p)) === fp(p), 'equal hashes', fp(roundTrip(p)) === fp(p) ? 'equal' : 'different');
  const c0 = counts(p); steps(p, YEARS * 48); const c1 = counts(p);
  bad = invariants(p); check(`${name}: still healthy after ${YEARS} years`, !bad.length, 'none', bad.slice(0, 3).join('; ') || 'none');
  const run = Object.keys(c0).filter(k => c1[k] > 20 && c1[k] > 10 * Math.max(1, c0[k]));
  check(`${name}: no runaway (no count up more than 10× in ${YEARS} years)`, !run.length, 'none', run.length ? run.map(k => `${k} ${c0[k]}→${c1[k]}`).join(', ') : JSON.stringify(c1));
  num(name + '.counts', c1); num(name + '.seconds', Math.round((Date.now() - t0) / 100) / 10);
}
done();
