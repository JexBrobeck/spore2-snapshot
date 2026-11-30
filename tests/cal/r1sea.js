// untracked diagnostic (build 108): where R1's sea is still going between years 20 and 50, when it settles, and what the old 4 m deadband did to the same ice.
// Run: NODE_PATH=... node tests/cal/r1sea.js [seed] [years]
const T = require('../lib.js'), S = T.S;
const seed = +(process.argv[2] || 7), years = +(process.argv[3] || 120);
const p = new S.Planet(Object.assign({}, S.DEFAULTS, { seed }));
const landCover = () => { let c = 0; for (const sp of p.species) for (let k = 0; k < p.N; k++) if (p.elev[k] > 0) c += sp.cover[k]; return c / p.N; };
const rows = [];
p.runYears(1);
for (let y = 1; y <= years; y++) {
  p.runYears(1);
  rows.push({ y, T: p.stats.meanT, ice: p.iceShare, ice0: p.iceShare0, sea: p.seaLevelM || 0, ocean: p.p.ocean, land: landCover(), plant: p.species.length });
}
const f = (x, n = 2) => (x === undefined ? '  —' : x.toFixed(n));
console.log('seed ' + seed + ', ' + years + ' years');
console.log(' year |    T   ice%  ice0%   sea  ocean%  landplant');
for (const r of rows) if (r.y % 5 === 0 || r.y < 6) console.log(`${String(r.y).padStart(5)} | ${f(r.T)} ${f(100 * r.ice)} ${f(100 * r.ice0)} ${String(r.sea).padStart(5)}  ${f(100 * r.ocean)}    ${f(100 * r.land, 3)}`);
/* the same ice put through the two rules for recording the sea: what build 107 did (jump only when the level is 4 m or more away) and what build 108 does (follow the ice each year) */
const wantOf = r => Math.round(-500 * Math.tanh((1800 * (r.ice - r.ice0)) / 500));
let stepped = 0; const stepSeries = rows.map(r => { const w = wantOf(r); if (Math.abs(w - stepped) >= 4) stepped = w; return stepped; });
const at = y => rows[y - 1];
const pick = (arr, y) => (arr === 'new' ? at(y).sea : stepSeries[y - 1]);
console.log('\nsea at 20/50/100/end (new): ' + [20, 50, 100, years].filter(y => y <= years).map(y => pick('new', y)).join(' / ') + ' m');
console.log('sea at 20/50/100/end (old, 4 m deadband on the same ice): ' + [20, 50, 100, years].filter(y => y <= years).map(y => pick('old', y)).join(' / ') + ' m');
console.log('change from year 20 to 50 — new: ' + (pick('new', 50) - pick('new', 20)) + ' m, old: ' + (pick('old', 50) - pick('old', 20)) + ' m');
console.log('ice% at 1/20/30/40/50/60/80/100: ' + [1, 20, 30, 40, 50, 60, 80, 100].filter(y => y <= years).map(y => (100 * rows[y - 1].ice).toFixed(2)).join(' / '));
console.log('mean T at 1/20/50/80/100: ' + [1, 20, 50, 80, 100].filter(y => y <= years).map(y => rows[y - 1].T.toFixed(2)).join(' / '));
console.log('land plant cover at 20/50/80/100: ' + [20, 50, 80, 100].filter(y => y <= years).map(y => (100 * rows[y - 1].land).toFixed(2) + '%').join(' / ') + '; lineages ' + [20, 50, 80, 100].filter(y => y <= years).map(y => rows[y - 1].plant).join('/'));
let last = rows[rows.length - 1].sea, stopY = null;
for (let i = rows.length - 1; i >= 0; i--) { if (rows[i].sea !== last) { stopY = rows[i + 1] ? rows[i + 1].y : years; break; } }
console.log('the sea stops changing after year: ' + (stopY === null ? 'never in ' + years + ' years' : stopY) + ' (at ' + last + ' m)');
