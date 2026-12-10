/* R2a — execution identity.
 *
 * A step is not green from its exit status: its gate record must say PASS, carry no failures and
 * hold at least one subcase. Sources are bound to the declared commit and re-read after execution.
 * The accepted A00 implementation is a dependency, pinned here by hash and never edited.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');
const { execFileSync } = require('child_process');
const provenance = require('../../cognition-a00-001/lib/provenance');

const ROOT = path.join(__dirname, '..', '..', '..');

/* The accepted A00 implementation this instrument depends on. Frozen. */
const BASE_PIN = 'de7ba31eb2b5a4642b3dbd4a1467e3eaf33949f8';
const A00_FILES = [
  'research/cognition-a00-001/lib/registry.js',
  'research/cognition-a00-001/lib/layout.js',
  'research/cognition-a00-001/lib/evaluator.js',
  'research/cognition-a00-001/lib/observation.js',
  'research/cognition-a00-001/lib/provenance.js',
  'research/cognition-a00-001/tests/plant-source.js'
];

const OWN_FILES = [
  'research/cognition-r2a-001/lib/spec.js',
  'research/cognition-r2a-001/lib/env.js',
  'research/cognition-r2a-001/lib/deliver.js',
  'research/cognition-r2a-001/lib/controllers.js',
  'research/cognition-r2a-001/lib/score.js',
  'research/cognition-r2a-001/lib/leakage.js',
  'research/cognition-r2a-001/lib/plants.js',
  'research/cognition-r2a-001/lib/manifest-r2a.js',
  'research/cognition-r2a-001/lib/verify.js',
  'research/cognition-r2a-001/tests/harness.js',
  'research/cognition-r2a-001/tests/t_r2a_01_task.js',
  'research/cognition-r2a-001/tests/t_r2a_02_controls.js',
  'research/cognition-r2a-001/tests/t_r2a_03_leakage.js',
  'research/cognition-r2a-001/tests/t_r2a_04_evidence.js',
  'research/cognition-r2a-001/tests/run-r2a.js',
  'research/cognition-r2a-001/tests/verify-evidence.js',
  'research/cognition-r2a-001/fixtures/r2a-fixtures.json',
  'research/cognition-r2a-001/fixtures/r2a-dependencies.json'
];

const SOURCES = [...OWN_FILES, ...A00_FILES];
const ALLOWED_PREFIXES = [
  'research/cognition-r2a-001/',
  'AI-COLLABORATION/evidence/cognition-r2a-001/',
  'AI-COLLABORATION/evidence/cognition-r2a-closure-001/'
];

function sha256(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

function sha256File(p) {
  if (!fs.existsSync(p)) throw new Error('COG-R2A-PIN: missing source ' + p);
  return sha256(fs.readFileSync(p));
}

function exec(root, args) {
  try {
    return execFileSync('git', args, { cwd: root || ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch (e) {
    return null;
  }
}

function gitInfo(root) {
  const base = root || ROOT;
  const commit = exec(base, ['rev-parse', 'HEAD']);
  const branch = exec(base, ['rev-parse', '--abbrev-ref', 'HEAD']);
  const status = exec(base, ['status', '--porcelain']) || '';
  return {
    commit,
    branch,
    dirty: status.length > 0,
    dirtyLines: status ? status.split('\n').length : 0,
    dirtySha256: sha256(Buffer.from(status, 'utf8')),
    runKind: status.length > 0 ? 'prepublication' : 'commit'
  };
}

function runtimeIdentity() {
  return {
    node: process.version,
    platform: process.platform,
    arch: process.arch,
    v8: process.versions.v8,
    openssl: process.versions.openssl || null,
    glibc: (process.report && process.report.getReport && process.report.getReport().header.glibcVersionRuntime) || null
  };
}

/** The A00 qualified runtime is Linux x64 on Node 24.23.0. A Windows cross-check is not it. */
function runtimeQualification(rt) {
  const reasons = [];
  const r = rt || runtimeIdentity();
  if (r.platform !== 'linux') reasons.push('platform is ' + r.platform + ', not linux');
  if (r.arch !== 'x64') reasons.push('arch is ' + r.arch + ', not x64');
  if (r.node !== 'v24.23.0') reasons.push('node is ' + r.node + ', not v24.23.0');
  if (!r.glibc) reasons.push('glibc identity is not available');
  return { qualified: reasons.length === 0, reasons };
}

function sourceRecords(root) {
  const base = root || ROOT;
  return SOURCES.map(rel => provenance.sourceIdentity(base, rel));
}

function a00Records(root) {
  const base = root || ROOT;
  return A00_FILES.map(rel => provenance.sourceIdentity(base, rel));
}

/** Every step must agree with its own gate record and with the declared identity. */
function assessSteps(steps) {
  const reasons = [];
  if (!Array.isArray(steps) || steps.length === 0) return { accepted: false, reasons: ['no steps ran'] };
  for (const s of steps) {
    if (s.exitCode !== 0) reasons.push(s.id + ': exit ' + s.exitCode);
    if (s.signal) reasons.push(s.id + ': signal ' + s.signal);
    const g = s.gate;
    if (!g) { reasons.push(s.id + ': no gate record'); continue; }
    if (g.gate !== s.expectedGate) reasons.push(s.id + ': gate identity ' + g.gate + ' is not ' + s.expectedGate);
    if (g.status !== 'PASS') reasons.push(s.id + ': status ' + g.status);
    if (!Array.isArray(g.failures) || g.failures.length > 0) reasons.push(s.id + ': failures recorded');
    if (!Number.isInteger(g.subcases) || g.subcases < 1) reasons.push(s.id + ': no subcases');
    if (!Array.isArray(s.assertionInventory) || s.assertionInventory.length === 0) reasons.push(s.id + ': no assertion inventory');
  }
  return { accepted: reasons.length === 0, reasons };
}

function inventory(dir, exclude) {
  const out = {};
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (!entry.isFile()) continue;
    if (entry.name === exclude) continue;
    out[entry.name] = sha256(fs.readFileSync(path.join(dir, entry.name)));
  }
  return out;
}

module.exports = {
  ROOT,
  BASE_PIN,
  A00_FILES,
  OWN_FILES,
  SOURCES,
  ALLOWED_PREFIXES,
  sha256,
  sha256File,
  exec,
  gitInfo,
  runtimeIdentity,
  runtimeQualification,
  sourceRecords,
  a00Records,
  assessSteps,
  inventory,
  tmpRoot: () => fs.mkdtempSync(path.join(os.tmpdir(), 'r2a-run-'))
};
