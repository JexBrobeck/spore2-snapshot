/* A00 — persistence (SPEC §5).
 * Records carry the kind, layout version, precision, dimensions, parameters, integrity, active
 * prefix, the developmental contract needed for exact continuation, a resumable flag and the state.
 *
 * The caller's objects are inspected before any coercion. One captured copy supplies both the
 * record and its validation, so a getter or a mutating input cannot give two different answers
 * between validation and serialisation. Signed zero is canonicalised by JSON, as declared;
 * same-runtime evaluator exactness still uses Object.is.
 */
'use strict';
const { getKind, fail } = require('./registry');
const { counts } = require('./layout');

const RECORD_VERSION = 1;
const F32_MAX = 3.4028234663852886e38;
const CONTRACTS = Object.freeze(['matched-solitary', 'no-trace', 'prod-mask']);
const MAX_SPAN = 3600;

function isNum(v) {
  return typeof v === 'number' && Number.isFinite(v);
}

function normalizeZero(v) {
  return Object.is(v, -0) ? 0 : v;
}

/**
 * One validated capture of an integrity array. Every entry is inspected as it is stored, so a
 * numeric string, a null, a boolean, a nonfinite value or an out-of-range number is refused before
 * any typed-array conversion can coerce it. An ordinary array of valid numbers stays acceptable.
 * The returned plain array is the only copy the caller may use.
 */
function captureIntegrity(source, H, label) {
  if (!source || typeof source.length !== 'number') fail('COG-A00-MASK', label + ' is not an array-like value');
  if (source.length !== H) fail('COG-A00-MASK', label + ' has ' + source.length + ' entries, expected ' + H);
  const out = [];
  for (let i = 0; i < H; i++) {
    const v = source[i];
    if (typeof v !== 'number') {
      fail('COG-A00-MASK', label + '[' + i + '] is ' + (v === null ? 'null' : typeof v) + ', not a number');
    }
    if (!Number.isFinite(v)) fail('COG-A00-MASK', label + '[' + i + '] is not finite');
    if (v < 0 || v > 1) fail('COG-A00-MASK', label + '[' + i + '] is outside 0..1 (' + v + ')');
    out.push(v);
  }
  return out;
}

function checkIntegrity(values, H, label) {
  if (!values || values.length !== H) fail('COG-A00-MASK', label + ' has ' + (values && values.length) + ' entries, expected ' + H);
  for (let i = 0; i < H; i++) {
    const v = values[i];
    if (!isNum(v)) fail('COG-A00-MASK', label + '[' + i + '] is not finite');
    if (v < 0 || v > 1) fail('COG-A00-MASK', label + '[' + i + '] is outside 0..1 (' + v + ')');
  }
}

/**
 * Validate the complete developmental contract and the original numeric types, then return one
 * captured copy. Nothing outside the returned copy is read again by `build`.
 */
function inspect(input) {
  const { kindId, params, state, development, integrity } = input || {};
  const kind = getKind(kindId);
  if (!params || typeof params.length !== 'number') fail('COG-A00-LEN', 'parameters are not an array-like value');
  if (params.length !== kind.parameterCount) fail('COG-A00-LEN', kindId + ' needs ' + kind.parameterCount + ' parameters, got ' + params.length);
  const precision = params instanceof Float32Array ? 'f32' : params instanceof Float64Array ? 'f64' : null;
  if (!precision) fail('COG-A00-PRECISION', 'parameters must be a Float32Array or Float64Array, got ' + String(params && params.constructor && params.constructor.name));

  if (!development || typeof development !== 'object') fail('COG-A00-CONTRACT', 'a development contract is required');
  const contractId = development.contractId;
  if (typeof contractId !== 'string' || !CONTRACTS.includes(contractId)) fail('COG-A00-CONTRACT', 'unregistered development contract ' + String(contractId));
  if (development.contractVersion !== RECORD_VERSION) fail('COG-A00-CONTRACT', 'development contract version ' + String(development.contractVersion));
  const activeHidden = development.activeHidden;
  if (!Number.isInteger(activeHidden) || activeHidden < 1 || activeHidden > kind.H) fail('COG-A00-A', 'development.activeHidden ' + String(activeHidden));
  if (!Array.isArray(development.allowedSensors) || development.allowedSensors.length !== 14) fail('COG-A00-CONTRACT', 'allowedSensors must have 14 entries');
  const allowedSensors = [];
  for (let i = 0; i < 14; i++) {
    const v = development.allowedSensors[i];
    if (v !== 0 && v !== 1) fail('COG-A00-CONTRACT', 'allowedSensors[' + i + '] is not 0 or 1 (' + String(v) + ')');
    allowedSensors.push(v);
  }
  if (!isNum(development.traceSpanSeconds) || development.traceSpanSeconds < 0 || development.traceSpanSeconds > MAX_SPAN) {
    fail('COG-A00-SPAN', 'traceSpanSeconds ' + String(development.traceSpanSeconds));
  }
  const social = development.social === undefined ? 0 : development.social;
  if (social !== 0 && social !== 1) fail('COG-A00-CONTRACT', 'social capability must be 0 or 1, got ' + String(social));

  const rawParams = [];
  for (let i = 0; i < params.length; i++) {
    const v = params[i];
    if (!isNum(v)) fail('COG-A00-NUM', 'parameter ' + i + ' is not finite (' + String(v) + ')');
    rawParams.push(v);
  }
  const H = kind.H;
  /* An absent integrity array declares a fully active mask; a supplied one is captured once. */
  const integ = integrity === undefined || integrity === null
    ? new Array(H).fill(1)
    : captureIntegrity(integrity, H, 'integrity');

  let captured = null;
  if (kind.recurrence) {
    if (!state || typeof state !== 'object') fail('COG-A00-RECORD', kindId + ' needs a state object');
    if (!state.h || typeof state.h.length !== 'number') fail('COG-A00-RECORD', kindId + ' state.h is missing');
    if (state.h.length !== H) fail('COG-A00-RECORD', 'state.h has ' + state.h.length + ' values, expected ' + H);
    const h = [];
    for (let i = 0; i < H; i++) {
      const v = state.h[i];
      if (!isNum(v)) fail('COG-A00-RECORD', 'state.h[' + i + '] is not finite');
      if (v < -1 || v > 1) fail('COG-A00-RECORD', 'state.h[' + i + '] is outside -1..1 (' + v + ')');
      h.push(v);
    }
    if (!Number.isSafeInteger(state.t) || state.t < 0) fail('COG-A00-COUNTER', 'state.t is not a safe nonnegative integer (' + String(state.t) + ')');
    captured = { h, t: state.t };
  } else if (state !== null && state !== undefined) {
    fail('COG-A00-RECORD', 'a stateless kind cannot start from a state');
  }

  return {
    kindId,
    precision,
    params: rawParams,
    integrity: integ,
    state: captured,
    activeHidden,
    development: { contractId, contractVersion: RECORD_VERSION, allowedSensors, traceSpanSeconds: development.traceSpanSeconds, social }
  };
}

function build(input) {
  const v = inspect(input);
  const kind = getKind(v.kindId);
  const rec = {
    recordVersion: RECORD_VERSION,
    kind: v.kindId,
    layoutVersion: kind.layoutVersion,
    precision: v.precision,
    dims: { NI: kind.NI, H: kind.H, NO: kind.NO },
    params: v.params,
    integrity: v.integrity,
    activeHidden: v.activeHidden,
    development: v.development,
    resumable: v.state !== null,
    state: v.state
  };
  validate(rec);
  return rec;
}

function validate(record) {
  if (!record || typeof record !== 'object') fail('COG-A00-RECORD', 'record is not an object');
  if (record.recordVersion !== RECORD_VERSION) fail('COG-A00-RECORD', 'recordVersion ' + String(record.recordVersion));
  const kind = getKind(record.kind);
  const c = counts(kind.H, kind.recurrence);
  if (!record.dims || record.dims.NI !== kind.NI || record.dims.H !== kind.H || record.dims.NO !== kind.NO) fail('COG-A00-RECORD', 'dims do not match ' + kind.kindId);
  if (record.layoutVersion !== kind.layoutVersion) fail('COG-A00-RECORD', 'layoutVersion ' + String(record.layoutVersion));
  if (!Array.isArray(record.params) || record.params.length !== kind.parameterCount) fail('COG-A00-LEN', 'record has ' + (record.params && record.params.length) + ' parameters, expected ' + kind.parameterCount);
  for (let i = 0; i < record.params.length; i++) if (!isNum(record.params[i])) fail('COG-A00-NUM', 'parameter ' + i + ' is not finite');
  if (record.precision !== 'f32' && record.precision !== 'f64') fail('COG-A00-PRECISION', 'precision ' + String(record.precision));
  if (record.precision === 'f32') {
    for (let i = 0; i < record.params.length; i++) {
      if (Math.abs(record.params[i]) > F32_MAX) fail('COG-A00-F32-OVERFLOW', 'parameter ' + i + ' overflows Float32');
      if (!Number.isFinite(Math.fround(record.params[i]))) fail('COG-A00-F32-OVERFLOW', 'parameter ' + i + ' is not finite as Float32');
      if (Math.fround(record.params[i]) !== record.params[i]) fail('COG-A00-PRECISION', 'parameter ' + i + ' is not representable as declared f32');
    }
  }
  captureIntegrity(record.integrity, kind.H, 'integrity');
  if (!Number.isInteger(record.activeHidden) || record.activeHidden < 1 || record.activeHidden > kind.H) fail('COG-A00-A', 'activeHidden ' + String(record.activeHidden));
  if (!record.development || typeof record.development.contractId !== 'string') fail('COG-A00-CONTRACT', 'development contract missing');
  if (!CONTRACTS.includes(record.development.contractId)) fail('COG-A00-CONTRACT', 'unregistered development contract ' + record.development.contractId);
  if (record.development.contractVersion !== RECORD_VERSION) fail('COG-A00-CONTRACT', 'development contract version ' + String(record.development.contractVersion));
  if (!Array.isArray(record.development.allowedSensors) || record.development.allowedSensors.length !== 14) fail('COG-A00-CONTRACT', 'allowedSensors missing');
  for (let i = 0; i < 14; i++) {
    const v = record.development.allowedSensors[i];
    if (v !== 0 && v !== 1) fail('COG-A00-CONTRACT', 'allowedSensors[' + i + '] is not 0 or 1');
  }
  if (!isNum(record.development.traceSpanSeconds)) fail('COG-A00-SPAN', 'traceSpanSeconds missing');
  if (record.development.traceSpanSeconds < 0 || record.development.traceSpanSeconds > MAX_SPAN) fail('COG-A00-SPAN', 'traceSpanSeconds out of range');
  if (record.development.social !== undefined && record.development.social !== 0 && record.development.social !== 1) fail('COG-A00-CONTRACT', 'social capability is not 0 or 1');
  if (kind.frozenRec) {
    for (let i = c.ff; i < c.total; i++) {
      if (!Object.is(record.params[i], 0)) {
        const why = Object.is(record.params[i], -0) ? 'signed -0 is not canonical +0' : 'nonzero recurrent weight';
        fail('COG-A00-FROZEN', 'B1-Z recurrent parameter ' + i + ': ' + why);
      }
    }
  }
  if (record.resumable === true) {
    if (!kind.recurrence) fail('COG-A00-RESUMABLE', 'a stateless kind cannot be resumable');
    if (!record.state || !Array.isArray(record.state.h) || record.state.h.length !== kind.H) fail('COG-A00-RECORD', 'resumable record needs state.h');
    for (let h = 0; h < record.state.h.length; h++) {
      if (!isNum(record.state.h[h]) || record.state.h[h] < -1 || record.state.h[h] > 1) fail('COG-A00-RECORD', 'state.h[' + h + '] out of range');
    }
    if (!Number.isInteger(record.state.t) || record.state.t < 0 || record.state.t > Number.MAX_SAFE_INTEGER) fail('COG-A00-COUNTER', 'state.t invalid');
  } else if (record.resumable === false) {
    if (record.state !== null) fail('COG-A00-RECORD', 'a non-resumable record must have state null');
  } else {
    fail('COG-A00-RECORD', 'resumable flag must be true or false');
  }
  return kind;
}

/** Canonical JSON: signed zero becomes +0, as SPEC §5 declares. */
function toJSON(record) {
  validate(record);
  const canon = {
    ...record,
    params: record.params.map(normalizeZero),
    integrity: record.integrity.map(normalizeZero),
    state: record.state ? { h: record.state.h.map(normalizeZero), t: record.state.t } : null
  };
  return JSON.stringify(canon);
}

function fromJSON(text) {
  const rec = JSON.parse(text);
  const kind = validate(rec);
  const params = rec.precision === 'f32' ? Float32Array.from(rec.params) : Float64Array.from(rec.params);
  const integrity = captureIntegrity(rec.integrity, kind.H, 'integrity');
  return {
    record: rec,
    kind,
    params,
    integrity: Float64Array.from(integrity),
    state: rec.state ? { h: Float64Array.from(rec.state.h), t: rec.state.t } : null
  };
}

/** A genome-only record: explicitly non-resumable, for starting a new individual elsewhere. */
function genomeOnly(record) {
  const copy = JSON.parse(JSON.stringify(record));
  copy.resumable = false;
  copy.state = null;
  return copy;
}

function assertResumable(record) {
  if (record.resumable !== true) fail('COG-A00-RESUMABLE', 'this record is not resumable');
  return true;
}

module.exports = { RECORD_VERSION, F32_MAX, CONTRACTS, MAX_SPAN, inspect, build, validate, toJSON, fromJSON, genomeOnly, assertResumable, normalizeZero, captureIntegrity };
