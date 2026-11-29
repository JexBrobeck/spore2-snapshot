// Build 81: on the page a step with last year's work comes in two calls (the work, then the climate). The world must be exactly the same as
// with whole steps, and a save made between the two halves must load and carry on to exactly the same world.
// Build 108 (audit AUD-004): the comparison is not only the world's fingerprint. The year and the planet's step counter must advance once
// per completed step, split or not, and a half step must advance neither. (The system clock and the income bank are kept by the page, not by
// the planet: tests/v_stepclock.js checks those, and cannot run in this workspace because Chromium crashes on the page.)
const T = require('./lib.js'), { check, done, openFixture, fp, roundTrip } = T;
const open = () => { const q = openFixture('wartorn.s2w.txt').cur; q.sliced = true; return q; };
const whole = (q, n) => { for (let i = 0; i < n; ) if (q.step() !== false) i++; };
const A = open(), A0 = { y: A.year, s: A.step_ || 0 }; whole(A, 96);
const B = open(), B0 = { y: B.year, s: B.step_ || 0 }; B.splitSteps = true; let halves = 0; for (let i = 0; i < 96; ) { const r = B.step(); if (r === false) halves++; else i++; }
check('Split steps give exactly the world of whole steps (2 years)', fp(A) === fp(B), 'equal', fp(A) === fp(B) ? `equal, ${halves} steps came in halves` : 'differs');
check('The year advances once per completed step, split or not', A.year - A0.y === 2 && B.year - B0.y === 2, '2 years in 96 steps either way', `${A.year - A0.y} whole, ${B.year - B0.y} split`);
check('The step counter advances once per completed step, split or not', (A.step_ || 0) - A0.s === 96 && (B.step_ || 0) - B0.s === 96, '96 steps either way', `${(A.step_ || 0) - A0.s} whole, ${(B.step_ || 0) - B0.s} split`);
{
  const E = open(); E.splitSteps = true; let half = null, guard = 0;
  while (!half && guard++ < 96) { const y = E.year, s = E.step_ || 0; if (E.step() === false) half = { y, s }; }
  check('A half step advances neither the year nor the step counter', !!half && E.year === half.y && (E.step_ || 0) === half.s, 'the year and the counter stand still', half ? `year ${E.year} (was ${half.y}), step ${E.step_ || 0} (was ${half.s})` : 'no half step occurred in 96 steps');
}
const C = open(); C.splitSteps = true; let saved = null;
for (let i = 0; i < 96; ) { const r = C.step(); if (r === false && !saved && i > 30) { saved = roundTrip(C); saved.splitSteps = true; saved._at = i; } if (r !== false) i++; }
const D = saved; for (let i = D._at; i < 96; ) if (D.step() !== false) i++; delete D._at;
check('A save made between the halves loads and carries on exactly', fp(D) === fp(A), 'equal', fp(D) === fp(A) ? 'equal' : 'differs');
done();
