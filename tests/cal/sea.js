// untracked diagnostic (build 108): does the sea readout flicker while the coast stands still, and where is the level truly still?
// One seed per process (so seeds run side by side). Run: NODE_PATH=... node tests/cal/sea.js 7
const T = require('../lib.js'), S = T.S;
const seed = +(process.argv[2] || 7), years = +(process.argv[3] || 120);
const p = new S.Planet(Object.assign({}, S.DEFAULTS, { seed }));
const rows = [];
p.runYears(1);
for (let y = 1; y <= years; y++) { p.runYears(1); rows.push({ y, ice: p.iceShare, ice0: p.iceShare0, sea: p.seaLevelM || 0, read: p.seaReadM === undefined ? (p.seaLevelM || 0) : p.seaReadM, ocean: p.p.ocean, T: p.stats.meanT }); }
const want = r => Math.round(-500 * Math.tanh((1800 * (r.ice - r.ice0)) / 500));
const at = y => rows[y - 1];
const series = () => rows.map(x => x);
/* three ways of recording the same ice: as shipped (follows each year), and followed through a 4-year and a 2-year time constant */
const damp = (arr, k) => { let v = arr[0]; return arr.map((w, i) => (i === 0 ? v : (v = Math.round(v + (w - v) * k)))); };
const w = series().map(want);
const shipped = series().map(x => x.sea), reading = series().map(x => x.read);
const d4 = damp(w, 0.25), d2 = damp(w, 0.5);
const moves = a => a.reduce((n, v, i) => n + (i && v !== a[i - 1] ? 1 : 0), 0);
const maxStep = (a, from, to) => { let m = 0; for (let i = Math.max(2, from); i <= Math.min(a.length, to); i++) m = Math.max(m, Math.abs(a[i - 1] - a[i - 2])); return m; };
/* a reversal is the readout going back the way it came: up then down, or down then up. That is the flicker; a ramp of 1 m a year is not. */
const reversals = (a, from, to) => { let n = 0, last = 0; for (let i = Math.max(2, from); i <= Math.min(a.length, to); i++) { const d = a[i - 1] - a[i - 2]; if (!d) continue; const sg = Math.sign(d); if (last && sg !== last) n++; last = sg; } return n; };
const trace = (a, to) => a.slice(0, to).map(v => v).join(' ');
const coastMoves = (from, to) => { let n = 0; for (let y = Math.max(2, from); y <= Math.min(to, rows.length); y++) if (Math.abs(at(y).ocean - at(y - 1).ocean) > 1e-9) n++; return n; };
const put = (name, a) => `  ${name.padEnd(9)} 20:${String(a[19]).padStart(4)} 50:${String(a[Math.min(49, a.length - 1)]).padStart(4)} 90:${String(a[Math.min(89, a.length - 1)]).padStart(4)} end:${String(a[a.length - 1]).padStart(4)}  | 20->50 ${String(a[Math.min(49, a.length - 1)] - a[19]).padStart(3)}  90->end ${String(a[a.length - 1] - a[Math.min(89, a.length - 1)]).padStart(3)}  | changes 0-30 ${String(moves(a.slice(0, 30))).padStart(2)}  reversals 0-30 ${String(reversals(a, 1, 30)).padStart(2)}  | biggest step 1-30 ${maxStep(a, 1, 30)} m`;
console.log('seed ' + seed + ' — coast tiles that moved: 0-30 ' + coastMoves(1, 30) + ' years with a new shore, 31-120 ' + coastMoves(31, 120));
console.log(put('want', w)); console.log(put('level', shipped)); console.log(put('reading', reading)); console.log(put('damped4', d4)); console.log(put('damped2', d2));
/* what the year-20 to 50 window would have said under each rule */
console.log('old window 20->50 — shipped ' + (shipped[Math.min(49, shipped.length - 1)] - shipped[19]) + ' m, damped4 ' + (d4[Math.min(49, d4.length - 1)] - d4[19]) + ' m, damped2 ' + (d2[Math.min(49, d2.length - 1)] - d2[19]) + ' m');
console.log('trace of the level, years 1 to 30:   ' + trace(shipped, Math.min(30, shipped.length)));
console.log('trace of the reading, years 1 to 30: ' + trace(reading, Math.min(30, reading.length)));
console.log('trace of the ice target, years 1 to 30:           ' + trace(w, Math.min(30, w.length)));
