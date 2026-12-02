// Build 108 diagnostic (not a gate test): why no people splits on the realms fixture?
// The rule (sim.js splitPeoples) requires a disconnected group whose towns have ALL been cut off for 50 years:
//   const since = Math.max(...g.map(st => cut[st.id]));   // the NEWEST cut town in the group wins
//   if (this.year - since >= 50) this._splitOff(sp, g, since);
// So a town founded inside a cut-off group next year resets that group's clock. This prints, per year,
// for each people holding cut-off towns: how many, the oldest and youngest cut-off age.
const path = require('path');
const T = require(path.join(__dirname, '..', 'lib.js'));
const { openFixture } = T;

const fx = openFixture('realms.s2w.txt');
const p = fx.cur;
p.sliced = false;
const rows = [];
for (let y = 0; y < 60; y++) {
  p.runYears(1);
  const cut = p.cutoff || {};
  const by = new Map();
  for (const sp of p.animals) {
    const mine = (p.settlements || []).filter(st => st.sp === sp.id && cut[st.id] !== undefined);
    if (!mine.length) continue;
    const ages = mine.map(st => p.year - cut[st.id]);
    by.set(sp.name, { n: mine.length, min: Math.min.apply(null, ages), max: Math.max.apply(null, ages), towns: (p.settlements || []).filter(st => st.sp === sp.id).length });
  }
  rows.push({ year: p.year, by, cuts: Object.keys(cut).length, splits: p.splits || 0 });
}
console.log('year  cutTowns splits | per people with cut-off towns: towns, cutOff, youngest, oldest');
for (const r of rows) {
  if (r.year % 6 !== 0) continue;
  const parts = [];
  for (const [name, v] of r.by) parts.push(`${name}: ${v.towns} towns, ${v.n} cut, young ${v.min}, old ${v.max}`);
  console.log(`${r.year}  ${String(r.cuts).padStart(8)} ${String(r.splits).padStart(6)} | ${parts.join(' ; ') || '-'}`);
}
const last = rows[rows.length - 1];
console.log(`\nfinal: year ${last.year}, cut-off towns ${last.cuts}, splits ${last.splits}`);
