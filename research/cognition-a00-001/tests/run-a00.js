/* A00 — stage runner.
 * Runs each gate as its own subprocess in a fresh output directory, keeps the original exit code,
 * signal and raw output, and writes a manifest that binds the executed source to the run.
 *
 *   node tests/run-a00.js                 run, print the manifest
 *   node tests/run-a00.js --publish DIR   also copy the results into DIR
 */
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
const manifest = require('../lib/manifest');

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

const root = manifest.ROOT;
const runRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'a00-run-'));
const outDir = path.join(runRoot, 'results');
fs.mkdirSync(outDir, { recursive: true });

const evidenceBefore = manifest.evidenceHashes(path.join(root, 'research', 'cognition-001', 'results'));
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
  const resultFile = path.join(outDir, 'a00-' + num + '.json');
  let gate = null;
  if (fs.existsSync(resultFile)) {
    const rec = JSON.parse(fs.readFileSync(resultFile, 'utf8'));
    gate = { status: rec.status, subcases: rec.subcases, failures: rec.failures.length };
  }
  steps.push({
    id,
    argv: [process.execPath, path.join('research', 'cognition-a00-001', 'tests', t)],
    exitCode: r.status === null ? null : r.status,
    signal: r.signal || null,
    status: r.status === 0 && !r.signal ? 'ok' : 'failed',
    stdout: path.relative(runRoot, stdout).split(path.sep).join('/'),
    stdoutBytes: (r.stdout || Buffer.alloc(0)).length,
    stdoutSha256: manifest.sha256(r.stdout || Buffer.alloc(0)),
    stderr: path.relative(runRoot, stderr).split(path.sep).join('/'),
    stderrBytes: (r.stderr || Buffer.alloc(0)).length,
    stderrSha256: manifest.sha256(r.stderr || Buffer.alloc(0)),
    gate
  });
}

const evidenceAfter = manifest.evidenceHashes(path.join(root, 'research', 'cognition-001', 'results'));
const evidenceUnchanged = JSON.stringify(evidenceBefore) === JSON.stringify(evidenceAfter);
const git = manifest.gitInfo(root);
const sources = manifest.sourceRecords(root);
const failed = steps.filter(s => s.status !== 'ok');
const gates = steps.map(s => s.gate).filter(Boolean);

const summary = {
  gate: 'A00-run',
  runKind: git.runKind,
  commit: git.commit,
  branch: git.branch,
  dirtySha256: git.dirtySha256,
  runtime: { node: process.version, platform: process.platform, arch: process.arch, python: null },
  qualification: 'windows cross-check; qualified Linux x64 Node 24.23.0 / Acorn 8.19.0 not used',
  runRoot,
  uniqueOutput: true,
  sources,
  steps,
  gates,
  evidenceUnchanged,
  overall: failed.length === 0 && evidenceUnchanged && gates.length === TESTS.length ? 'PASS' : 'FAIL'
};

fs.writeFileSync(path.join(outDir, 'manifest.json'), JSON.stringify(summary, null, 2) + '\n');
console.log(JSON.stringify({ overall: summary.overall, runKind: summary.runKind, commit: summary.commit, steps: steps.map(s => ({ id: s.id, status: s.status, gate: s.gate })), evidenceUnchanged, runRoot }, null, 2));

if (publishAt) {
  fs.mkdirSync(publishAt, { recursive: true });
  for (const f of fs.readdirSync(outDir)) {
    fs.copyFileSync(path.join(outDir, f), path.join(publishAt, f));
  }
  const published = fs.readdirSync(publishAt).sort().map(f => ({ file: f, sha256: manifest.sha256(fs.readFileSync(path.join(publishAt, f))) }));
  fs.writeFileSync(path.join(publishAt, 'PUBLISHED.sha256'), published.map(p => p.sha256 + ' *' + p.file).join('\n') + '\n');
  console.error('published ' + published.length + ' files to ' + publishAt);
}

if (summary.overall !== 'PASS') process.exitCode = 1;
