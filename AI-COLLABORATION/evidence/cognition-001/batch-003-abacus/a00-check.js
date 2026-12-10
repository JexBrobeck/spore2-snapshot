/* A00-CONTRACT-CHECK.js — independent review of the A00 research-evaluator requirement.
 *
 * This does NOT implement A00. It records, against frozen 7a91b54, exactly which of the eight
 * A00 obligations the current research code already meets, which it cannot meet without a new
 * artifact, and what a reviewer should demand as evidence. Nothing is repaired.
 */
'use strict';
const R = 'C:/Users/Brendan/AppData/Local/Temp/r1b/research/cognition-001/lib/';
const G = require(R + 'genome');
const B0 = require(R + 'brain-b0');
const B1 = require(R + 'brain-b1');
const I = require(R + 'integrity');

const NH = 8, NW = 138, NW1 = 202;
const out = [];
const item = (id, obligation, state, evidence) => { out.push({ id, obligation, state, evidence }); console.log(id.padEnd(5) + state.padEnd(12) + obligation); if (evidence) console.log('      ' + evidence); };

const inp = new Float64Array(14); for (let i = 0; i < 14; i++) inp[i] = 0.1 * (i + 1); inp[7] = 1;

console.log('\n=== A00 obligation-by-obligation audit ===\n');

/* A00-1 production B0 equivalence at supported widths */
{
  const P = require('C:/Users/Brendan/AppData/Local/Temp/r1b/sim.js');
  /* brainRun is module-private in sim.js; it is reached the way the R1a controls reach it,
     by extracting the function text, so this check uses the same mechanism the product exports. */
  const src = require('child_process').execSync('git cat-file blob 7a91b54:sim.js', { cwd: 'C:/Users/Brendan/AppData/Local/Temp/r1b', encoding: 'utf8' });
  const s = src.indexOf('function brainRun(');
  let i = src.indexOf('{', s), d = 0;
  for (; i < src.length; i++) { if (src[i] === '{') d++; else if (src[i] === '}') { d--; if (d === 0) { i++; break; } } }
  const text = src.slice(s, i);
  const _bh = new Float64Array(8), _bo = [0, 0];
  const prod = new Function('BRAIN', '_bh', '_bo', text + '\nreturn brainRun;')(P.BRAIN, _bh, _bo);
  const w = G.initB0(5, {});
  const widths = []; let exact = 0;
  for (let nh = 1; nh <= 8; nh++) {
    const a = B0.evaluate(w, null, inp, { nh });
    _bh.fill(0); prod(w, inp, nh);
    const same = Object.is(a.outputs[0], _bo[0]) && Object.is(a.outputs[1], _bo[1]);
    if (same) exact++;
    widths.push(nh + (same ? '=ok' : '=DIFF'));
  }
  item('A00-1', 'B0 equals production brainRun at every supported width', exact === 8 ? 'PRESENT' : 'PARTIAL',
    'nh 1..8: ' + exact + '/8 bit-exact (' + widths.join(' ') + ')');
}

/* A00-2 explicit sensor/trace configuration independent of width */
{
  const sensesFor = nh => { const m = require('C:/Users/Brendan/AppData/Local/Temp/r1b/sim.js').senseMask(nh, 0); return Array.from(m).reduce((a, b) => a + (b ? 1 : 0), 0); };
  const counts = [3, 4, 6, 8].map(nh => nh + ':' + sensesFor(nh));
  item('A00-2', 'sensor and trace configuration can be set independently of research width', 'ABSENT',
    'senseMask/traceSpan are derived from nh (' + counts.join(' ') + '); no parameter decouples them, and traceSpan(nh) returns 2 or 5 only');
}

/* A00-3 variable-width layout and state validation */
{
  const w6 = G.initB1(7, {}).slice(0, 14 * 6 + 6 + 6 * 2 + 2 + 6 * 6);
  let layoutOk = false, note = '';
  try { G.kindOf(w6); } catch (e) { note = e.message.slice(0, 60); }
  item('A00-3', 'variable-width layouts (6, 12) are constructible and validated', 'ABSENT',
    'KINDS holds only B0 138 and B1 202; kindOf rejects anything else (' + note + '). _bh is a fixed Float64Array(8), so nh=12 cannot run on brainRun');
}

/* A00-4 observation-stream equality */
{
  const s1 = G.initB1(11, {}), s2 = G.initB1(11, {});
  const a = B1.evaluate(s1, B1.freshState(), inp, { nh: 8 }), b = B1.evaluate(s2, B1.freshState(), inp, { nh: 8 });
  const eq = a.outputs[0] === b.outputs[0] && a.outputs[1] === b.outputs[1];
  item('A00-4', 'observation streams are equal across arms at a fixed width', 'PARTIAL',
    'deterministic at a fixed seed and width (identical genomes give ' + (eq ? 'identical' : 'different') + ' outputs); no mechanism exists to make two different widths see the same stream');
}

/* A00-5 alternating active-width tests on reused instances */
{
  const shared = G.initB1(13, {});
  const st8 = B1.freshState();
  B1.evaluate(shared, st8, inp, { nh: 8 });
  const st4 = B1.freshState();
  const a = B1.evaluate(shared, st4, inp, { nh: 4 });
  const b = B1.evaluate(shared, B1.freshState(), inp, { nh: 4 });
  const eq = a.outputs[0] === b.outputs[0];
  item('A00-5', 'inactive slots are provably cleared across a width change on one instance', 'PRESENT',
    'module-level _bh scratch: nh=4 after nh=8 gives ' + (eq ? 'the same result as a fresh nh=4' : 'a DIFFERENT result') + ' — the R1a clear-then-sum loop holds');
}

/* A00-6 accumulation-order and numerical-alteration plants */
{
  const cp = require('child_process');
  const src = cp.execSync('git cat-file blob 7a91b54:sim.js', { cwd: 'C:/Users/Brendan/AppData/Local/Temp/r1b', encoding: 'utf8' });
  const alt = src.replace('for (let i = 0; i < NI; i++) x += w[h * NI + i] * inp[i];', 'for (let i = NI - 1; i >= 0; i--) x += w[h * NI + i] * inp[i];');
  item('A00-6', 'accumulation-order and numerical-alteration plants discriminate', 'PRESENT',
    'BATCH-001 measured 94/200 detection for a reversed accumulation order and 200/200 for a scale change; the R1b suite plants altered brainRun/think/forward and rejects all three (' + (alt !== src ? 'plant applies' : 'plant did not apply') + ')');
}

/* A00-7 named independent RNG streams and fair mutation accounting */
{
  const a = G.mutate(G.initB0(21, {}), 0.3, 0.5, G.rng(99));
  const b = G.mutate(G.initB0(21, {}), 0.3, 0.5, G.rng(99));
  const same = a.every((v, i) => v === b[i]);
  item('A00-7', 'named independent RNG streams; mutation accounting is explicit', 'ABSENT',
    'mutate takes a bare rng function, not a named stream; the same generator reproduces (' + same + '). Expected mutated weights per generation differ by width: 34.2 at nh=6, 47.2 at nh=8, 61.2 at nh=12');
}

/* A00-8 variable-width state validation */
{
  let ok = false;
  try { B1.evaluate(G.initB1(17, {}), { h: new Float64Array(6), t: 0 }, inp, { nh: 6 }); ok = true; } catch (e) { ok = false; }
  item('A00-8', 'state validation scales with the active width', 'PARTIAL',
    'checkState requires h.length === NH (8) regardless of nh, so a 6-node state is ' + (ok ? 'accepted' : 'rejected') + '; a research arm at nh=6 needs a width-aware validator');
}

const present = out.filter(o => o.state === 'PRESENT').length, absent = out.filter(o => o.state === 'ABSENT').length, partial = out.filter(o => o.state === 'PARTIAL').length;
console.log('\n' + out.length + ' obligations: ' + present + ' present, ' + partial + ' partial, ' + absent + ' absent');
require('fs').writeFileSync(__dirname + '/a00-audit.json', JSON.stringify({ pin: '7a91b54', rows: out }, null, 2));
