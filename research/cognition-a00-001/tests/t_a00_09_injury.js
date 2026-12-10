/* A00-09 — injury and isolation.
 * A constructed three-node subgraph inside B1-8: node 0 the injured source, node 1 the recipient,
 * node 2 an independent memory. The recipient history is computed independently, step by step.
 * A quiet release must not resurrect the pre-injury activation.
 */
'use strict';
const { makeRun, finish, outPath, need, fail, metric } = require('./lib');
const { evaluate } = require('../lib/evaluator');
const plants = require('../lib/plants');
const fs = require('fs');
const path = require('path');
const { sha256 } = require('./plant-source');
const { getKind } = require('../lib/registry');
const { offsets } = require('../lib/layout');

const { state, group, plant } = makeRun('A00-09');
state.defects = [];
state.plants = plants.identities();
const EVALUATOR_PATH = plants.variantIdentity('noop').file;
const EVALUATOR_SHA256 = sha256(fs.readFileSync(path.join(__dirname, '..', 'lib', 'evaluator.js')));
const kind = getKind('B1-8');
const H = kind.H;
const o = offsets(H);

function genome() {
  const p = new Float64Array(kind.parameterCount);
  p[0] = 1;                    /* foodA drives node 0 */
  p[o.REC + 0 * H + 0] = 0.9;  /* 0 <-> 0 */
  p[o.REC + 1 * H + 0] = 0.7;  /* recipient reads the injured source */
  p[o.REC + 1 * H + 1] = 0.5;  /* recipient reads itself */
  p[o.REC + 2 * H + 2] = 0.8;  /* independent memory */
  p[o.HO + 0] = 1.3;
  p[o.HO + 1] = 0.8;
  p[o.HO + 2] = -0.4;
  return p;
}

const NONE = new Float64Array(14);
const INITIAL = Float64Array.from([0.75, 0.35, -0.6, 0, 0, 0, 0, 0]);
const MASKED = Float64Array.from([0, 1, 1, 1, 1, 1, 1, 1]);
const INTACT = new Float64Array(8).fill(1);

/** Independent expected state for this sparse graph, written from SPEC §5. */
function expected(prev, integrity, input0) {
  const next = new Float64Array(H);
  const src0 = integrity[0] === 0 ? 0 : prev[0];
  next[0] = integrity[0] === 0 ? 0 : Math.tanh(0.9 * src0 + input0);
  const src1 = integrity[1] === 0 ? 0 : prev[1];
  next[1] = integrity[1] === 0 ? 0 : Math.tanh(0.7 * src0 + 0.5 * src1);
  next[2] = integrity[2] === 0 ? 0 : Math.tanh(0.8 * prev[2]);
  return next;
}

function quietRelease() {
  const p = genome();
  let st = { h: INITIAL.slice(), t: 0 };
  const rows = [];
  const plan = [
    ...Array.from({ length: 4 }, () => ({ mask: MASKED, input: 0 })),
    { mask: INTACT, input: 0 },
    { mask: INTACT, input: 0.8 },
    { mask: INTACT, input: 0 }
  ];
  for (const step of plan) {
    const values = NONE.slice();
    values[0] = step.input;
    const ref = expected(st.h, step.mask, step.input);
    const got = evaluate('B1-8', p, st, values, { A: 8, integrity: step.mask });
    for (let h = 0; h < H; h++) need(Object.is(ref[h], got.state.h[h]), 'COG-A00-INJURY', 'h' + h + ': ' + got.state.h[h] + ' vs ' + ref[h]);
    rows.push({ got: Array.from(got.state.h), ref: Array.from(ref), mask: Array.from(step.mask), input: step.input });
    st = got.state;
  }
  return { rows, final: Array.from(st.h) };
}

group('A00-09 injury sequence', sub => {
  const out = quietRelease();
  sub('the injured source emits nothing while disabled', () => {
    for (let k = 0; k < 4; k++) need(out.rows[k].got[0] === 0, 'COG-A00-INJURY', 'step ' + k + ' emitted ' + out.rows[k].got[0]);
  });
  sub('healthy retained history survives the injury', () => {
    need(Math.abs(out.rows[3].got[2]) > 0.05, 'COG-A00-INJURY', 'independent memory did not evolve (' + out.rows[3].got[2] + ')');
  });
  sub('release is quiet: no resurrection of the pre-injury activation', () => {
    need(out.rows[4].got[0] === 0, 'COG-A00-INJURY', 'released node emitted ' + out.rows[4].got[0]);
    need(out.rows[4].got[0] !== 0.75, 'COG-A00-INJURY', 'the old 0.75 returned');
  });
  sub('new activation is allowed after release', () => {
    need(out.rows[5].got[0] > 0.1, 'COG-A00-INJURY', 'stimulation did not activate the node (' + out.rows[5].got[0] + ')');
  });
  sub('a partial mask attenuates once and is not reapplied to stored state', () => {
    const p = genome();
    const partial = Float64Array.from([0.5, 1, 1, 1, 1, 1, 1, 1]);
    const st1 = evaluate('B1-8', p, { h: INITIAL.slice(), t: 0 }, NONE, { A: 8, integrity: partial }).state;
    const st2 = evaluate('B1-8', p, st1, NONE, { A: 8, integrity: partial }).state;
    const want1 = 0.5 * Math.tanh(0.9 * 0.75);
    need(Object.is(st1.h[0], want1), 'COG-A00-NUM', 'first partial emission ' + st1.h[0] + ' vs ' + want1);
    const want2 = 0.5 * Math.tanh(0.9 * want1);
    need(Object.is(st2.h[0], want2), 'COG-A00-NUM', 'second partial emission ' + st2.h[0] + ' vs ' + want2);
  });
  sub('observed identity is separate from genome identity', () => {
    const p = genome();
    const a = evaluate('B1-8', p, { h: INITIAL.slice(), t: 0 }, NONE, { A: 8, integrity: INTACT });
    const b = evaluate('B1-8', p, { h: INITIAL.slice(), t: 0 }, NONE, { A: 8, integrity: INTACT });
    need(Object.is(a.state.h[1], b.state.h[1]), 'COG-A00-INJURY', 'two individuals with one genome diverged');
    need(a.state.h !== b.state.h, 'COG-A00-ALIAS', 'state arrays are shared');
  });
});

group('A00-09 inactive versus fully disabled source', sub => {
  sub('an inactive-source leak is separate from a disabled-source leak', () => {
    const p = genome();
    p[o.REC + 1 * H + 2] = 0.5; /* recipient reads node 2 */
    const st = { h: Float64Array.from([0.1, 0.2, 0.4, 0, 0, 0, 0, 0]), t: 0 };
    /* node 2 is fully disabled here */
    const disabled = evaluate('B1-8', p, st, NONE, { A: 8, integrity: Float64Array.from([1, 1, 0, 1, 1, 1, 1, 1]) });
    const wantDisabled = Math.tanh(0.7 * 0.1 + 0.5 * 0.2);
    need(Object.is(disabled.state.h[1], wantDisabled), 'COG-A00-INJURY', 'disabled source contributed');
    /* node 2 is outside the active prefix here */
    const inactive = evaluate('B1-8', p, st, NONE, { A: 2, integrity: INTACT });
    const wantInactive = Math.tanh(0.7 * 0.1 + 0.5 * 0.2);
    need(Object.is(inactive.state.h[1], wantInactive), 'COG-A00-INJURY', 'inactive source contributed');
    need(Object.is(inactive.state.h[2], 0), 'COG-A00-INACTIVE', 'inactive next-state slot is not zero');
  });
});

const FULL = [1, 1, 1, 1, 1, 1, 1, 1];
const INIT = [0.75, 0.5, -0.25, 0.125, -0.5, 0.25, 0, 0];
const OFF0 = [0, 1, 1, 1, 1, 1, 1, 1];

function planted(name, seed, A, maskList, t) {
  return plants.compareRun(name, [plants.frame({ seed, A, state: { h: INIT, t }, integrity: maskList })]);
}

group('A00-09 executable plants', sub => {
  sub('the altered evaluators are real implementations with distinct defects', () => {
    for (const name of ['scale', 'bias', 'order', 'disabledLeak', 'inactiveLeak', 'clearAll', 'retainInactive', 'doubleScale', 'alias']) {
      need(typeof plants.VARIANTS[name] === 'function', 'COG-A00-PLANT', 'variant ' + name + ' is missing');
      const id = plants.variantIdentity(name);
      need(id && id.edits >= 1, 'COG-A00-PLANT', name + ' carries no anchored source edit');
      need(id.file === EVALUATOR_PATH, 'COG-A00-PLANT', name + ' was not loaded from ' + EVALUATOR_PATH);
      need(id.originalSha256 === EVALUATOR_SHA256, 'COG-A00-PLANT', name + ' did not keep the original source identity');
      need(id.sourceSha256 !== id.originalSha256, 'COG-A00-PLANT', name + ' source is unchanged');
    }
    /* the inventory is not a count of plants: detection adds one each below */
    const control = plants.variantIdentity('noop');
    need(control && control.edits === 0, 'COG-A00-PLANT', 'the no-op does not carry zero edits');
    need(control.originalSha256 === EVALUATOR_SHA256 && control.sourceSha256 === control.originalSha256, 'COG-A00-PLANT', 'the no-op did not load the same unaltered source');
  });
  sub('an unchanged variant passes the predicate and earns no plant credit', () => {
    const v = plants.compareRun('noop', plants.frames());
    need(v.mismatches === 0 && v.firstMismatch === null, 'COG-A00-PLANT', 'a no-op produced ' + v.mismatches + ' mismatches');
  });
});

group('A00-09 plant detection', sub => {
  const cases = [
    ['disabled-source leak', 'disabledLeak', [{ seed: 41, A: 8, mask: OFF0, t: 0 }], 'COG-A00-INJURY', 'state'],
    ['inactive-source leak', 'inactiveLeak', [{ seed: 42, A: 3, mask: FULL, t: 0 }], 'COG-A00-INACTIVE', 'state'],
    ['excessive healthy-history clearing', 'clearAll', [{ seed: 43, A: 8, mask: FULL, t: 0 }], 'COG-A00-INJURY', 'state'],
    ['quiet-release resurrection', 'resurrect', [{ seed: 44, A: 8, mask: OFF0, t: 4 }, { seed: 45, A: 8, mask: FULL, t: 5 }], 'COG-A00-INJURY', 'state'],
    ['shrink/grow resurrection', 'retainInactive', [{ seed: 46, A: 3, mask: FULL, t: 0 }], 'COG-A00-INACTIVE', 'state'],
    ['double integrity scaling', 'doubleScale', [{ seed: 47, A: 8, mask: [0.5, 1, 1, 1, 1, 1, 1, 1], t: 0 }], 'COG-A00-NUM', 'state'],
    ['state aliasing', 'alias', [{ seed: 48, A: 8, mask: FULL, t: 0 }], 'COG-A00-ALIAS', 'alias'],
    ['arithmetic scale', 'scale', [{ seed: 49, A: 8, mask: FULL, t: 0 }], 'COG-A00-NUM', 'outputs'],
    ['arithmetic bias', 'bias', [{ seed: 50, A: 8, mask: FULL, t: 0 }], 'COG-A00-NUM', 'outputs'],
    ['accumulation order', 'order', [{ seed: 51, A: 8, mask: FULL, t: 0 }], 'COG-A00-NUM', 'state']
  ];
  for (const [label, name, specs, code, expect] of cases) {
    sub(label + ' is detected by the shared predicate', () => {
      const frames = specs.map(f => plants.frame({ seed: f.seed, A: f.A, state: { h: INIT, t: f.t }, integrity: f.mask }));
      const v = plants.compareRun(name, frames);
      need(v.mismatches > 0, code, 'the predicate did not detect ' + label);
      const fm = v.firstMismatch;
      need(fm && typeof fm.reason === 'string', 'COG-A00-PLANT', label + ' produced no mismatch record');
      if (expect === 'alias') {
        need(fm.reason === 'the result aliases the caller state', 'COG-A00-PLANT', label + ' was not detected by aliasing: ' + fm.reason);
      } else {
        need(fm.outputsDiffer === true || fm.stateDiffer === true, 'COG-A00-PLANT', label + ' produced a non-behavioural mismatch: ' + fm.reason);
        if (expect === 'outputs') need(fm.outputsDiffer === true && fm.stateDiffer === false, 'COG-A00-PLANT', label + ' did not fail on output arithmetic alone: ' + fm.reason);
        if (expect === 'state') need(fm.stateDiffer === true, 'COG-A00-PLANT', label + ' did not fail on state: ' + fm.reason);
      }
      metric(state, 'implementationPlants');
      const idn = plants.variantIdentity(name);
      state.defects.push({ variant: name, reason: fm.reason, mismatches: v.mismatches, edits: idn.edits, sourceSha256: idn.sourceSha256 });
    });
  }
  sub('an unchanged variant passes the predicate, so plant credit needs a real defect', () => {
    const v = plants.compareRun('noop', plants.frames());
    need(v.mismatches === 0 && v.firstMismatch === null, 'COG-A00-PLANT', 'a no-op produced ' + v.mismatches + ' mismatches');
  });
});

finish(state, outPath('a00-09.json'));
