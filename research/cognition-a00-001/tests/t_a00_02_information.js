/* A00-02 — information contract.
 * Channels, call gating, contract independence from width, raw and masked streams, and the
 * adapter half of production parity: the same raw observation through the production sense mask.
 */
'use strict';
const { makeRun, finish, outPath, need, fail } = require('./lib');
const obs = require('../lib/observation');
const { evaluate } = require('../lib/evaluator');
const { getKind } = require('../lib/registry');
const { offsets } = require('../lib/layout');
const { makeOracles } = require('../lib/oracle');
const Sim = require('../../../sim.js');

const { state, group, plant } = makeRun('A00-02');
const oracles = makeOracles();

group('A00-02 named channels', sub => {
  sub('the 14 channel names and order match the production senses', () => {
    need(obs.CHANNELS.length === 14, 'COG-A00-CHANNEL', 'channel count');
    need(Sim.SENSES.length === 14, 'COG-A00-CHANNEL', 'production sense count');
    for (let i = 0; i < 14; i++) need(obs.CHANNELS[i] === Sim.SENSES[i].id, 'COG-A00-CHANNEL', 'channel ' + i + ': ' + obs.CHANNELS[i] + ' vs ' + Sim.SENSES[i].id);
  });
});

group('A00-02 production sensory adapter', sub => {
  for (const A of [3, 4, 6, 8]) {
    for (const soc of [0, 1]) {
      sub('prod-mask equals senseMask at A=' + A + ' soc=' + soc, () => {
        const ours = obs.prodMask(A, soc);
        const prod = Sim.senseMask(A, soc);
        for (let i = 0; i < 14; i++) need(Object.is(ours[i], prod[i]), 'COG-A00-CHANNEL', 'index ' + i + ' ours ' + ours[i] + ' prod ' + prod[i]);
      });
    }
  }
  sub('senses enabled: 8/8/10/12 without social, 8/10/12/14 with', () => {
    const count = (A, soc) => Array.from(obs.prodMask(A, soc)).reduce((a, b) => a + b, 0);
    need(count(3, 1) === 8 && count(3, 0) === 8, 'COG-A00-CHANNEL', 'A=3');
    need(count(4, 1) === 10 && count(4, 0) === 8, 'COG-A00-CHANNEL', 'A=4');
    need(count(6, 1) === 12 && count(6, 0) === 10, 'COG-A00-CHANNEL', 'A=6');
    need(count(8, 1) === 14 && count(8, 0) === 12, 'COG-A00-CHANNEL', 'A=8');
  });
  sub('a raw observation through the production mask reproduces the production evaluator', () => {
    const kind = getKind('B0-8');
    const o = offsets(kind.H);
    const p = new Float64Array(kind.parameterCount);
    for (let i = 0; i < p.length; i++) p[i] = Math.sin(i * 0.7) * 0.3;
    const raw = Array.from({ length: 14 }, (_, i) => Math.cos(i * 1.1) * 0.7);
    const integrity = new Float64Array(kind.H).fill(1);
    for (const A of [3, 4, 6, 8]) {
      const cond = { contractId: 'prod-mask', A, soc: 1, traceSpanSeconds: 5 };
      const masked = obs.apply(raw, cond);
      const ours = evaluate('B0-8', p, null, masked.values, { A, integrity }).outputs;
      const prod = oracles.run(p, masked.values, A).brainRun;
      need(Object.is(ours[0], prod[0]) && Object.is(ours[1], prod[1]), 'COG-A00-CHANNEL', 'A=' + A);
      void o;
    }
  });
});

group('A00-02 declared contracts', sub => {
  sub('matched-solitary enables all non-call channels and no calls', () => {
    const m = obs.contractMask({ contractId: 'matched-solitary', A: 6, traceSpanSeconds: 5 });
    need(m.length === 14, 'COG-A00-CHANNEL', 'length');
    for (const i of obs.CALL) need(m[i] === 0, 'COG-A00-LEAK', 'call channel enabled');
    need(m[8] === 1 && m[9] === 1, 'COG-A00-CHANNEL', 'traces should be on with a positive span');
    need(Array.from(m).reduce((a, b) => a + b, 0) === 12, 'COG-A00-CHANNEL', 'enabled count');
  });
  sub('span zero removes both trace channels', () => {
    const m = obs.contractMask({ contractId: 'matched-solitary', A: 8, traceSpanSeconds: 0 });
    need(m[8] === 0 && m[9] === 0, 'COG-A00-CHANNEL', 'trace channels');
  });
  sub('no-trace zeros both trace channels', () => {
    const m = obs.contractMask({ contractId: 'no-trace', A: 8, traceSpanSeconds: 5 });
    need(m[8] === 0 && m[9] === 0, 'COG-A00-LEAK', 'trace channels');
  });
  sub('the contract does not depend on the allocated width', () => {
    obs.assertContract(c => obs.contractMask(c));
  });
  sub('raw and masked streams are both hashed and differ when a channel is masked out', () => {
    const raw = Array.from({ length: 14 }, (_, i) => i / 14);
    const r = obs.apply(raw, { contractId: 'matched-solitary', A: 8, traceSpanSeconds: 5 });
    need(r.rawSha256 !== r.maskedSha256, 'COG-A00-CHANNEL', 'hashes are equal although calls are masked out');
    need(r.values[10] === 0 && r.values[11] === 0, 'COG-A00-LEAK', 'call values survived');
  });
});

group('A00-02 unknown contract', sub => {
  sub('an unregistered contract id is rejected', () => {
    try { obs.contractMask({ contractId: 'all-14', A: 8 }); } catch (e) { need(e.code === 'COG-A00-CONTRACT', 'COG-A00-CODE', String(e.code)); return; }
    fail('COG-A00-CONTRACT', 'unknown contract accepted');
  });
});

plant('A00-02 plants', 'width-dependent mask', 'COG-A00-CONTRACT', () => {
  obs.assertContract(c => {
    const A = c.allocatedHidden || c.A || 8;
    const m = new Float64Array(14).fill(1);
    for (const i of obs.CALL) m[i] = 0;
    if (A < 8) m[8] = m[9] = 0;
    return m;
  });
});

plant('A00-02 plants', 'call leak', 'COG-A00-LEAK', () => {
  obs.assertContract(() => {
    const m = new Float64Array(14).fill(1);
    return m;
  });
});

plant('A00-02 plants', 'swapped indices', 'COG-A00-CHANNEL', () => {
  const raw = Array.from({ length: 14 }, (_, i) => i / 14);
  const m = obs.prodMask(3, 1);
  const swapped = Float64Array.from(m);
  const t = swapped[0];
  swapped[0] = swapped[8];
  swapped[8] = t;
  const prod = Sim.senseMask(3, 1);
  for (let i = 0; i < 14; i++) {
    if (!Object.is(swapped[i], prod[i])) throw Object.assign(new Error('COG-A00-CHANNEL: swapped at ' + i), { code: 'COG-A00-CHANNEL' });
  }
  void raw;
});

finish(state, outPath('a00-02.json'));
