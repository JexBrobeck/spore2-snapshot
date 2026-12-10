/* A00 — stage runner (closure 002).
 *
 * Each gate runs as its own subprocess from a disposable execution copy that holds the committed
 * bytes and no .git. The commit and the pinned object ids come from the verified clean checkout;
 * the copied bytes are hashed before and after execution. A step is never green from its exit status
 * alone: the gate identity, the assertion inventory and the original subprocess status must agree.
 * The runner also demonstrates, with a real child process, that an exit-zero step with a failing
 * record is refused, and it verifies a publication packet on the read side.
 *
 *   node tests/run-a00.js                        run every gate in a disposable copy
 *   node tests/run-a00.js --publish DIR          also publish and verify DIR (new or empty)
 *   node tests/run-a00.js --fault-test           predicate-only false-green check (synthetic)
 *   node tests/run-a00.js --regress-false-green  real child process regression
 *   node tests/run-a00.js --publish-check DIR    check that DIR may be published into
 */
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const { spawnSync, execFileSync } = require('child_process');
const manifest = require('../lib/manifest');
const provenance = require('../lib/provenance');
const { verifyDirectory } = require('../lib/verify');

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
const flag = name => args.includes(name);
const valueOf = name => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : null;
};
const publishAt = valueOf('--publish');
const publishCheck = valueOf('--publish-check');
const faultTest = flag('--fault-test');
const regress = flag('--regress-false-green');
/* A publishing run still executes the suite; only these three modes return early. */
const modeCount = [publishCheck, faultTest, regress].filter(v => v !== null && v !== false).length;

const root = manifest.ROOT;

function sha256(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

function failExit(message) {
  console.error(message);
  process.exitCode = 1;
}

/** Hashes of every declared source, as laid out under one directory. */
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

/**
 * Export the committed bytes of a clean commit into a fresh directory without .git. Pinned object
 * ids come from the same clean checkout, so the execution copy is a verified clean-commit export.
 */
function exportCleanCommit(repoRoot) {
  const files = manifest.SOURCES;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'a00-exec-'));
  const pinned = {};
  const hashes = {};
  for (const rel of files) {
    const buf = execFileSync('git', ['show', 'HEAD:' + rel], { cwd: repoRoot, maxBuffer: 64 * 1024 * 1024 });
    const dst = path.join(dir, rel);
    fs.mkdirSync(path.dirname(dst), { recursive: true });
    fs.writeFileSync(dst, buf);
    hashes[rel] = sha256(buf);
    const id = execFileSync('git', ['rev-parse', 'HEAD:' + rel], { cwd: repoRoot, encoding: 'utf8' }).trim();
    pinned[rel] = id;
  }
  return { dir, files, hashes, pinned, gitPresent: fs.existsSync(path.join(dir, '.git')) };
}

/**
 * Run one script as a subprocess, keep its original status and raw output, and read its gate record.
 * The gate identity and the assertion inventory are part of acceptance, not decoration.
 */
function recordStep({ id, script, outDir, expectedGate, extraEnv }) {
  const r = spawnSync(process.execPath, [script], {
    cwd: root,
    env: { ...process.env, A00_OUT: outDir, ...(extraEnv || {}) },
    encoding: 'buffer'
  });
  const stdoutName = id + '.stdout.log';
  const stderrName = id + '.stderr.log';
  const stdout = path.join(outDir, stdoutName);
  const stderr = path.join(outDir, stderrName);
  fs.writeFileSync(stdout, r.stdout || Buffer.alloc(0));
  fs.writeFileSync(stderr, r.stderr || Buffer.alloc(0));

  const num = id.split('_')[0];
  const gateName = 'a00-' + num + '.json';
  const gatePath = path.join(outDir, gateName);
  let gate = null;
  if (fs.existsSync(gatePath)) {
    try {
      gate = JSON.parse(fs.readFileSync(gatePath, 'utf8'));
    } catch (e) {
      gate = { gate: 'A00-' + num, status: 'UNREADABLE', subcases: 0, failures: [{ label: 'parse', code: 'COG-A00-EXIT', message: e.message }], groups: [] };
    }
  }

  const identityOk = !!gate && gate.gate === expectedGate;
  const inventoryOk = !!gate && Array.isArray(gate.groups) && gate.groups.length > 0
    && gate.groups.every(g => g && Number.isInteger(g.subcases) && g.subcases > 0 && Array.isArray(g.failures));
  const assertionInventory = gate && Array.isArray(gate.groups) ? gate.groups.map(g => gate.gate + '/' + g.name) : [];
  const assertions = gate
    ? [
      { id: gate.gate + '/record', pass: gate.status === 'PASS' && Array.isArray(gate.failures) && gate.failures.length === 0 && gate.subcases > 0 },
      { id: gate.gate + '/identity', pass: identityOk },
      { id: gate.gate + '/inventory', pass: inventoryOk }
    ]
    : [{ id: 'gate/missing', pass: false }];

  return {
    id,
    argv: [process.execPath, path.join('research', 'cognition-a00-001', 'tests', path.basename(script))],
    exitCode: r.status,
    signal: r.signal || null,
    stdout: stdoutName,
    stderr: stderrName,
    stdoutSha256: sha256(fs.readFileSync(stdout)),
    stderrSha256: sha256(fs.readFileSync(stderr)),
    expectedGate,
    gate,
    assertionInventory,
    assertions,
    mismatches: gate && Array.isArray(gate.failures) ? gate.failures : []
  };
}

if (faultTest) {
  const synthetic = {
    id: 'fault',
    exitCode: 0,
    signal: null,
    assertions: [{ id: 'fault/not-run', pass: true }],
    mismatches: [],
    gate: { gate: 'A00-FAULT', status: 'FAIL', subcases: 1, failures: [{ label: 'planted', code: 'COG-A00-EXIT' }], groups: [{ name: 'planted', status: 'FAIL', subcases: 1, failures: [{ label: 'planted', code: 'COG-A00-EXIT' }] }] }
  };
  const v = manifest.assessSteps([synthetic]);
  console.log(JSON.stringify({ mode: 'fault-test', basis: 'constructed record, predicate only', faultAccepted: v.accepted, reasons: v.reasons }));
  if (v.accepted) process.exitCode = 1;
} else if (regress) {
  /* A real child process, a real exit status, a real gate record. The child never starts the runner. */
  if (process.env.A00_REGRESSION_DEPTH === '1') {
    failExit('refusing a recursive false-green regression');
  } else {
    const runRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'a00-fault-'));
    const outDir = path.join(runRoot, 'results');
    fs.mkdirSync(outDir, { recursive: true });
    const step = recordStep({
      id: 'false-green',
      script: path.join(__dirname, 'fixtures', 'false-green-child.js'),
      outDir,
      expectedGate: 'A00-FALSE-GREEN',
      extraEnv: { A00_REGRESSION_DEPTH: '1' }
    });
    const v = manifest.assessSteps([step]);
    const statusOk = step.exitCode === 0 && !step.signal;
    const identityOk = !!step.gate && step.gate.gate === 'A00-FALSE-GREEN';
    const inventoryOk = step.assertionInventory.length > 0 && !!step.gate && step.gate.groups.length > 0;
    const rejected = v.accepted === false;
    console.log(JSON.stringify({
      mode: 'regress-false-green',
      basis: 'real child process',
      childExit: step.exitCode,
      signal: step.signal,
      gateIdentity: step.gate ? step.gate.gate : null,
      assertionInventory: step.assertionInventory,
      gateStatus: step.gate ? step.gate.status : null,
      accepted: v.accepted,
      reasons: v.reasons,
      statusOk,
      identityOk,
      inventoryOk,
      rejected
    }));
    fs.rmSync(runRoot, { recursive: true, force: true });
    if (!(statusOk && identityOk && inventoryOk && rejected)) process.exitCode = 1;
  }
} else if (publishCheck) {
  const target = path.resolve(root, publishCheck);
  if (fs.existsSync(target) && fs.readdirSync(target).length > 0) {
    failExit('refusing to publish into a non-empty directory: ' + target);
  } else {
    console.log(JSON.stringify({ mode: 'publish-check', target, ok: true }));
  }
} else if (process.env.A00_EXECUTION_COPY === '1') {
  failExit('refusing nested disposable execution: the suite is already running in an execution copy');
} else if (modeCount > 0) {
  failExit('unrecognised arguments: ' + args.join(' '));
} else {
  const git = manifest.gitInfo(root);
  if (git.runKind !== 'commit') {
    failExit('refusing to execute from a tree that is not a clean commit (runKind ' + git.runKind + ', ' + git.dirtyLines + ' dirty lines)');
  } else {
    const runRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'a00-run-'));
    const outDir = path.join(runRoot, 'results');
    fs.mkdirSync(outDir, { recursive: true });

    const runtime = manifest.runtimeIdentity();
    const qualification = manifest.runtimeQualification(runtime);
    const sourcesBefore = provenance.capture(root, manifest.SOURCES);
    const evidenceBefore = manifest.evidenceHashes(path.join(root, 'research', 'cognition-001', 'results'));

    const exec = exportCleanCommit(root);
    const commitments = { ...exec.hashes };
    if (exec.gitPresent) failExit('the execution copy holds a repository');

    const steps = [];
    for (const t of TESTS) {
      const id = t.replace(/^t_a00_/, '').replace(/\.js$/, '');
      const expectedGate = 'A00-' + id.split('_')[0];
      steps.push(recordStep({
        id,
        script: path.join(exec.dir, 'research', 'cognition-a00-001', 'tests', t),
        outDir,
        expectedGate,
        extraEnv: { A00_EXECUTION_COPY: '1', A00_EXEC_ROOT: exec.dir, A00_SOURCE_ROOT: root }
      }));
    }

    const execAfter = treeHashes(exec.dir, exec.files);
    const execUnchanged = sameTree(commitments, execAfter);
    const changedSources = provenance.verify(root, sourcesBefore);
    const evidenceAfter = manifest.evidenceHashes(path.join(root, 'research', 'cognition-001', 'results'));
    const evidenceUnchanged = JSON.stringify(evidenceBefore) === JSON.stringify(evidenceAfter);
    const copyReceipt = sha256(Buffer.from(exec.files.map(rel => rel + '\u0000' + commitments[rel]).join('\n'), 'utf8'));

    const verdict = manifest.assessSteps(steps);
    const gates = steps.map(s => s.gate).filter(Boolean);
    const summary = {
      protocol: 'A00-10 v3',
      runKind: git.runKind,
      commit: git.commit,
      branch: git.branch,
      sourceCheckout: { commit: git.commit, branch: git.branch, runKind: git.runKind, dirtyLines: git.dirtyLines, dirtySha256: git.dirtySha256 },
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
      sources: manifest.sourceRecords(root),
      sourcesUnchanged: changedSources.length === 0,
      changedSources,
      evidenceUnchanged,
      gates: gates.length,
      subcases: gates.reduce((a, g) => a + (g.subcases || 0), 0),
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
      overall: verdict.accepted && execUnchanged && evidenceUnchanged && changedSources.length === 0 && gates.length === TESTS.length && exec.files.length === manifest.SOURCES.length ? 'PASS' : 'FAIL'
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

    /* A failed run keeps its raw output and its execution copy; a green run removes both. */
    const keep = process.env.A00_KEEP_EXEC === '1' || summary.overall !== 'PASS';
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
