// Diagnostic (untracked): hunting-pressure sweep, AUD-007 / AUD-015.
// usage: node tests/cal/hunt.js [rates] [seeds]      e.g. node tests/cal/hunt.js 0,1,3,5,8 1,2,3,4,5
//
// One snapshot per seed, grown to a settled ancient world; every rate runs from that same snapshot, so the worlds are
// MATCHED-START. They are not common-random-number twins: once a hunt takes a different amount, later draws differ.
// The reference for "what did the take do" is the 0% arm from the same snapshot, so the realized take is measured, not assumed.
const T = require('../lib.js'), { openFixture, S, Saves } = T;
const rates = (process.argv[2] || '0,1,3,5,8').split(',').map(Number);
const seeds = (process.argv[3] || '1,2,3,4,5').split(',').map(Number);
const HORIZONS = [1, 10], GROW = 29;
const sum = a => a.reduce((s, v) => s + v, 0), mean = a => sum(a) / Math.max(1, a.length);
const townSp = p => new Set((p.settlements || []).map(st => st.sp));
const owned = p => { const t = []; for (let k = 0; k < p.N; k++) if (p.owner && p.owner[k]) t.push(k); return t; };
const onTiles = (p, f) => { const tiles = owned(p), skip = townSp(p); let s = 0; for (const k of tiles) for (const a of p.animals) if (f(a) && !skip.has(a.id)) s += a.cover[k]; return tiles.length ? s / tiles.length : 0; };
const herbOnTiles = p => onTiles(p, a => a.land && a.diet !== 'carn');
const gameOnTiles = p => onTiles(p, a => a.land);
const plantOnTiles = p => { const tiles = owned(p); if (!tiles.length) return 0; let s = 0; for (const k of tiles) s += p.plantTot[k]; return s / tiles.length; };
const plantCover = p => { let s = 0, n = 0; for (let k = 0; k < p.N; k++) if (p.elev[k] > 0) { s += p.plantTot[k]; n++; } return s / Math.max(1, n); };
const herdCover = p => { let g = 0, n = 0; for (let k = 0; k < p.N; k++) if (p.elev[k] > 0) { n++; for (const a of p.animals) if (a.land && a.diet !== 'carn') g += a.cover[k]; } return g / Math.max(1, n); };
const popOf = (p, f) => (p.animals || []).filter(f).reduce((s, a) => s + (a.pop || 0), 0);
const townSize = p => sum((p.settlements || []).map(t => t.size || 0));
const overhunt = p => (((p.ledger && p.ledger.e) || []).filter(e => e.k === 'overhunt')).length;
const measure = p => ({ game: gameOnTiles(p), herb: herbOnTiles(p), plantOwned: plantOnTiles(p), herd: herdCover(p), plant: plantCover(p), herdPop: popOf(p, a => a.land && a.diet !== 'carn'), pop: popOf(p, () => true), towns: (p.settlements || []).length, townSize: townSize(p), extinct: (p.aExtinct || 0) + (p.extinct || 0), over: overhunt(p) });
/** the world's future, without the settings block: a config value is not a behaviour difference */
const key = p => { const s = p.snapshot(); if (s.p && 'huntRate' in s.p) delete s.p.huntRate; return Saves.hash({ x: s }); };

function base(seed) {
  const p = openFixture('ancient.s2w.txt').cur;
  p.rs = S.seedState((seed * 7919 + 4 * 104729) | 0); p.sliced = false;
  p.runYears(GROW);
  return structuredClone(p.snapshot());
}

// 0. the knob when unset is the old coefficient, behaviourally: same world, same year, identical future and identical numbers
{
  const snap = base(seeds[0]);
  const go = rate => { const q = S.Planet.restore(structuredClone(snap)); q.sliced = false; if (rate !== null) q.p.huntRate = rate; q.runYears(1); return { k: key(q), m: measure(q) }; };
  const a = go(null), b = go(0.03), c = go(null);
  console.log(`identity: unset ${a.k === b.k ? 'is' : 'is NOT'} the same world as an explicit 0.03 (${a.k.slice(0, 12)} / ${b.k.slice(0, 12)}); unset twice ${c.k === a.k ? 'matches' : 'DIFFERS'}`);
  console.log(`identity: game on town tiles ${a.m.game.toFixed(6)} unset, ${b.m.game.toFixed(6)} explicit; plant ${a.m.plantOwned.toFixed(6)} / ${b.m.plantOwned.toFixed(6)}`);
}

const rows = [];
for (const seed of seeds) {
  const snap = base(seed);
  for (const yrs of HORIZONS) for (const r of rates) {
    const q = S.Planet.restore(structuredClone(snap)); q.sliced = false; q.p.huntRate = r / 100;
    const m0 = measure(q); q.runYears(yrs); const m1 = measure(q);
    rows.push({ seed, yrs, rate: r, m0, m1 });
  }
  console.log(`seed ${seed} done`);
}

const fmt = v => (typeof v !== 'number' ? v : Math.abs(v) >= 1000 ? Math.round(v).toLocaleString() : v.toFixed(v < 1 ? 4 : 3));
for (const yrs of HORIZONS) {
  console.log(`\n== ${yrs} year${yrs > 1 ? 's' : ''} from one snapshot per seed, ${seeds.length} seeds (matched start) ==`);
  const of = (r, s) => rows.find(x => x.yrs === yrs && x.rate === r && x.seed === s);
  const take = (r, s) => { const c = of(0, s), x = of(r, s); return (c.m1.game - x.m1.game) / c.m1.game / yrs; };
  console.log('rate | game/tile start→end | realized take (vs 0%) | herb/tile | plant/tile | herd cover | plant cover | herd pop | towns | town size | extinct | overhunt');
  for (const r of rates) {
    const rs = seeds.map(s => of(r, s));
    console.log([
      `${r}%`,
      `${fmt(mean(rs.map(x => x.m0.game)))} → ${fmt(mean(rs.map(x => x.m1.game)))}`,
      r === 0 ? '—' : `${(100 * mean(seeds.map(s => take(r, s)))).toFixed(2)}% a year`,
      fmt(mean(rs.map(x => x.m1.herb))),
      fmt(mean(rs.map(x => x.m1.plantOwned))),
      fmt(mean(rs.map(x => x.m1.herd))),
      fmt(mean(rs.map(x => x.m1.plant))),
      fmt(mean(rs.map(x => x.m1.herdPop))),
      fmt(mean(rs.map(x => x.m1.towns))),
      fmt(mean(rs.map(x => x.m1.townSize))),
      fmt(mean(rs.map(x => x.m1.extinct - x.m0.extinct))),
      fmt(mean(rs.map(x => x.m1.over - x.m0.over)))
    ].join(' | '));
  }
  console.log('realized take per seed, by rate: ' + rates.filter(r => r).map(r => `${r}% ` + seeds.map(s => (100 * take(r, s)).toFixed(1)).join('/')).join('   '));
}
for (const yrs of HORIZONS) for (const r of [0, 3, 8]) {
  const rs = rows.filter(x => x.yrs === yrs && x.rate === r);
  console.log(`${yrs}y ${r}%: game/tile ${rs.map(x => `${x.seed}:${x.m0.game.toFixed(3)}→${x.m1.game.toFixed(3)}`).join(' ')} | herb/tile ${rs.map(x => `${x.seed}:${x.m0.herb.toFixed(3)}→${x.m1.herb.toFixed(3)}`).join(' ')} | towns ${rs.map(x => `${x.seed}:${x.m0.towns}→${x.m1.towns}`).join(' ')}`);
}
