// untracked diagnostic (build 108): where does R9 (doubled CO2) and R1 (earth-like) sea level part company?
// Run: NODE_PATH=... node tests/cal/r9sea.js [seed]
const T = require('../lib.js'), S = T.S;
const seed = +(process.argv[2] || 42);
const P = S.Planet;
const mk = extra => new P(Object.assign({}, S.DEFAULTS, { seed }, extra || {}));

function series(extra) {
  const p = mk(extra), rows = [];
  p.runYears(1);
  for (let y = 1; y <= 60; y++) {
    p.runYears(1);
    rows.push({ y, T: p.stats.meanT, ice: p.iceShare, ice0: p.iceShare0, sea: p.seaLevelM || 0, ocean: p.p.ocean, co2: p.p.co2,
      land: (() => { let n = 0; for (let k = 0; k < p.N; k++) if (p.elev[k] > 0) n++; return n; })(),
      plant: (p.species || []).reduce((s, sp) => s + sp.share, 0) });
  }
  return { p, rows };
}

const a = series(null), b = series({ co2: 560 });
const f = (x, n = 2) => (x === undefined ? '   —' : x.toFixed(n));
console.log('seed ' + seed + '  year | R1 T ice ice0 sea ocean plant | R9 T ice ice0 sea ocean plant | dsea');
for (let i = 0; i < a.rows.length; i++) {
  const x = a.rows[i], y = b.rows[i];
  if (x.y % 1 === 0) console.log(`${String(x.y).padStart(4)} | ${f(x.T)} ${f(100 * x.ice)} ${f(100 * x.ice0)} ${String(x.sea).padStart(4)} ${f(100 * x.ocean)} ${f(x.plant, 3)} | ${f(y.T)} ${f(100 * y.ice)} ${f(100 * y.ice0)} ${String(y.sea).padStart(4)} ${f(100 * y.ocean)} ${f(y.plant, 3)} | ${String(y.sea - x.sea).padStart(4)}`);
}
// where each first leaves 0, and the largest one-year jump
for (const [nm, r] of [['R1', a.rows], ['R9', b.rows]]) {
  const moves = r.filter(q => q.sea !== 0);
  console.log(nm + ': first non-zero sea at year ' + (moves[0] ? moves[0].y + ' (' + moves[0].sea + ' m)' : 'never') + '; sea at 20/40/60: ' + [19, 39, 59].map(i => r[i].sea).join('/'));
}
