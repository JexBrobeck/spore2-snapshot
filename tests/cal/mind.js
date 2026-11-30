// Diagnostic (untracked): Experiment A, first look. Matched patches from one snapshot, three treatments.
const T = require('../lib.js'), { openFixture, S } = T;
const CU = require(T.GAME + '/closeup.js');

const TREATS = {
  intact: null,
  clamped: (a, out) => { out[0] = 0; out[1] = 0.5; },
  frozen: (a, out) => { if (!a.__fr) a.__fr = [out[0], out[1]]; out[0] = a.__fr[0]; out[1] = a.__fr[1]; }
};

const topTiles = (p, n) => {
  const scored = [];
  for (let k = 0; k < p.N; k++) if (p.elev[k] > 0) {
    let cover = 0, herb = 0, carn = 0;
    for (const a of p.animals) if (a.land && a.cover[k] > 0.01) { cover += a.cover[k]; if (a.diet === 'carn') carn += a.cover[k]; else herb += a.cover[k]; }
    if (herb > 0.1 && cover > 0.2) scored.push({ k, cover });
  }
  scored.sort((a, b) => b.cover - a.cover);
  const out = [];
  for (const s of scored) { if (out.every(x => Math.hypot((x % p.W) - (s.k % p.W), ((x / p.W) | 0) - ((s.k / p.W) | 0)) > 20)) out.push(s.k); if (out.length >= n) break; }
  return out;
};

const run = (snap, k, treat, ticks) => {
  const p = S.Planet.restore(structuredClone(snap));
  p.sliced = false;
  CU.setTreatment(TREATS[treat]);
  try {
    const patch = new CU.Patch(p, k);
    const n0 = patch.agents.filter(a => a.alive).length;
    for (let i = 0; i < ticks; i++) patch.step(0.05);
    const alive = patch.agents.filter(a => a.alive);
    const meals = alive.reduce((s, a) => s + (a.meals || 0), 0);
    const kids = alive.reduce((s, a) => s + (a.kids || 0), 0);
    const energy = alive.reduce((s, a) => s + a.e / Math.max(1, a.max), 0);
    return { n0, alive: alive.length, meals, kids, energy, births: patch.births, deaths: patch.deaths, kills: patch.kills, mealsAll: patch.meals };
  } finally { CU.setTreatment(null); }
};

for (const seed of [1, 2, 3]) {
  const o = openFixture('mature.s2w.txt');
  const p = o.cur;
  p.rs = S.seedState((seed * 7919 + 7 * 104729) | 0);
  p.sliced = false;
  const tiles = topTiles(p, 2);
  for (const k of tiles) {
    const snap = structuredClone(p.snapshot());
    const rows = [];
    for (const t of Object.keys(TREATS)) {
      const r = run(snap, k, t, 1200);
      rows.push([t, r]);
      console.log('seed', seed, 'tile', k, t.padEnd(8), JSON.stringify(r));
    }
  }
}
