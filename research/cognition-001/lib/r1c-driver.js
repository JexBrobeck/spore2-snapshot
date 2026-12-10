/* COGNITION-001 R1c — the execution driver.
 *
 * Why this file exists: `node script | tee log` reports tee's exit status, not node's. With `set -e`
 * in the old run.sh, a failing control could be logged as if it had passed. This driver runs each
 * step as a subprocess, keeps the exact exit code and signal, writes raw stdout and stderr as
 * separate files, and marks every later required step as not-run after a failure.
 *
 * Run only against a disposable copy: the driver refuses a root that contains .git, because a run
 * must never write committed evidence. Outputs written directly by research scripts under
 * research/cognition-001/results are accounted by comparing a snapshot before and after the run.
 *
 * Usage:
 *   node research/cognition-001/lib/r1c-driver.js --root <copy> --out <dir> --profile core
 *   node research/cognition-001/lib/r1c-driver.js --root <dir> --out <dir> --plan <file.json>
 *   profiles: core (default), historical, planted
 */
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { spawnSync } = require('child_process');

const REL = 'research/cognition-001';

const PLANS = {
  /* Current portable controls. Everything here must pass in an LF checkout and in a CRLF checkout. */
  core: [
    { id: 'tests-r1b', required: true, script: REL + '/lib/tests-r1b.js' },
    { id: 'provenance-r1c', required: true, script: REL + '/lib/provenance-r1c.js' },
    { id: 'tests-r1c', required: true, script: REL + '/lib/tests-r1c.js' },
    { id: 'compare', required: true, script: REL + '/lib/compare.js' }
  ],
  /* Historical controls. R1a asserts a CRLF raw fingerprint, so it belongs to the CRLF representation
     only; it is not part of the portable gate. The experiment is optional and runs existing seeds. */
  historical: [
    { id: 'tests-r1a', required: true, representation: 'CRLF', script: REL + '/lib/tests-r1a.js' }
  ],
  /* Separately declared historical reproduction. Never part of a gate and never run automatically:
     it is an optimization run with the existing diagnostic seeds (start 1000, train 1-8, held 101-108).
     It writes into the disposable copy only. */
  reproduction: [
    { id: 'experiment', required: false, script: REL + '/lib/experiment.js', env: { COG_OUT: 'experiment-results-r1c.json' } },
    { id: 'lesions', required: false, script: REL + '/lib/lesion-report.js' },
    { id: 'bench', required: false, script: REL + '/lib/bench.js' }
  ],
  /* Used by the driver's own controls: a planted failing step, then a required step that must not run. */
  planted: [
    { id: 'planted-fail', required: true, script: REL + '/lib/fixtures/exits-nonzero.js' },
    { id: 'marker', required: true, script: REL + '/lib/fixtures/marker-step.js' }
  ]
};

function sha256File(p) {
  return crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
}

/** Every file under dir, path -> size and hash. Used for the before and after accounting. */
function snapshot(dir) {
  const out = {};
  if (!fs.existsSync(dir)) return out;
  const walk = (d) => {
    for (const name of fs.readdirSync(d).sort()) {
      const p = path.join(d, name);
      const st = fs.statSync(p);
      if (st.isDirectory()) walk(p);
      else out[path.relative(dir, p).split(path.sep).join('/')] = { bytes: st.size, sha256: sha256File(p) };
    }
  };
  walk(dir);
  return out;
}

function argOf(argv, name) {
  const i = argv.indexOf('--' + name);
  return i >= 0 && i + 1 < argv.length ? argv[i + 1] : undefined;
}

function main(argv) {
  const root = path.resolve(argOf(argv, 'root') || process.cwd());
  const outDir = path.resolve(argOf(argv, 'out') || path.join(root, '..', 'cog-r1c-out'));
  const profile = argOf(argv, 'profile') || 'core';
  const label = argOf(argv, 'label') || profile;
  const planFile = argOf(argv, 'plan');

  if (!fs.existsSync(root) || !fs.statSync(root).isDirectory()) {
    console.error('DRIVER: root is not a directory: ' + root);
    return 2;
  }
  if (fs.existsSync(path.join(root, '.git'))) {
    console.error('DRIVER: refusing to run in a working tree (.git present): ' + root);
    console.error('DRIVER: use a disposable copy; a run must not write committed evidence');
    return 2;
  }
  if (outDir === root || outDir.startsWith(root + path.sep)) {
    console.error('DRIVER: the output directory must be outside the execution root');
    return 2;
  }
  let steps;
  if (planFile) {
    steps = JSON.parse(fs.readFileSync(planFile, 'utf8'));
    if (!Array.isArray(steps) || !steps.length) {
      console.error('DRIVER: the plan must be a non-empty array of steps');
      return 2;
    }
  } else {
    steps = PLANS[profile];
    if (!steps) {
      console.error('DRIVER: unknown profile ' + profile + ' (known: ' + Object.keys(PLANS).join(', ') + ')');
      return 2;
    }
  }

  fs.mkdirSync(outDir, { recursive: true });
  const evidenceDir = path.join(root, REL, 'results');
  const before = snapshot(evidenceDir);
  const started = new Date().toISOString();
  const records = [];
  let failedRequired = null;

  for (const step of steps) {
    const script = path.resolve(root, step.script);
    const env = Object.assign({}, process.env, step.env || {});
    const record = {
      id: step.id,
      required: !!step.required,
      representation: step.representation || null,
      script,
      env: step.env || null,
      exitCode: null,
      signal: null,
      status: 'not-run',
      durationMs: 0,
      stdout: null,
      stderr: null,
      log: null
    };
    if (failedRequired) {
      record.reason = 'not run: required step ' + failedRequired + ' failed first';
      records.push(record);
      continue;
    }
    const t0 = Date.now();
    const r = spawnSync(process.execPath, [script], { cwd: root, env, encoding: 'buffer' });
    record.durationMs = Date.now() - t0;
    record.exitCode = r.status === null ? null : r.status;
    record.signal = r.signal || null;
    record.stdout = path.join(outDir, step.id + '.stdout.log');
    record.stderr = path.join(outDir, step.id + '.stderr.log');
    fs.writeFileSync(record.stdout, r.stdout || Buffer.alloc(0));
    fs.writeFileSync(record.stderr, r.stderr || Buffer.alloc(0));
    record.stdoutBytes = (r.stdout || Buffer.alloc(0)).length;
    record.stderrBytes = (r.stderr || Buffer.alloc(0)).length;
    record.log = path.join(outDir, step.id + '.step.json');
    if (r.error) {
      record.status = 'failed';
      record.error = String(r.error.message || r.error);
    } else if (record.exitCode === 0 && !record.signal) {
      record.status = 'ok';
    } else {
      record.status = step.required ? 'failed' : 'optional-failed';
    }
    fs.writeFileSync(record.log, JSON.stringify(record, null, 2) + '\n');
    if (record.status === 'failed') failedRequired = step.id;
    console.log('STEP ' + step.id + ' exit=' + record.exitCode + ' signal=' + record.signal + ' status=' + record.status + ' ' + record.durationMs + 'ms');
    records.push(record);
  }

  const after = snapshot(evidenceDir);
  const generated = [];
  for (const [rel, meta] of Object.entries(after)) {
    if (!before[rel]) generated.push(Object.assign({ path: rel, change: 'created' }, meta));
    else if (before[rel].sha256 !== meta.sha256) generated.push(Object.assign({ path: rel, change: 'modified' }, meta));
  }
  const unchanged = Object.keys(after).filter(k => before[k] && before[k].sha256 === after[k].sha256).length;
  const overall = failedRequired ? 'FAIL' : 'PASS';
  const exitCode = failedRequired
    ? (() => {
        const rec = records.find(r => r.id === failedRequired);
        return rec && rec.exitCode !== null && rec.exitCode > 0 && rec.exitCode < 256 ? rec.exitCode : 1;
      })()
    : 0;

  const manifest = {
    driver: 'cognition-001-r1c',
    profile: planFile ? 'plan' : profile,
    label,
    root,
    node: process.version,
    execPath: process.execPath,
    started,
    finished: new Date().toISOString(),
    steps: records,
    evidence: {
      dir: path.relative(root, evidenceDir).split(path.sep).join('/'),
      before: Object.keys(before).length,
      after: Object.keys(after).length,
      beforeFiles: before,
      afterFiles: after,
      unchanged,
      generated
    },
    overall,
    failedStep: failedRequired,
    exitCode
  };
  const manifestPath = path.join(outDir, 'run-manifest.json');
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
  console.log('RUN ' + overviewLine(manifest));
  console.log('manifest ' + manifestPath);
  return exitCode;
}

function overviewLine(m) {
  const done = m.steps.filter(s => s.status === 'ok').length;
  const notRun = m.steps.filter(s => s.status === 'not-run').length;
  return m.overall + ' profile=' + m.profile + ' label=' + m.label + ' steps=' + m.steps.length +
    ' ok=' + done + ' not-run=' + notRun + (m.failedStep ? ' failed=' + m.failedStep : '') +
    ' generated=' + m.evidence.generated.length;
}

if (require.main === module) {
  process.exitCode = main(process.argv.slice(2));
}

module.exports = { main, PLANS, snapshot, overviewLine };
