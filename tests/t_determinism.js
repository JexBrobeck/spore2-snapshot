// Same seed and same steps → identical fingerprints; through a save and load in the middle too. Fingerprints cover every saved value.
const T = require('./lib.js'), { check, num, done, planet, steps, fp, roundTrip, tier } = T;
const SEED = 4242, Y = 48;
const yearsList = tier === 'quick' ? [1, 10] : tier === 'full' ? [1, 10, 100] : [1, 10, 100, 300];
{ const A = planet(SEED), B = planet(SEED); let done_ = 0;
  for (const y of yearsList) { steps(A, (y - done_) * Y); steps(B, (y - done_) * Y); done_ = y; const a = fp(A), b = fp(B); check(`Seed ${SEED}, year ${y}: two runs identical`, a === b, 'equal hashes', a === b ? a : a + ' vs ' + b); num('det.y' + y, a); } }
{ const half = tier === 'quick' ? 5 : 50, mid = 20; /* a save made mid-year, while the year's work is still waiting */
  const A = steps(planet(SEED), (2 * half) * Y + mid);
  let B = steps(planet(SEED), half * Y + mid); const jd = JSON.stringify(B._jd); B = roundTrip(B); steps(B, half * Y);
  check(`${half} years → save → load → ${half} years = ${2 * half} straight years`, fp(A) === fp(B), 'equal hashes', fp(A) === fp(B) ? 'equal (waiting work at save: ' + jd + ')' : fp(A) + ' vs ' + fp(B)); }
{ const A = steps(planet(SEED), 3 * Y + 30); const before = fp(A); A.snapshot(); A.snapshot();
  check('Taking a snapshot changes nothing', fp(A) === before, 'equal hashes', fp(A) === before ? 'equal' : 'changed'); }
{ const A = planet(SEED), B = planet(SEED + 1); steps(A, 2 * Y); steps(B, 2 * Y);
  check('Different seeds give different worlds (the check can fail)', fp(A) !== fp(B), 'different hashes', fp(A) !== fp(B) ? 'different' : 'equal'); }
done();
