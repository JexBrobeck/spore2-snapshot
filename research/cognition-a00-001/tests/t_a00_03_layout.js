/* A00-03 — layout: exact offsets and counts for every registered kind, basis-weight probes,
 * width-aware state and mask, and refusal of short, extra, truncated or inherited-key kinds.
 */
'use strict';
const { makeRun, finish, outPath, need, fail, metric } = require('./lib');
const { evaluate } = require('../lib/evaluator');
const { getKind, kinds, descriptor } = require('../lib/registry');
const layout = require('../lib/layout');
const { counts, offsets, assertLayout, locusIndex } = layout;
const { loadAltered } = require('./plant-source');
const LAYOUT = require.resolve('../lib/layout');

const { state, group, plant } = makeRun('A00-03');
state.defects = [];
const expectCounts = { 'B0-8': 138, 'B1-8': 202, 'R6': 140, 'F12': 206, 'B1-Z': 202 };

group('A00-03 counts and offsets', sub => {
  for (const id of kinds()) {
    sub(id + ' counts and offsets', () => {
      const k = getKind(id);
      const c = counts(k.H, k.recurrence);
      const o = offsets(k.H);
      need(c.ff === 17 * k.H + 2, 'COG-A00-STRIDE', id + ' ff ' + c.ff);
      need(c.total === expectCounts[id], 'COG-A00-STRIDE', id + ' total ' + c.total);
      need(k.parameterCount === expectCounts[id], 'COG-A00-STRIDE', id + ' registry ' + k.parameterCount);
      need(o.BH === 14 * k.H, 'COG-A00-STRIDE', id + ' bias offset ' + o.BH);
      need(o.HO === 15 * k.H, 'COG-A00-STRIDE', id + ' turn offset ' + o.HO);
      need(o.BO === 17 * k.H, 'COG-A00-STRIDE', id + ' output bias offset ' + o.BO);
      need(o.REC === 17 * k.H + 2, 'COG-A00-STRIDE', id + ' recurrence offset ' + o.REC);
      assertLayout(id);
    });
  }
  sub('registry descriptor carries both precisions and the frozen block flag', () => {
    const d = descriptor('B1-Z');
    need(d.parameterPrecision === 'f32' && d.accumulationPrecision === 'f64' && d.statePrecision === 'f64', 'COG-A00-PRECISION', 'descriptor precisions');
    need(d.frozenRec === true && d.mutableBlock === 'ff-and-bias-only', 'COG-A00-FROZEN', 'frozen flags');
  });
});

group('A00-03 basis probes', sub => {
  sub('F12 last input weight (index 167) reaches the output', () => {
    const k = getKind('F12');
    const o = offsets(k.H);
    const p = new Float64Array(k.parameterCount);
    p[11 * 14 + 13] = 1;      /* last hidden cell, last sense */
    p[o.HO + 11] = 1;         /* turn weight for that cell */
    const integrity = new Float64Array(k.H).fill(1);
    const values = new Float64Array(14);
    values[13] = 2;
    const r = evaluate('F12', p, null, values, { A: k.H, integrity });
    const want = Math.tanh(Math.tanh(2));
    need(Object.is(r.outputs[0], want), 'COG-A00-NUM', 'turn ' + r.outputs[0] + ' expected ' + want);
    need(Object.is(r.outputs[1], 0.5), 'COG-A00-NUM', 'thrust ' + r.outputs[1]);
  });
  sub('hidden bias, output bias and inactive-slot zero at each width', () => {
    for (const id of kinds()) {
      const k = getKind(id);
      const o = offsets(k.H);
      const p = new Float64Array(k.parameterCount);
      p[o.BH] = 0.3;
      p[o.HO] = 1;
      const integrity = new Float64Array(k.H).fill(1);
      const values = new Float64Array(14);
      const r = evaluate(id, p, k.recurrence ? { h: new Float64Array(k.H), t: 0 } : null, values, { A: k.H, integrity });
      need(Object.is(r.outputs[0], Math.tanh(Math.tanh(0.3))), 'COG-A00-NUM', id + ' bias probe ' + r.outputs[0]);
      for (let h = 1; h < k.H; h++) need(Object.is(r.state ? r.state.h[h] : 0, 0), 'COG-A00-INACTIVE', id + ' inactive slot ' + h + ' is not +0');
    }
  });
  sub('active prefix leaves the rest of the state at +0', () => {
    const k = getKind('B1-8');
    const p = new Float64Array(k.parameterCount).fill(0.1);
    const integrity = new Float64Array(k.H).fill(1);
    const values = new Float64Array(14).fill(0.2);
    const r = evaluate('B1-8', p, { h: new Float64Array(k.H).fill(0.5), t: 0 }, values, { A: 3, integrity });
    for (let h = 3; h < 8; h++) need(Object.is(r.state.h[h], 0), 'COG-A00-INACTIVE', 'slot ' + h);
  });
});

group('A00-03 rejection', sub => {
  const small = () => {
    const k = getKind('B0-8');
    return { k, p: new Float64Array(k.parameterCount), integrity: new Float64Array(k.H).fill(1), values: new Float64Array(14) };
  };
  sub('short vector', () => {
    const { p, integrity, values } = small();
    try { evaluate('B0-8', Float64Array.from(p).slice(0, 137), null, values, { A: 3, integrity }); } catch (e) { need(e.code === 'COG-A00-LEN', 'COG-A00-CODE', String(e.code)); return; }
    fail('COG-A00-LEN', 'short vector accepted');
  });
  sub('extra vector', () => {
    const { p, integrity, values } = small();
    const long = new Float64Array(p.length + 1);
    try { evaluate('B0-8', long, null, values, { A: 3, integrity }); } catch (e) { need(e.code === 'COG-A00-LEN', 'COG-A00-CODE', String(e.code)); return; }
    fail('COG-A00-LEN', 'extra vector accepted');
  });
  sub('F12 gene read as B1 is rejected', () => {
    const f = getKind('F12');
    const p = new Float64Array(f.parameterCount);
    try { evaluate('B1-8', p, { h: new Float64Array(8), t: 0 }, new Float64Array(14), { A: 8, integrity: new Float64Array(8).fill(1) }); } catch (e) { need(e.code === 'COG-A00-LEN', 'COG-A00-CODE', String(e.code)); return; }
    fail('COG-A00-LEN', 'F12 read as B1');
  });
  for (const inherited of ['constructor', '__proto__', 'toString', 'hasOwnProperty']) {
    sub('inherited key ' + inherited + ' is not a kind', () => {
      try { getKind(inherited); } catch (e) { need(e.code === 'COG-A00-KIND', 'COG-A00-CODE', String(e.code)); return; }
      fail('COG-A00-KIND', inherited + ' resolved as a kind');
    });
  }
  sub('F12 has no recurrent locus', () => {
    try { locusIndex('F12', ['rec', 0, 0]); } catch (e) { need(e.code === 'COG-A00-STRIDE', 'COG-A00-CODE', String(e.code)); return; }
    fail('COG-A00-STRIDE', 'F12 recurrent locus accepted');
  });
  sub('active width 0, 9 and 12 at H=8 are rejected', () => {
    const { p, integrity, values } = small();
    for (const A of [0, 9, 12, 2.5]) {
      try { evaluate('B0-8', p, null, values, { A, integrity }); } catch (e) { need(e.code === 'COG-A00-A', 'COG-A00-CODE', 'A=' + A + ' code ' + e.code); continue; }
      fail('COG-A00-A', 'active width ' + A + ' accepted');
    }
  });
  sub('mask length and range', () => {
    const { p, values } = small();
    try { evaluate('B0-8', p, null, values, { A: 3, integrity: new Float64Array(7).fill(1) }); } catch (e) { need(e.code === 'COG-A00-MASK', 'COG-A00-CODE', String(e.code)); return; }
    fail('COG-A00-MASK', 'mask length 7 accepted');
  });
});

/**
 * The unchanged positive layout predicate. A plant is detected only when this same predicate fails
 * for the named reason on an actually altered layout module.
 */
function layoutPredicate(impl, id) {
  const k = getKind(id);
  const c = impl.counts(k.H, k.recurrence);
  const o = impl.offsets(k.H);
  need(c.ff === 17 * k.H + 2, 'COG-A00-STRIDE', id + ' feed-forward count ' + c.ff);
  need(c.total === expectCounts[id], 'COG-A00-STRIDE', id + ' total ' + c.total);
  need(k.parameterCount === c.total, 'COG-A00-STRIDE', id + ' registry ' + k.parameterCount + ' vs ' + c.total);
  need(o.BH === 14 * k.H, 'COG-A00-STRIDE', id + ' bias offset ' + o.BH);
  need(o.HO === 15 * k.H, 'COG-A00-STRIDE', id + ' turn offset ' + o.HO);
  need(o.BO === 17 * k.H, 'COG-A00-STRIDE', id + ' output bias offset ' + o.BO);
  need(o.REC === 17 * k.H + 2, 'COG-A00-STRIDE', id + ' recurrence offset ' + o.REC);
  const last = impl.locusIndex(id, ['in', k.H - 1, 13]);
  need(last === (k.H - 1) * 14 + 13, 'COG-A00-STRIDE', id + ' last input locus ' + last);
  impl.assertLayout(id);
  return c.total;
}

group('A00-03 layout implementation', sub => {
  sub('the unaltered layout implementation passes the positive predicate for every kind', () => {
    for (const id of kinds()) need(layoutPredicate(layout, id) === expectCounts[id], 'COG-A00-STRIDE', id);
    metric(state, 'layoutPredicateRuns', kinds().length);
  });
  sub('the no-op variant passes and earns no plant credit', () => {
    const noop = loadAltered(LAYOUT, []);
    need(noop.edits === 0 && noop.sourceSha256 === noop.originalSha256, 'COG-A00-PLANT', 'the no-op changed the source');
    for (const id of kinds()) layoutPredicate(noop.exports, id);
    metric(state, 'layoutNoopRuns', kinds().length);
  });
});

group('A00-03 executable layout defects', sub => {
  const detection = (label, code, edits) => {
    const bad = loadAltered(LAYOUT, edits);
    let first = null;
    try {
      for (const id of kinds()) layoutPredicate(bad.exports, id);
    } catch (e) {
      first = e;
    }
    if (!first) throw Object.assign(new Error(code + ': ' + label + ' survived the layout predicate'), { code: 'COG-A00-PLANT' });
    state.defects.push({ label, code: first.code, edits: bad.edits, sourceSha256: bad.sourceSha256, originalSha256: bad.originalSha256 });
    metric(state, 'layoutImplementationMutations');
    throw Object.assign(new Error(first.code + ': ' + label + ' detected by the layout predicate'), { code: first.code });
  };
  plant('A00-03 plants', 'feed-forward stride 17H+1', 'COG-A00-STRIDE', () => detection('stride', 'COG-A00-STRIDE', [
    { before: 'const ff = 17 * H + 2;', after: 'const ff = 17 * H + 1;' }
  ]));
  plant('A00-03 plants', 'output-bias offset shifted by one', 'COG-A00-STRIDE', () => detection('output-bias offset', 'COG-A00-STRIDE', [
    { before: 'BO: (NI + 3) * H,', after: 'BO: (NI + 3) * H + 1,' }
  ]));
  plant('A00-03 plants', 'input-to-hidden stride 14H+1', 'COG-A00-STRIDE', () => detection('input stride', 'COG-A00-STRIDE', [
    { before: 'return o.IH + h * NI + i;', after: 'return o.IH + h * (NI + 1) + i;' }
  ]));
});

finish(state, outPath('a00-03.json'));
