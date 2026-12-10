/* R2a-01 — task construction, balanced labels, matched histories, accepted contract.
 *
 * The environment is checked before any score exists: the four delays, the exact truth balance,
 * the twin-pair matching, and the accepted A00 comparison predicate on delivered observations.
 */
'use strict';
const { makeRun, finish, outPath, need, fail, metric } = require('./harness');
const spec = require('../lib/spec');
const env = require('../lib/env');
const deliver = require('../lib/deliver');
const observation = require('../../cognition-a00-001/lib/observation');

const { state, group } = makeRun('R2A-01');

function counts(trials) {
  let left = 0;
  for (const t of trials) if (t.truth === 0) left++;
  return { left, right: trials.length - left };
}

function expectCode(code, body, what) {
  let threw = null;
  try {
    body();
  } catch (e) {
    threw = e;
  }
  need(threw !== null, 'COG-R2A-ASSERT', what + ': nothing was rejected');
  need(threw.code === code, 'COG-R2A-ASSERT', what + ': rejected as ' + (threw.code || threw.message) + ', expected ' + code);
  return threw;
}

function cellTrials(conditionId, delay) {
  return env.makeTrials(conditionId, delay);
}

group('R2A-01 task construction', sub => {
  sub('the four declared delays are 1, 4, 16 and 64 steps', () => {
    need(spec.DELAYS.length === 4 && spec.DELAYS[0] === 1 && spec.DELAYS[1] === 4 && spec.DELAYS[2] === 16 && spec.DELAYS[3] === 64,
      'COG-R2A-SPEC', 'delays are ' + spec.DELAYS.join(','));
  });
  sub('every trial has a cue step, a choice step and a finite observation row', () => {
    for (const conditionId of spec.CONDITION_IDS) {
      for (const delay of spec.DELAYS) {
        const trials = cellTrials(conditionId, delay);
        need(trials.length === spec.TRIALS, 'COG-R2A-SPEC', conditionId + '/' + delay + ': ' + trials.length + ' trials');
        for (const t of trials) {
          need(t.rows.length === delay + 1, 'COG-R2A-SPEC', conditionId + '/' + delay + ': ' + t.rows.length + ' rows');
          need(t.decisionStep === delay, 'COG-R2A-SPEC', 'decision step ' + t.decisionStep + ' is not delay ' + delay);
          need(t.deadline === delay + spec.DECISION_GRACE, 'COG-R2A-SPEC', 'deadline ' + t.deadline);
          need(t.truth === 0 || t.truth === 1, 'COG-R2A-SPEC', 'truth ' + t.truth);
          for (const row of t.rows) {
            need(row.length === spec.CHANNELS.length, 'COG-R2A-SPEC', 'row has ' + row.length + ' channels');
            for (let c = 0; c < row.length; c++) need(Number.isFinite(row[c]), 'COG-R2A-SPEC', 'channel ' + spec.CHANNELS[c] + ' is not finite');
          }
        }
        metric(state, 'episodes', trials.length);
      }
    }
  });
  sub('truth labels are exactly balanced in every condition and delay', () => {
    for (const conditionId of spec.CONDITION_IDS) {
      for (const delay of spec.DELAYS) {
        const c = counts(cellTrials(conditionId, delay));
        need(c.left === spec.TRUTH_BALANCE && c.right === spec.TRUTH_BALANCE,
          'COG-R2A-BALANCE', conditionId + '/' + delay + ': ' + c.left + ' left, ' + c.right + ' right');
      }
    }
  });
  sub('identifiers are unique and do not predict the truth', () => {
    for (const conditionId of spec.CONDITION_IDS) {
      for (const delay of spec.DELAYS) {
        const trials = cellTrials(conditionId, delay);
        need(new Set(trials.map(t => t.id)).size === trials.length, 'COG-R2A-LEAK-ID', conditionId + '/' + delay + ': duplicate identifiers');
        /* The accepted identifier-parity rule must not beat chance; the audit throws if it does. */
        const band = spec.ceilingBand(trials.length);
        let hits = 0;
        for (const t of trials) if ((t.id & 1) === t.truth) hits++;
        const accuracy = hits / trials.length;
        need(accuracy >= band.low && accuracy <= band.high, 'COG-R2A-LEAK-ID', conditionId + '/' + delay + ': identifier accuracy ' + accuracy.toFixed(4));
      }
    }
  });
  sub('the same declaration gives the same delivered histories twice', () => {
    for (const conditionId of spec.CONDITION_IDS) {
      for (const delay of spec.DELAYS) {
        const a = observation.sequenceHash(cellTrials(conditionId, delay).map(t => t.rows));
        const b = observation.sequenceHash(cellTrials(conditionId, delay).map(t => t.rows));
        need(a === b, 'COG-R2A-DET', conditionId + '/' + delay + ': two constructions differ');
      }
    }
  });
});

group('R2A-01 matched exogenous histories', sub => {
  sub('a twin pair differs only on the channels the condition declares', () => {
    for (const conditionId of spec.CONDITION_IDS) {
      for (const delay of spec.DELAYS) {
        for (const index of [0, 5, 63, 128, 255]) {
          const [a, b] = env.twins(conditionId, delay, index);
          for (let s = 0; s < a.rows.length; s++) {
            for (let c = 0; c < spec.CHANNELS.length; c++) {
              if (spec.channelAllowed(conditionId, spec.CHANNELS[c], s)) continue;
              need(Object.is(a.rows[s][c], b.rows[s][c]),
                'COG-R2A-LEAK-CHANNEL', conditionId + '/' + delay + ' twin ' + index + ' step ' + s + ': ' + spec.CHANNELS[c] + ' differs between left and right');
            }
          }
        }
      }
    }
  });
  sub('in the no-cue condition the two truths deliver byte-identical histories', () => {
    for (const delay of spec.DELAYS) {
      for (const index of [0, 1, 64, 200]) {
        const [a, b] = env.twins('cue-absent', delay, index);
        const h = observation.sequenceHash([a.rows]);
        need(h === observation.sequenceHash([b.rows]), 'COG-R2A-LEAK-CHANNEL',
          'cue-absent/' + delay + ' twin ' + index + ': the two truths do not deliver the same rows');
      }
    }
    metric(state, 'noInformationTwinPairs', spec.DELAYS.length * 4);
  });
  sub('the cue is delivered where the condition grants it, and nowhere else', () => {
    for (const delay of spec.DELAYS) {
      for (const truth of [0, 1]) {
        const [a, b] = env.twins('cue-internal', delay, 7);
        const t = truth === 0 ? a : b;
        need(t.rows[0][spec.IDX.foodA] === (truth === 1 ? 1 : -1), 'COG-R2A-SPEC', 'the step-0 cue does not match the truth');
        need(t.rows[1][spec.IDX.foodA] === 0, 'COG-R2A-SPEC', 'the cue survives into the delay');
      }
      for (const truth of [0, 1]) {
        const [x, y] = env.twins('cue-absent', delay, 7);
        const t = truth === 0 ? x : y;
        for (const row of t.rows) {
          need(row[spec.IDX.foodA] === 0, 'COG-R2A-SPEC', 'cue-absent wrote foodA');
          need(row[spec.IDX.traceA] === 0, 'COG-R2A-SPEC', 'cue-absent wrote traceA');
        }
      }
    }
  });
  sub('the external trace decays and keeps its sign at 64 steps', () => {
    for (const delay of spec.DELAYS) {
      const [a] = env.twins('cue-external', delay, 9);
      for (let s = 0; s < a.rows.length; s++) {
        const want = -1 * Math.pow(spec.TRACE_DECAY, s);
        need(Object.is(a.rows[s][spec.IDX.traceA], want), 'COG-R2A-SPEC', 'trace at step ' + s + ' is ' + a.rows[s][spec.IDX.traceA] + ', expected ' + want);
        need(a.rows[s][spec.IDX.traceA] < 0, 'COG-R2A-SPEC', 'the trace lost its sign at step ' + s);
      }
    }
  });
  sub('after delivery only the contracted channels carry a value', () => {
    for (const conditionId of spec.CONDITION_IDS) {
      const trials = cellTrials(conditionId, spec.DELAYS[2]);
      for (const t of trials.slice(0, 16)) {
        const h = deliver.history(t, conditionId);
        for (const row of h.rows) {
          for (const name of ['callA', 'callR', 'groundA', 'groundR']) {
            need(row[spec.IDX[name]] === 0, 'COG-R2A-LEAK-CHANNEL', conditionId + ': ' + name + ' is not masked');
          }
        }
      }
      const tracesOn = spec.condition(conditionId).traces;
      const h = deliver.history(trials[0], conditionId);
      for (const row of h.rows) need((row[spec.IDX.traceA] !== 0) === tracesOn, 'COG-R2A-LEAK-CHANNEL', conditionId + ': trace channel does not follow the contract');
    }
  });
});

group('R2A-01 accepted information contract', sub => {
  sub('two independently built histories are accepted as an architecture-matched comparison', () => {
    let comparisons = 0;
    for (const conditionId of spec.CONDITION_IDS) {
      for (const delay of spec.DELAYS) {
        for (const t of cellTrials(conditionId, delay).slice(0, 8)) {
          const h1 = deliver.history(t, conditionId);
          const h2 = deliver.history(t, conditionId);
          const scenarioId = 'r2a-01|' + conditionId + '|' + delay + '|' + t.id;
          const verdict = observation.assertComparison({
            purpose: 'architecture-matched',
            scenarioId,
            conditionId,
            arms: [
              { rows: h1.rows, truth: t.truth, scenarioId, conditionId },
              { rows: h2.rows, truth: t.truth, scenarioId, conditionId }
            ]
          });
          need(verdict.control === false && verdict.scoringEligible === true && verdict.ceiling === 1,
            'COG-R2A-ASSERT', 'the accepted predicate did not classify a matched comparison');
          comparisons++;
        }
      }
    }
    metric(state, 'matchedComparisons', comparisons);
  });
  sub('a changed observation in one arm is rejected by the same predicate', () => {
    const t = cellTrials('cue-internal', 4)[3];
    const h1 = deliver.history(t, 'cue-internal');
    const h2 = deliver.history(t, 'cue-internal');
    const bad = h2.rows.map(row => Float64Array.from(row));
    bad[0][spec.IDX.threatA] += 0.5;
    const scenarioId = 'r2a-01-negative';
    expectCode('COG-A00-REPLAY', () => observation.assertComparison({
      purpose: 'architecture-matched',
      scenarioId,
      conditionId: 'cue-internal',
      arms: [
        { rows: h1.rows, truth: t.truth, scenarioId, conditionId: 'cue-internal' },
        { rows: bad, truth: t.truth, scenarioId, conditionId: 'cue-internal' }
      ]
    }), 'a changed observation');
  });
  sub('the no-information control is accepted with balanced truths and a 0.5 ceiling', () => {
    for (const delay of spec.DELAYS) {
      const [left, right] = env.twins('cue-absent', delay, 11);
      const scenarioId = 'r2a-01-absent|' + delay;
      const verdict = observation.assertComparison({
        purpose: 'no-information-control',
        scenarioId,
        conditionId: 'cue-absent',
        arms: [
          { rows: deliver.history(left, 'cue-absent').rows, truth: 0, scenarioId, conditionId: 'cue-absent' },
          { rows: deliver.history(right, 'cue-absent').rows, truth: 1, scenarioId, conditionId: 'cue-absent' }
        ]
      });
      need(verdict.control === true && verdict.ceiling === 0.5 && verdict.scoringEligible === true,
        'COG-R2A-ASSERT', 'the accepted predicate did not classify a no-information control');
      metric(state, 'noInformationControls', 1);
    }
  });
  sub('an unbalanced no-information control is rejected', () => {
    const [left] = env.twins('cue-absent', 4, 12);
    const scenarioId = 'r2a-01-unbalanced';
    expectCode('COG-A00-REPLAY', () => observation.assertComparison({
      purpose: 'no-information-control',
      scenarioId,
      conditionId: 'cue-absent',
      arms: [
        { rows: deliver.history(left, 'cue-absent').rows, truth: 0, scenarioId, conditionId: 'cue-absent' },
        { rows: deliver.history(left, 'cue-absent').rows, truth: 0, scenarioId, conditionId: 'cue-absent' }
      ]
    }), 'an unbalanced control');
  });
  sub('a no-information control whose rows differ is rejected', () => {
    const [a] = env.twins('cue-internal', 4, 13);
    const h1 = deliver.history(a, 'cue-internal');
    const h2 = deliver.history(a, 'cue-internal');
    const changed = h2.rows.map(row => Float64Array.from(row));
    changed[0][spec.IDX.threatA] += 0.25;
    const scenarioId = 'r2a-01-differing';
    expectCode('COG-A00-REPLAY', () => observation.assertComparison({
      purpose: 'no-information-control',
      scenarioId,
      conditionId: 'cue-internal',
      arms: [
        { rows: h1.rows, truth: 0, scenarioId, conditionId: 'cue-internal' },
        { rows: changed, truth: 1, scenarioId, conditionId: 'cue-internal' }
      ]
    }), 'a no-information control with different rows');
  });
  sub('the declared contracts do not depend on allocated width', () => {
    need(observation.assertContract(observation.contractMask) === true, 'COG-R2A-CONTRACT', 'the accepted contract checker refused the declared contracts');
    for (const conditionId of spec.CONDITION_IDS) {
      const c = spec.contractOf(conditionId);
      const mask = observation.contractMask(c);
      observation.checkMask(mask);
      need(mask.length === 14, 'COG-R2A-CONTRACT', conditionId + ': mask length ' + mask.length);
      for (const i of observation.TRACE) need(mask[i] === (c.traceSpanSeconds > 0 ? 1 : 0), 'COG-R2A-CONTRACT', conditionId + ': trace mask is wrong');
    }
  });
});

finish(state, outPath('r2a-01.json'));
