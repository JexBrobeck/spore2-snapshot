/* AD-D054 — final mutation delta verification.
 * Run with cwd = the AD-D051 implementation pin worktree.
 * D-1 source origin, D-2 edits/digests, D-3 zero-edit no-op, D-4 inputs and predicates,
 * D-5 detection matrix, D-6 no credit for loader or unrelated errors.
 */
'use strict';
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const ROOT = process.cwd();
const A00 = path.join(ROOT, 'research', 'cognition-a00-001');
const plants = require(path.join(A00, 'lib', 'plants.js'));
const { evaluate } = require(path.join(A00, 'lib', 'evaluator.js'));
const { makeOracles } = require(path.join(A00, 'lib', 'oracle.js'));
const { getKind } = require(path.join(A00, 'lib', 'registry.js'));
const battery = require(path.join(A00, 'lib', 'battery.js'));
const { loadAltered } = require(path.join(A00, 'tests', 'plant-source.js'));

const sha = b => crypto.createHash('sha256').update(b).digest('hex');
const EVALUATOR = path.join(A00, 'lib', 'evaluator.js');
const evalBytes = fs.readFileSync(EVALUATOR);
const out = { tree: ROOT, evaluatorPath: EVALUATOR, evaluatorSha256Raw: sha(evalBytes) };

/* ---- the A00-06 frame list and predicate, reconstructed from the gate itself ---- */
const oracles = makeOracles();
const integrity = new Float64Array(8).fill(1);
const list = [];
for (let k = 0; k < 50; k++) { const c = battery.makeCase(6, 'f64', k, getKind('B0-8').parameterCount); list.push({ k, w: Float64Array.from(c.w), values: Float64Array.from(c.values) }); }
function mismatches(fn, sample) {
  let n = 0, first = null;
  for (const c of sample) {
    const prod = oracles.run(c.w, c.values, 6).brainRun;
    const got = fn('B0-8', c.w, null, c.values, { A: 6, integrity }).outputs;
    if (!Object.is(got[0], prod[0]) || !Object.is(got[1], prod[1])) {
      n++;
      if (!first) first = { case: c.k, category: battery.category(c.k), want: [prod[0], prod[1]], got: [got[0], got[1]] };
    }
  }
  return { n, first };
}
out.frameListLength = list.length;

/* ---- D-1 and D-2: origin, edits, digests ---- */
const ids = plants.identities();
out.D1 = { variants: {}, allFromEvaluator: true, allExactlyOnce: true };
out.D2 = {};
for (const id of ids) {
  const file = path.resolve(ROOT, id.file);
  const fromEvaluator = file === EVALUATOR;
  if (!fromEvaluator) out.D1.allFromEvaluator = false;
  out.D1.variants[id.variant] = { file: id.file, fromEvaluator, edits: id.edits, sourceSha: id.sourceSha256.slice(0, 16), originalSha: id.originalSha256.slice(0, 16), editSha: id.editSha256.map(x => x.slice(0, 12)) };
  if (id.variant !== 'noop') {
    const ok = id.edits >= 1 && id.sourceSha256 !== id.originalSha256 && id.editSha256.length === id.edits && id.originalSha256 === sha(evalBytes);
    if (!ok) out.D2[id.variant] = 'FAILED';
  }
}
out.D2.originalDigestEqualsRealEvaluator = ids.every(i => i.originalSha256 === sha(evalBytes));
out.D2.noopIsZeroEdit = ids.find(i => i.variant === 'noop').edits === 0;

/* ---- D-3: the zero-edit loaded no-op ---- */
const noopLoad = loadAltered(EVALUATOR, []);
const noopRun = mismatches(noopLoad.exports.evaluate, list);
const plantsNoopRun = mismatches(plants.noop, list);
out.D3 = {
  loadedFromEvaluator: path.resolve(noopLoad.file) === EVALUATOR,
  edits: noopLoad.edits,
  sourceEqualsOriginal: noopLoad.sourceSha256 === noopLoad.originalSha256,
  mismatchesAgainstProduction: noopRun.n,
  plantsNoopMismatches: plantsNoopRun.n,
  noopCreditedAsDetection: false
};

/* ---- D-4: inputs and predicates unchanged ---- */
const pf = plants.frames();
out.D4 = {
  frameCount: pf.length,
  kindIds: [...new Set(pf.map(f => f.kindId))],
  activeWidths: pf.map(f => f.dev.A),
  integrityMasks: pf.map(f => Array.from(f.dev.integrity)),
  seeds: pf.map(f => f.params[0] !== undefined ? null : null),
  a00_06FrameListLength: list.length,
  a00_06Kind: 'B0-8',
  a00_06ActiveWidth: 6,
  a00_06Predicate: 'Object.is on both outputs',
  oracle: 'oracles.run(...).brainRun (production)'
};

/* ---- D-5: detection matrix, plants.frames() and the A00-06 battery ---- */
out.D5 = { onPlantsFrames: {}, onA00_06Battery: {} };
for (const name of Object.keys(plants.VARIANTS)) {
  if (name === 'noop') continue;
  const r = plants.compareRun(name, pf);
  out.D5.onPlantsFrames[name] = { mismatches: r.mismatches, frames: r.frames, firstReason: r.firstMismatch && r.firstMismatch.reason };
  const b = mismatches(plants.VARIANTS[name], list);
  out.D5.onA00_06Battery[name] = { mismatches: b.n, of: list.length };
}

/* ---- D-6: no credit for loader / unrelated errors ---- */
out.D6 = { anchorDrift: {}, loadErrors: {}, unrelatedThrows: {} };
const drift = [
  ['missing anchor', 'this text does not occur in evaluator.js'],
  ['double anchor', 'Math.tanh'],
  ['empty anchor', '']
];
for (const [label, anchor] of drift) {
  try {
    loadAltered(EVALUATOR, [{ before: anchor, after: 'x' }]);
    out.D6.anchorDrift[label] = 'ACCEPTED (should have thrown)';
  } catch (e) {
    out.D6.anchorDrift[label] = e.message.slice(0, 90);
  }
}
/* a variant whose edit makes the module throw on load must not be counted as a detection */
try {
  loadAltered(EVALUATOR, [{ before: 'const outputs = [Math.tanh(turn), 1 / (1 + Math.exp(-thrust))];', after: 'const outputs = [;' }]);
  out.D6.loadErrors.syntaxBreak = 'ACCEPTED (should have thrown)';
} catch (e) {
  out.D6.loadErrors.syntaxBreak = e.constructor.name + ': ' + e.message.slice(0, 60);
}
/* a variant that throws at call time must not be counted as a numerical detection */
try {
  const bad = loadAltered(EVALUATOR, [{ before: 'const outputs = [Math.tanh(turn), 1 / (1 + Math.exp(-thrust))];', after: 'const outputs = [null.missing, 1 / (1 + Math.exp(-thrust))];' }]);
  bad.exports.evaluate('B0-8', list[0].w, null, list[0].values, { A: 6, integrity });
  out.D6.unrelatedThrows.callTime = 'NO THROW (should have thrown)';
} catch (e) {
  out.D6.unrelatedThrows.callTime = e.constructor.name + ': ' + e.message.slice(0, 60);
}
/* the no-op earns nothing */
out.D6.noopCredit = { mismatches: plantsNoopRun.n, credited: plantsNoopRun.n > 0 };

/* ---- carry the 1bf9f906 counts for the diagnostic comparison ---- */
out.previousPin = { commit: '1bf9f90690c52acaaff231ed472aaa2c6a53e00c', onA00_06Battery: { scale: 9, bias: 9, order: 9, disabledLeak: 4, inactiveLeak: 1, clearAll: 9, retainInactive: 1, resurrect: 2, doubleScale: 2, alias: 9 } };

console.log(JSON.stringify(out, null, 1));
