/* A00 — observation contract (SPEC §4).
 * The 14 channels are fixed and ordered. The contract is per condition, never derived from width.
 * `prod-mask` reproduces the production level table independently, so the adapter can be compared
 * with `Sim.senseMask` rather than assumed equal to it.
 *
 * A paired history declares its purpose. An architecture-matched comparison needs equal
 * observations and equal truths. A no-information control also needs equal observations, but it
 * deliberately carries opposite truths: it is valid, and its forced-choice accuracy ceiling is 0.5.
 * It stays eligible for future scoring; A00 only validates the construction.
 */
'use strict';
const crypto = require('crypto');
const { fail } = require('./registry');

const CHANNELS = Object.freeze(['foodA', 'foodR', 'threatA', 'threatR', 'energy', 'kinA', 'kinR', 'bias', 'traceA', 'traceR', 'callA', 'callR', 'groundA', 'groundR']);
const IDX = Object.freeze(Object.fromEntries(CHANNELS.map((c, i) => [c, i])));
const CALL = [10, 11];
const TRACE = [8, 9];
const PURPOSES = Object.freeze(['architecture-matched', 'no-information-control']);

/* Production levels, written here independently: 8 base senses, calls at level 1, traces at 2,
   remembered ground at 3. The social flag gates calls only. */
const LEVEL = [0, 0, 0, 0, 0, 0, 0, 0, 2, 2, 1, 1, 3, 3];
const SOCIAL = CHANNELS.map(c => c === 'callA' || c === 'callR');

function brainLevel(A) {
  return A >= 8 ? 3 : A >= 6 ? 2 : A >= 4 ? 1 : 0;
}

function base(calls, traces) {
  const m = new Float64Array(14);
  for (let i = 0; i < 14; i++) {
    if (CALL.includes(i)) m[i] = calls ? 1 : 0;
    else if (TRACE.includes(i)) m[i] = traces ? 1 : 0;
    else m[i] = 1;
  }
  return m;
}

/** Production mask: level by A, calls by social capability. Used only for production parity. */
function prodMask(A, soc) {
  if (!Number.isInteger(A) || A < 1) fail('COG-A00-A', 'prod-mask needs a positive integer A');
  const lvl = brainLevel(A);
  const m = new Float64Array(14);
  for (let i = 0; i < 14; i++) m[i] = LEVEL[i] <= lvl && (!SOCIAL[i] || soc > 0) ? 1 : 0;
  return m;
}

/**
 * A named contract. This is data, not a function of the allocated width.
 * condition: { contractId, A, soc, traceSpanSeconds }
 */
function contractMask(condition) {
  const c = condition || {};
  const id = c.contractId;
  if (id === 'matched-solitary') return base(false, (c.traceSpanSeconds || 0) > 0);
  if (id === 'no-trace') return base(false, false);
  if (id === 'prod-mask') return prodMask(c.A, c.soc);
  fail('COG-A00-CONTRACT', 'unknown contract ' + String(id));
}

function checkMask(m) {
  if (!m || m.length !== 14) fail('COG-A00-CHANNEL', 'mask has ' + (m && m.length) + ' entries, expected 14');
  for (let i = 0; i < 14; i++) {
    if (m[i] !== 0 && m[i] !== 1) fail('COG-A00-CHANNEL', 'mask value ' + m[i] + ' at ' + CHANNELS[i]);
  }
  return true;
}

/** Raw and masked values, with their hashes; the raw stream is never destroyed. */
function apply(raw, condition) {
  if (!raw || raw.length !== 14) fail('COG-A00-CHANNEL', 'raw observation has ' + (raw && raw.length) + ' values, expected 14');
  for (let i = 0; i < 14; i++) if (typeof raw[i] !== 'number' || !Number.isFinite(raw[i])) fail('COG-A00-NUM', 'raw value ' + i + ' is not finite');
  const m = contractMask(condition);
  checkMask(m);
  const masked = new Float64Array(14);
  for (let i = 0; i < 14; i++) masked[i] = raw[i] * m[i];
  return {
    schemaVersion: 1,
    values: masked,
    mask: m,
    rawSha256: hash(raw),
    maskedSha256: hash(masked),
    conditionId: String(condition && condition.contractId)
  };
}

function hash(values) {
  const b = Buffer.alloc(values.length * 8);
  for (let i = 0; i < values.length; i++) b.writeDoubleBE(values[i], i * 8);
  return crypto.createHash('sha256').update(b).digest('hex');
}

function sequenceHash(list) {
  const b = Buffer.alloc(list.length * 14 * 8);
  let at = 0;
  for (const row of list) for (let i = 0; i < 14; i++) b.writeDoubleBE(row[i], (at++) * 8);
  return crypto.createHash('sha256').update(b).digest('hex');
}

/** A history must be complete, dense and finite; an empty or ragged one is not a comparison. */
function checkHistory(rows, label) {
  if (!Array.isArray(rows) || rows.length < 1) fail('COG-A00-REPLAY', label + ' is not a non-empty row list');
  for (let r = 0; r < rows.length; r++) {
    const row = rows[r];
    if (!row || row.length !== 14) fail('COG-A00-REPLAY', label + ' row ' + r + ' has ' + (row && row.length) + ' values, expected 14');
    for (let i = 0; i < 14; i++) if (typeof row[i] !== 'number' || !Number.isFinite(row[i])) fail('COG-A00-REPLAY', label + ' row ' + r + ' value ' + i + ' is not finite');
  }
  return true;
}

/**
 * Compare two or more arms and return the declared comparison.
 * comparison: { purpose, scenarioId, conditionId, arms: [{ rows, truth, scenarioId, conditionId }] }
 * Rejection happens before any score is computed.
 */
function assertComparison(comparison) {
  const c = comparison || {};
  if (!PURPOSES.includes(c.purpose)) fail('COG-A00-REPLAY', 'unknown comparison purpose ' + String(c.purpose));
  if (typeof c.scenarioId !== 'string' || !c.scenarioId) fail('COG-A00-REPLAY', 'comparison.scenarioId is required');
  if (typeof c.conditionId !== 'string' || !c.conditionId) fail('COG-A00-REPLAY', 'comparison.conditionId is required');
  if (!Array.isArray(c.arms) || c.arms.length < 2) fail('COG-A00-REPLAY', 'paired histories need at least two arms');
  const lengths = new Set();
  for (let i = 0; i < c.arms.length; i++) {
    const a = c.arms[i];
    if (!a || typeof a !== 'object') fail('COG-A00-REPLAY', 'arm ' + i + ' is missing');
    checkHistory(a.rows, 'arm ' + i);
    if (a.truth !== 0 && a.truth !== 1) fail('COG-A00-REPLAY', 'arm ' + i + ' truth must be 0 or 1');
    if (a.scenarioId !== c.scenarioId) fail('COG-A00-REPLAY', 'arm ' + i + ' scenarioId ' + String(a.scenarioId) + ' is not the declared ' + c.scenarioId);
    if (a.conditionId !== c.conditionId) fail('COG-A00-REPLAY', 'arm ' + i + ' conditionId ' + String(a.conditionId) + ' is not the declared ' + c.conditionId);
    lengths.add(a.rows.length);
  }
  if (lengths.size !== 1) fail('COG-A00-REPLAY', 'arm histories have different lengths: ' + [...lengths].join(','));
  const hashes = c.arms.map(a => sequenceHash(a.rows));
  if (new Set(hashes).size !== 1) fail('COG-A00-REPLAY', 'arm observation sequences differ: ' + hashes.join(','));
  const truths = new Set(c.arms.map(a => a.truth));
  if (c.purpose === 'architecture-matched') {
    if (truths.size !== 1) fail('COG-A00-REPLAY', 'an architecture-matched comparison carries opposite truths');
    return { purpose: c.purpose, scenarioId: c.scenarioId, conditionId: c.conditionId, arms: c.arms.length, rows: c.arms[0].rows.length, sequenceHash: hashes[0], truth: c.arms[0].truth, control: false, scoringEligible: true, ceiling: 1 };
  }
  if (truths.size !== 2) fail('COG-A00-REPLAY', 'a no-information control needs both truths');
  const ones = c.arms.filter(a => a.truth === 1).length;
  if (ones * 2 !== c.arms.length) fail('COG-A00-REPLAY', 'a no-information control must be balanced: ' + ones + '/' + c.arms.length);
  return { purpose: c.purpose, scenarioId: c.scenarioId, conditionId: c.conditionId, arms: c.arms.length, rows: c.arms[0].rows.length, sequenceHash: hashes[0], truth: null, control: true, scoringEligible: true, ceiling: 0.5 };
}

/** Compatibility wrapper: the default purpose is an architecture-matched comparison. */
function assertPaired(arms) {
  const list = (arms || []).map(a => ({ rows: a.rows || (a.values ? [a.values] : []), truth: a.truth, scenarioId: a.scenarioId, conditionId: a.conditionId }));
  return assertComparison({ purpose: 'architecture-matched', scenarioId: 'paired', conditionId: 'paired', arms: list });
}

/** Checker used by the plants: a contract must not depend on the allocated width. */
function assertContract(fn) {
  const c = { contractId: 'matched-solitary', A: 8, soc: 1, traceSpanSeconds: 5 };
  const a = fn(c);
  checkMask(a);
  for (let i = 0; i < 14; i++) if (CALL.includes(i) && a[i] !== 0) fail('COG-A00-LEAK', 'call channel ' + CHANNELS[i] + ' enabled in a solitary contract');
  const b = fn({ ...c, allocatedHidden: 6 });
  const d = fn({ ...c, allocatedHidden: 12 });
  for (let i = 0; i < 14; i++) if (a[i] !== b[i] || a[i] !== d[i]) fail('COG-A00-CONTRACT', 'contract changed with allocated width at ' + CHANNELS[i]);
  const nt = fn({ contractId: 'no-trace', A: 8, soc: 1, traceSpanSeconds: 0 });
  for (const i of TRACE) if (nt[i] !== 0) fail('COG-A00-LEAK', 'trace channel ' + CHANNELS[i] + ' enabled in no-trace');
  return true;
}

module.exports = { CHANNELS, IDX, CALL, TRACE, PURPOSES, brainLevel, prodMask, contractMask, checkMask, apply, hash, sequenceHash, checkHistory, assertComparison, assertPaired, assertContract };
