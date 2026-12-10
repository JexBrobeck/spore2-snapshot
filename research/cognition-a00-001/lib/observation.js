/* A00 — observation contract (SPEC §4).
 * The 14 channels are fixed and ordered. The contract is per condition, never derived from width.
 * `prod-mask` reproduces the production level table independently, so the adapter can be compared
 * with `Sim.senseMask` rather than assumed equal to it.
 */
'use strict';
const crypto = require('crypto');
const { fail } = require('./registry');

const CHANNELS = Object.freeze(['foodA', 'foodR', 'threatA', 'threatR', 'energy', 'kinA', 'kinR', 'bias', 'traceA', 'traceR', 'callA', 'callR', 'groundA', 'groundR']);
const IDX = Object.freeze(Object.fromEntries(CHANNELS.map((c, i) => [c, i])));
const CALL = [10, 11];
const TRACE = [8, 9];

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

/**
 * Paired-history rule (A00-04): when two arms receive the same observation, they must not be
 * scored against opposite truths. Rejection happens before any score is computed.
 */
function assertPaired(arms) {
  if (!Array.isArray(arms) || arms.length < 2) fail('COG-A00-REPLAY', 'paired histories need at least two arms');
  const hashes = arms.map(a => hash(a.values));
  if (new Set(hashes).size !== 1) fail('COG-A00-REPLAY', 'arm observations differ: ' + hashes.join(','));
  const truths = new Set(arms.map(a => String(a.truth)));
  if (truths.size > 1) fail('COG-A00-REPLAY', 'identical observations carry opposite truths: ' + [...truths].join(','));
  return true;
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

module.exports = { CHANNELS, IDX, CALL, TRACE, brainLevel, prodMask, contractMask, checkMask, apply, hash, sequenceHash, assertPaired, assertContract };
