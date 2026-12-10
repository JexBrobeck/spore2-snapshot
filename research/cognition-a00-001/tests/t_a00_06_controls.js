/* A00-06 — numerical controls.
 * The scale, bias and order plants are anchored source alterations of lib/evaluator.js, driven
 * against the production oracle on the same battery with the same predicate as the positive case.
 * unaltered variant (the no-op) must match everywhere and receives no plant credit. No private
 * shadow evaluator earns mutation credit here.
 */
'use strict';
const { makeRun, finish, outPath, need, fail, metric } = require('./lib');
const { evaluate } = require('../lib/evaluator');
const { getKind } = require('../lib/registry');
const { makeOracles } = require('../lib/oracle');
const plants = require('../lib/plants');
const battery = require('../lib/battery');

const { state, group, plant } = makeRun('A00-06');
state.defects = [];
const oracles = makeOracles();
const kind = getKind('B0-8');
const integrity = new Float64Array(kind.H).fill(1);

function cases(n) {
  const list = [];
  for (let k = 0; k < n; k++) {
    const c = battery.makeCase(6, 'f64', k, kind.parameterCount);
    list.push({ k, w: Float64Array.from(c.w), values: Float64Array.from(c.values) });
  }
  return list;
}

const list = cases(50);

/** Exact output-pair comparison against the production oracle, through actual execution. */
function mismatches(fn, sample) {
  let n = 0;
  let first = null;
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

group('A00-06 unaltered implementation', sub => {
  sub('the real evaluator matches the production oracle on all 50 cases', () => {
    const r = mismatches(plants.noop, list);
    need(r.n === 0, 'COG-A00-PLANT', 'the unaltered evaluator reported ' + r.n + ' mismatches');
  });
  sub('the no-op control passes and is not credited as a detection', () => {
    const r = mismatches(plants.noop, list);
    need(r.n === 0, 'COG-A00-PLANT', 'the no-op control reported ' + r.n + ' mismatches');
    metric(state, 'noopControls', 1);
    metric(state, 'noopControlsDetected', 0);
  });
  sub('opposite-sign inputs are present in the sample', () => {
    let found = false;
    for (const c of list) if (c.values[0] > 0 && c.values[1] < 0) found = true;
    need(found, 'COG-A00-PLANT', 'no opposite-sign case in the sample');
  });
});

  for (const name of ['scale', 'bias', 'order']) {
    plant('A00-06 plants', name, 'COG-A00-NUM', () => {
      const r = mismatches(plants.VARIANTS[name], list);
      if (r.n === 0) throw Object.assign(new Error('COG-A00-PLANT: ' + name + ' survived the exact predicate'), { code: 'COG-A00-PLANT' });
      if (!r.first || !Number.isFinite(r.first.got[0]) || !Number.isFinite(r.first.got[1])) {
        throw Object.assign(new Error('COG-A00-PLANT: ' + name + ' returned no numeric result'), { code: 'COG-A00-PLANT' });
      }
      if (Object.is(r.first.got[0], r.first.want[0]) && Object.is(r.first.got[1], r.first.want[1])) {
        throw Object.assign(new Error('COG-A00-PLANT: ' + name + ' first record is not a difference'), { code: 'COG-A00-PLANT' });
      }
      const id = plants.variantIdentity(name);
      state.defects.push({ variant: name, module: 'lib/evaluator.js', edits: id.edits, sourceSha256: id.sourceSha256, detectedPairs: r.n, first: r.first });
      metric(state, 'implementationMutations');
      throw Object.assign(new Error('COG-A00-NUM: ' + name + ' variant detected in ' + r.n + ' of 50 output pairs'), { code: 'COG-A00-NUM' });
    });
  }

finish(state, outPath('a00-06.json'));
