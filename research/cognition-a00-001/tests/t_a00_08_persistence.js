/* A00-08 — persistence.
 * Versioned records at every registered width, exact continuation, the stored/start counter split,
 * explicit non-resumable records, declared signed-zero canonicalisation, and the two distinct
 * rejection families: precision mismatch and Float32 overflow.
 */
'use strict';
const { makeRun, finish, outPath, need, fail, metric } = require('./lib');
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

group('A00-08 developmental contract and original types', sub => {
  const base = () => ({ kindId: 'B1-8', params: params('B1-8', 21), state: { h: new Float64Array(8), t: 0 }, development: dev('B1-8') });
  const refused = (code, mutate, label) => {
    const input = base();
    mutate(input);
    try {
      persist.build(input);
    } catch (e) {
      need(e.code === code, 'COG-A00-CODE', label + ' failed as ' + String(e.code) + ', expected ' + code);
      metric(state, 'ordinaryRejections');
      return;
    }
    fail(code, label + ' was accepted');
  };
  sub('an unregistered contract identifier is refused', () => {
    refused('COG-A00-CONTRACT', i => { i.development.contractId = 'made-up'; }, 'unregistered contract');
  });
  sub('a sensor-mask entry other than 0 or 1 is refused', () => {
    refused('COG-A00-CONTRACT', i => { i.development.allowedSensors = new Array(14).fill(1); i.development.allowedSensors[3] = 2; }, 'mask entry 2');
  });
  sub('a malformed social capability is refused', () => {
    refused('COG-A00-CONTRACT', i => { i.development.social = 'yes'; }, 'social capability');
  });
  sub('a missing or incompatible contract version is refused', () => {
    refused('COG-A00-CONTRACT', i => { i.development.contractVersion = 2; }, 'contract version 2');
  });
  sub('an untyped parameter array is refused before any coercion', () => {
    refused('COG-A00-PRECISION', i => { i.params = Array.from(i.params); }, 'plain array parameters');
  });
  sub('a getter cannot supply two different contracts between validation and serialisation', () => {
    let reads = 0;
    const development = {
      get contractId() { reads++; return reads === 1 ? 'matched-solitary' : 'prod-mask'; },
      contractVersion: 1,
      allowedSensors: new Array(14).fill(1),
      traceSpanSeconds: 5,
      social: 0,
      activeHidden: 8
    };
    const input = base();
    input.development = development;
    const rec = persist.build(input);
    need(reads === 1, 'COG-A00-CONTRACT', 'the contract was read ' + reads + ' times');
    need(rec.development.contractId === 'matched-solitary', 'COG-A00-CONTRACT', 'captured contract ' + rec.development.contractId);
    need(persist.toJSON(rec).includes('matched-solitary'), 'COG-A00-CONTRACT', 'serialised contract differs from the validated one');
  });
  sub('original and restored arms continue separately and exactly for twenty steps', () => {
    const p = params('B1-8', 22);
    const st = { h: Float64Array.from({ length: 8 }, (_, i) => (i % 2 ? 0.2 : -0.3)), t: 9 };
    const rec = persist.build({ kindId: 'B1-8', params: p, state: st, development: dev('B1-8') });
    const back = persist.fromJSON(persist.toJSON(rec));
    need(back.state !== st, 'COG-A00-ALIAS', 'the restored arm reuses the original state object');
    const integrations = [new Float64Array(8).fill(1), Float64Array.from([1, 1, 0.5, 0, 1, 1, 1, 1])];
    let a = { h: Float64Array.from(st.h), t: st.t };
    let b = { h: Float64Array.from(back.state.h), t: back.state.t };
    for (let step = 0; step < 20; step++) {
      const v = values(step + 20);
      const integ = integrations[step % 2];
      const ra = evaluate('B1-8', p, a, v, { A: 8, integrity: integ });
      const rb = evaluate('B1-8', back.params, b, v, { A: 8, integrity: Float64Array.from(integ) });
      need(Object.is(ra.outputs[0], rb.outputs[0]) && Object.is(ra.outputs[1], rb.outputs[1]), 'COG-A00-NUM', 'step ' + step + ' outputs');
      for (let h = 0; h < 8; h++) need(Object.is(ra.state.h[h], rb.state.h[h]), 'COG-A00-NUM', 'step ' + step + ' slot ' + h);
      need(ra.state.t === rb.state.t, 'COG-A00-COUNTER', 'step ' + step + ' counter');
      a = ra.state;
      b = rb.state;
    }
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
