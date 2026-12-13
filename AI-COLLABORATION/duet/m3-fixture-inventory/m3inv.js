// M3 fixture inventory (SPEC-M3-FIRST-PEOPLE-001 r4 section 7; CLAUDE-R372). Read-only on the game: it loads a fixture, reads the
// section 7 fields, and runs one baseline continuation with the method of evidence/a5-prep-9662134/a5prep.js: whole completed steps
// as planet.step() takes them, no flushYear, no teach(), no acceleration, no edited knowledge, no switch changed.
// It records the first new skill of any kind and keeps going to the first new skill in the spec chain (tools, fire, pottery) and to
// the first in the M3-READY-01 chain (healers), up to the cap. Usage: node m3inv.js <repo at the pin> <fixture> <capYears>
const path = require('path'), fs = require('fs'), crypto = require('crypto');
const repo = path.resolve(process.argv[2]); process.chdir(repo);
const T = require(path.resolve('tests/lib.js'));
const fx = process.argv[3], capYears = +process.argv[4] || 300, SPY = 48;
const fxPath = path.join('tests/fixtures', fx + '.s2w.txt');
const sha = b => crypto.createHash('sha256').update(b).digest('hex');
const fxSha = sha(fs.readFileSync(fxPath));
const o = T.openFixture(fx + '.s2w.txt'), p = o.cur;
const C = require(path.resolve('culture.js')), Lg = require(path.resolve('ledger.js')), Lv = require(path.resolve('lives.js'));
const SPEC = ['tools', 'fire', 'pottery'], READY = ['healers'], CHECK = SPEC.concat(READY);
const peoples = () => p.animals.filter(a => a.skills && Object.keys(a.skills).length);
const learned = () => Lg.entries(p).filter(e => e.k === 'learned');
const clock = () => ({ year: p.year, step_: p.step_ || 0, geo: p.p && p.p.geo, geoYears: p.geoYears || 0, yearStep: p.yearStep ? p.yearStep() : null, stepIndex: p.stepIndex ? p.stepIndex() : null, sliced: p.sliced });
const seat = s => ({ id: s.id, name: s.name, lineage: s.lineage, tier: s.tier, size: s.size, born: s.born, homes: (s.homes || []).length, households: (s.hh || []).length, works: s.works || null, parts: Array.isArray(s.parts) ? s.parts.length : s.parts });
const state = sp => {
  const known = new Set(Object.keys(sp.skills)), sk = sp.learning && C.SKILLS.find(x => x.id === sp.learning.id);
  const recs = Object.entries(sp.skills).map(([k, v]) => [k, v && v.year]).filter(r => typeof r[1] === 'number').sort((a, b) => b[1] - a[1]);
  return {
    id: sp.id, name: sp.name, lineage: sp.lineage, grasp: sp.grasp, hasLanguage: !!sp.skills.language,
    known: Object.fromEntries(Object.entries(sp.skills).map(([k, v]) => [k, { year: v && v.year, q: v && v.q, cap: v && v.cap }])),
    lastSkillRecord: recs.length ? { skill: recs[0][0], year: recs[0][1] } : null,
    learning: sp.learning ? { id: sp.learning.id, prog: sp.learning.prog, years: sk ? sk.years : null } : null,
    check: Object.fromEntries(CHECK.map(id => { const r = C.check(sp, id, known); return [id, { known: known.has(id), ok: r.ok, quality: r.quality, why: r.why }]; })),
    settlements: (p.settlements || []).filter(s => s.sp === sp.id).map(seat),
    cast: { alive: (sp.persons || []).filter(x => x.alive !== false).length, cap: 14, capSource: 'persons.js:499', roles: (sp.persons || []).filter(x => x.alive !== false).map(x => x.role) }
  };
};
const lives = () => ({ active: (p.lives || []).filter(x => x.alive).length, total: (p.lives || []).length, cap: Lv.MAXLIVE, capSource: 'lives.js:18', lifeSeq: p.lifeSeq || 0, personSeq: p.personSeq || 0 });
const ledger = () => ({ n: p.ledger ? p.ledger.n : 0, kept: Lg.entries(p).length, lastLearned: learned().slice(-1)[0] || null });
const snapshot = () => ({ clock: clock(), peoples: peoples().map(state), lives: lives(), ledger: ledger(), settlementsAll: (p.settlements || []).length });
const before = snapshot(), known0 = new Map(peoples().map(sp => [sp.id, new Set(Object.keys(sp.skills))]));
const fp0 = T.fp(p), hash0 = T.Saves.hash({ x: p.snapshot() }), y0 = p.year, t0 = Date.now();
let steps = 0, first = null, firstSpec = null, firstReady = null; const all = [];
while (steps < capYears * SPY && !(firstSpec && firstReady)) {
  if (p.step() === false) continue; steps++;
  for (const sp of peoples()) {
    const k0 = known0.get(sp.id) || new Set();
    for (const k of Object.keys(sp.skills)) {
      if (k0.has(k) || !sp.skills[k] || !(sp.skills[k].year >= y0)) continue;
      k0.add(k); known0.set(sp.id, k0);
      const led = Lg.last(p, e => e.k === 'learned' && e.p === sp.id && e.d && e.d.skill === k);
      const ev = { sp: sp.id, name: sp.name, skill: k, rec: sp.skills[k], spec: SPEC.includes(k), ready: READY.includes(k), year: p.year, steps, step_: p.step_, ledger: led };
      all.push(ev); if (!first) first = ev; if (ev.spec && !firstSpec) firstSpec = Object.assign({ state: state(sp) }, ev); if (ev.ready && !firstReady) firstReady = ev;
    }
  }
}
console.log(JSON.stringify({
  fx, fixture: fxPath, fixtureSha256: fxSha, fixtureBytes: o.bytes, node: process.execPath, nodeVersion: process.version, capYears, capSteps: capYears * SPY,
  fpInitial: fp0, hashInitial: hash0, before, firstAdvance: first, firstSpecChain: firstSpec, firstReadyChain: firstReady, advances: all,
  stepsTaken: steps, after: snapshot(), fpFinal: T.fp(p), hashFinal: T.Saves.hash({ x: p.snapshot() }), wallMs: Date.now() - t0
}));
