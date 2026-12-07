// M3-READY-01 continuation inventory (read-only; evidence only). Loads a fixture, records knowledge state,
// then takes whole completed steps exactly as runYears does (no extra flushYear), stopping at the first new skill.
const path = require('path'); process.chdir(process.argv[2]);
const T = require(path.resolve('tests/lib.js'));
const fx = process.argv[3], capYears = +process.argv[4] || 300;
const o = T.openFixture(fx + '.s2w.txt'), p = o.cur, C = globalThis.Culture || require(path.resolve('culture.js'));
const peoples = () => p.animals.filter(a => a.skills && Object.keys(a.skills).length);
const state = sp => ({ id: sp.id, name: sp.name, known: Object.keys(sp.skills), learning: sp.learning && { id: sp.learning.id, prog: sp.learning.prog },
  progress: sp.progress || null, grasp: sp.grasp, wits: sp.wits, social: sp.social, share: sp.share });
const before = peoples().map(state), known0 = new Map(peoples().map(sp => [sp.id, new Set(Object.keys(sp.skills))]));
const y0 = p.year, s0 = p.step_ || 0, t0 = Date.now(); let steps = 0, ev = null;
const SPY = 48;
while (steps < capYears * SPY) {
  if (p.step() === false) continue; steps++;
  for (const sp of peoples()) { const k0 = known0.get(sp.id) || new Set(); const nu = Object.keys(sp.skills).filter(k => !k0.has(k) && sp.skills[k] && sp.skills[k].year >= y0); /* a split lineage inherits old records (year < y0): not a discovery */
    if (nu.length) { ev = { sp: sp.id, name: sp.name, skills: nu.map(k => ({ id: k, rec: sp.skills[k] })), year: p.year, steps }; break; } }
  if (ev) break;
}
const led = p.ledger ? (p.ledger.list || p.ledger.items || p.ledger.e || []) : [];
const lastLed = Array.isArray(led) ? led.slice(-3) : null;
console.log(JSON.stringify({ fx, year0: y0, step0: s0, geo: p.p && p.p.geo, before, firstAdvance: ev, stepsTaken: steps, yearsTaken: +(steps / SPY).toFixed(3),
  wallMs: Date.now() - t0, after: peoples().map(state), ledgerTail: lastLed, ledgerLearned: Array.isArray(led) ? led.filter(e => /learn|skill|disc/.test(e.k)).slice(-3) : null, ledgerKeys: p.ledger ? Object.keys(p.ledger) : null }, null, 1));
