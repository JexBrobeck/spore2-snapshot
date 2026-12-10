/* BATCH-003-ABACUS — R1b verification probes.
 *
 * Frozen pin: 7a91b5400accf8b61e2e9d3acbfda79afd508cf5 (parent 38e1ac2). Scratch copy.
 * Purpose: re-run the BATCH-001 R1a fixtures against the R1b corrected contracts, and record
 * which findings R1b actually closes. Nothing is repaired.
 *
 * Run: node r1b-probes.js
 */
'use strict';
const R = 'C:/Users/Brendan/AppData/Local/Temp/r1b/research/cognition-001/lib/';
const G = require(R + 'genome');
const B1 = require(R + 'brain-b1');
const I = require(R + 'integrity');
const V = require(R + 'validate');
const P = require(R + 'provenance');
const cp = require('child_process');
const fs = require('fs');

const NH = 8, NW = 138, MSI = Number.MAX_SAFE_INTEGER;
const rows = [];
function probe(id, finding, title, fn) {
  let verdict, detail;
  try { const v = fn(); verdict = v.verdict; detail = v.detail; }
  catch (e) { verdict = 'THREW'; detail = e.message; }
  rows.push({ id, finding, title, verdict, detail });
  console.log(verdict.padEnd(14) + id.padEnd(22) + title);
  if (detail) console.log('               ' + String(detail).slice(0, 150));
}
const inp = new Float64Array(14); inp[7] = 1; inp[0] = 0.4;
const st = (h, t) => ({ h: Float64Array.from(h), t });
const zeros = [0, 0, 0, 0, 0, 0, 0, 0];
const w1 = G.initB1(31, {}), w0 = G.initB0(31, {});
const recOf = (g, kind, state) => JSON.parse(JSON.stringify(G.serialize(g, state, { kind })));

console.log('\n=== BATCH-001 D-1/D-2 re-run against the R1b contract ===');
probe('D1-c', 'D-1', 'MSI+1 rejected', () => { B1.evaluate(w1, st(zeros, MSI + 1), inp, { nh: 8 }); return { verdict: 'STILL-OPEN', detail: 'accepted' }; });
probe('D1-d', 'D-1', '2**53 rejected', () => { B1.evaluate(w1, st(zeros, 2 ** 53), inp, { nh: 8 }); return { verdict: 'STILL-OPEN', detail: 'accepted' }; });
probe('D1-e', 'D-1', '1e21 rejected', () => { B1.evaluate(w1, st(zeros, 1e21), inp, { nh: 8 }); return { verdict: 'STILL-OPEN', detail: 'accepted' }; });
probe('D1-f', 'D-1', 'checkCounter enforces the ceiling', () => { try { V.checkCounter(MSI + 1, 't'); return { verdict: 'STILL-OPEN', detail: 'accepted' }; } catch (e) { return { verdict: 'CLOSED', detail: e.message.slice(0, 90) }; } });
probe('D1-b', 'D-1', 'MSI itself accepted as a step start (was: yes)', () => { try { B1.evaluate(w1, st(zeros, MSI), inp, { nh: 8 }); return { verdict: 'CHANGED', detail: 'MSI still accepted as a step start' }; } catch (e) { return { verdict: 'TIGHTENED', detail: e.message.slice(0, 100) }; } });
probe('D1-g', 'D-1', 'increment from MSI-1 stays safe', () => { const o = B1.evaluate(w1, st(zeros, MSI - 1), inp, { nh: 8 }); return { verdict: Number.isSafeInteger(o.state.t) ? 'CLOSED' : 'STILL-OPEN', detail: 'stored t = ' + o.state.t }; });

probe('D2-a', 'D-2', 'missing t rejected', () => { try { B1.evaluate(w1, { h: new Float64Array(NH) }, inp, { nh: 8 }); return { verdict: 'STILL-OPEN', detail: 'accepted' }; } catch (e) { return { verdict: 'CLOSED', detail: e.message.slice(0, 90) }; } });
probe('D2-b', 'D-2', 't undefined rejected', () => { try { B1.evaluate(w1, { h: new Float64Array(NH), t: undefined }, inp, { nh: 8 }); return { verdict: 'STILL-OPEN', detail: 'accepted' }; } catch (e) { return { verdict: 'CLOSED', detail: e.message.slice(0, 90) }; } });
probe('D2-c', 'D-2', 't null rejected (control)', () => { try { B1.evaluate(w1, { h: new Float64Array(NH), t: null }, inp, { nh: 8 }); return { verdict: 'STILL-OPEN', detail: 'accepted' }; } catch (e) { return { verdict: 'CLOSED', detail: e.message.slice(0, 90) }; } });

console.log('\n=== BATCH-001 D-3/D-4 re-run against the R1b contract ===');
probe('D3-a', 'D-3', 'state deleted rejected at load', () => { const r = recOf(w1, 'B1', B1.freshState()); delete r.state; try { G.deserialize(r); return { verdict: 'STILL-OPEN', detail: 'accepted' }; } catch (e) { return { verdict: 'CLOSED', detail: e.message.slice(0, 100) }; } });
probe('D3-b', 'D-3', 'state null rejected at load', () => { const r = recOf(w1, 'B1', B1.freshState()); r.state = null; try { G.deserialize(r); return { verdict: 'STILL-OPEN', detail: 'accepted' }; } catch (e) { return { verdict: 'CLOSED', detail: e.message.slice(0, 100) }; } });
probe('D3-b2', 'D-3', 'genome-only B1 (resumable:false) is accepted and cannot be continued', () => {
  const r = recOf(w1, 'B1', null);
  const b = G.deserialize(r);
  try { B1.evaluate(b.params, b.state, inp, { nh: 8 }); return { verdict: 'STILL-OPEN', detail: 'continued a genome-only record' }; }
  catch (e) { return { verdict: 'CLOSED', detail: 'resumable=' + b.resumable + '; evaluate: ' + e.message.slice(0, 70) }; }
});
probe('D4-a', 'D-4', 'signedZero:true rejected', () => { const r = recOf(w1, 'B1', B1.freshState()); r.signedZero = true; try { G.deserialize(r); return { verdict: 'STILL-OPEN', detail: 'accepted' }; } catch (e) { return { verdict: 'CLOSED', detail: e.message.slice(0, 100) }; } });
probe('D4-c', 'D-4', 'precision:float64 rejected', () => { const r = recOf(w1, 'B1', B1.freshState()); r.precision = 'float64'; try { G.deserialize(r); return { verdict: 'STILL-OPEN', detail: 'accepted' }; } catch (e) { return { verdict: 'CLOSED', detail: e.message.slice(0, 100) }; } });

console.log('\n=== BATCH-001 D-8 re-run: prototype-chain architecture identifiers ===');
for (const kind of ['toString', 'constructor', '__proto__', 'valueOf', 'hasOwnProperty']) {
  probe('ARCH-' + kind, 'D-8', 'kind "' + kind + '" rejected as unsupported', () => {
    const r = recOf(w0, 'B0');
    r.kind = kind; r.dims.NW = G.KINDS[kind]; r.params = new Array(NW).fill(0.1);
    try { G.deserialize(r); return { verdict: 'STILL-OPEN', detail: 'accepted' }; }
    catch (e) { return { verdict: e.message.startsWith('COG-ARCH') ? 'CLOSED' : 'WRONG-REASON', detail: e.message.slice(0, 100) }; }
  });
}
probe('ARCH-KIND_SET', 'D-8', 'hasKind is an explicit set', () => ({ verdict: G.hasKind('toString') === false && G.hasKind('B0') === true ? 'CLOSED' : 'STILL-OPEN', detail: 'hasKind(toString)=' + G.hasKind('toString') }));

console.log('\n=== R1B-F05: terminal counter MAX_SAFE_INTEGER ===');
probe('F05-1', 'R1B-F05', 'a step from MSI-1 stores a terminal MSI', () => { const o = B1.evaluate(w1, st(zeros, MSI - 1), inp, { nh: 8 }); return { verdict: o.state.t === MSI ? 'REACHABLE' : 'OTHER', detail: 'stored t = ' + o.state.t }; });
probe('F05-2', 'R1B-F05', 'that terminal state can be SERIALIZED', () => {
  const o = B1.evaluate(w1, st(zeros, MSI - 1), inp, { nh: 8 });
  try { const r = G.serialize(w1, o.state, { kind: 'B1' }); return { verdict: 'CLOSED', detail: 'serialized t = ' + r.state.t }; }
  catch (e) { return { verdict: 'DEFECT', detail: e.message.slice(0, 130) }; }
});
probe('F05-3', 'R1B-F05', 'a record at MSI deserializes', () => {
  const r = recOf(w1, 'B1', st(zeros, MSI - 1)); r.state.t = MSI;
  try { G.deserialize(r); return { verdict: 'CLOSED', detail: 'accepted' }; } catch (e) { return { verdict: 'DEFECT', detail: e.message.slice(0, 130) }; }
});
probe('F05-4', 'R1B-F05', 'declared range documents the ceiling distinction', () => ({ verdict: V.RANGES.counter[1] === MSI - 1 && V.RANGES.counterCeiling === MSI ? 'CLOSED' : 'OTHER', detail: 'counter=' + V.RANGES.counter[1] + ' counterCeiling=' + V.RANGES.counterCeiling }));

console.log('\n=== R1B-F04: worktreeBytesSha256 over non-ASCII source ===');
probe('F04-1', 'R1B-F04', 'worktreeBytesSha256 equals a true Buffer hash', () => {
  const crypto = require('crypto');
  const src = 'const café = "naïve — ünïcode 漢字";\n';
  const buf = Buffer.from(src, 'utf8');
  const viaHelper = P.sha256(buf.toString('latin1'));
  const proper = crypto.createHash('sha256').update(buf).digest('hex');
  return { verdict: viaHelper === proper ? 'CLOSED' : 'DEFECT', detail: viaHelper === proper ? 'match' : 'latin1-route ' + viaHelper.slice(0, 16) + ' vs buffer-route ' + proper.slice(0, 16) };
});
probe('F04-2', 'R1B-F04', 'a real pinned file hashes correctly through the audit', () => {
  const a = P.audit().find(x => x.key === 'brainRun');
  const buf = fs.readFileSync('C:/Users/Brendan/AppData/Local/Temp/r1b/sim.js');
  const crypto = require('crypto');
  const proper = crypto.createHash('sha256').update(buf).digest('hex');
  return { verdict: a.worktreeBytesSha256 === proper ? 'CLOSED' : 'DEFECT', detail: 'audit ' + a.worktreeBytesSha256.slice(0, 16) + ' vs buffer ' + proper.slice(0, 16) };
});
probe('F04-3', 'R1B-F04', 'gitBlobId is the pinned Git object id', () => {
  const a = P.audit().find(x => x.key === 'brainRun');
  const pinned = cp.execSync('git rev-parse 7a91b54:sim.js', { cwd: 'C:/Users/Brendan/AppData/Local/Temp/r1b', encoding: 'utf8' }).trim();
  return { verdict: a.gitBlobId === pinned ? 'CLOSED' : 'DIFFERS', detail: 'audit ' + a.gitBlobId.slice(0, 16) + ' pinned ' + pinned.slice(0, 16) };
});
probe('F04-4', 'R1B-F04', 'executionSha256 differs from the canonical pin when line endings differ', () => {
  const a = P.audit().find(x => x.key === 'brainRun');
  return { verdict: a.executionSha256 !== a.canonicalSha256 ? 'BY-DESIGN' : 'SAME', detail: 'execution ' + a.executionSha256.slice(0, 12) + ' canonical ' + a.canonicalSha256.slice(0, 12) };
});

console.log('\n=== pinned Git-object provenance (separate from working-tree bytes) ===');
probe('PROV-1', 'provenance', 'all three pins resolve to the recorded object ids', () => {
  const out = [];
  for (const [k, f] of [['brainRun', 'sim.js'], ['think', 'closeup.js'], ['forward', 'persons.js']]) {
    const pinned = cp.execSync('git rev-parse 7a91b54:' + f, { cwd: 'C:/Users/Brendan/AppData/Local/Temp/r1b', encoding: 'utf8' }).trim();
    const a = P.audit().find(x => x.key === k);
    out.push(k + ' ' + (a.gitBlobId === pinned ? 'match' : 'MISMATCH'));
  }
  return { verdict: out.every(s => s.endsWith('match')) ? 'CLOSED' : 'MISMATCH', detail: out.join(', ') };
});
probe('PROV-2', 'provenance', 'production evaluators are unchanged since the production pin', () => {
  const d = cp.execSync('git diff --name-only 4dc39a8 7a91b54 -- sim.js closeup.js persons.js game.js mind.js index.html', { cwd: 'C:/Users/Brendan/AppData/Local/Temp/r1b', encoding: 'utf8' }).trim();
  return { verdict: d === '' ? 'CLOSED' : 'CHANGED', detail: d || 'no production file differs' };
});

const closed = rows.filter(r => ['CLOSED', 'TIGHTENED'].includes(r.verdict)).length;
const open = rows.filter(r => ['STILL-OPEN', 'DEFECT', 'WRONG-REASON', 'MISMATCH'].includes(r.verdict)).length;
console.log('\n' + rows.length + ' probes: ' + closed + ' closed/tightened, ' + open + ' still open');
for (const r of rows.filter(x => ['STILL-OPEN', 'DEFECT', 'WRONG-REASON', 'MISMATCH'].includes(x.verdict))) console.log('  OPEN ' + r.id + ' (' + r.finding + '): ' + String(r.detail).slice(0, 110));
fs.writeFileSync(__dirname + '/r1b-probes-results.json', JSON.stringify({ pin: '7a91b5400accf8b61e2e9d3acbfda79afd508cf5', node: process.version, platform: process.platform, rows }, null, 2));
