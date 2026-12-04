// Shared helpers for the model tests (Node). GAME=<dir> points the tests at another copy of the game (the planted-defect check uses it).
const path = require('path'), fs = require('fs'), zlib = require('zlib');
const GAME = path.resolve(process.env.GAME || path.join(__dirname, '..'));
const S = require(path.join(GAME, 'sim.js'));
globalThis.PlanetSim = globalThis.PlanetSim || S; try { globalThis.CloseUp = globalThis.CloseUp || require(path.join(GAME, 'closeup.js')); } catch (e) {} /* saves.js finds these as globals, as on the page */
const Saves = require(path.join(GAME, 'saves.js'));
const Runtime = require('./reference-runtime.js');
let pass = 0, fail = 0, skipped = 0, envMismatch = null; const lines = [], numbers = {};
/** One readable line: the case, what was expected, what was measured, the verdict. */
function check(name, ok, expected, measured) { ok ? pass++ : fail++; const l = `${ok ? 'PASS' : 'FAIL'} ${name}${expected !== undefined ? ` — expected ${expected}, measured ${measured}` : ''}`; lines.push(l); console.log(l); return ok; }
function num(key, v) { numbers[key] = v; }
/** GATE-RUNTIME-001: decide the environment before an exact-world assertion; never from its digest. */
function envGate(name, opts) {
  const g = Runtime.check(opts);
  if (g.ok) return true;
  if (!envMismatch) envMismatch = g;
  skipped++;
  console.log(`SKIP ${name} — ENV-MISMATCH: ${g.reasons.join('; ')}`);
  return false;
}
/** Run an exact-world assertion only on the qualified reference runtime. */
function exactWorld(name, fn, opts) { if (envGate(name, opts)) return fn(); return undefined; }
/** acorn-only dependency gate for the load-order analysis (identity is not part of that check). */
function acornGate(name) {
  if (Runtime.hasAcorn()) return true;
  if (!envMismatch) envMismatch = { environment: Runtime.identity(), reasons: ['required dependency acorn is not installed'], ok: false };
  skipped++;
  console.log(`SKIP ${name} — ENV-MISMATCH: required dependency acorn is not installed`);
  return false;
}
function done() {
  console.log(`${pass} passed, ${fail} failed`);
  console.log('NUMBERS ' + JSON.stringify(numbers));
  if (envMismatch) {
    console.log('ENV-MISMATCH ' + JSON.stringify(Runtime.record(envMismatch, { passed: pass, failed: fail, skipped })));
    process.exitCode = fail ? Runtime.EXIT.fail : Runtime.EXIT.incomplete;
  } else if (pass + fail === 0) {
    console.log('NO CHECKS RAN: zero executed checks cannot be all-green');
    process.exitCode = Runtime.EXIT.fail;
  } else process.exitCode = fail ? Runtime.EXIT.fail : Runtime.EXIT.pass;
}
const planet = (seed, extra) => { const p = new S.Planet(Object.assign({}, S.DEFAULTS, { seed }, extra || {})); p.runYears(1); p.sliced = true; return p; };
const steps = (p, n) => { for (let i = 0; i < n; i++) p.step(); return p; };
/** Hash of everything a planet saves (its whole future), through the save code's canonical hash. */
const fp = p => Saves.hash({ x: p.snapshot() });
/** A save round trip in memory, the same path as a file: tree → JSON text → tree → planet. */
const roundTrip = p => { const t = JSON.stringify(Saves.toTree(p.snapshot())); const q = S.Planet.restore(Saves.fromTree(JSON.parse(t), [])); q.sliced = true; return q; };
/** Open a fixture world file (.s2w gzip, or S2W: text) in Node: unpack, read, upgrade, check, rebuild. Returns { g, planets }. */
function openFixture(name) {
  const f = path.join(__dirname, 'fixtures', name);
  let buf = fs.readFileSync(f); if (buf.slice(0, 4).toString() === 'S2W:') buf = Buffer.from(buf.toString().slice(4).trim(), 'base64');
  const text = buf[0] === 0x1f ? zlib.gunzipSync(buf).toString() : buf.toString();
  const raw = Saves.fromTree(JSON.parse(text), []), { g, from } = Saves.migrate(raw); Saves.checkGame(g);
  const planets = Saves.scratch(g); planets.forEach(q => q && (q.sliced = true));
  return { g, from, planets, cur: planets[g.cur], bytes: fs.statSync(f).size };
}
const fixtures = () => fs.readdirSync(path.join(__dirname, 'fixtures')).filter(f => /\.s2w\.txt$/.test(f) && !/^v89/.test(f)).sort(); /* world files kept as S2W: text (the artifact does not serve .s2w) */
/** Every whole-map float field and lineage cover: finite, and covers inside 0..1. Returns a list of problems. */
function invariants(p) {
  const bad = [];
  for (const k of Object.keys(p)) { const a = p[k]; if (a instanceof Float32Array || a instanceof Float64Array) { for (let i = 0; i < a.length; i++) if (!Number.isFinite(a[i])) { bad.push(`${k}[${i}] = ${a[i]}`); break; } } }
  for (const key of ['species', 'fungi', 'animals']) for (const sp of p[key] || []) { const c = sp.cover; if (!c) continue; for (let i = 0; i < c.length; i++) if (!(c[i] >= 0 && c[i] <= 1.0001)) { bad.push(`${key} ${sp.name} cover[${i}] = ${c[i]}`); break; } if (sp.pop !== undefined && !(sp.pop >= 0 && Number.isFinite(sp.pop))) bad.push(`${sp.name} pop ${sp.pop}`); }
  for (const st of p.settlements || []) if (!(st.size >= 0 && Number.isFinite(st.size))) bad.push(`town ${st.name} size ${st.size}`);
  if (!(p.seaLevelM === undefined || Number.isFinite(p.seaLevelM))) bad.push('sea level ' + p.seaLevelM);
  return bad;
}
/** Area-weighted global mean of a whole-map field, computed here from latitude alone (not by the code under test). */
function globalMean(p, a) { let s = 0, w = 0; for (let j = 0; j < p.H; j++) { const lat = ((j + 0.5) / p.H - 0.5) * Math.PI, c = Math.cos(lat); for (let i = 0; i < p.W; i++) { s += a[j * p.W + i] * c; w += c; } } return s / w; }
const counts = p => ({ species: (p.species || []).length, fungi: (p.fungi || []).length, animals: (p.animals || []).length, towns: (p.settlements || []).length });
/* GR-F1: checks that parse with acorn take the gate's resolver, never their own require path. */
const acornModule = Runtime.acornModule;
module.exports = { GAME, S, Saves, Runtime, check, num, done, envGate, exactWorld, acornGate, acornModule, planet, steps, fp, roundTrip, openFixture, fixtures, invariants, globalMean, counts, tier: process.env.TIER || 'quick' };
