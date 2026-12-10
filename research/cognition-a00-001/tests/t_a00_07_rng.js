/* A00-07 — randomness and budgets.
 * The original 12 vectors are read byte-for-byte from the received artifact and checked, not
 * regenerated. Matched shared feed-forward loci, order independence, the frozen B1-Z block, and
 * three separate budget ideas.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { makeRun, finish, outPath, need, fail, sha256 } = require('./lib');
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

group('A00-07 budgets', sub => {
  sub('equal evaluation, matched opportunities and expected counts are separate quantities', () => {
    const b = rng.budgets({ evaluation: 50, lociShared: 138, probabilities: new Array(138).fill(0.02) });
    need(b.equalEvaluation === 50, 'COG-A00-COUNT', 'evaluation');
    need(b.matchedOpportunities === 138, 'COG-A00-COUNT', 'opportunities');
    need(Math.abs(b.expectedMutations - 2.76) < 1e-12, 'COG-A00-COUNT', 'expected ' + b.expectedMutations);
  });
  sub('a realized count that differs from its expectation is not an error', () => {
    const p = 0.02, n = 138, expected = p * n;
    let realized = 0;
    for (let i = 0; i < n; i++) {
      const u = rng.draw('ff-shared', 0, 0, 0, ['in', 0, 0], 'decision', null);
      realized += u < p ? 1 : 0; /* the same key on purpose: one locus, one draw */
    }
    need(realized >= 0 && realized <= n, 'COG-A00-COUNT', 'draw count');
    need(Number.isFinite(expected), 'COG-A00-COUNT', 'expectation');
    /* realized is a sample: it is reported, not compared for equality with the expectation */
    need(Number.isFinite(realized), 'COG-A00-COUNT', 'realized');
  });
});

plant('A00-07 plants', 'architecture id in a shared key', 'COG-A00-SHARED-KEY', () => {
  const a = rng.draw('ff-shared', 0, 0, 0, ['in', 0, 0], 'decision', 'B0-8');
  const b = rng.draw('ff-shared', 0, 0, 0, ['in', 0, 0], 'decision', 'B1-8');
  if (a !== b) throw Object.assign(new Error('COG-A00-SHARED-KEY: architecture id split a shared key'), { code: 'COG-A00-SHARED-KEY' });
});

plant('A00-07 plants', 'sequential cursor', 'COG-A00-ORDER', () => {
  const order = rng.lociOf('B1-8');
  const seq = list => {
    let s = 31;
    const out = new Map();
    for (const locus of list) {
      s = (s * 1664525 + 1013904223) >>> 0;
      out.set(JSON.stringify(locus), s / 4294967296);
    }
    return out;
  };
  const forward = seq(order);
  const reversed = seq(order.slice().reverse());
  for (const [k, v] of forward) {
    if (!Object.is(v, reversed.get(k))) throw Object.assign(new Error('COG-A00-ORDER: a cursor gives one locus two values'), { code: 'COG-A00-ORDER' });
  }
});

plant('A00-07 plants', 'frozen mutation', 'COG-A00-FROZEN', () => {
  rng.assertFrozenDraw('B1-Z', ['rec', 1, 1]);
});

finish(state, outPath('a00-07.json'));
