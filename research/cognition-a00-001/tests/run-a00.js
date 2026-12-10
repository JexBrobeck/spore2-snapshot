/* A00 — stage runner.
 * Runs each gate as its own subprocess in a fresh output directory, keeps the original exit code,
 * signal and raw output, and refuses a step whose gate record is not green even when it exits 0.
 *
 *   node tests/run-a00.js                       run, print the manifest
 *   node tests/run-a00.js --publish DIR         also publish into DIR (must be new or empty)
 *   node tests/run-a00.js --fault-test          prove the runner refuses a false-green step
 */
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
const manifest = require('../lib/manifest');
const provenance = require('../lib/provenance');

const TESTS = [
  't_a00_01_legacy.js',
  't_a00_02_information.js',
  't_a00_03_layout.js',
  't_a00_04_replay.js',
  't_a00_05_reuse.js',
  't_a00_06_controls.js',
  't_a00_07_rng.js',
  't_a00_08_persistence.js',
  't_a00_09_injury.js',
  't_a00_10_evidence.js'
];

const args = process.argv.slice(2);
const publishAt = args[0] === '--publish' ? args[1] : null;
const faultTest = args[0] === '--fault-test';
const publishCheck = args[0] === '--publish-check' ? args[1] : null;

const root = manifest.ROOT;

/** A false-green step: the process succeeded, the gate record did not. */
function faultStep() {
  return {
    id: 'fault',
    exitCode: 0,
    signal: null,
    assertions: [{ id: 'fault/not-run', pass: true }],
    mismatches: [],
    gate: { gate: 'A00-FAULT', status: 'FAIL', subcases: 1, failures: [{ label: 'planted', code: 'COG-A00-EXIT' }], groups: [{ name: 'planted', status: 'FAIL', subcases: 1, failures: [{ label: 'planted', code: 'COG-A00-EXIT' }] }] }
  };
}

if (faultTest) {
  const v = manifest.assessSteps([faultStep()]);
  console.log(JSON.stringify({ mode: 'fault-test', faultAccepted: v.accepted, reasons: v.reasons }));
  if (v.accepted) process.exitCode = 1;
  return;
}

if (publishCheck) {
  const target = path.resolve(root, publishCheck);
  if (fs.existsSync(target) && fs.readdirSync(target).length > 0) {
    console.error('refusing to publish into a non-empty directory: ' + target);
    process.exitCode = 1;
  } else {
    console.log(JSON.stringify({ mode: 'publish-check', target, ok: true }));
  }
  return;
}

const runRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'a00-run-'));
const outDir = path.join(runRoot, 'results');
fs.mkdirSync(outDir, { recursive: true });

const runtime = manifest.runtimeIdentity();
const sourcesBefore = provenance.capture(root, manifest.SOURCES);
const evidenceBefore = manifest.evidenceHashes(path.join(root, 'research', 'cognition-001', 'results'));
const git = manifest.gitInfo();
const steps = [];

for (const t of TESTS) {
  const id = t.replace(/^t_a00_/, '').replace(/\.js$/, '');
  const r = spawnSync(process.execPath, [path.join(__dirname, t)], {
    cwd: root,
    env: { ...process.env, A00_OUT: outDir },
    encoding: 'buffer'
  });
  const stdout = path.join(outDir, id + '.stdout.log');
  const stderr = path.join(outDir, id + '.stderr.log');
  fs.writeFileSync(stdout, r.stdout || Buffer.alloc(0));
  fs.writeFileSync(stderr, r.stderr || Buffer.alloc(0));
  const num = id.split('_')[0];
  const gatePath = path.join(outDir, 'a00-' + num + '.json');
  let gate = null;
  if (fs.existsSync(gatePath)) {
    try {
      gate = JSON.parse(fs.readFileSync(gatePath, 'utf8'));
    } catch (e) {
      gate = { gate: 'A00-' + num, status: 'UNREADABLE', subcases: 0, failures: [{ label: 'parse', code: 'COG-A00-EXIT', message: e.message }] };
    }
  }
  steps.push({
    id,
    argv: [process.execPath, path.join('research', 'cognition-a00-001', 'tests', t)],
    exitCode: r.status,
    signal: r.signal || null,
    stdout: id + '.stdout.log',
    stderr: id + '.stderr.log',
    stdoutSha256: manifest.sha256(fs.readFileSync(stdout)),
    stderrSha256: manifest.sha256(fs.readFileSync(stderr)),
    gate,
    assertions: gate ? [{ id: gate.gate + '/record', pass: gate.status === 'PASS' && gate.failures.length === 0 && gate.subcases > 0 }] : [{ id: 'gate/missing', pass: false }],
    mismatches: gate && gate.failures ? gate.failures : []
  });
}

const sourcesAfter = provenance.capture(root, manifest.SOURCES);
const changedSources = provenance.verify(root, sourcesBefore);
const evidenceAfter = manifest.evidenceHashes(path.join(root, 'research', 'cognition-001', 'results'));
const evidenceUnchanged = JSON.stringify(evidenceBefore) === JSON.stringify(evidenceAfter);
const verdict = manifest.assessSteps(steps);
const gates = steps.map(s => s.gate).filter(Boolean);
const summary = {
  protocol: 'A00-10 v2',
  runKind: git.runKind,
  commit: git.commit,
  branch: git.branch,
  dirtySha256: git.dirtySha256,
  dirtyLines: git.dirtyLines,
  runtime,
  runtimeQualified: runtime.platform === 'linux' && runtime.arch === 'x64' && runtime.node === 'v24.23.0' && runtime.acorn === '8.19.0' && !!runtime.glibc,
  sources: manifest.sourceRecords(root),
  sourcesUnchanged: changedSources.length === 0,
  changedSources,
  evidenceUnchanged,
  gates: gates.length,
  subcases: gates.reduce((a, g) => a + (g.subcases || 0), 0),
  steps: steps.map(s => ({ id: s.id, exitCode: s.exitCode, signal: s.signal, gate: s.gate ? { gate: s.gate.gate, status: s.gate.status, subcases: s.gate.subcases, failures: s.gate.failures.length } : null })),
  acceptance: verdict,
  overall: verdict.accepted && evidenceUnchanged && changedSources.length === 0 && gates.length === TESTS.length ? 'PASS' : 'FAIL'
};

fs.writeFileSync(path.join(outDir, 'manifest.json'), JSON.stringify(summary, null, 2) + '\n');

if (publishAt) {
  const target = path.resolve(root, publishAt);
  if (fs.existsSync(target) && fs.readdirSync(target).length > 0) {
    console.error('refusing to publish into a non-empty directory: ' + target);
    process.exitCode = 1;
  } else {
    fs.mkdirSync(target, { recursive: true });
    for (const f of fs.readdirSync(outDir)) fs.copyFileSync(path.join(outDir, f), path.join(target, f));
    const files = manifest.inventory(target, 'PUBLISHED.sha256');
    const lines = Object.keys(files).sort().map(n => files[n] + '  ' + n).join('\n') + '\n';
    fs.writeFileSync(path.join(target, 'PUBLISHED.sha256'), lines);
    const reread = manifest.inventory(target, 'PUBLISHED.sha256');
    if (JSON.stringify(reread) !== JSON.stringify(files)) {
      console.error('published inventory does not verify');
      process.exitCode = 1;
    } else {
      console.log('published ' + Object.keys(files).length + ' files to ' + target + ' (checksum file excluded from its own inventory)');
    }
  }
}

console.log(JSON.stringify({ overall: summary.overall, runKind: summary.runKind, commit: summary.commit, gates: summary.gates, subcases: summary.subcases, acceptance: summary.acceptance, runtimeQualified: summary.runtimeQualified, runRoot }, null, 2));

if (summary.overall !== 'PASS') process.exitCode = 1;
