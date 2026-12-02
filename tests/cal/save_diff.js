// Untracked diagnostic: does a save round trip keep a world exactly, and if not, where does it differ?
//   node tests/cal/save_diff.js [fixture] [steps]
const path = require('path');
const T = require('../lib.js'), { openFixture, roundTrip, fp, Saves } = T;
const FIX = (process.argv[2] || 'mature') + '.s2w.txt', STEPS = +(process.argv[3] || 30);
const A = openFixture(FIX).cur; A.sliced = true;
for (let i = 0; i < STEPS; i++) A.step();
const B = roundTrip(A);
console.log('world after load identical:', fp(A) === fp(B));
function walk(a, b, p, out, depth) {
  if (out.length > 12 || depth > 8) return;
  if (a === b) return;
  if (typeof a === 'number' || typeof b === 'number') {
    if (typeof a === 'number' && typeof b === 'number' && Math.abs(a - b) < 1e-12 && a === b) return;
    if (typeof a === 'number' && typeof b === 'number') { out.push(`${p}: ${a} vs ${b}`); return; }
    out.push(`${p}: ${JSON.stringify(a)?.slice(0, 40)} vs ${JSON.stringify(b)?.slice(0, 40)}`); return;
  }
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object') { out.push(`${p}: ${String(a)?.slice(0, 40)} vs ${String(b)?.slice(0, 40)}`); return; }
  const ka = Object.keys(a), kb = Object.keys(b);
  const miss = ka.filter(k => !(k in b)), extra = kb.filter(k => !(k in a));
  if (miss.length) out.push(`${p}: missing after load ${miss.join(',')}`);
  if (extra.length) out.push(`${p}: only after load ${extra.join(',')}`);
  for (const k of ka) if (k in b) walk(a[k], b[k], p ? p + '.' + k : k, out, depth + 1);
}
if (fp(A) !== fp(B)) {
  const out = []; walk(A.snapshot(), B.snapshot(), '', out, 0); console.log(out.join('\n'));
} else {
  for (let i = 1; i <= 96; i++) {
    A.step(); B.step();
    if (fp(A) !== fp(B)) {
      console.log('diverged at step', i);
      const out = []; walk(A.snapshot(), B.snapshot(), '', out, 0); console.log(out.join('\n'));
      break;
    }
    if (i === 96) console.log('still identical after 96 steps');
  }
}
