// The rendered-frame diagnostics contract, tested without a browser (VISUAL-002 M1 diagnosis correction).
//
// The record is built by the real recorder (vis3d-frame-record.js) and checked by the real verifier
// (tests/rendered-frame.js). Matrices are read back out of a buffer exactly as production reads them out of
// `InstancedMesh.instanceMatrix.array`, so the "defective submission" case below plants its fault in the write path
// rather than in a hand-written comparison row.
const fs = require('fs'), path = require('path');
const T = require('./lib.js'), { check, done } = T;
const CORE = require('../vis3d-surface-core.js');
const RF = require('./rendered-frame.js');

const WIN = {
  n: 5, cell: 4, size: 16, centre: 0.4, min: 0, max: 0.4,
  heights: Float32Array.from(Array.from({ length: 25 }, (_, i) => ((i * 7) % 5) / 10))
};
const agent = (id, dx, dy, th) => ({ id, x: CORE.PATCH_W / 2 + (dx || 0), y: CORE.PATCH_H / 2 + (dy || 0), th: th || 0.3 });
const OUTSIDE = { id: 90, x: 0.5, y: 0.5, th: 0 };   /* outside the central crop */
const PARTS = [{ shape: 'body', pos: [0, 0.5, 0] }, { shape: 'head', pos: [0, 1, 0.2] }];
const ry = r => { const c = Math.cos(r), s = Math.sin(r); return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]; };

/**
 * Build one frame through the real recorder. `put` is the write path: production calls `mesh.setMatrixAt`, so a
 * defective write path is modelled by corrupting the matrix as it lands in the buffer.
 */
function buildFrame(rec, agents, o) {
  const opt = o || {};
  const buffer = { array: new Float32Array(256 * 16) };
  const put = opt.put || ((i, m, buf) => { for (let k = 0; k < 16; k++) buf.array[i * 16 + k] = m[k]; });
  const counts = {};
  rec.begin({ time: 2.5, win: WIN, winKey: 'win-1', agents });
  for (const a of agents) {
    const slot = rec.agent(a);
    if (opt.cropLie === a.id) { rec.outcome(slot, 'cropped'); continue; }
    const visible = CORE.patchVisible(a.x, a.y);
    if (!visible && opt.submitHidden !== a.id) { rec.outcome(slot, 'cropped'); continue; }
    if (opt.omit === a.id) { rec.outcome(slot, 'capacity'); continue; }
    const g = RF.expectedGroup(a, WIN, CORE);
    let wrote = 0;
    for (const p of PARTS) {
      const i = counts[p.shape] || 0;
      const local = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, p.pos[0], p.pos[1], p.pos[2], 1];
      let world = RF.mul4(g, local);
      if (opt.displace === a.id) world = world.map((v, k) => (k === 12 ? v + 0.05 : v));
      if (opt.rotate === a.id) world = RF.mul4(RF.mul4(g, ry(0.03)), local);
      if (opt.nan === a.id) world = world.map((v, k) => (k === 13 ? NaN : v));
      put(i, world, buffer);
      rec.submit(slot, a.id, p.shape, i, local, buffer.array, i);
      counts[p.shape] = i + 1;
      wrote++;
    }
    if (opt.dup === a.id) {
      const i = counts.body;
      const local = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0.6, 0, 1];
      put(i, RF.mul4(g, local), buffer);
      rec.submit(slot, a.id, 'body', i, local, buffer.array, i);
      counts.body = i + 1;
      wrote++;
    }
    rec.outcome(slot, wrote ? 'submitted' : 'capacity');
  }
  return rec.snapshot('win-1');
}

(async () => {
  const { createFrameRecorder } = await import('../vis3d-frame-record.js');
  const rec = () => createFrameRecorder({ maxAgents: 32, maxInstances: 256 });
  const okAgents = [agent(1, 2.5, 1.5), agent(2, -3.5, 2.5), OUTSIDE];
  const good = buildFrame(rec(), okAgents);
  const v0 = RF.verify(good, CORE, { frameId: good.frameId });
  check('The matrices the renderer submitted match the agents (read back from the buffer)', v0.failures.length === 0, '0 failures', v0.failures.length + ' — ' + RF.describe(v0));
  check('Every visible agent submitted an instance, and the cropped one did not', v0.stats.submitted === 2 && v0.stats.cropped === 1 && v0.stats.instances === 4, '2 visible / 1 cropped / 4 instances', JSON.stringify(v0.stats));
  check('A frame with no agents is faithfully empty', RF.verify(buildFrame(rec(), []), CORE, {}).failures.length === 0, '0 failures', 'ok');

  { const f = buildFrame(rec(), okAgents, { displace: 1 });
    const v = RF.verify(f, CORE, { frameId: f.frameId });
    check('A deliberately displaced submitted instance fails', v.failures.some(x => x.code === 'transform'), 'transform', RF.describe(v)); }
  { const f = buildFrame(rec(), okAgents, { rotate: 2 });
    const v = RF.verify(f, CORE, { frameId: f.frameId });
    check('A deliberately rotated submitted instance fails', v.failures.some(x => x.code === 'transform'), 'transform', RF.describe(v)); }
  { const f = buildFrame(rec(), okAgents, { omit: 1 });
    const v = RF.verify(f, CORE, { frameId: f.frameId });
    check('A visible agent that submitted nothing fails as an omission', v.failures.some(x => x.code === 'omitted'), 'omitted', RF.describe(v)); }
  { const f = buildFrame(rec(), okAgents, { dup: 2 });
    const v = RF.verify(f, CORE, { frameId: f.frameId });
    check('A duplicate agent part identity fails', v.failures.some(x => x.code === 'duplicate'), 'duplicate', RF.describe(v)); }
  { const f = buildFrame(rec(), okAgents, { cropLie: 1 });
    const v = RF.verify(f, CORE, { frameId: f.frameId });
    check('Calling a visible agent cropped fails', v.failures.some(x => x.code === 'crop'), 'crop', RF.describe(v)); }
  { const f = buildFrame(rec(), [agent(1), OUTSIDE], { submitHidden: OUTSIDE.id });
    const v = RF.verify(f, CORE, { frameId: f.frameId });
    check('Submitting an agent outside the crop fails', v.failures.some(x => x.code === 'crop'), 'crop', RF.describe(v)); }
  { const f = buildFrame(rec(), okAgents, { nan: 1 });
    const v = RF.verify(f, CORE, { frameId: f.frameId });
    check('A non-finite matrix component fails', v.failures.some(x => x.code === 'nonfinite'), 'nonfinite', RF.describe(v)); }
  { const f = good;
    const v = RF.verify(f, CORE, { frameId: f.frameId - 1 });
    check('A comparison naming an older frame fails as stale', v.failures.some(x => x.code === 'stale'), 'stale', RF.describe(v)); }

  /* The planted defect is in the submission write path, not in the expectation: every matrix is composed correctly and
     corrupted as it lands in the instance buffer, which is the only thing the diagnostic reads. */
  { const recBad = rec();
    const f = buildFrame(recBad, okAgents, { put: (i, m, buf) => { for (let k = 0; k < 16; k++) buf.array[i * 16 + k] = (k === 12 ? m[k] + 0.08 : m[k]); } });
    const v = RF.verify(f, CORE, { frameId: f.frameId });
    check('A defect planted in the instance write path is caught by the readback', v.failures.some(x => x.code === 'transform'), 'transform', RF.describe(v)); }

  { const r = rec();
    const a = buildFrame(r, okAgents), b = r.snapshot('win-1');
    a.inputs[0].x = 999; a.captured[0].world[12] = 999;
    const c = r.snapshot('win-1');
    check('Repeated diagnostic reads return the same frame and cannot corrupt it', JSON.stringify(b) === JSON.stringify(c) && b.frameId === c.frameId, 'identical copies', 'frame ' + b.frameId); }

  { const st = CORE.agentState(); CORE.agentPose(st, agent(1), 0.016, WIN);
    const before = JSON.stringify({ phase: st.phase, x: st.x, y: st.y, moving: st.moving });
    const r = rec(); const f = buildFrame(r, okAgents);
    for (let i = 0; i < 5; i++) { r.snapshot('win-1'); RF.verify(f, CORE, {}); }
    const after = JSON.stringify({ phase: st.phase, x: st.x, y: st.y, moving: st.moving });
    check('Reading diagnostics leaves animation state untouched', before === after, before, after); }

  { const src = fs.readFileSync(path.join(__dirname, '..', 'vis3d-surface.js'), 'utf8');
    const dbg = (src.match(/debug\(\)\s*\{([\s\S]*?)\n    \},/) || [])[1] || '';
    check('The debug hook no longer recomputes poses or reads the animation state', !/fidelityRows|agentPose|states/.test(dbg), 'no pose recomputation', dbg.trim().split('\n')[0]);
    check('The record is read back from the instance buffer that was written', /instanceMatrix\.array/.test(src), 'instanceMatrix.array', 'found'); }

  { const small = createFrameRecorder({ maxAgents: 2, maxInstances: 3 });
    const f = buildFrame(small, [agent(1), agent(2), agent(3), agent(4)]);
    const v = RF.verify(f, CORE, { frameId: f.frameId, requireComplete: true });
    check('Storage stays bounded and overflow is reported, not hidden',
      f.captured.length === 3 && f.truncated === true && f.dropped.instances > 0 && v.failures.some(x => x.code === 'truncated'),
      '3 instances, truncated', JSON.stringify({ kept: f.captured.length, dropped: f.dropped, caps: f.caps })); }

  done();
})().catch(err => { console.error('TEST ERROR', err && err.stack || err); process.exitCode = 1; });
