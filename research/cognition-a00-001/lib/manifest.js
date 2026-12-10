/* A00 — execution identity (A00-10).
 *
 * A step is never "green" from its exit status alone: its gate record must say PASS, carry no
 * failures and hold at least one subcase. Sources are bound by three separate identities (raw
 * bytes, canonical text, pinned blob id) and re-checked after execution. The published inventory
 * excludes its own checksum file. A runtime claim needs the complete qualified identity.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');
const provenance = require('./provenance');
const { fail } = require('./registry');

const ROOT = path.join(__dirname, '..', '..', '..');

const SOURCES = [
  'sim.js',
  'closeup.js',
  'persons.js',
  'loop.js',
  'research/cognition-001/lib/brain-b1.js',
  'research/cognition-001/lib/dims.js',
  'research/cognition-001/lib/validate.js',
  'research/cognition-a00-001/lib/registry.js',
  'research/cognition-a00-001/lib/layout.js',
  'research/cognition-a00-001/lib/evaluator.js',
  'research/cognition-a00-001/lib/observation.js',
  'research/cognition-a00-001/lib/persistence.js',
  'research/cognition-a00-001/lib/locus-rng.js',
  'research/cognition-a00-001/lib/oracle.js',
  'research/cognition-a00-001/lib/battery.js',
  'research/cognition-a00-001/lib/plants.js',
  'research/cognition-a00-001/lib/provenance.js',
  'research/cognition-a00-001/lib/manifest.js',
  'research/cognition-a00-001/lib/verify.js',
  'research/cognition-a00-001/tests/lib.js',
  'research/cognition-a00-001/tests/plant-source.js',
  'research/cognition-a00-001/tests/verify-evidence.js',
  'research/cognition-a00-001/tests/fixtures/false-green-child.js',
  'research/cognition-a00-001/tests/run-a00.js',
  'research/cognition-a00-001/tests/t_a00_01_legacy.js',
  'research/cognition-a00-001/tests/t_a00_02_information.js',
  'research/cognition-a00-001/tests/t_a00_03_layout.js',
  'research/cognition-a00-001/tests/t_a00_04_replay.js',
  'research/cognition-a00-001/tests/t_a00_05_reuse.js',
  'research/cognition-a00-001/tests/t_a00_06_controls.js',
  'research/cognition-a00-001/tests/t_a00_07_rng.js',
  'research/cognition-a00-001/tests/t_a00_08_persistence.js',
  'research/cognition-a00-001/tests/t_a00_09_injury.js',
  'research/cognition-a00-001/tests/t_a00_10_evidence.js',
  'research/cognition-a00-001/fixtures/rng-test-vectors.json',
  'research/cognition-a00-001/fixtures/battery-hashes.json'
];

function sha256(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

function sha256File(p) {
  if (!fs.existsSync(p)) fail('COG-A00-PIN', 'missing source: ' + p);
  return sha256(fs.readFileSync(p));
}

function rel(root, p) {
  return path.relative(root, p).split(path.sep).join('/');
}

/** One record per executed source, bound to the declared commit and to its own bytes. */
function sourceRecords(root) {
  const base = root || ROOT;
  return SOURCES.map(p => provenance.sourceIdentity(base, p));
}

function objectId(root, p) {
  return provenance.worktreeObjectId(root || ROOT, p);
}

function gitInfo(root) {
  const base = root || ROOT;
  const head = provenance.pinnedObjectId(base, '.') ;
  return gitInfoAt(base, head);
}

function runGit(base, args) {
  const { execFileSync } = require('child_process');
  try {
    return execFileSync('git', args, { cwd: base, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch (e) {
    return null;
  }
}

function gitInfoAt(base, head) {
  const commit = head || runGit(base, ['rev-parse', 'HEAD']);
  const branch = runGit(base, ['rev-parse', '--abbrev-ref', 'HEAD']);
  const status = runGit(base, ['status', '--porcelain']) || '';
  const dirty = status.length > 0;
  return {
    commit,
    branch,
    dirtySha256: sha256(Buffer.from(status, 'utf8')),
    runKind: dirty ? 'prepublication' : 'commit',
    dirtyLines: status ? status.split('\n').length : 0
  };
}

/**
 * Resolve the glibc identity explicitly. `process.versions.glibc` is not populated on every build,
 * so the probe falls back to the diagnostic report and then to the system libc tools, and names the
 * source it used. A qualification claim must not rest on an assumed field.
 */
function resolveGlibc(probe) {
  const p = probe || process;
  if (p.versions && p.versions.glibc) return { value: p.versions.glibc, source: 'process.versions.glibc' };
  try {
    const report = p.report && typeof p.report.getReport === 'function' ? p.report.getReport() : null;
    const v = report && report.header && report.header.glibcVersionRuntime;
    if (v) return { value: String(v), source: 'process.report.header.glibcVersionRuntime' };
  } catch (e) {
    /* the diagnostic report is optional */
  }
  if ((p.platform || process.platform) === 'linux') {
    const { execFileSync } = require('child_process');
    for (const argv of [['getconf', ['GNU_LIBC_VERSION']], ['ldd', ['--version']]]) {
      try {
        const out = execFileSync(argv[0], argv[1], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
        const m = /(\d+\.\d+)/.exec(out);
        if (m) return { value: m[1], source: argv[0] + ' ' + argv[1].join(' ') };
      } catch (e) {
        /* try the next probe */
      }
    }
  }
  return { value: null, source: 'absent (process.versions.glibc, process.report, getconf, ldd)' };
}

/** The runtime that actually ran, including the parts a qualification claim depends on. */
function runtimeIdentity() {
  let acorn = null;
  try {
    acorn = require('acorn/package.json').version;
  } catch (e) {
    acorn = null;
  }
  const glibc = resolveGlibc();
  return {
    platform: process.platform,
    arch: process.arch,
    node: process.version,
    machine: typeof os.machine === 'function' ? os.machine() : null,
    release: os.release(),
    glibc: glibc.value,
    glibcSource: glibc.source,
    acorn,
    versions: process.versions
  };
}

const QUALIFIED = Object.freeze({ platform: 'linux', arch: 'x64', node: 'v24.23.0', acorn: '8.19.0' });

/** The qualification predicate returns reasons instead of throwing, so it is usable on any host. */
function runtimeQualification(actual) {
  const a = actual || runtimeIdentity();
  const reasons = [];
  if (a.platform !== QUALIFIED.platform) reasons.push('platform ' + a.platform + ' is not ' + QUALIFIED.platform);
  if (a.arch !== QUALIFIED.arch) reasons.push('arch ' + a.arch + ' is not ' + QUALIFIED.arch);
  if (a.node !== QUALIFIED.node) reasons.push('node ' + a.node + ' is not ' + QUALIFIED.node);
  if (!a.glibc) reasons.push('glibc identity is absent (source: ' + String(a.glibcSource || 'not declared') + ')');
  if (a.acorn !== QUALIFIED.acorn) reasons.push('acorn ' + String(a.acorn) + ' is not ' + QUALIFIED.acorn);
  return { qualified: reasons.length === 0, reasons, identity: a };
}

/** A claim must match the complete established identity, not just the platform name. */
function qualifiedIdentity(actual) {
  const v = runtimeQualification(actual);
  if (!v.qualified) fail('COG-A00-RUNTIME', v.reasons.join('; '));
  return { qualified: true, identity: v.identity };
}

/** Kept for the pre-correction callers: a claim must match the runtime that actually ran. */
function claimRuntime(claimed, actual) {
  const a = actual || runtimeIdentity();
  if (claimed === 'windows-cross-check') {
    if (a.platform !== 'win32') fail('COG-A00-RUNTIME', 'claimed ' + claimed + ' on ' + a.platform);
    return true;
  }
  if (claimed === 'linux-x64') {
    qualifiedIdentity(a);
    return true;
  }
  fail('COG-A00-RUNTIME', 'unknown runtime claim ' + String(claimed));
}

/** A gate record is green only if it says so and holds no failure and at least one subcase. */
function checkGate(gate) {
  if (!gate || typeof gate !== 'object') fail('COG-A00-EXIT', 'no gate record');
  if (gate.status !== 'PASS') fail('COG-A00-EXIT', 'gate ' + String(gate.gate) + ' status ' + String(gate.status));
  if (!Array.isArray(gate.failures) || gate.failures.length !== 0) fail('COG-A00-EXIT', 'gate ' + String(gate.gate) + ' carries ' + String(gate.failures && gate.failures.length) + ' failures');
  if (!Number.isInteger(gate.subcases) || gate.subcases < 1) fail('COG-A00-EXIT', 'gate ' + String(gate.gate) + ' has no subcases');
  if (Array.isArray(gate.groups)) {
    for (const g of gate.groups) {
      if (g.status !== 'PASS') fail('COG-A00-EXIT', 'gate ' + String(gate.gate) + ' group ' + g.name + ' is ' + g.status);
      if (Array.isArray(g.failures) && g.failures.length) fail('COG-A00-EXIT', 'gate ' + String(gate.gate) + ' group ' + g.name + ' has failures');
    }
  }
  return true;
}

/** A step is accepted only if the process succeeded and every assertion in it passed. */
function checkStep(step) {
  if (!step || typeof step !== 'object') fail('COG-A00-EXIT', 'no step record');
  if (step.exitCode !== 0 || step.signal) fail('COG-A00-EXIT', 'step ' + step.id + ' exit ' + step.exitCode + ' signal ' + step.signal);
  if (Array.isArray(step.mismatches) && step.mismatches.length) fail('COG-A00-EXIT', 'step ' + step.id + ' logged ' + step.mismatches.length + ' mismatches but exited 0');
  if (Array.isArray(step.assertions) && step.assertions.some(a => a.pass !== true)) fail('COG-A00-EXIT', 'step ' + step.id + ' has a false assertion');
  if (step.gate) checkGate(step.gate);
  return true;
}

/** The same acceptance the runner uses, returning reasons instead of throwing. */
function assessSteps(steps) {
  const reasons = [];
  if (!Array.isArray(steps) || steps.length === 0) return { accepted: false, reasons: ['no steps'] };
  for (const s of steps) {
    try {
      checkStep(s);
    } catch (e) {
      reasons.push((s && s.id ? s.id + ': ' : '') + e.message);
    }
  }
  return { accepted: reasons.length === 0, reasons };
}

function assertAssertions(list) {
  if (!Array.isArray(list)) fail('COG-A00-EXIT', 'no assertion ledger');
  for (const a of list) if (a.pass !== true) fail('COG-A00-EXIT', 'assertion failed: ' + a.id);
  return true;
}

function evidenceHashes(dir) {
  const out = {};
  if (!fs.existsSync(dir)) return out;
  const walk = d => {
    for (const entry of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, entry.name);
      if (entry.isDirectory()) walk(p);
      else out[rel(dir, p)] = sha256(fs.readFileSync(p));
    }
  };
  walk(dir);
  return out;
}

/** Inventory of a publication directory, excluding the checksum file that describes it. */
function inventory(dir, excludeName) {
  const skip = excludeName || 'PUBLISHED.sha256';
  const out = {};
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) fail('COG-A00-EXIT', 'a flat publication directory was expected, found ' + entry.name);
    if (entry.name === skip) continue;
    out[entry.name] = sha256(fs.readFileSync(path.join(dir, entry.name)));
  }
  return out;
}

module.exports = { ROOT, SOURCES, QUALIFIED, sha256, sha256File, sourceRecords, objectId, gitInfo, resolveGlibc, runtimeIdentity, runtimeQualification, qualifiedIdentity, claimRuntime, checkGate, checkStep, assessSteps, assertAssertions, evidenceHashes, inventory };
