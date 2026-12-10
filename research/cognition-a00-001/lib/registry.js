/* A00 — closed architecture registry (SPEC §2).
 * Own keys only: a kind is never resolved through the prototype chain.
 * The registry is data; the layout is computed from it, never the reverse.
 */
'use strict';

const ARCHS = Object.freeze({
  'B0-8': Object.freeze({ kindId: 'B0-8', layoutVersion: 1, H: 8, NI: 14, NO: 2, recurrence: false, parameterPrecision: 'f32', parameterCount: 138, frozenRec: false }),
  'B1-8': Object.freeze({ kindId: 'B1-8', layoutVersion: 1, H: 8, NI: 14, NO: 2, recurrence: true, parameterPrecision: 'f32', parameterCount: 202, frozenRec: false }),
  'R6': Object.freeze({ kindId: 'R6', layoutVersion: 1, H: 6, NI: 14, NO: 2, recurrence: true, parameterPrecision: 'f32', parameterCount: 140, frozenRec: false }),
  'F12': Object.freeze({ kindId: 'F12', layoutVersion: 1, H: 12, NI: 14, NO: 2, recurrence: false, parameterPrecision: 'f32', parameterCount: 206, frozenRec: false }),
  'B1-Z': Object.freeze({ kindId: 'B1-Z', layoutVersion: 1, H: 8, NI: 14, NO: 2, recurrence: true, parameterPrecision: 'f32', parameterCount: 202, frozenRec: true })
});

const TABLE = Object.create(null);
for (const id of Object.keys(ARCHS)) TABLE[id] = ARCHS[id];

class A00Error extends Error {
  constructor(code, detail) {
    super(code + (detail === undefined ? '' : ': ' + detail));
    this.name = 'A00Error';
    this.code = code;
  }
}

function fail(code, detail) {
  throw new A00Error(code, detail);
}

/** Look up a kind by own key only. */
function getKind(kindId) {
  if (typeof kindId !== 'string') fail('COG-A00-KIND', 'kind id is not a string: ' + String(kindId));
  if (!Object.prototype.hasOwnProperty.call(TABLE, kindId)) fail('COG-A00-KIND', 'unknown kind: ' + kindId);
  return TABLE[kindId];
}

/** Every registered kind, in a fixed order. */
function kinds() {
  return ['B0-8', 'B1-8', 'R6', 'F12', 'B1-Z'];
}

/** The architecture record of SPEC §2, with the two precision fields added (G7). */
function descriptor(kindId) {
  const k = getKind(kindId);
  return Object.freeze({
    layoutVersion: k.layoutVersion,
    kindId: k.kindId,
    NI: k.NI,
    allocatedHidden: k.H,
    NO: k.NO,
    recurrence: k.recurrence,
    parameterPrecision: k.parameterPrecision,
    parameterCount: k.parameterCount,
    accumulationPrecision: 'f64',
    statePrecision: 'f64',
    mutableBlock: k.frozenRec ? 'ff-and-bias-only' : 'all',
    frozenRec: k.frozenRec
  });
}

module.exports = { ARCHS, kinds, getKind, descriptor, fail, A00Error };
