// Untracked diagnostic: replay t_peoples' save/load case and say where the loaded world first differs.
//   node tests/cal/peoples_diag.js
const T = require('../lib.js'), { openFixture, roundTrip, fp, tier } = T;
const P = openFixture('realms.s2w.txt').cur;
P.sliced = false;
for (let y = 0; y < 60; y++) P.runYears(1);
const born = P.animals.filter(a => a.peopleOf);
console.log('world year', P.year, 'peoples', P.animals.length, 'born', born.length, 'sea', P.seaLevelM, 'seaAdj', P.seaAdj);
P.p.geo = 50; P.runYears(tier === 'quick' ? 60 : 150); P.p.geo = 1;
const A = P; A.sliced = true;
for (let i = 0; i < 30; i++) A.step();
const B = roundTrip(A);
console.log('identical right after load:', fp(A) === fp(B));
function walk(a, b, p, out, depth) {
  if (out.length > 12 || depth > 8) return;
  if (a === b) return;
  if (typeof a === 'number' || typeof b === 'number') { out.push(`${p}: ${a} vs ${b}`); return; }
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object') { out.push(`${p}: ${String(a)?.slice(0, 40)} vs ${String(b)?.slice(0, 40)}`); return; }
  const ka = Object.keys(a), kb = Object.keys(b);
  const miss = ka.filter(k => !(k in b)), extra = kb.filter(k => !(k in a));
  if (miss.length) out.push(`${p}: missing after load ${miss.join(',')}`);
  if (extra.length) out.push(`${p}: only after load ${extra.join(',')}`);
  for (const k of ka) if (k in b) walk(a[k], b[k], p ? p + '.' + k : k, out, depth + 1);
}
if (fp(A) !== fp(B)) { const out = []; walk(A.snapshot(), B.snapshot(), '', out, 0); console.log(out.join('\n')); process.exit(0); }
for (let i = 1; i <= 96; i++) {
  A.step(); B.step();
  if (fp(A) !== fp(B)) {
    console.log('diverged at step', i, 'year', A.year, 'sea', A.seaLevelM, 'vs', B.seaLevelM, 'seaAdj', A.seaAdj, 'vs', B.seaAdj);
    const out = []; walk(A.snapshot(), B.snapshot(), '', out, 0); console.log(out.join('\n'));
    process.exit(0);
  }
}
console.log('still identical after 96 steps');
