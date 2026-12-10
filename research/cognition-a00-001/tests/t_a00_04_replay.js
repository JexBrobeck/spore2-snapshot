/* A00-04 — observation replay.
 * A comparison declares its purpose. An architecture-matched comparison needs equal observations
 * and one truth; a no-information control needs equal observations and opposite truths, is valid,
 * stays eligible for future scoring, and has a forced-choice ceiling of 0.5. A changed row, a
 * different trace condition or a reordered scenario is detected before any score is computed.
 */
'use strict';
const { makeRun, finish, outPath, need, fail, metric } = require('./lib');
const obs = require('../lib/observation');

const { state, group, plant } = makeRun('A00-04');

function history(seed, n) {
  let s = (seed >>> 0) || 1;
  const rnd = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
  const rows = [];
  for (let k = 0; k < n; k++) rows.push(Array.from({ length: 14 }, (_, i) => (rnd() * 2 - 1) * (i < 8 ? 1 : 0.5)));
  return rows;
}

function mask(rows, condition) {
  return rows.map(v => obs.apply(v, condition).values);
}

const NO_TRACE = { contractId: 'no-trace', A: 8, traceSpanSeconds: 0 };

function comparison(purpose, rows, truths, ids) {
  const scenarioId = (ids && ids.scenarioId) || 'forced-choice-1';
  const conditionId = (ids && ids.conditionId) || 'no-trace';
  return {
    purpose,
    scenarioId,
    conditionId,
    arms: truths.map((truth, i) => ({
      rows,
      truth,
      scenarioId: (ids && ids.armScenario && ids.armScenario[i]) || scenarioId,
      conditionId: (ids && ids.armCondition && ids.armCondition[i]) || conditionId
    }))
  };
}

group('A00-04 comparison purposes', sub => {
  const rows = history(11, 16);
  const masked = mask(rows, NO_TRACE);

  sub('a no-information control with equal histories and opposite truths is valid', () => {
    const r = obs.assertComparison(comparison('no-information-control', masked, [1, 0]));
    need(r.control === true, 'COG-A00-REPLAY', 'the control was not classified as a control');
    need(r.scoringEligible === true, 'COG-A00-REPLAYED', 'the control was excluded from future scoring');
    need(r.ceiling === 0.5, 'COG-A00-REPLAY', 'ceiling ' + r.ceiling);
    need(r.rows === 16 && r.arms === 2, 'COG-A00-REPLAY', 'shape ' + r.rows + '/' + r.arms);
    metric(state, 'noInformationControls', 1);
  });

  sub('the same construction is refused when it claims an architecture-matched comparison', () => {
    try {
      obs.assertComparison(comparison('architecture-matched', masked, [1, 0]));
    } catch (e) {
      need(e.code === 'COG-A00-REPLAY', 'COG-A00-CODE', String(e.code));
      metric(state, 'ordinaryRejections');
      return;
    }
    fail('COG-A00-REPLAY', 'opposite truths passed as architecture-matched');
  });

  sub('an unbalanced control is refused', () => {
    try {
      obs.assertComparison(comparison('no-information-control', masked, [1, 1, 0]));
    } catch (e) {
      need(e.code === 'COG-A00-REPLAY', 'COG-A00-CODE', String(e.code));
      return;
    }
    fail('COG-A00-REPLAY', 'an unbalanced control was accepted');
  });

  sub('a changed row after row 0 is detected', () => {
    const changed = masked.map(r => Float64Array.from(r));
    changed[1][3] += 1e-9;
    const c = comparison('no-information-control', masked, [1, 0]);
    c.arms[1].rows = changed;
    try {
      obs.assertComparison(c);
    } catch (e) {
      need(e.code === 'COG-A00-REPLAY', 'COG-A00-CODE', String(e.code));
      return;
    }
    fail('COG-A00-REPLAY', 'a changed row 1 was accepted');
  });

  sub('a mismatched ordered scenario identity is refused', () => {
    const c = comparison('no-information-control', masked, [1, 0]);
    c.arms[1].scenarioId = 'forced-choice-2';
    try { obs.assertComparison(c); } catch (e) { need(e.code === 'COG-A00-REPLAY', 'COG-A00-CODE', String(e.code)); return; }
    fail('COG-A00-REPLAY', 'an arm from another scenario was accepted');
  });

  sub('a mismatched condition identity is refused', () => {
    const c = comparison('no-information-control', masked, [1, 0]);
    c.arms[1].conditionId = 'prod-mask';
    try { obs.assertComparison(c); } catch (e) { need(e.code === 'COG-A00-REPLAY', 'COG-A00-CODE', String(e.code)); return; }
    fail('COG-A00-REPLAY', 'an arm from another condition was accepted');
  });

  sub('an incomplete history is refused', () => {
    const c = comparison('architecture-matched', masked, [1, 1]);
    c.arms[1].rows = [];
    try { obs.assertComparison(c); } catch (e) { need(e.code === 'COG-A00-REPLAY', 'COG-A00-CODE', String(e.code)); return; }
    fail('COG-A00-REPLAY', 'an empty history was accepted');
  });

  sub('a matched comparison with one truth is accepted', () => {
    const r = obs.assertComparison(comparison('architecture-matched', masked, [1, 1]));
    need(r.control === false && r.truth === 1, 'COG-A00-REPLAY', 'matched classification');
  });

  sub('every arm must declare a truth', () => {
    try { obs.assertComparison(comparison('architecture-matched', masked, [1, 2])); } catch (e) { need(e.code === 'COG-A00-REPLAY', 'COG-A00-CODE', String(e.code)); return; }
    fail('COG-A00-REPLAY', 'truth 2 was accepted');
  });
});

group('A00-04 sequence hashes', sub => {
  sub('one changed value changes the hash', () => {
    const rows = history(16, 8);
    const a = obs.sequenceHash(rows);
    const b = rows.slice();
    b[3] = b[3].slice();
    b[3][2] += 1e-12;
    need(obs.sequenceHash(b) !== a, 'COG-A00-REPLAY', 'hash did not change');
  });
  sub('supported trace changes the hash, so the condition is visible', () => {
    const rows = history(15, 8);
    const off = obs.sequenceHash(mask(rows, NO_TRACE));
    const on = obs.sequenceHash(mask(rows, { contractId: 'matched-solitary', A: 8, traceSpanSeconds: 5 }));
    need(off !== on, 'COG-A00-REPLAY', 'trace on and off hash the same');
  });
  sub('a duplicate run gives the same sequence hash', () => {
    need(obs.sequenceHash(mask(history(13, 32), NO_TRACE)) === obs.sequenceHash(mask(history(13, 32), NO_TRACE)), 'COG-A00-REPLAY', 'duplicate hash differs');
  });
});

plant('A00-04 plants', 'mutated observation between arms', 'COG-A00-REPLAY', () => {
  const rows = history(21, 4);
  const a = mask(rows, NO_TRACE);
  const b = mask(rows, NO_TRACE).map(r => Float64Array.from(r));
  b[1][1] += 1e-9;
  const c = comparison('no-information-control', a, [1, 0]);
  c.arms[1].rows = b;
  obs.assertComparison(c);
});

plant('A00-04 plants', 'cue leaked through a no-trace arm', 'COG-A00-LEAK', () => {
  const rows = history(22, 4);
  const leaked = mask(rows, NO_TRACE)[0].slice();
  leaked[8] = 0.5;
  for (const i of obs.TRACE) {
    if (leaked[i] !== 0) throw Object.assign(new Error('COG-A00-LEAK: trace channel ' + obs.CHANNELS[i] + ' carries a cue'), { code: 'COG-A00-LEAK' });
  }
});

finish(state, outPath('a00-04.json'));
