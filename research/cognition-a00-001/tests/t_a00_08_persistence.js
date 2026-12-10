/* A00-08 — persistence.
 * Versioned records at every registered width, exact continuation, the stored/start counter split,
 * explicit non-resumable records, declared signed-zero canonicalisation, and the two distinct
 * rejection families: precision mismatch and Float32 overflow.
 */
'use strict';
const { makeRun, finish, outPath, need, fail } = require('./lib');
const { evaluate } = require('../lib/evaluator');
const { getKind, kinds } = require('../lib/registry');
const { offsets } = require('../lib/layout');
const persist = require('../lib/persistence');

const { state, group, plant } = makeRun('A00-08');

function params(kindId, seed) {
  const k = getKind(kindId);
  const p = new Float32Array(k.parameterCount);
  let s = (seed * 2654435761) >>> 0;
  for (let i = 0; i < p.length; i++) {
    s = (s * 1664525 + 1013904223) >>> 0;
    p[i] = (s / 4294967296) * 2 - 1;
  }
  return p;
}

function dev(kindId) {
  const k = getKind(kindId);
  return {
    contractId: 'matched-solitary', contractVersion: 1,
    allowedSensors: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 1, 1],
    traceSpanSeconds: 5, social: 0, activeHidden: k.H
  };
}

function values(seed) {
  let s = (seed * 40503 + 11) >>> 0;
  const v = new Float64Array(14);
  for (let i = 0; i < 14; i++) {
    s = (s * 1664525 + 1013904223) >>> 0;
    v[i] = (s / 4294967296) * 2 - 1;
  }
  return v;
}

group('A00-08 round trip', sub => {
  for (const id of kinds()) {
    sub(id + ' round trip and continuation', () => {
      const k = getKind(id);
      const p = params(id, 3);
      if (k.frozenRec) {
        for (let i = 17 * k.H + 2; i < k.parameterCount; i++) p[i] = 0;
      }
      const st = k.recurrence ? { h: Float64Array.from({ length: k.H }, (_, i) => (i % 2 ? 0.25 : -0.25)), t: 7 } : null;
      const rec = persist.build({ kindId: id, params: p, state: st, development: dev(id) });
      const text = persist.toJSON(rec);
      const back = persist.fromJSON(text);
      need(back.params.length === k.parameterCount, 'COG-A00-LEN', id + ' parameter count');
      for (let i = 0; i < back.params.length; i++) need(Object.is(back.params[i], p[i]), 'COG-A00-PRECISION', id + ' parameter ' + i);
      need(back.record.development.contractId === 'matched-solitary', 'COG-A00-CONTRACT', id + ' contract lost');
      need(back.record.activeHidden === k.H, 'COG-A00-A', id + ' active width lost');
      if (k.recurrence) {
        need(back.state.t === 7, 'COG-A00-COUNTER', id + ' counter lost');
        /* continuation: five steps from the restored record equal five steps from the original */
        let a = { h: Float64Array.from(st.h), t: st.t };
        let b = back.state;
        for (let step = 0; step < 5; step++) {
          const v = values(step + 1);
          const ra = evaluate(id, p, a, v, { A: k.H, integrity: back.integrity });
          const rb = evaluate(id, back.params, b, v, { A: k.H, integrity: back.integrity });
          need(Object.is(ra.outputs[0], rb.outputs[0]) && Object.is(ra.outputs[1], rb.outputs[1]), 'COG-A00-NUM', id + ' step ' + step);
          a = ra.state;
          b = rb.state;
        }
      } else {
        need(back.record.state === null, 'COG-A00-RECORD', id + ' stateless record carries state');
        need(back.record.resumable === false, 'COG-A00-RESUMABLE', id + ' stateless record is resumable');
      }
    });
  }
});

group('A00-08 signed zero', sub => {
  sub('a -0 parameter is canonicalised to +0 by JSON, as declared', () => {
    const k = getKind('B0-8');
    const p = params('B0-8', 4);
    p[0] = -0;
    const rec = persist.build({ kindId: 'B0-8', params: p, state: null, development: dev('B0-8') });
    need(Object.is(p[0], -0), 'COG-A00-NUM', 'precondition: the typed array holds -0');
    const back = persist.fromJSON(persist.toJSON(rec));
    need(Object.is(back.params[0], 0) && !Object.is(back.params[0], -0), 'COG-A00-NUM', 'canonical form is not +0');
    need(Object.is(back.params[1], p[1]), 'COG-A00-NUM', 'a neighbouring value changed');
    void k;
  });
});

group('A00-08 counters', sub => {
  sub('the terminal counter may be stored but not started from', () => {
    const k = getKind('B1-8');
    const p = params('B1-8', 5);
    const terminal = { h: new Float64Array(8), t: Number.MAX_SAFE_INTEGER };
    const rec = persist.build({ kindId: 'B1-8', params: p, state: terminal, development: dev('B1-8') });
    persist.validate(rec);
    try {
      evaluate('B1-8', p, terminal, values(1), { A: 8, integrity: new Float64Array(8).fill(1) });
    } catch (e) {
      need(e.code === 'COG-A00-COUNTER', 'COG-A00-CODE', String(e.code));
      return;
    }
    fail('COG-A00-COUNTER', 'a step started from the terminal counter');
  });
  sub('a step from MAX-1 stores the terminal value and then refuses', () => {
    const p = params('B1-8', 6);
    const integ = new Float64Array(8).fill(1);
    const before = { h: new Float64Array(8), t: Number.MAX_SAFE_INTEGER - 1 };
    const r = evaluate('B1-8', p, before, values(2), { A: 8, integrity: integ });
    need(r.state.t === Number.MAX_SAFE_INTEGER, 'COG-A00-COUNTER', 'successor is not terminal');
    try {
      evaluate('B1-8', p, r.state, values(3), { A: 8, integrity: integ });
    } catch (e) {
      need(e.code === 'COG-A00-COUNTER', 'COG-A00-CODE', String(e.code));
      return;
    }
    fail('COG-A00-COUNTER', 'the terminal state accepted another step');
  });
});

group('A00-08 non-resumable record', sub => {
  sub('a genome-only record validates and refuses continuation', () => {
    const rec = persist.build({ kindId: 'B1-8', params: params('B1-8', 7), state: { h: new Float64Array(8).fill(0.1), t: 4 }, development: dev('B1-8') });
    const g = persist.genomeOnly(rec);
    persist.validate(g);
    need(g.state === null && g.resumable === false, 'COG-A00-RESUMABLE', 'genome-only record still resumable');
    try {
      persist.assertResumable(g);
    } catch (e) {
      need(e.code === 'COG-A00-RESUMABLE', 'COG-A00-CODE', String(e.code));
      return;
    }
    fail('COG-A00-RESUMABLE', 'a genome-only record was continued');
  });
});

group('A00-08 rejection families', sub => {
  const base = () => persist.build({ kindId: 'B0-8', params: params('B0-8', 8), state: null, development: dev('B0-8') });
  sub('precision mismatch is not an overflow', () => {
    const rec = base();
    rec.precision = 'f64';
    const p = Float32Array.from(rec.params);
    rec.params = Array.from(p);
    rec.precision = 'f32';
    const bad = JSON.parse(JSON.stringify(rec));
    bad.params[0] = 1 + 2 ** -30; /* not representable in f32 */
    try { persist.validate(bad); } catch (e) { need(e.code === 'COG-A00-PRECISION', 'COG-A00-CODE', String(e.code)); return; }
    fail('COG-A00-PRECISION', 'a false f32 declaration was accepted');
  });
  sub('Float32 overflow is its own code', () => {
    const bad = base();
    bad.params[0] = 1e300;
    try { persist.validate(bad); } catch (e) { need(e.code === 'COG-A00-F32-OVERFLOW', 'COG-A00-CODE', String(e.code)); return; }
    fail('COG-A00-F32-OVERFLOW', 'an overflowing f32 parameter was accepted');
  });
  sub('a wrong record version is rejected', () => {
    const bad = base();
    bad.recordVersion = 2;
    try { persist.validate(bad); } catch (e) { need(e.code === 'COG-A00-RECORD', 'COG-A00-CODE', String(e.code)); return; }
    fail('COG-A00-RECORD', 'version 2 accepted');
  });
  sub('B1-Z with a nonzero recurrent weight is rejected', () => {
    const k = getKind('B1-Z');
    const p = new Float32Array(k.parameterCount);
    p[offsets(k.H).REC] = 0.1;
    try { persist.build({ kindId: 'B1-Z', params: p, state: { h: new Float64Array(8), t: 0 }, development: dev('B1-Z') }); } catch (e) { need(e.code === 'COG-A00-FROZEN', 'COG-A00-CODE', String(e.code)); return; }
    fail('COG-A00-FROZEN', 'a nonzero frozen weight was accepted');
  });
});

plant('A00-08 plants', 'unsafe counter', 'COG-A00-COUNTER', () => {
  const p = params('B1-8', 9);
  const rec = persist.build({ kindId: 'B1-8', params: p, state: { h: new Float64Array(8), t: 3 }, development: dev('B1-8') });
  rec.state.t = 2 ** 53;
  persist.validate(rec);
});

plant('A00-08 plants', 'terminal advance', 'COG-A00-COUNTER', () => {
  const p = params('B1-8', 10);
  const integ = new Float64Array(8).fill(1);
  evaluate('B1-8', p, { h: new Float64Array(8), t: Number.MAX_SAFE_INTEGER }, values(4), { A: 8, integrity: integ });
});

finish(state, outPath('a00-08.json'));
