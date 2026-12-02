// Untracked diagnostic: deep-compare the world before and after a save round trip, bit for bit.
// Reports values the hash sees but JSON does not: -0 vs 0, NaN, typed-array kinds, Map/Set contents, shared structure.
//   TIER=full node tests/cal/save_diff3.js
const T = require('../lib.js'), { openFixture, roundTrip, fp, tier } = T;
const P = openFixture('realms.s2w.txt').cur;
P.sliced = false;
for (let y = 0; y < 60; y++) P.runYears(1);
P.p.geo = 50; P.runYears(tier === 'quick' ? 60 : 150); P.p.geo = 1;
const A = P; A.sliced = true;
for (let i = 0; i < 30; i++) A.step();
const B = roundTrip(A);
console.log('hashes equal:', fp(A) === fp(B));
const sa = A.snapshot(), sb = B.snapshot();
const out = [];
const kind = v => (v === null ? 'null' : v === undefined ? 'undefined' : ArrayBuffer.isView(v) ? v.constructor.name : v instanceof Map ? 'Map' : v instanceof Set ? 'Set' : Array.isArray(v) ? 'Array' : typeof v === 'object' ? (v.constructor && v.constructor.name) || 'Object' : typeof v);
function walk(a, b, p, depth) {
  if (out.length > 20) return;
  if (typeof a === 'number' || typeof b === 'number') {
    if (typeof a === 'number' && typeof b === 'number' && Object.is(a, b)) return;
    out.push(`${p}: ${Object.is(a, -0) ? '-0' : a} vs ${Object.is(b, -0) ? '-0' : b}`);
    return;
  }
  const ka = kind(a), kb = kind(b);
  if (a === b && ka === kb) return;
  if (ka !== kb) { out.push(`${p}: kind ${ka} vs ${kb}`); return; }
  if (typeof a !== 'object' || a === null) { out.push(`${p}: ${String(a)} vs ${String(b)}`); return; }
  if (ArrayBuffer.isView(a)) {
    if (a.length !== b.length) { out.push(`${p}: length ${a.length} vs ${b.length}`); return; }
    let n = 0; for (let i = 0; i < a.length; i++) if (!Object.is(a[i], b[i])) { if (!n) out.push(`${p}[${i}]: ${a[i]} vs ${b[i]}`); n++; }
    if (n) out.push(`${p}: ${n} of ${a.length} entries differ`);
    return;
  }
  if (a instanceof Map) { if (a.size !== b.size) out.push(`${p}: Map size ${a.size} vs ${b.size}`); let i = 0; for (const [k, v] of a) { const bk = [...b.keys()][i++]; walk(v, b.get(bk), `${p}.map(${String(k).slice(0, 20)})`, depth + 1); } return; }
  if (a instanceof Set) { if (a.size !== b.size) out.push(`${p}: Set size ${a.size} vs ${b.size}`); return; }
  const keys = Object.keys(a);
  const miss = keys.filter(k => !(k in b)), extra = Object.keys(b).filter(k => !(k in a));
  if (miss.length) out.push(`${p}: missing after load ${miss.slice(0, 6).join(',')}`);
  if (extra.length) out.push(`${p}: only after load ${extra.slice(0, 6).join(',')}`);
  for (const k of keys) if (k in b) walk(a[k], b[k], p ? p + '.' + k : k, depth + 1);
}
walk(sa, sb, '', 0);
console.log(out.length ? out.join('\n') : 'no bitwise difference found in the snapshot');
const zeros = Object.keys(sa).filter(k => typeof sa[k] === 'number' && Object.is(sa[k], -0));
console.log('fields that are -0 in the saved world:', zeros.join(', ') || 'none');
