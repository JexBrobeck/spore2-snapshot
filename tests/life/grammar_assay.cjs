#!/usr/bin/env node
'use strict';
/* LIFE-SLICE-1 support (T38): the edit-operator assay of SPEC-LIFE-001 section 8, run against a candidate
   implementation of the two small languages. Plain Node, no browser.

   SPEC text this checks: "For each edit, choose parameter jitter, subtree substitution, duplication, deletion or
   crossover. Quantize within the parameter's domain. Swap only equal return types and units, use local references,
   normalize mixture weights and exchange complete rules or complete action spans. Never delete the last mandatory
   element. If the resulting length or depth exceeds a cap, reject the edit and count it. Do not reroll for usefulness.
   Fixed arity and typed slots prevent dangling branches and dimensional mismatches. Test 10,000 seeded proposed edits
   per grammar, including every operator. Require zero malformed accepted trees and at least 95% syntactically
   admissible edits on half-full programs. Report saturation rejections separately. Inject an incompatible unit, a cyclic
   reference and an out-of-range contact. Reject the first two before execution and handle the third as an ordinary
   failed reach. Syntax success is not survival."

   Usage: node tests/life/grammar_assay.cjs            (candidate at life/grammar.js)
          LIFE_IMPL=/path/to/grammar.js node tests/life/grammar_assay.cjs

   Exit codes, as the rest of the repo: 0 every check passed, 1 a check failed, 2 nothing to test (no candidate).
   It never reports a pass when the candidate is missing. */
const path = require('path');

const CAND = process.env.LIFE_IMPL || path.resolve(__dirname, '..', '..', 'life', 'grammar.js');
const EDITS = +(process.env.EDITS || 10000);
const KINDS = ['growth', 'practice'];
const OPS = ['jitter', 'substitute', 'duplicate', 'delete', 'crossover'];

let passed = 0, failed = 0;
const check = (name, ok, detail) => { ok ? passed++ : failed++; console.log((ok ? 'PASS ' : 'FAIL ') + name + (detail !== undefined ? ' — ' + detail : '')); };
const note = what => console.log('NOTE ' + what);
const die = why => { console.log('NOTHING TO TEST: ' + why); process.exit(2); };

/* a small deterministic RNG so every failure can be replayed from its seed */
const rng = seed => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

let G;
try { G = require(CAND); }
catch (e) {
  const why = String((e && e.message) || e).split('\n')[0];
  if (/Cannot find module/.test(why)) die('no candidate at ' + CAND + '. astra/life-slice-1 is not here yet, so there is nothing to test. This is not a pass.');
  die('the candidate at ' + CAND + ' could not be loaded: ' + why);
}

const has = n => typeof G[n] === 'function';
const checkApi = () => {
  check('the candidate exports LIMITS, sampleHalfFull, validate and edit',
    !!G.LIMITS && has('sampleHalfFull') && has('validate') && has('edit'),
    JSON.stringify({ LIMITS: !!G.LIMITS, sampleHalfFull: has('sampleHalfFull'), validate: has('validate'), edit: has('edit') }));
  check('LIMITS names a rule count for growth and an action count for practice',
    !!(G.LIMITS && G.LIMITS.growth && Array.isArray(G.LIMITS.growth.rules) && Array.isArray(G.LIMITS.practice && G.LIMITS.practice.actions)),
    JSON.stringify(G.LIMITS));
  return !!G.LIMITS && has('sampleHalfFull') && has('validate') && has('edit');
};

/* one grammar: the half-full program, 10,000 seeded edits, and what the section asks to be counted */
const assay = kind => {
  let base, v;
  try { base = G.sampleHalfFull(kind, rng(1)); v = G.validate(kind, base); }
  catch (e) { check(kind + ': a half-full program can be sampled', false, String((e && e.message) || e)); return; }
  check(kind + ': the half-full program the candidate samples is valid', !!(v && v.ok), JSON.stringify(v));

  let accepted = 0, rejected = 0, saturated = 0, malformed = 0, dead = 0, unchanged = 0;
  const seen = new Set(); const firstBad = [];
  const baseText = JSON.stringify(base);
  for (let i = 0; i < EDITS; i++) {
    const seed = 0x9E3779B1 ^ (i * 2654435761);
    let out;
    try { out = G.edit(kind, base, rng(seed)); }
    catch (e) {
      dead++; if (firstBad.length < 3) firstBad.push({ seed, threw: String((e && e.message) || e).split('\n')[0] });
      continue;
    }
    if (!out || typeof out.rejected !== 'boolean' || typeof out.saturated !== 'boolean') { dead++; if (firstBad.length < 3) firstBad.push({ seed, badShape: JSON.stringify(out) && Object.keys(out || {}) }); continue; }
    if (out.op) seen.add(out.op);
    if (out.rejected) { rejected++; if (out.saturated) saturated++; continue; }
    accepted++;
    if (JSON.stringify(out.tree) === baseText) unchanged++;
    const r = G.validate(kind, out.tree);
    if (!r || !r.ok) { malformed++; if (firstBad.length < 3) firstBad.push({ seed, why: r && r.why, op: out.op }); }
  }
  const admiss = accepted / EDITS;
  check(kind + ': every accepted edit is a well-formed tree (zero malformed)', malformed === 0 && dead === 0, JSON.stringify({ malformed, callsThatDidNotAnswer: dead, firstBad }));
  check(kind + ': an accepted edit changes the program it was given', unchanged === 0, JSON.stringify({ unchanged, accepted }));
  check(kind + ': at least 95% of proposed edits are syntactically admissible', admiss >= 0.95, (100 * admiss).toFixed(2) + '% accepted of ' + EDITS);
  check(kind + ': saturation rejections are reported separately', saturated <= rejected, JSON.stringify({ accepted, rejected, saturated }));
  check(kind + ': every operator was proposed', OPS.every(o => seen.has(o)), JSON.stringify({ seen: [...seen].sort(), missing: OPS.filter(o => !seen.has(o)) }));
  note(kind + ' counts: ' + JSON.stringify({ edits: EDITS, accepted, rejected, saturated, malformed, unchanged }));

  /* the same seed must give the same edit: the assay has to be replayable */
  const a = G.edit(kind, base, rng(4242)), b = G.edit(kind, base, rng(4242));
  check(kind + ': the same seed gives the same edit', JSON.stringify(a) === JSON.stringify(b), 'replay of seed 4242');
};

/* shapes no representation can call valid: an empty program breaks the 1..48 and 1..8 minimums, and a null is not a program */
const rejections = () => {
  for (const kind of KINDS) {
    for (const [what, tree] of [['an empty program', { rules: [] , actions: [] }], ['a null', null]]) {
      let v; try { v = G.validate(kind, tree); } catch (e) { v = { ok: false, threw: String((e && e.message) || e) }; }
      check(kind + ' rejects ' + what, !!(v && v.ok === false), JSON.stringify(v));
    }
  }
};

/* injected faults: the first two must be refused before execution, the third is an ordinary failed reach */
const faults = () => {
  if (!has('sampleFaulty')) { note('sampleFaulty is not exported, so the injected-fault checks did not run (this is not a pass)'); return; }
  for (const kind of KINDS) {
    for (const which of ['unit', 'cycle']) {
      let tree, v;
      try { tree = G.sampleFaulty(kind, which); v = G.validate(kind, tree); }
      catch (e) { check(kind + ': the injected ' + which + ' fault can be sampled', false, String((e && e.message) || e)); continue; }
      check(kind + ': an injected ' + which + ' fault is rejected before execution', !!(v && v.ok === false), JSON.stringify(v));
    }
  }
  note('the out-of-range contact is checked by the assay harness, not by validate: it must be handled as an ordinary failed reach');
};

/* the fault the counts cannot catch is a validator that says yes to everything: each grammar's program must be refused
   by the other grammar's validator, which needs no knowledge of either representation */
const crossed = () => {
  const trees = {};
  for (const kind of KINDS) { try { trees[kind] = G.sampleHalfFull(kind, rng(2)); } catch (e) { trees[kind] = null; } }
  for (const [mine, other] of [['growth', 'practice'], ['practice', 'growth']]) {
    if (!trees[mine]) { note('no ' + mine + ' program to cross-check'); continue; }
    let v; try { v = G.validate(other, trees[mine]); } catch (e) { v = { ok: false, threw: String((e && e.message) || e).split('\n')[0] }; }
    check('a ' + mine + ' program is refused by the ' + other + ' validator', !!(v && v.ok === false), JSON.stringify(v));
  }
};

console.log('candidate: ' + CAND);
console.log('edits per grammar: ' + EDITS);
if (checkApi()) { for (const kind of KINDS) assay(kind); crossed(); rejections(); faults(); }
else note('the assay did not run because the candidate does not answer the interface in AI-COLLABORATION/freebuff/t38/HANDOVER.md');
console.log(passed + ' passed, ' + failed + ' failed');
process.exit(failed ? 1 : 0);
