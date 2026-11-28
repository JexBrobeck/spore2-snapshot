// Build 81: on the page a step with last year's work comes in two calls (the work, then the climate). The world must be exactly the same as
// with whole steps, and a save made between the two halves must load and carry on to exactly the same world.
const T = require('./lib.js'), { check, done, openFixture, fp, roundTrip } = T;
const open = () => { const q = openFixture('wartorn.s2w.txt').cur; q.sliced = true; return q; };
const whole = (q, n) => { for (let i = 0; i < n; ) if (q.step() !== false) i++; };
const A = open(); whole(A, 96);
const B = open(); B.splitSteps = true; let halves = 0; for (let i = 0; i < 96; ) { const r = B.step(); if (r === false) halves++; else i++; }
check('Split steps give exactly the world of whole steps (2 years)', fp(A) === fp(B), 'equal', fp(A) === fp(B) ? `equal, ${halves} steps came in halves` : 'differs');
const C = open(); C.splitSteps = true; let saved = null;
for (let i = 0; i < 96; ) { const r = C.step(); if (r === false && !saved && i > 30) { saved = roundTrip(C); saved.splitSteps = true; saved._at = i; } if (r !== false) i++; }
const D = saved; for (let i = D._at; i < 96; ) if (D.step() !== false) i++; delete D._at;
check('A save made between the halves loads and carries on exactly', fp(D) === fp(A), 'equal', fp(D) === fp(A) ? 'equal' : 'differs');
done();
