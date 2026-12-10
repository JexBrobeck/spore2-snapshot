/* R2a — stage runner.
 *
 * Each gate runs as its own subprocess from a disposable execution copy that holds the committed
 * bytes and no .git. The commit and the pinned object ids come from the verified clean checkout;
 * the copied bytes are hashed before and after execution, and the copy is removed after a green run.
 *
 *   node research/cognition-r2a-001/tests/run-r2a.js
 *   node research/cognition-r2a-001/tests/run-r2a.js --publish DIR
 */
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const { spawnSync, execFileSync } = require('child_process');
const manifest = require('../lib/manifest-r2a');
const { verifyDirectory } = require('../lib/verify');

const TESTS = [
  't_r2a_01_task.js',
  't_r2a_02_controls.js',
  't_r2a_03_leakage.js',
  't_r2a_04_evidence.js'
];

const args = process.argv.slice(2);
const valueOf = name => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : null;
};
const publishAt = valueOf('--publish');
const root = manifest.ROOT;

function sha256(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

function failExit(message) {
  console.error(message);
  process.exitCode = 1;
}

function treeHashes(dir, files) {
  const out = {};
  for (const rel of files) out[rel] = sha256(fs.readFileSync(path.join(dir, rel)));
  return out;
}

function sameTree(a, b) {
  const names = Object.keys(a);
  if (names.length !== Object.keys(b).length) return false;
  for (const rel of names) if (a[rel] !== b[rel]) return false;
  return true;
}

/** Export the committed bytes of the clean commit without .git, with pinned object ids. */
function exportCleanCommit(repoRoot) {
  const files = manifest.SOURCES;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r2a-exec-'));
  const pinned = {};
  const hashes = {};
  for (const rel of files) {
    const buf = execFileSync('git', ['show', 'HEAD:' + rel], { cwd: repoRoot, maxBuffer: 64 * 1024 * 1024 });
    const dst = path.join(dir, rel);
    fs.mkdirSync(path.dirname(dst), { recursive: true });
    fs.writeFileSync(dst, buf);
    hashes[rel] = sha256(buf);
    pinned[rel] = execFileSync('git', ['rev-parse', 'HEAD:' + rel], { cwd: repoRoot, encoding: 'utf8' }).trim();
  }
  return { dir, files, hashes, pinned, gitPresent: fs.existsSync(path.join(dir, '.git')) };
}

function recordStep({ id, script, outDir, expectedGate, extraEnv }) {
  const r = spawnSync(process.execPath, [script], {
    cwd: root,
    env: { ...process.env, R2A_OUT: outDir, ...(extraEnv || {}) },
    encoding: 'buffer'
  });
  const stdoutName = id + '.stdout.log';
  const stderrName = id + '.stderr.log';
  const stdout = path.join(outDir, stdoutName);
  const stderr = path.join(outDir, stderrName);
  fs.writeFileSync(stdout, r.stdout || Buffer.alloc(0));
  fs.writeFileSync(stderr, r.stderr || Buffer.alloc(0));

  const num = id.split('_')[0];
  const gateName = 'r2a-' + num + '.json';
  const gatePath = path.join(outDir, gateName);
  let gate = null;
  if (fs.existsSync(gatePath)) {
    try {
      gate = JSON.parse(fs.readFileSync(gatePath, 'utf8'));
    } catch (e) {
      gate = { gate: 'R2A-' + num, status: 'UNREADABLE', subcases: 0, failures: [{ label: 'parse', code: 'COG-R2A-EXIT', message: e.message }], groups: [] };
    }
  }

  const identityOk = !!gate && gate.gate === expectedGate;
  const inventoryOk = !!gate && Array.isArray(gate.groups) && gate.groups.length > 0
    && gate.groups.every(g => g && Number.isInteger(g.subcases) && g.subcases > 0 && Array.isArray(g.failures));
  const assertionInventory = gate && Array.isArray(gate.groups) ? gate.groups.map(g => gate.gate + '/' + g.name) : [];

  return {
    id,
    argv: [process.execPath, path.join('research', 'cognition-r2a-001', 'tests', path.basename(script))],
    exitCode: r.status,
    signal: r.signal || null,
    stdout: stdoutName,
    stderr: stderrName,
    stdoutSha256: sha256(fs.readFileSync(stdout)),
    stderrSha256: sha256(fs.readFileSync(stderr)),
    expectedGate,
    gate,
    assertionInventory,
    assertions: gate
      ? [
        { id: gate.gate + '/record', pass: gate.status === 'PASS' && Array.isArray(gate.failures) && gate.failures.length === 0 && gate.subcases > 0 },
        { id: gate.gate + '/identity', pass: identityOk },
        { id: gate.gate + '/inventory', pass: inventoryOk }
      ]
      : [{ id: 'gate/missing', pass: false }],
    mismatches: gate && Array.isArray(gate.failures) ? gate.failures : []
  };
}

if (publishAt && args.length !== 2) {
  failExit('unrecognised arguments: ' + args.join(' '));
} else if (process.env.R2A_EXECUTION_COPY === '1') {
  failExit('refusing nested disposable execution: the suite is already running in an execution copy');
} else {
  const git = manifest.gitInfo(root);
  if (git.runKind !== 'commit') {
    failExit('refusing to execute from a tree that is not a clean commit (runKind ' + git.runKind + ', ' + git.dirtyLines + ' dirty lines)');
  } else {
    const runRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'r2a-run-'));
    const outDir = path.join(runRoot, 'results');
    fs.mkdirSync(outDir, { recursive: true });

    const runtime = manifest.runtimeIdentity();
    const qualification = manifest.runtimeQualification(runtime);

    const exec = exportCleanCommit(root);
    const commitments = { ...exec.hashes };
    if (exec.gitPresent) failExit('the execution copy holds a repository');

    const steps = [];
    for (const t of TESTS) {
      const id = t.replace(/^t_r2a_/, '').replace(/\.js$/, '');
      const expectedGate = 'R2A-' + id.split('_')[0];
      steps.push(recordStep({
        id,
        script: path.join(exec.dir, 'research', 'cognition-r2a-001', 'tests', t),
        outDir,
        expectedGate,
        extraEnv: { R2A_EXECUTION_COPY: '1', R2A_EXEC_ROOT: exec.dir, R2A_SOURCE_ROOT: root }
      }));
    }

    const execAfter = treeHashes(exec.dir, exec.files);
    const execUnchanged = sameTree(commitments, execAfter);
    const copyReceipt = sha256(Buffer.from(exec.files.map(rel => rel + '\u0000' + commitments[rel]).join('\n'), 'utf8'));

    const verdict = manifest.assessSteps(steps);
    const gates = steps.map(s => s.gate).filter(Boolean);
    const summary = {
      protocol: 'R2a-1',
      runKind: git.runKind,
      commit: git.commit,
      branch: git.branch,
      basePin: manifest.BASE_PIN,
      execution: {
        mode: 'disposable-copy',
        gitPresent: false,
        bytesFrom: 'git show ' + git.commit + ':<path>',
        files: exec.files.length,
        verifiedBefore: true,
        verifiedAfter: execUnchanged,
        receiptSha256: copyReceipt,
        pinnedObjectIds: exec.pinned,
        removedAfterRun: true
      },
      runtime,
      runtimeQualified: qualification.qualified,
      runtimeQualification: qualification,
      a00Dependencies: manifest.a00Records(root),
      sources: manifest.sourceRecords(root),
      gates: gates.length,
      subcases: gates.reduce((a, g) => a + (g.subcases || 0), 0),
      metrics: gates.reduce((a, g) => ({ ...a, ...(g.metrics || {}) }), {}),
      steps: steps.map(s => ({
        id: s.id,
        exitCode: s.exitCode,
        signal: s.signal,
        stdout: s.stdout,
        stderr: s.stderr,
        stdoutSha256: s.stdoutSha256,
        stderrSha256: s.stderrSha256,
        expectedGate: s.expectedGate,
        assertionInventory: s.assertionInventory,
        gate: s.gate ? { gate: s.gate.gate, status: s.gate.status, subcases: s.gate.subcases, failures: s.gate.failures.length } : null
      })),
      acceptance: verdict,
      overall: verdict.accepted && execUnchanged && gates.length === TESTS.length && exec.files.length === manifest.SOURCES.length ? 'PASS' : 'FAIL'
    };

    fs.writeFileSync(path.join(outDir, 'manifest.json'), JSON.stringify(summary, null, 2) + '\n');

    if (publishAt) {
      const target = path.resolve(root, publishAt);
      if (fs.existsSync(target) && fs.readdirSync(target).length > 0) {
        failExit('refusing to publish into a non-empty directory: ' + target);
      } else {
        fs.mkdirSync(target, { recursive: true });
        for (const f of fs.readdirSync(outDir)) fs.copyFileSync(path.join(outDir, f), path.join(target, f));
        const files = manifest.inventory(target, 'PUBLISHED.sha256');
        const lines = Object.keys(files).sort().map(n => files[n] + '  ' + n).join('\n') + '\n';
        fs.writeFileSync(path.join(target, 'PUBLISHED.sha256'), lines);
        const report = verifyDirectory(target);
        if (!report.ok) {
          failExit('published inventory does not verify: ' + report.reasons.join('; '));
        } else {
          console.log('published ' + Object.keys(files).length + ' files to ' + target + ' (verified on the read side; checksum file excluded from its own inventory)');
        }
      }
    }

    const keep = process.env.R2A_KEEP_EXEC === '1' || summary.overall !== 'PASS';
    if (!keep) {
      fs.rmSync(exec.dir, { recursive: true, force: true });
      fs.rmSync(runRoot, { recursive: true, force: true });
    } else {
      console.error('run kept at ' + runRoot + '; execution copy at ' + exec.dir);
    }

    console.log(JSON.stringify({
      overall: summary.overall,
      runKind: summary.runKind,
      commit: summary.commit,
      branch: summary.branch,
      basePin: summary.basePin,
      execution: summary.execution.mode,
      files: summary.execution.files,
      copyVerifiedBefore: true,
      copyVerifiedAfter: execUnchanged,
      gates: summary.gates,
      subcases: summary.subcases,
      acceptance: summary.acceptance,
      runtimeQualified: summary.runtimeQualified,
      runtimeReasons: qualification.reasons
    }, null, 2));

    if (summary.overall !== 'PASS') process.exitCode = 1;
  }
}
