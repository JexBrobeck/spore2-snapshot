/* A00 — parameter layout (SPEC §3).
 *   input-to-hidden  h*I + i         0 .. I*H-1
 *   hidden bias      I*H + h
 *   turn weights     (I+1)*H + h
 *   thrust weights   (I+2)*H + h
 *   output biases    (I+3)*H + o
 *   recurrence       F + h*H + j,  F = 17H+2
 */
'use strict';
const { getKind, fail } = require('./registry');

const NI = 14;
const NO = 2;

function counts(H, recurrent) {
  const ff = 17 * H + 2;
  const rec = recurrent === false ? 0 : H * H;
  return { ff, rec, total: ff + rec };
}

function offsets(H) {
  const F = 17 * H + 2;
  return {
    IH: 0,
    BH: NI * H,
    HO: (NI + 1) * H,
    TH: (NI + 2) * H,
    BO: (NI + 3) * H,
    BO2: (NI + 3) * H + 1,
    REC: F,
    FF: F,
    TOTAL: F + H * H
  };
}

/** Validate that the registry and the arithmetic agree. */
function assertLayout(kindId) {
  const k = getKind(kindId);
  const c = counts(k.H, k.recurrence);
  if (c.ff !== 17 * k.H + 2) fail('COG-A00-STRIDE', kindId + ': feed-forward count ' + c.ff);
  if (c.total !== k.parameterCount) fail('COG-A00-STRIDE', kindId + ': registry count ' + k.parameterCount + ' vs computed ' + c.total);
  if (!k.recurrence && c.total !== c.ff) fail('COG-A00-STRIDE', kindId + ': non-recurrent kind has a recurrent block');
  return { kind: k, counts: c, offsets: offsets(k.H) };
}

/** Physical index of a logical locus. Shared feed-forward loci exist for h < 8. */
function locusIndex(kindId, locus) {
  const k = getKind(kindId);
  const o = offsets(k.H);
  if (!Array.isArray(locus) || !locus.length) fail('COG-A00-LEN', 'locus is not a tuple');
  const [kind] = locus;
  if (kind === 'in') {
    const [, h, i] = locus;
    if (!Number.isInteger(h) || !Number.isInteger(i) || h < 0 || h >= k.H || i < 0 || i >= NI) fail('COG-A00-LEN', 'locus out of range: ' + JSON.stringify(locus));
    return o.IH + h * NI + i;
  }
  if (kind === 'hb') {
    const [, h] = locus;
    if (!Number.isInteger(h) || h < 0 || h >= k.H) fail('COG-A00-LEN', 'locus out of range: ' + JSON.stringify(locus));
    return o.BH + h;
  }
  if (kind === 'out') {
    const [, out, h] = locus;
    if (!Number.isInteger(out) || out < 0 || out >= NO || !Number.isInteger(h) || h < 0 || h >= k.H) fail('COG-A00-LEN', 'locus out of range: ' + JSON.stringify(locus));
    return o.HO + out * k.H + h;
  }
  if (kind === 'ob') {
    const [, out] = locus;
    if (!Number.isInteger(out) || out < 0 || out >= NO) fail('COG-A00-LEN', 'locus out of range: ' + JSON.stringify(locus));
    return o.BO + out;
  }
  if (kind === 'rec') {
    const [, dst, src] = locus;
    if (!k.recurrence) fail('COG-A00-STRIDE', kindId + ' has no recurrent block');
    if (!Number.isInteger(dst) || !Number.isInteger(src) || dst < 0 || dst >= k.H || src < 0 || src >= k.H) fail('COG-A00-LEN', 'locus out of range: ' + JSON.stringify(locus));
    return o.REC + dst * k.H + src;
  }
  fail('COG-A00-LEN', 'unknown locus kind: ' + String(kind));
}

/** All feed-forward loci of an allocated width, in the canonical order. */
function ffLoci(H) {
  const a = [];
  for (let h = 0; h < H; h++) for (let i = 0; i < NI; i++) a.push(['in', h, i]);
  for (let h = 0; h < H; h++) a.push(['hb', h]);
  for (let o = 0; o < NO; o++) for (let h = 0; h < H; h++) a.push(['out', o, h]);
  for (let o = 0; o < NO; o++) a.push(['ob', o]);
  return a;
}

function recLoci(H) {
  const a = [];
  for (let h = 0; h < H; h++) for (let j = 0; j < H; j++) a.push(['rec', h, j]);
  return a;
}

function loci(kindId) {
  const k = getKind(kindId);
  return ffLoci(k.H).concat(k.recurrence ? recLoci(k.H) : []);
}

module.exports = { NI, NO, counts, offsets, assertLayout, locusIndex, ffLoci, recLoci, loci };
