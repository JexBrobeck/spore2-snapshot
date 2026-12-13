// Companion to m3inv.js: the fixtures were seeded with tools known and tools still recorded as the learning target. This reads,
// for each people, the first learning target the model itself picks after load (its every-ten-years reselection), with the step it
// happened at and the progress carried. Same method: whole completed steps, nothing edited. Usage: node target.js <repo> <fixture>
const path = require('path'); const repo = path.resolve(process.argv[2]); process.chdir(repo);
const T = require(path.resolve('tests/lib.js')); const p = T.openFixture(process.argv[3] + '.s2w.txt').cur;
const peoples = () => p.animals.filter(a => a.skills && Object.keys(a.skills).length);
const at0 = new Map(peoples().map(sp => [sp.id, sp.learning ? sp.learning.id : null])), out = {}; let steps = 0;
while (steps < 20 * 48 && Object.keys(out).length < at0.size) {
  if (p.step() === false) continue; steps++;
  for (const sp of peoples()) if (!out[sp.id] && at0.has(sp.id) && (sp.learning ? sp.learning.id : null) !== at0.get(sp.id))
    out[sp.id] = { name: sp.name, from: at0.get(sp.id), to: sp.learning ? sp.learning.id : null, prog: sp.learning ? sp.learning.prog : null, kept: sp.progress || {}, steps, year: p.year };
}
console.log(JSON.stringify({ fx: process.argv[3], nodeVersion: process.version, reselected: out, stepsRead: steps }));
