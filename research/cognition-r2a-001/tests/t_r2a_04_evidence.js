/* R2a-04 — evidence, pins and containment.
 *
 * This gate binds the instrument to the accepted A00 pin: the five dependency files are hashed,
 * the sources carry both a content identity and a pinned object id, and the branch is shown to
 * touch no accepted file. The runtime is recorded, and its qualification must agree with its own
 * reasons; the predicate's known cases are checked against fixed answers.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { makeRun, finish, outPath, need, fail, metric, sha256 } = require('./harness');
const manifest = require('../lib/manifest-r2a');
const spec = require('../lib/spec');
const controllers = require('../lib/controllers');
const leakage = require('../lib/leakage');
const fixtures = require('../fixtures/r2a-fixtures.json');
const dependencies = require('../fixtures/r2a-dependencies.json');

const SOURCE_ROOT = process.env.R2A_SOURCE_ROOT || manifest.ROOT;
const { state, group } = makeRun('R2A-04');

/* Canonical text: the same text with CRLF folded to LF, so a Windows checkout and a Linux
   checkout carry one identity. Raw bytes stay a separate identity in the manifest. */
function canonicalHash(abs) {
  return sha256(Buffer.from(fs.readFileSync(abs, 'utf8').replace(/\r\n/g, '\n'), 'utf8'));
}

group('R2A-04 frozen specification', sub => {
  sub('the fixture file declares the same constants as the code', () => {
    need(fixtures.protocolSeed === spec.PROTOCOL_SEED, 'COG-R2A-PIN', 'seed ' + fixtures.protocolSeed + ' vs ' + spec.PROTOCOL_SEED);
    need(JSON.stringify(fixtures.delays) === JSON.stringify(spec.DELAYS), 'COG-R2A-PIN', 'delays differ');
    need(fixtures.trialsPerCell === spec.TRIALS, 'COG-R2A-PIN', 'trial count differs');
    need(fixtures.truthPerCell.left === spec.TRUTH_BALANCE && fixtures.truthPerCell.right === spec.TRUTH_BALANCE, 'COG-R2A-PIN', 'truth balance differs');
    need(fixtures.decisionGrace === spec.DECISION_GRACE, 'COG-R2A-PIN', 'grace differs');
    need(fixtures.traceDecay === spec.TRACE_DECAY, 'COG-R2A-PIN', 'decay differs');
    const projection = {};
    for (const id of spec.CONDITION_IDS) {
      const c = spec.condition(id);
      projection[id] = { cue: c.cue, contract: c.contract, informative: c.informative, prefixInformation: c.prefixInformation };
    }
    need(JSON.stringify(projection) === JSON.stringify(fixtures.conditions), 'COG-R2A-PIN', 'the declared conditions differ from the code');
  });
  sub('the declared inventory counts are the counts in the code', () => {
    need(fixtures.cells === spec.CONDITION_IDS.length * spec.DELAYS.length, 'COG-R2A-PIN', 'cell count');
    need(fixtures.arms === controllers.ARMS.length, 'COG-R2A-PIN', 'arm count ' + fixtures.arms + ' vs ' + controllers.ARMS.length);
    need(JSON.stringify(fixtures.detectors) === JSON.stringify(leakage.DETECTORS), 'COG-R2A-PIN', 'detector list');
    need(fixtures.mutationVariants.length === leakage.DETECTORS.length, 'COG-R2A-PIN', 'mutation inventory');
    need(JSON.stringify(fixtures.mutationVariants) === JSON.stringify(leakage.DETECTORS), 'COG-R2A-PIN', 'mutation names');
  });
  sub('the declared rows per trial follow the declared delays', () => {
    for (const delay of spec.DELAYS) {
      need(fixtures.rowsPerTrial[String(delay)] === delay + 1, 'COG-R2A-PIN', 'rows for delay ' + delay);
    }
  });
});

group('R2A-04 accepted dependency pins', sub => {
  sub('the base pin is the accepted A00 implementation', () => {
    need(dependencies.basePin === manifest.BASE_PIN, 'COG-R2A-PIN', 'base pin ' + dependencies.basePin);
    need(manifest.BASE_PIN === 'de7ba31eb2b5a4642b3dbd4a1467e3eaf33949f8', 'COG-R2A-PIN', 'base pin is not the accepted implementation');
    metric(state, 'acceptedBasePin', 1);
  });
  sub('every accepted dependency file matches its recorded hash', () => {
    const keys = Object.keys(dependencies.files).sort();
    need(keys.length === manifest.A00_FILES.length, 'COG-R2A-PIN', 'declared ' + keys.length + ' dependencies');
    need(JSON.stringify(keys) === JSON.stringify(manifest.A00_FILES.slice().sort()), 'COG-R2A-PIN', 'dependency list differs from the manifest');
    for (const rel of keys) {
      const abs = path.join(SOURCE_ROOT, rel);
      need(fs.existsSync(abs), 'COG-R2A-PIN', 'missing dependency ' + rel);
      const got = canonicalHash(abs);
      need(got === dependencies.files[rel], 'COG-R2A-PIN', rel + ' has changed: ' + got + ' vs ' + dependencies.files[rel]);
      metric(state, 'dependenciesPinned', 1);
    }
  });
  sub('the accepted implementation is untouched since the base pin', () => {
    const changed = manifest.exec(SOURCE_ROOT, ['diff', '--name-only', manifest.BASE_PIN, '--', 'research/cognition-a00-001']);
    need(changed !== null, 'COG-R2A-PIN', 'git could not answer for the accepted tree');
    need(changed === '', 'COG-R2A-PIN', 'the accepted implementation changed: ' + changed);
    metric(state, 'containmentChecks', 1);
  });
});

group('R2A-04 source and execution identity', sub => {
  sub('every declared source is present with a content identity and a pinned object id', () => {
    const records = manifest.sourceRecords(SOURCE_ROOT);
    need(records.length === manifest.SOURCES.length, 'COG-R2A-PIN', 'records ' + records.length);
    for (const r of records) {
      need(r.bytes > 0, 'COG-R2A-PIN', r.path + ' is empty');
      need(/^[0-9a-f]{64}$/.test(r.rawSha256), 'COG-R2A-PIN', r.path + ' has no content hash');
      need(typeof r.pinnedObjectId === 'string' && r.pinnedObjectId.length === 40, 'COG-R2A-PIN', r.path + ' has no pinned object id');
      metric(state, 'sourcesPinned', 1);
    }
  });
  sub('the execution copy holds the committed bytes', () => {
    const copy = manifest.sourceRecords();
    let same = 0;
    for (const r of copy) {
      const abs = path.join(SOURCE_ROOT, r.path);
      need(fs.existsSync(abs), 'COG-R2A-PIN', 'missing source ' + r.path);
      const want = canonicalHash(abs);
      need(r.canonicalTextSha256 === want, 'COG-R2A-PIN', r.path + ' differs between the execution copy and the source tree');
      same++;
    }
    need(same === manifest.SOURCES.length, 'COG-R2A-PIN', 'compared ' + same + ' sources');
  });
  sub('the branch changes only its own research tree and its own evidence', () => {
    const changed = manifest.exec(SOURCE_ROOT, ['diff', '--name-only', manifest.BASE_PIN]);
    need(changed !== null, 'COG-R2A-PIN', 'git could not list the changed paths');
    const lines = changed.length ? changed.split('\n') : [];
    for (const rel of lines) {
      need(manifest.ALLOWED_PREFIXES.some(p => rel.startsWith(p)), 'COG-R2A-CONTAIN', 'changed outside the R2a tree: ' + rel);
    }
    need(manifest.exec(SOURCE_ROOT, ['merge-base', '--is-ancestor', manifest.BASE_PIN, 'HEAD']) !== null, 'COG-R2A-PIN', 'the base pin is not an ancestor of HEAD');
    metric(state, 'changedPaths', lines.length);
  });
  sub('the runtime identity is recorded and its qualification is consistent', () => {
    const rt = manifest.runtimeIdentity();
    need(typeof rt.node === 'string' && typeof rt.platform === 'string' && typeof rt.arch === 'string', 'COG-R2A-RUNTIME', 'runtime is incomplete');
    const q = manifest.runtimeQualification(rt);
    need(typeof q.qualified === 'boolean' && Array.isArray(q.reasons), 'COG-R2A-RUNTIME', 'qualification is not a verdict with a reason list');
    need(q.qualified === (q.reasons.length === 0), 'COG-R2A-RUNTIME', 'qualification disagrees with its own reasons');
    for (const reason of q.reasons) need(typeof reason === 'string' && reason.length > 0, 'COG-R2A-RUNTIME', 'a reason is empty');
    state.runtime = rt;
    state.runtimeQualification = q;
  });
  /* Known cases of the predicate itself: the answers are fixed in advance from the declared A00
     runtime and are never derived from the function under test. One qualified identity and five
     unqualified ones, each wrong in a named way. These are input controls, not implementation
     mutants, and they never replace the recorded actual runtime. */
  sub('the qualification predicate answers its known cases', () => {
    const identity = (platform, arch, node, glibc) => ({ platform, arch, node, glibc });
    const cases = [
      { id: 'Q1', rt: identity('linux', 'x64', 'v24.23.0', '2.39'), qualified: true, reasons: [] },
      { id: 'Q2', rt: identity('win32', 'x64', 'v24.23.0', '2.39'), qualified: false, reasons: ['platform is'] },
      { id: 'Q3', rt: identity('linux', 'arm64', 'v24.23.0', '2.39'), qualified: false, reasons: ['arch is'] },
      { id: 'Q4', rt: identity('linux', 'x64', 'v24.22.0', '2.39'), qualified: false, reasons: ['node is'] },
      { id: 'Q5', rt: identity('linux', 'x64', 'v24.23.0', null), qualified: false, reasons: ['glibc identity'] },
      { id: 'Q6', rt: identity('win32', 'x64', 'v24.22.0', null), qualified: false, reasons: ['platform is', 'node is', 'glibc identity'] }
    ];
    for (const c of cases) {
      const q = manifest.runtimeQualification(c.rt);
      need(q.qualified === c.qualified, 'COG-R2A-RUNTIME', c.id + ': qualified is ' + q.qualified + ' for ' + JSON.stringify(c.rt));
      need(q.reasons.length === c.reasons.length, 'COG-R2A-RUNTIME', c.id + ': ' + q.reasons.length + ' reasons, expected ' + c.reasons.length);
      c.reasons.forEach((lead, i) => need(q.reasons[i].startsWith(lead), 'COG-R2A-RUNTIME', c.id + ': reason ' + i + ' is "' + q.reasons[i] + '"'));
      metric(state, 'qualificationCases', 1);
    }
  });
  sub('the declared gates are the gates that exist', () => {
    need(fixtures.gates === 4, 'COG-R2A-PIN', 'declared ' + fixtures.gates + ' gates');
    for (const name of ['t_r2a_01_task.js', 't_r2a_02_controls.js', 't_r2a_03_leakage.js', 't_r2a_04_evidence.js']) {
      need(fs.existsSync(path.join(__dirname, name)), 'COG-R2A-PIN', 'missing gate ' + name);
    }
    metric(state, 'gatesDeclared', 4);
  });
});

finish(state, outPath('r2a-04.json'));
