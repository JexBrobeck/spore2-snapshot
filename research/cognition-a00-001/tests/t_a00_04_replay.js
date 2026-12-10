/* A00-04 — observation replay.
 * Two paired histories, the same decision input when no trace is present, opposite truth. Fixed
 * sequence hashes across arms and duplicate runs; the oracle rejects before any score is computed.
 */
'use strict';
const { makeRun, finish, outPath, need, fail } = require('./lib');
const obs = require('../lib/observation');

const { state, group, plant } = makeRun('A00-04');

function history(seed, n) {
  let s = (seed >>> 0) || 1;
  const rnd = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
  const rows = [];
  for (let k = 0; k < n; k++) rows.push(Array.from({ length: 14 }, (_, i) => (rnd() * 2 - 1) * (i < 8 ? 1 : 0.5)));
  return rows;
}

function arm(rows, truth) {
  const seq = rows.map(v => obs.apply(v, { contractId: 'no-trace', A: 8, traceSpanSeconds: 0 }).values);
  return { values: seq, truth, sequenceHash: obs.sequenceHash(seq) };
}

group('A00-04 paired histories', sub => {
  sub('a no-trace pair receives byte-equal observations', () => {
    const rows = history(11, 16);
    const a = arm(rows, 1);
    const b = arm(rows, 0);
    need(a.sequenceHash === b.sequenceHash, 'COG-A00-REPLAY', 'arm hashes differ');
    need(a.values.length === 16, 'COG-A00-REPLAY', 'sequence length');
    for (let i = 0; i < 14; i++) need(a.values[0][i] === b.values[0][i], 'COG-A00-REPLAY', 'row 0 value ' + i);
    need(a.values[0][10] === 0 && a.values[0][11] === 0, 'COG-A00-LEAK', 'call channel is not zero in no-trace');
  });
  sub('opposite truths on identical observations are rejected before scoring', () => {
    const rows = history(12, 4);
    const a = arm(rows, 1);
    const b = arm(rows, 0);
    let scoreComputed = false;
    try {
      obs.assertPaired([{ values: a.values[0], truth: a.truth }, { values: b.values[0], truth: b.truth }]);
      scoreComputed = true;
    } catch (e) {
      need(e.code === 'COG-A00-REPLAY', 'COG-A00-CODE', String(e.code));
    }
    need(scoreComputed === false, 'COG-A00-REPLAY', 'scoring ran before rejection');
  });
  sub('a duplicate run gives the same sequence hash', () => {
    const a = arm(history(13, 32), 1);
    const b = arm(history(13, 32), 1);
    need(a.sequenceHash === b.sequenceHash, 'COG-A00-REPLAY', 'duplicate hash differs');
  });
  sub('matched arms with the same truth are accepted', () => {
    const rows = history(14, 8);
    const a = arm(rows, 1);
    const b = arm(rows, 1);
    obs.assertPaired([{ values: a.values[0], truth: a.truth }, { values: b.values[0], truth: b.truth }]);
  });
  sub('supported trace changes the hash, so the condition is visible', () => {
    const rows = history(15, 8);
    const off = obs.sequenceHash(rows.map(v => obs.apply(v, { contractId: 'no-trace', A: 8 }).values));
    const on = obs.sequenceHash(rows.map(v => obs.apply(v, { contractId: 'matched-solitary', A: 8, traceSpanSeconds: 5 }).values));
    need(off !== on, 'COG-A00-REPLAY', 'trace on and off hash the same');
  });
});

group('A00-04 sequence hashes', sub => {
  sub('one changed value changes the hash', () => {
    const rows = history(16, 8);
    const a = obs.sequenceHash(rows);
    const b = rows.slice();
    b[3] = b[3].slice();
    b[3][2] += 1e-12;
    need(obs.sequenceHash(b) !== a, 'COG-A00-REPLAY', 'hash did not change');
  });
});

plant('A00-04 plants', 'mutated observation between arms', 'COG-A00-REPLAY', () => {
  const rows = history(21, 4);
  const a = obs.apply(rows[0], { contractId: 'no-trace', A: 8 }).values;
  const b = obs.apply(rows[0], { contractId: 'no-trace', A: 8 }).values;
  b[1] += 1e-9;
  obs.assertPaired([{ values: a, truth: 1 }, { values: b, truth: 0 }]);
});

plant('A00-04 plants', 'cue leaked through a no-trace arm', 'COG-A00-LEAK', () => {
  const rows = history(22, 4);
  const leaked = obs.apply(rows[0], { contractId: 'no-trace', A: 8 }).values.slice();
  leaked[8] = 0.5;
  for (const i of obs.TRACE) {
    if (leaked[i] !== 0) throw Object.assign(new Error('COG-A00-LEAK: trace channel ' + obs.CHANNELS[i] + ' carries a cue'), { code: 'COG-A00-LEAK' });
  }
});

finish(state, outPath('a00-04.json'));
