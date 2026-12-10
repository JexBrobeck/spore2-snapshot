/* A00 — locus-addressed randomness (A00-07).
 * Canonical ASCII JSON key, SHA-256, first 52 bits as a midpoint-grid variate. No ambient cursor,
 * no float in the key, no architecture id in a shared key.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { getKind, fail } = require('./registry');
const { ffLoci, recLoci } = require('./layout');

const DOMAIN = 'spore2-locus-rng-v1';
const PROTOCOL = 'constructed-control-v2';
const LANES = ['decision', 'amplitude'];

function keyBytes(role, rep, gen, proposal, locus, lane, arch) {
  if (!LANES.includes(lane)) throw new Error('COG-A00-ORDER: unknown lane ' + lane);
  const parts = [DOMAIN, PROTOCOL, role, rep, gen, proposal, locus, lane, arch];
  return Buffer.from(JSON.stringify(parts), 'ascii');
}

function sha256(buf) {
  return crypto.createHash('sha256').update(buf).digest();
}

function variate(digest) {
  const x = digest.readBigUInt64BE(0) >> 12n;      /* top 52 bits */
  return (Number(x) + 0.5) / 2 ** 52;
}

function draw(role, rep, gen, proposal, locus, lane, arch) {
  return variate(sha256(keyBytes(role, rep, gen, proposal, locus, lane, arch)));
}

/** Loci of one arm, in the canonical order, plus the shared set of the H=8 feed-forward registry. */
function lociOf(kindId) {
  const k = getKind(kindId);
  return ffLoci(k.H).concat(k.recurrence ? recLoci(k.H) : []);
}

const SHARED = new Set(ffLoci(8).map(l => JSON.stringify(l)));

function isShared(locus) {
  return SHARED.has(JSON.stringify(locus));
}

/**
 * All draws for one arm and one proposal. Shared loci carry a null architecture tag; additional or
 * recurrent loci carry the architecture. B1-Z's frozen recurrent block draws nothing.
 */
function draws(kindId, proposal, order) {
  const k = getKind(kindId);
  const list = order || lociOf(kindId);
  const out = new Map();
  for (const locus of list) {
    const rec = kindId === 'B1-Z' && locus[0] === 'rec';
    if (rec) continue;
    const shared = isShared(locus);
    const role = shared ? 'ff-shared' : 'arch-specific';
    const tag = shared ? null : kindId;
    const key = keyBytes(role, 0, 0, proposal, locus, 'decision', tag).toString('latin1');
    const values = [
      draw(role, 0, 0, proposal, locus, 'decision', tag),
      draw(role, 0, 0, proposal, locus, 'amplitude', tag)
    ];
    out.set(key, values);
  }
  return out;
}

/** Matched shared loci between two arms over n proposals; both lanes are compared. */
function matchedLoci(a, b, proposals) {
  let matched = 0;
  for (let p = 0; p < proposals; p++) {
    const x = draws(a, p);
    const y = draws(b, p);
    for (const [key, va] of x) {
      if (!y.has(key)) continue;
      const vb = y.get(key);
      if (!Object.is(va[0], vb[0]) || !Object.is(va[1], vb[1])) fail('COG-A00-SHARED-KEY', a + '/' + b + ' proposal ' + p);
      matched++;
    }
  }
  return matched;
}

/** B1-Z frozen block: any draw attempt is a refusal. */
function assertFrozenDraw(kindId, locus) {
  const k = getKind(kindId);
  if (k.frozenRec && locus[0] === 'rec') fail('COG-A00-FROZEN', kindId + ' recurrent locus ' + JSON.stringify(locus) + ' must not draw');
  return true;
}

function loadVectors(file) {
  const p = file || path.join(__dirname, '..', 'fixtures', 'rng-test-vectors.json');
  const list = JSON.parse(fs.readFileSync(p, 'utf8'));
  if (!Array.isArray(list) || list.length !== 12) fail('COG-A00-PIN', 'expected the original 12 vectors, got ' + (list && list.length));
  return list;
}

/**
 * Three separate budget ideas. They are not interchangeable.
 *  - equalEvaluation: the same number of candidate evaluations per arm.
 *  - matchedOpportunities: shared loci that exist in both arms.
 *  - expectedMutations: the sum of the locus probabilities; realized counts are a sample and need
 *    not equal their expectation.
 */
function budgets({ evaluation, lociShared, probabilities }) {
  const expected = probabilities.reduce((a, b) => a + b, 0);
  return { equalEvaluation: evaluation, matchedOpportunities: lociShared, expectedMutations: expected };
}

module.exports = { DOMAIN, PROTOCOL, LANES, keyBytes, sha256, variate, draw, lociOf, isShared, draws, matchedLoci, assertFrozenDraw, loadVectors, budgets };
