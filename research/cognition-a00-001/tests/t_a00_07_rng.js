/* A00-07 — randomness and budgets.
 * The original 12 vectors are read byte-for-byte from the received artifact and checked, not
 * regenerated. Matched shared feed-forward loci, order independence, the frozen B1-Z block, and
 * three separate budget ideas.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { makeRun, finish, outPath, need, fail, sha256, metric } = require('./lib');
const rng = require('../lib/locus-rng');

const { state, group, plant } = makeRun('A00-07');
const VECTOR_FILE = path.join(__dirname, '..', 'fixtures', 'rng-test-vectors.json');
const vectors = rng.loadVectors(VECTOR_FILE);
const fileSha = sha256(fs.readFileSync(VECTOR_FILE));

group('A00-07 original vectors', sub => {
  sub('the artifact holds 12 vectors and its own hash is recorded', () => {
    need(vectors.length === 12, 'COG-A00-PIN', 'vector count');
    need(/^[0-9a-f]{64}$/.test(fileSha), 'COG-A00-PIN', 'file hash');
  });
  for (let i = 0; i < 12; i++) {
    sub('vector ' + i + ' reproduces exactly', () => {
      const v = vectors[i];
      const key = rng.keyBytes(v.key[2], v.key[3], v.key[4], v.key[5], v.key[6], v.key[7], v.key[8]);
      need(key.toString('latin1') === v.canonical, 'COG-A00-SHARED-KEY', 'canonical bytes');
      const digest = rng.sha256(key);
      need(digest.toString('hex') === v.sha256, 'COG-A00-SHARED-KEY', 'sha256');
      need(Object.is(rng.variate(digest), v.uniform), 'COG-A00-SHARED-KEY', 'variate ' + rng.variate(digest) + ' vs ' + v.uniform);
    });
  }
});

group('A00-07 shared and architecture keys', sub => {
  sub('shared loci carry a null architecture tag; recurrent loci carry the arm', () => {
    const shared = rng.keyBytes('ff-shared', 0, 0, 0, ['in', 0, 0], 'decision', null).toString('latin1');
    need(/\,"decision",null\]$/.test(shared), 'COG-A00-SHARED-KEY', shared);
    const arch = rng.keyBytes('arch-specific', 0, 0, 0, ['rec', 0, 0], 'decision', 'B1').toString('latin1');
    need(/\"B1\"\]$/.test(arch), 'COG-A00-SHARED-KEY', arch);
    need(shared !== arch, 'COG-A00-SHARED-KEY', 'shared and architecture keys collide');
  });
  sub('the two lanes differ', () => {
    const d = rng.draw('ff-shared', 0, 0, 0, ['in', 0, 0], 'decision', null);
    const a = rng.draw('ff-shared', 0, 0, 0, ['in', 0, 0], 'amplitude', null);
    need(d !== a, 'COG-A00-ORDER', 'lanes share a variate');
  });
});

group('A00-07 matched feed-forward loci', sub => {
  const pairs = [['B0-8', 'B1-8', 2208], ['B0-8', 'R6', 1664], ['B0-8', 'F12', 2208], ['B1-8', 'B1-Z', 2208], ['R6', 'F12', 1664]];
  let total = 0;
  for (const [a, b, want] of pairs) {
    sub(a + '/' + b + ' matches ' + want, () => {
      const n = rng.matchedLoci(a, b, 16);
      need(n === want, 'COG-A00-COUNT', n + ' matched, expected ' + want);
      total += n;
    });
  }
  sub('the five pairs total 9,952 shared feed-forward comparisons', () => {
    need(total === 9952, 'COG-A00-COUNT', 'total ' + total);
    metric(state, 'sharedFeedForwardComparisons', total);
  });
});

group('A00-07 order independence', sub => {
  sub('reversing the locus order changes no draw', () => {
    const forward = rng.draws('B1-8', 0);
    const reversed = rng.draws('B1-8', 0, rng.lociOf('B1-8').slice().reverse());
    need(forward.size === reversed.size, 'COG-A00-ORDER', 'size');
    for (const [k, v] of forward) {
      const w = reversed.get(k);
      need(w && Object.is(w[0], v[0]) && Object.is(w[1], v[1]), 'COG-A00-ORDER', 'draw changed');
    }
  });
  sub('an extra unrelated recurrent draw does not shift other proposals', () => {
    const a = rng.draws('R6', 0);
    const b = rng.draws('B1-8', 0);
    for (const [k, v] of a) {
      if (!k.includes('"ff-shared"')) continue;
      const w = b.get(k);
      need(w && Object.is(w[0], v[0]), 'COG-A00-ORDER', 'shared draw moved');
    }
  });
});

group('A00-07 frozen block', sub => {
  sub('B1-Z draws no recurrent value', () => {
    const d = rng.draws('B1-Z', 0);
    for (const k of d.keys()) need(!k.includes('"rec"'), 'COG-A00-FROZEN', 'a recurrent locus drew: ' + k);
    need(d.size === 138, 'COG-A00-COUNT', 'B1-Z draw count ' + d.size);
  });
  sub('asking the frozen block to draw is refused', () => {
    try { rng.assertFrozenDraw('B1-Z', ['rec', 0, 0]); } catch (e) { need(e.code === 'COG-A00-FROZEN', 'COG-A00-CODE', String(e.code)); return; }
    fail('COG-A00-FROZEN', 'the frozen block drew');
  });
});

group('A00-07 budgets and distinct loci', sub => {
  sub('the eligible loci are distinct, one per stored position', () => {
    const want = { 'B0-8': 138, 'B1-8': 202, 'R6': 140, 'F12': 206, 'B1-Z': 138 };
    for (const id of Object.keys(want)) {
      const list = rng.eligibleLoci(id);
      need(list.length === want[id], 'COG-A00-COUNT', id + ' eligible ' + list.length + ', expected ' + want[id]);
      const keys = new Set(list.map(l => JSON.stringify(l)));
      need(keys.size === list.length, 'COG-A00-COUNT', id + ' repeats a locus key');
    }
  });
  sub('stored, active, sensor-enabled, mutable and eligible counts are separate', () => {
    const full = rng.locusCounts({ kindId: 'B1-8', A: 8, allowedSensors: new Array(14).fill(1) });
    need(full.stored === 202, 'COG-A00-COUNT', 'stored ' + full.stored);
    need(full.structurallyActive === 202, 'COG-A00-COUNT', 'active ' + full.structurallyActive);
    need(full.sensorEnabled === 14, 'COG-A00-COUNT', 'sensors ' + full.sensorEnabled);
    need(full.mutable === 202 && full.proposalEligible === 202, 'COG-A00-COUNT', 'mutable/eligible');
    const z = rng.locusCounts({ kindId: 'B1-Z', A: 8 });
    need(z.stored === 202 && z.mutable === 138 && z.proposalEligible === 138, 'COG-A00-FROZEN', 'B1-Z counts ' + z.mutable + '/' + z.proposalEligible);
    const narrow = rng.locusCounts({ kindId: 'B1-8', A: 3, allowedSensors: [1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0] });
    need(narrow.structurallyActive === 62, 'COG-A00-COUNT', 'A=3 active ' + narrow.structurallyActive);
    need(narrow.sensorEnabled === 8, 'COG-A00-COUNT', 'sensor-enabled ' + narrow.sensorEnabled);
    metric(state, 'declaredCounts', 5);
  });
  sub('realized decisions address distinct keys and need not equal the expectation', () => {
    const r = rng.proposalCounts({ kindId: 'B1-8', proposals: 1, probability: 0.02 });
    need(r.eligibleLoci === 202 && r.decisions === 202, 'COG-A00-COUNT', 'decisions ' + r.decisions);
    need(r.uniqueKeys === r.decisions, 'COG-A00-COUNT', 'unique keys ' + r.uniqueKeys + '/' + r.decisions);
    need(Math.abs(r.expected - 4.04) < 1e-12, 'COG-A00-COUNT', 'expected ' + r.expected);
    need(r.realized >= 0 && r.realized <= r.decisions, 'COG-A00-COUNT', 'realized ' + r.realized);
    /* realized is a sample: it is reported, not compared for equality with the expectation */
    metric(state, 'mutationDecisions', r.decisions);
    metric(state, 'uniqueMutationKeys', r.uniqueKeys);
    metric(state, 'realizedMutations', r.realized);
  });
  sub('equal-evaluation and matched-opportunity budgets stay separate', () => {
    const b = rng.budgets({ evaluation: 50, lociShared: 138, probabilities: new Array(138).fill(0.02) });
    need(b.equalEvaluation === 50 && b.matchedOpportunities === 138, 'COG-A00-COUNT', 'budget split');
    need(Math.abs(b.expectedMutations - 2.76) < 1e-12, 'COG-A00-COUNT', 'expected ' + b.expectedMutations);
  });
});

const RNG = require.resolve('../lib/locus-rng');
const { loadAltered } = require('./plant-source');
state.defects = [];

/** Order independence: one locus keeps one value when the locus order changes. */
function orderIndependence(impl, kindId, proposal) {
  const order = impl.lociOf(kindId);
  const forward = impl.draws(kindId, proposal, order);
  const reversed = impl.draws(kindId, proposal, order.slice().reverse());
  if (forward.size !== reversed.size) fail('COG-A00-ORDER', 'a locus count changed with the order');
  for (const [key, va] of forward) {
    if (!reversed.has(key)) fail('COG-A00-ORDER', 'a locus disappeared when the order changed');
    const vb = reversed.get(key);
    if (!Object.is(va[0], vb[0]) || !Object.is(va[1], vb[1])) fail('COG-A00-ORDER', 'one locus received two values when the order changed');
  }
  return forward.size;
}

/** Distinct addressing: the same locus in two proposals must not share one key. */
function distinctProposalKeys(impl, kindId) {
  const own = impl.draws(kindId, 0);
  const other = impl.draws(kindId, 1);
  if (own.size !== other.size) fail('COG-A00-SHARED-KEY', 'proposal 1 has ' + other.size + ' keys, proposal 0 has ' + own.size);
  const shared = [];
  for (const key of own.keys()) if (other.has(key)) shared.push(key);
  if (shared.length) fail('COG-A00-SHARED-KEY', 'proposal 1 reused ' + shared.length + ' keys from proposal 0');
  return own.size;
}

group('A00-07 order independence and distinct addressing', sub => {
  sub('the unaltered implementation keeps one value per locus under a reversed order', () => {
    for (const id of ['B0-8', 'B1-8', 'F12']) need(orderIndependence(rng, id, 0) > 0, 'COG-A00-ORDER', id);
  });
  sub('the unaltered implementation gives each proposal its own keys', () => {
    for (const id of ['B0-8', 'B1-8']) need(distinctProposalKeys(rng, id) === rng.eligibleLoci(id).length, 'COG-A00-SHARED-KEY', id);
  });
  sub('the no-op variant passes both predicates and earns no detection', () => {
    const noop = loadAltered(RNG, []);
    need(noop.edits === 0 && noop.sourceSha256 === noop.originalSha256, 'COG-A00-PLANT', 'the no-op changed the source');
    for (const id of ['B0-8', 'B1-8']) {
      orderIndependence(noop.exports, id, 0);
      distinctProposalKeys(noop.exports, id);
    }
    metric(state, 'rngNoopRuns', 2);
  });
});

group('A00-07 executable randomness defects', sub => {
  const rejects = (label, code, edits, predicate) => {
    const bad = loadAltered(RNG, edits);
    let first = null;
    try {
      predicate(bad.exports);
    } catch (e) {
      first = e;
    }
    if (!first) throw Object.assign(new Error(code + ': ' + label + ' survived its predicate'), { code: 'COG-A00-PLANT' });
    state.defects.push({ label, code: first.code, edits: bad.edits, sourceSha256: bad.sourceSha256, originalSha256: bad.originalSha256 });
    metric(state, 'rngImplementationMutations');
    throw Object.assign(new Error(first.code + ': ' + label + ' detected'), { code: first.code });
  };
  plant('A00-07 plants', 'sequential cursor', 'COG-A00-ORDER', () => rejects('sequential cursor', 'COG-A00-ORDER', [
    { before: 'function draw(role, rep, gen, proposal, locus, lane, arch) {', after: 'let CURSOR = 0;\nfunction draw(role, rep, gen, proposal, locus, lane, arch) {' },
    { before: '  return variate(sha256(keyBytes(role, rep, gen, proposal, locus, lane, arch)));', after: '  return variate(sha256(keyBytes(role, rep, gen, proposal, locus, lane, arch + ":cursor" + (++CURSOR))));' }
  ], impl => { for (const id of ['B0-8', 'B1-8']) orderIndependence(impl, id, 0); }));
  plant('A00-07 plants', 'proposal key reuse', 'COG-A00-SHARED-KEY', () => rejects('proposal key reuse', 'COG-A00-SHARED-KEY', [
    { before: '  const parts = [DOMAIN, PROTOCOL, role, rep, gen, proposal, locus, lane, arch];', after: '  const parts = [DOMAIN, PROTOCOL, role, rep, gen, 0, locus, lane, arch];' }
  ], impl => { for (const id of ['B0-8', 'B1-8']) distinctProposalKeys(impl, id); }));
});

group('A00-07 frozen block refusal', sub => {
  sub('a draw from the frozen B1-Z block is refused', () => {
    try {
      rng.assertFrozenDraw('B1-Z', ['rec', 1, 1]);
    } catch (e) {
      need(e.code === 'COG-A00-FROZEN', 'COG-A00-CODE', String(e.code));
      metric(state, 'ordinaryRejections');
      return;
    }
    fail('COG-A00-FROZEN', 'a frozen recurrent draw was accepted');
  });
});

finish(state, outPath('a00-07.json'));
