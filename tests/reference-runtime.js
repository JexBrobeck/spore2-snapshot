/* tests/reference-runtime.js — the qualified-reference decision (GATE-RUNTIME-001).
 *
 * ENV-MISMATCH is decided from environment identity only, before any exact-world assertion runs. It is never
 * inferred from an unexpected world digest: a qualified runtime with a wrong hash is a genuine FAIL (exit 1).
 * Identity detection reads the runtime, resolves Acorn and records the executable checksum. The qualification
 * decision can be exercised with injected identities in tests/t_gate_runtime.js.
 */
'use strict';

const fs = require('fs'), { createHash } = require('crypto');
const REF = require('./REFERENCE-RUNTIME.json');
const EXIT = { pass: 0, fail: 1, incomplete: 2 };

/* GR-F1: the one acorn resolver. The gate and every check that parses with acorn go through this, so a
 * dependency the gate accepts is the same module the check gets. Order: the installed package, then
 * $ACORN_PATH (a package root or module file), then the historical /tmp/ac fallback. Documented in
 * REFERENCE-RUNTIME.json (dependency_resolution.acorn). */
const ACORN_CANDIDATES = ['acorn', process.env.ACORN_PATH, '/tmp/ac/node_modules/acorn'].filter(Boolean);

let resolvedAcorn;
function acornModule() {
  if (resolvedAcorn !== undefined) return resolvedAcorn;
  for (const p of ACORN_CANDIDATES) { try { const mod = require(p); if (typeof mod.parse === 'function') return resolvedAcorn = mod; } catch (e) { /* try the next candidate */ } }
  return resolvedAcorn = null;
}

function acornVersion() {
  const m = acornModule();
  return m ? (m.version || 'present') : null;
}

function acornIssue(version, expected = REF.required_versions.acorn) {
  if (!version) return 'required dependency acorn is not installed';
  return version === expected ? null : `acorn ${version} ≠ ${expected}`;
}

let binarySha256;
function binaryProvenance() {
  if (binarySha256 === undefined) {
    try { binarySha256 = createHash('sha256').update(fs.readFileSync(process.execPath)).digest('hex'); }
    catch { binarySha256 = null; }
  }
  return binarySha256;
}

/** Identity of this process, or of the injected identity when a test supplies one. */
function identity(over) {
  const o = over || {};
  return Object.assign({
    node: process.versions && process.versions.node,
    v8: process.versions && process.versions.v8,
    platform: process.platform,
    arch: process.arch,
    acorn: acornVersion(),
    execPath: process.execPath,
    nodeBinarySha256: binaryProvenance()
  }, o);
}

/**
 * Decide whether the environment qualifies. `opts.identity` replaces the detected identity (tests only).
 * `opts.manifest` replaces the reference (tests only).
 * Returns { ok, reasons, environment, executed:false, skipped:[...] } — no check has run at this point.
 */
function check(opts) {
  const o = opts || {}, ref = o.manifest || REF, id = identity(o.identity);
  const reasons = [], skipped = [];
  if (id.platform !== ref.platform) reasons.push(`platform ${id.platform} ≠ ${ref.platform}`);
  if (id.arch !== ref.arch) reasons.push(`arch ${id.arch} ≠ ${ref.arch}`);
  if (id.node !== ref.node) reasons.push(`node ${id.node} ≠ ${ref.node}`);
  if (id.v8 !== ref.v8) reasons.push(`v8 ${id.v8} ≠ ${ref.v8}`);
  if ((ref.required || []).includes('acorn')) {
    const issue = acornIssue(id.acorn, ref.required_versions.acorn);
    if (issue) reasons.push(issue);
  }
  if (reasons.length) skipped.push('exact-world assertion');
  return { ok: reasons.length === 0, reasons, environment: id, executed: false, skipped };
}

/** A JSON-safe, separated record for console and results files. */
function record(gate, counts) {
  const c = counts || {}, skipped = c.skipped || 0;
  return {
    environment: gate.environment,
    qualified: !!gate.ok,
    envMismatch: gate.ok ? null : gate.reasons.join('; '),
    executed: { passed: c.passed || 0, failed: c.failed || 0 },
    skipped
  };
}

/** 0 complete pass · 1 genuine assertion failure · 2 incomplete (ENV-MISMATCH or zero checks). */
function exitCode(gate, failed) {
  if (gate && !gate.ok) return failed ? EXIT.fail : EXIT.incomplete;
  return failed ? EXIT.fail : EXIT.pass;
}
function parseEnvLine(line) {
  const s = String(line || '');
  const m = s.match(/^ENV-MISMATCH\s+(.*)$/);
  if (!m) return null;
  try { return JSON.parse(m[1]); } catch (e) { return { envMismatch: m[1] }; }
}

module.exports = { REF, EXIT, identity, check, record, exitCode, acornModule, acornIssue, parseEnvLine };
