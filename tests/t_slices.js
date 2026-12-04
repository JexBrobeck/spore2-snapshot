// Build 61: the year's work on the page comes in pieces (town life in phases and every few raids, the year's end in parts). A save made at any
// point part-way through, loaded and carried on, must give exactly the world of a straight run; and running off the page must give exactly the
// world it gave before the pieces existed (checked against numbers stored with the fixtures at build 61).
const T = require('./lib.js'), { check, num, done, fp, roundTrip, openFixture, tier } = T;
const Y = 48;
const fixturesToTry = tier === 'quick' ? ['wartorn.s2w.txt'] : ['wartorn.s2w.txt', 'mature.s2w.txt', 'seafaring.s2w.txt'];
for (const fx of fixturesToTry) {
  const open = () => { const q = openFixture(fx).cur; q.sliced = true; return q; };
  const years = tier === 'quick' ? 2 : 3;
  /* the straight run, noting where each step's work stood */
  const A = open(), where = [];
  for (let s = 0; s < years * Y; s++) { const d = A._jd; where.push(d ? { i: d.i, gy: d.gy || 0, soc: !!d.soc, v: d.v } : null); A.step(); }
  const fA = fp(A);
  /* save points: every step where town life was part-way (its own phases and raids), plus a few others */
  const pts = [];
  where.forEach((w, s) => { if (w && (w.soc || w.gy)) pts.push(s); });
  const extra = [1, 7, 30, 47, Y + 3, Y + 40].filter(s => s < years * Y && !pts.includes(s));
  const all = pts.concat(extra).sort((a, b) => a - b);
  const pick = tier === 'quick' ? all.filter((_, k) => k % 3 === 0) : all;
  let bad = [], socPts = 0;
  for (const s of pick) {
    let B = open();
    for (let k = 0; k < s; k++) B.step();
    if (B._jd && B._jd.soc) socPts++;
    B = roundTrip(B);
    for (let k = s; k < years * Y; k++) B.step();
    if (fp(B) !== fA) bad.push(s);
  }
  const coverage = `${pick.length} save points (${socPts} inside town life)`;
  check(`${fx}: save part-way → load → carry on = straight run`, bad.length === 0, 'all equal',
    coverage + ': ' + (bad.length ? 'differs at steps ' + bad.slice(0, 8).join(', ') : 'all equal'));
  check(`${fx}: the year's work used the build 61 layout`, where.some(w => w && w.v === 61), 'v 61 seen', where.some(w => w && w.v === 61) ? 'yes' : 'no');
  num('slices.' + fx, fA);
}
done();
