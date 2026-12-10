/* R2a-03 — unintended-information audits and their executable controls.
 *
 * Five side channels, five anchored edits of the real environment, five named detections, and a
 * zero-edit no-op that passes every audit. A defect that survives is a failure of this gate.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { makeRun, finish, outPath, need, fail, metric, sha256 } = require('./harness');
const spec = require('../lib/spec');
const env = require('../lib/env');
const leakage = require('../lib/leakage');
const plants = require('../lib/plants');

const { state, group } = makeRun('R2A-03');
state.defects = [];
state.plants = plants.identities();
const ENV_SHA = sha256(fs.readFileSync(path.join(__dirname, '..', 'lib', 'env.js')));

group('R2A-03 clean environment', sub => {
  sub('every detector passes in every condition and delay', () => {
    const report = leakage.auditMatrix(env);
    const expected = spec.CONDITION_IDS.length * spec.DELAYS.length;
    need(report.length === expected, 'COG-R2A-LEAK', 'audited ' + report.length + ' cells, expected ' + expected);
    for (const cell of report) {
      need(cell.ok, 'COG-R2A-LEAK', cell.conditionId + '/' + cell.delay + ': ' + cell.failures.map(f => f.code + ' ' + f.detail).join(' | '));
    }
    metric(state, 'auditCells', report.length);
    metric(state, 'detectorRuns', report.length * leakage.DETECTORS.length);
  });
  sub('each detector actually inspects something', () => {
    const results = leakage.audit(env, 'cue-internal', 4);
    for (const r of results) {
      need(r.ok, 'COG-R2A-LEAK', 'the clean environment failed ' + r.detector);
      need(Number.isInteger(r.checked) && r.checked > 0, 'COG-R2A-LEAK', r.detector + ' inspected nothing');
    }
    const channels = results.find(r => r.detector === 'channel');
    need(channels.checked >= 16 * 5 * 10, 'COG-R2A-LEAK', 'the channel audit compared only ' + channels.checked + ' values');
  });
  sub('the detectors are declared in a fixed order', () => {
    need(leakage.DETECTORS.length === 5, 'COG-R2A-LEAK', 'detector count ' + leakage.DETECTORS.length);
    for (const name of ['timing', 'stream', 'channel', 'order', 'identifiers']) {
      need(leakage.DETECTORS.includes(name), 'COG-R2A-LEAK', 'missing detector ' + name);
    }
  });
});

group('R2A-03 executable leaking environments', sub => {
  for (const name of plants.NAMES) {
    sub('the ' + name + ' plant is detected by its declared audit', () => {
      const variant = plants.load(name);
      need(variant.edits === 1, 'COG-R2A-PLANT', name + ' carries ' + variant.edits + ' edits');
      need(variant.originalSha256 === ENV_SHA, 'COG-R2A-PLANT', name + ' did not keep the original source identity');
      need(variant.sourceSha256 !== variant.originalSha256, 'COG-R2A-PLANT', name + ' source is unchanged');
      const report = leakage.auditMatrix(variant.exports);
      const failing = report.filter(c => !c.ok);
      need(failing.length === report.length, 'COG-R2A-PLANT', name + ' left ' + (report.length - failing.length) + ' cells clean');
      for (const cell of failing) {
        const primary = cell.failures[0];
        need(primary.detector === name, 'COG-R2A-PLANT',
          name + ' plant: the primary detector is ' + primary.detector + ' in ' + cell.conditionId + '/' + cell.delay + ' (' + primary.code + ')');
      }
      const codes = new Set(failing.map(c => c.failures[0].code));
      need(codes.size === 1, 'COG-R2A-PLANT', name + ' was detected with ' + codes.size + ' different codes');
      const code = [...codes][0];
      need(code.startsWith('COG-R2A-LEAK-'), 'COG-R2A-PLANT', name + ' was detected as ' + code);
      const idn = plants.variantIdentity(name);
      state.defects.push({
        variant: name,
        detector: name,
        code,
        failingCells: failing.length,
        edits: idn.edits,
        sourceSha256: idn.sourceSha256,
        detail: failing[0].failures[0].detail
      });
      metric(state, 'implementationPlants', 1);
      metric(state, 'plantDetections', 1);
    });
  }
  sub('the five plants carry five distinct, named reasons', () => {
    const codes = new Set(state.defects.map(d => d.code));
    need(state.defects.length === plants.NAMES.length, 'COG-R2A-PLANT', 'recorded ' + state.defects.length + ' defects');
    need(codes.size === plants.NAMES.length, 'COG-R2A-PLANT', 'codes are not distinct: ' + [...codes].join(','));
    for (const d of state.defects) need(d.failingCells === spec.CONDITION_IDS.length * spec.DELAYS.length, 'COG-R2A-PLANT', d.variant + ' failed only ' + d.failingCells + ' cells');
  });
});

group('R2A-03 zero-edit control', sub => {
  sub('the no-op loads the same source, with no edit and the same identity', () => {
    need(plants.noop.edits === 0, 'COG-R2A-PLANT', 'the no-op carries ' + plants.noop.edits + ' edits');
    const idn = plants.variantIdentity('noop');
    need(idn.sourceSha256 === idn.originalSha256, 'COG-R2A-PLANT', 'the no-op source differs from the original');
    need(idn.originalSha256 === ENV_SHA, 'COG-R2A-PLANT', 'the no-op did not load lib/env.js');
    need(idn.changed === false, 'COG-R2A-PLANT', 'the no-op reports a change');
  });
  sub('the no-op passes every audit and earns no detection credit', () => {
    const report = leakage.auditMatrix(plants.noop.exports);
    for (const cell of report) need(cell.ok, 'COG-R2A-PLANT', 'the no-op failed ' + cell.conditionId + '/' + cell.delay);
    metric(state, 'noopControls', 1);
    metric(state, 'noopControlsDetected', 0);
  });
  sub('a plant credit requires a real defect, so an undetected run is a failure', () => {
    const clean = leakage.auditMatrix(env);
    const detected = clean.filter(c => !c.ok).length;
    need(detected === 0, 'COG-R2A-PLANT', 'the clean environment produced ' + detected + ' detections');
  });
});

finish(state, outPath('r2a-03.json'));
