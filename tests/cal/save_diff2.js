// Untracked diagnostic: rebuild t_peoples' save/load case and find the first byte where the two worlds differ.
//   TIER=full node tests/cal/save_diff2.js
const T = require('../lib.js'), { openFixture, roundTrip, fp, Saves, tier } = T;
const P = openFixture('realms.s2w.txt').cur;
P.sliced = false;
for (let y = 0; y < 60; y++) P.runYears(1);
P.p.geo = 50; P.runYears(tier === 'quick' ? 60 : 150); P.p.geo = 1;
const A = P; A.sliced = true;
for (let i = 0; i < 30; i++) A.step();
const B = roundTrip(A);
console.log('hashes equal:', fp(A) === fp(B));
const sa = JSON.stringify(A.snapshot()), sb = JSON.stringify(B.snapshot());
console.log('snapshot text equal:', sa === sb, 'lengths', sa.length, sb.length);
if (sa !== sb) {
  let i = 0; while (i < sa.length && sa[i] === sb[i]) i++;
  console.log('first difference at byte', i);
  console.log('  A: …' + sa.slice(Math.max(0, i - 120), i + 120));
  console.log('  B: …' + sb.slice(Math.max(0, i - 120), i + 120));
}
const ta = JSON.stringify(Saves.toTree(A.snapshot())), tb = JSON.stringify(Saves.toTree(B.snapshot()));
console.log('save text equal:', ta === tb, 'lengths', ta.length, tb.length);
if (ta !== tb) {
  let i = 0; while (i < ta.length && ta[i] === tb[i]) i++;
  console.log('save text first difference at byte', i);
  console.log('  A: …' + ta.slice(Math.max(0, i - 120), i + 120));
  console.log('  B: …' + tb.slice(Math.max(0, i - 120), i + 120));
}
