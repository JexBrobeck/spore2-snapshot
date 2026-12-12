// P-A5 r2 Part 1 (preparatory): model inventory for one fixture, one independent continuation.
// Method of evidence/m3-ready-01/continue.js: whole completed steps as runYears takes them; no flushYear, no teach(), no acceleration,
// no edited knowledge. Stops at the first new chain skill (record year >= start year) or at the cap. Usage: node a5prep.js <repo> <fixture> <capYears>
const path = require('path'), fs = require('fs'), crypto = require('crypto');
const repo = path.resolve(process.argv[2]); process.chdir(repo);
const T = require(path.resolve('tests/lib.js'));
const fx = process.argv[3], capYears = +process.argv[4] || 300, SPY = 48;
const fxPath = path.join('tests/fixtures', fx + '.s2w.txt');
const fxSha = crypto.createHash('sha256').update(fs.readFileSync(fxPath)).digest('hex');
const o = T.openFixture(fx + '.s2w.txt'), p = o.cur, C = globalThis.Culture || require(path.resolve('culture.js'));
const CHAIN = ['tools', 'fire', 'pottery', 'healers'];
const peoples = () => p.animals.filter(a => a.skills && Object.keys(a.skills).length);
const seats = sp => (p.settlements || []).filter(s => s.sp === sp.id);
const state = sp => ({
  id: sp.id, name: sp.name,
  known: Object.fromEntries(Object.entries(sp.skills).map(([k, v]) => [k, { year: v && v.year, q: v && (v.q !== undefined ? v.q : v.quality) }])),
  learning: sp.learning ? { id: sp.learning.id, prog: sp.learning.prog } : null,
  check: Object.fromEntries(CHAIN.map(id => { const r = C.check(sp, id, new Set(Object.keys(sp.skills))); return [id, { ok: r.ok, quality: r.quality, why: r.why }]; })),
  settlements: seats(sp).map(s => ({ id: s.id, name: s.name, size: s.size, houses: (s.hh || []).length, works: (s.parts || s.built || []).length })),
  cast: (sp.persons || []).filter(x => x.alive !== false).length
});
const before = peoples().map(state), known0 = new Map(peoples().map(sp => [sp.id, new Set(Object.keys(sp.skills))]));
const fp0 = T.fp(p), y0 = p.year, s0 = p.step_ || 0, t0 = Date.now(); let steps = 0, ev = null;
while (steps < capYears * SPY) {
  if (p.step() === false) continue; steps++;
  for (const sp of peoples()) {
    const k0 = known0.get(sp.id) || new Set();
    const nu = Object.keys(sp.skills).filter(k => !k0.has(k) && sp.skills[k] && sp.skills[k].year >= y0);
    if (nu.length) { ev = { sp: sp.id, name: sp.name, skills: nu.map(k => ({ id: k, rec: sp.skills[k], chain: CHAIN.includes(k) })), year: p.year, steps, step_: p.step_ }; break; }
  }
  if (ev) break;
}
const led = p.ledger ? (p.ledger.list || p.ledger.items || p.ledger.e || []) : [];
console.log(JSON.stringify({
  fx, fixture: fxPath, fixtureSha256: fxSha, node: process.execPath, nodeVersion: process.version,
  year0: y0, step0: s0, geo: p.p && p.p.geo, livesFollowed: (p.lives || []).length,
  fpInitial: fp0, before, firstAdvance: ev, stepsTaken: steps, yearsTaken: +(steps / SPY).toFixed(3), capYears,
  fpFinal: T.fp(p), wallMs: Date.now() - t0, after: peoples().map(state),
  ledgerLearned: Array.isArray(led) ? led.filter(e => /learn|skill|disc/.test(e.k)).slice(-3) : null
}));
