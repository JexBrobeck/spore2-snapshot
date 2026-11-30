// The rendered-frame diagnostics contract, tested without a browser (VISUAL-002 M1 diagnosis correction).
//
// Every body plan below comes from the production descriptors (`vis3d-surface-core.js` → `modelSpec`), not from a
// simplified body/head stand-in, so repeated categories — four legs, two eyes, two wings, three fins — are exercised
// exactly as the renderer meets them. Matrices are written into a buffer and read back out, as production does.
const fs = require('fs'), path = require('path');
const T = require('./lib.js'), { check, done } = T;
const CORE = require('../vis3d-surface-core.js');
const RF = require('./rendered-frame.js');

const WIN = {
  n: 5, cell: 4, size: 16, centre: 0.4, min: 0, max: 0.4,
  heights: Float32Array.from(Array.from({ length: 25 }, (_, i) => ((i * 7) % 5) / 10))
};
const SPECIES = {
  quad: { id: 61, name: 'quad', animal: true, diet: 'herb', color: [150, 120, 100], L: { limbs: 2, ends: 2, tail: 1, reach: 3, eyes: 1, skin: 1, size: 1 } },
  quadPlain: { id: 64, name: 'quad2', animal: true, diet: 'herb', color: [140, 130, 110], L: { limbs: 2, ends: 0, tail: 1, reach: 0, eyes: 1, skin: 1, size: 1 } },
  wing: { id: 62, name: 'wing', animal: true, diet: 'carn', color: [140, 110, 90], L: { limbs: 3, ends: 0, tail: 1, reach: 0, eyes: 1, skin: 0, size: 1 } },
  fin: { id: 63, name: 'fin', animal: true, diet: 'herb', color: [110, 130, 140], L: { limbs: 1, ends: 0, tail: 0, reach: 0, eyes: 1, skin: 0, size: 1 } }
};
const at = (id, sp, dx, dy, th) => ({ id, sp, x: CORE.PATCH_W / 2 + (dx || 0), y: CORE.PATCH_H / 2 + (dy || 0), th: th || 0.3 });
const OUTSIDE = { id: 90, sp: SPECIES.quadPlain, x: 0.5, y: 0.5, th: 0 };
const codes = v => v.failures.map(f => f.code);
const structural = v => v.failures.filter(f => f.code !== 'unsupported');
const shapeOf = (spec, shape) => spec.parts.filter(p => p.shape === shape).length;

/** Build one frame the way production does: every descriptor part with a mesh category is composed and submitted. */
function buildFrame(rec, agents, o) {
  const opt = o || {};
  const buffer = { array: new Float32Array(4096 * 16) };
  const put = opt.put || ((i, m, buf) => { for (let k = 0; k < 16; k++) buf.array[i * 16 + k] = m[k]; });
  const counts = {};
  rec.begin({ time: 2.5, win: WIN, winKey: 'win-1', focus: 7, tierCap: 160, agents });
  for (const a of agents) {
    const slot = rec.agent(a);
    if (opt.cropLie === a.id) { rec.outcome(slot, 'cropped'); continue; }
    if (!CORE.patchVisible(a.x, a.y)) { rec.outcome(slot, 'cropped'); continue; }
    if (opt.omit === a.id) { rec.outcome(slot, 'capacity'); continue; }
    const spec = CORE.modelSpec(a.sp), g = RF.expectedGroup(a, WIN, CORE);
    let wrote = 0;
    for (let pi = 0; pi < spec.parts.length; pi++) {
      const p = spec.parts[pi];
      if (!RF.MESH_SHAPES.includes(p.shape)) continue;          /* no mesh category: production skips it too */
      if (opt.dropPart === a.id + ':' + pi) continue;            /* planted missing anatomy */
      const i = opt.gap && pi === 0 ? 1 : (counts[p.shape] || 0);
      const local = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, p.pos[0], p.pos[1], p.pos[2], 1];
      let world = RF.mul4(g, local);
      if (opt.displace === a.id) world = world.map((v, k) => (k === 12 ? v + 0.05 : v));
      if (opt.rotate === a.id) world = RF.mul4(RF.mul4(g, [0.99955, 0, -0.03, 0, 0, 1, 0, 0, 0.03, 0, 0.99955, 0, 0, 0, 0, 1]), local);
      if (opt.nan === a.id) world = world.map((v, k) => (k === 13 ? NaN : v));
      put(i, world, buffer);
      rec.submit(slot, a.id, pi, p.shape, i, local, buffer.array, i);
      counts[p.shape] = Math.max(counts[p.shape] || 0, i + 1);
      wrote++;
      if (opt.duplicatePart === a.id && pi === 0) {
        const j = counts[p.shape];
        put(j, world, buffer);
        rec.submit(slot, a.id, pi, p.shape, j, local, buffer.array, j);
        counts[p.shape] = j + 1; wrote++;
      }
      if (opt.slotCollide === a.id && pi === 1) rec.submit(slot, a.id, pi, p.shape, 0, local, buffer.array, 0);
    }
    rec.outcome(slot, wrote ? 'submitted' : 'capacity');
  }
  const meshes = {};
  for (const s of RF.MESH_SHAPES) meshes[s] = (counts[s] || 0) + (opt.meshBump || 0);
  rec.meshCounts(meshes);
  return rec.snapshot('win-1');
}

(async () => {
  const { createFrameRecorder } = await import('../vis3d-frame-record.js');
  const rec = () => createFrameRecorder({ maxAgents: 192, maxInstances: 6144 });
  const verdict = (label, v, code, expected) => check(label, codes(v).includes(code), expected, RF.describe(v));

  /* ---- real descriptors: repeated categories are legitimate parts ---- */
  const quadSpec = CORE.modelSpec(SPECIES.quad);
  check('The real quadruped descriptor carries four legs and two eyes',
    shapeOf(quadSpec, 'leg') === 4 && shapeOf(quadSpec, 'eye') === 2, '4 legs, 2 eyes',
    shapeOf(quadSpec, 'leg') + ' legs, ' + shapeOf(quadSpec, 'eye') + ' eyes');

  const quad = buildFrame(rec(), [at(1, SPECIES.quad, 2.5, 1.5), OUTSIDE]);
  const vq = RF.verify(quad, CORE, { frameId: quad.frameId, focus: 7 });
  check('A real quadruped with four legs and two eyes passes', structural(vq).length === 0, '0 structural failures',
    structural(vq).length + ' — ' + RF.describe({ failures: structural(vq) }));
  check('Four legs and two eyes are not mistaken for duplicate parts', !codes(vq).includes('duplicate'), 'no duplicate',
    codes(vq).filter(c => c === 'duplicate').length + ' duplicate failures');
  check('A cropped agent is not required to submit anatomy', !codes(vq).includes('missing-part'), 'no missing parts',
    codes(vq).filter(c => c === 'missing-part').length + ' missing-part failures');

  const wingSpec = CORE.modelSpec(SPECIES.wing);
  const wing = buildFrame(rec(), [at(2, SPECIES.wing, -2.5, 2.5)]);
  check('A real winged animal carries two wings and passes',
    shapeOf(wingSpec, 'wing') === 2 && structural(RF.verify(wing, CORE, { frameId: wing.frameId })).length === 0, '2 wings, 0 structural failures',
    shapeOf(wingSpec, 'wing') + ' wings, ' + structural(RF.verify(wing, CORE, { frameId: wing.frameId })).length + ' failures');

  const finSpec = CORE.modelSpec(SPECIES.fin);
  const fin = buildFrame(rec(), [at(3, SPECIES.fin, 0, -2.5)]);
  check('A real finned animal carries three fins and passes',
    shapeOf(finSpec, 'fin') === 3 && structural(RF.verify(fin, CORE, { frameId: fin.frameId })).length === 0, '3 fins, 0 structural failures',
    shapeOf(finSpec, 'fin') + ' fins');

  /* ---- the box category: a real production gap, reported not hidden ---- */
  const quadBox = shapeOf(quadSpec, 'box');
  check('A descriptor category with no mesh is reported as unsupported, not silently dropped',
    vq.stats.unsupported.box === quadBox && codes(vq).includes('unsupported'), quadBox + ' box parts reported',
    JSON.stringify(vq.stats.unsupported));
  const usedShapes = [...new Set([quadSpec, wingSpec, finSpec].flatMap(s => s.parts.map(p => p.shape)))];
  const meshless = usedShapes.filter(s => !RF.MESH_SHAPES.includes(s));
  check('The only descriptor category without a mesh is box (feet for ends=2, gill plates)',
    meshless.length === 1 && meshless[0] === 'box', 'box', meshless.join(',') || 'none');

  /* ---- planted faults ---- */
  { const f = buildFrame(rec(), [at(1, SPECIES.quad, 2.5, 1.5)], { dropPart: '1:4' });
    verdict('A missing leg is an unexpected omission, not a pass', RF.verify(f, CORE, { frameId: f.frameId }), 'missing-part', 'missing-part'); }
  { const f = buildFrame(rec(), [at(1, SPECIES.quad, 2.5, 1.5)], { duplicatePart: 1 });
    verdict('A duplicated individual part identity fails', RF.verify(f, CORE, { frameId: f.frameId }), 'duplicate', 'duplicate'); }
  { const f = buildFrame(rec(), [at(1, SPECIES.quad, 2.5, 1.5)], { slotCollide: 1 });
    verdict('A duplicate instance-buffer slot fails', RF.verify(f, CORE, { frameId: f.frameId }), 'slot-collision', 'slot-collision'); }
  { const f = buildFrame(rec(), [at(1, SPECIES.quad, 2.5, 1.5)], { gap: true });
    verdict('A gap inside the mesh count fails', RF.verify(f, CORE, { frameId: f.frameId }), 'slot-gap', 'slot-gap'); }
  { const f = buildFrame(rec(), [at(1, SPECIES.quad, 2.5, 1.5)], { meshBump: 1 });
    verdict('A mesh count that disagrees with the submitted slots fails', RF.verify(f, CORE, { frameId: f.frameId }), 'mesh-count', 'mesh-count'); }
  { const f = buildFrame(rec(), [at(1, SPECIES.quad, 2.5, 1.5)], { displace: 1 });
    verdict('A deliberately displaced submitted instance fails', RF.verify(f, CORE, { frameId: f.frameId }), 'transform', 'transform'); }
  { const f = buildFrame(rec(), [at(1, SPECIES.quad, 2.5, 1.5)], { rotate: 1 });
    verdict('A deliberately rotated submitted instance fails', RF.verify(f, CORE, { frameId: f.frameId }), 'transform', 'transform'); }
  { const f = buildFrame(rec(), [at(1, SPECIES.quad, 2.5, 1.5)], { nan: 1 });
    verdict('A non-finite matrix component fails', RF.verify(f, CORE, { frameId: f.frameId }), 'nonfinite', 'nonfinite'); }
  { const f = buildFrame(rec(), [at(1, SPECIES.quad, 2.5, 1.5)], { omit: 1 });
    verdict('A visible agent that submitted nothing fails as an omission', RF.verify(f, CORE, { frameId: f.frameId }), 'omitted', 'omitted'); }
  { const f = buildFrame(rec(), [at(1, SPECIES.quad, 2.5, 1.5)], { cropLie: 1 });
    verdict('Calling a visible agent cropped fails', RF.verify(f, CORE, { frameId: f.frameId }), 'crop', 'crop'); }
  { const f = buildFrame(rec(), [at(1, SPECIES.quad, 2.5, 1.5)]);
    verdict('A comparison naming an older frame fails as stale', RF.verify(f, CORE, { frameId: f.frameId - 1 }), 'stale', 'stale'); }
  { const f = buildFrame(rec(), [at(1, SPECIES.quad, 2.5, 1.5)]);
    verdict('A record from another patch focus fails', RF.verify(f, CORE, { frameId: f.frameId, focus: 8 }), 'wrong-patch', 'wrong-patch'); }
  { const f = buildFrame(rec(), [at(1, SPECIES.quad, 2.5, 1.5)]);
    verdict('A record from another terrain window fails', RF.verify(f, CORE, { frameId: f.frameId, winKey: 'win-2' }), 'stale-window', 'stale-window'); }

  /* ---- the planted write-path defect flows through the readback ---- */
  { const f = buildFrame(rec(), [at(1, SPECIES.quad, 2.5, 1.5)], { put: (i, m, buf) => { for (let k = 0; k < 16; k++) buf.array[i * 16 + k] = (k === 12 ? m[k] + 0.08 : m[k]); } });
    verdict('A defect planted in the instance write path is caught by the readback', RF.verify(f, CORE, { frameId: f.frameId }), 'transform', 'transform'); }

  /* ---- lifecycle, repeatability, bounds ---- */
  { const r = rec(); const f = buildFrame(r, [at(1, SPECIES.quad, 2.5, 1.5)]);
    const before = r.snapshot('win-1'); f.inputs[0].x = 999;
    check('Repeated diagnostic reads cannot corrupt the record', JSON.stringify(r.snapshot('win-1')) === JSON.stringify(before), 'identical copies', 'document unchanged');
    r.clear();
    const after = r.snapshot('');
    check('Exiting the surface clears the record', after.inputs.length === 0 && after.captured.length === 0 && after.frameId > before.frameId, 'empty, newer token',
      JSON.stringify({ inputs: after.inputs.length, instances: after.captured.length, token: after.frameId })); }
  { const st = CORE.agentState(); CORE.agentPose(st, at(1, SPECIES.quad), 0.016, WIN);
    const before = JSON.stringify({ phase: st.phase, x: st.x, y: st.y, moving: st.moving });
    const r = rec(); const f = buildFrame(r, [at(1, SPECIES.quad, 2.5, 1.5)]);
    for (let i = 0; i < 5; i++) { r.snapshot('win-1'); RF.verify(f, CORE, {}); }
    check('Reading diagnostics leaves animation state untouched', before === JSON.stringify({ phase: st.phase, x: st.x, y: st.y, moving: st.moving }), before, before); }
  { const src = fs.readFileSync(path.join(__dirname, '..', 'vis3d-surface.js'), 'utf8');
    const dbg = (src.match(/debug\(\)\s*\{([\s\S]*?)\n    \},/) || [])[1] || '';
    check('The debug hook recomputes no poses and reads no animation state', !/fidelityRows|agentPose|states/.test(dbg), 'no pose recomputation', 'clean');
    check('The record is read back from the instance buffer that was written', /instanceMatrix\.array/.test(src), 'instanceMatrix.array', 'found');
    check('The submission path clears the record when the surface exits', /recorder\.clear\(\)/.test(src), 'recorder.clear()', 'found'); }
  { const small = createFrameRecorder({ maxAgents: 2, maxInstances: 3 });
    const f = buildFrame(small, [at(1, SPECIES.quad, 1, 1), at(2, SPECIES.quad, 2, 2), at(3, SPECIES.quad, 3, 3)]);
    const v = RF.verify(f, CORE, { frameId: f.frameId, requireComplete: true });
    check('Storage stays bounded and overflow fails explicitly',
      f.captured.length === 3 && f.truncated === true && f.dropped.instances > 0 && codes(v).includes('truncated'),
      '3 instances, truncated', JSON.stringify({ kept: f.captured.length, dropped: f.dropped })); }
  { /* the real worst case, swept over every limb/ends/tail/reach/eyes/diet combination the descriptors accept */
    let worst = 0, worstPlan = '';
    for (const limbs of [0, 1, 2, 3]) for (const ends of [0, 1, 2]) for (const tail of [0, 1]) for (const reach of [0, 1, 2, 3]) for (const eyes of [0, 1]) for (const diet of ['herb', 'carn']) {
      const n = CORE.modelSpec({ id: 1, animal: true, diet, color: [1, 2, 3], L: { limbs, ends, tail, reach, eyes, skin: 1, size: 1 } }).parts.length;
      if (n > worst) { worst = n; worstPlan = 'limbs ' + limbs + ', ends ' + ends + ', tail ' + tail + ', reach ' + reach + ', eyes ' + eyes + ', ' + diet; }
    }
    const cap = createFrameRecorder({}), tier = 160;
    check('The diagnostic capacity covers the worst real body plan at the declared tier',
      cap.caps.maxAgents >= tier && cap.caps.maxInstances >= tier * worst, '>= ' + tier + ' agents and ' + (tier * worst) + ' instances',
      cap.caps.maxAgents + ' agents, ' + cap.caps.maxInstances + ' instances; worst plan ' + worst + ' parts (' + worstPlan + ')'); }

  done();
})().catch(err => { console.error('TEST ERROR', (err && err.stack) || err); process.exitCode = 1; });
