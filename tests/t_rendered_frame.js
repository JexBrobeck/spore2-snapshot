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

/** Build one frame the way production does: every descriptor part is composed and submitted through its mesh category. */
function buildFrame(rec, agents, o) {
  const opt = o || {};
  const buffer = { array: new Float32Array(4096 * 16) };
  const put = opt.put || ((i, m, buf) => { for (let k = 0; k < 16; k++) buf.array[i * 16 + k] = m[k]; });
  const counts = {};
  const win = opt.win || WIN;
  rec.begin({ time: 2.5, win: win, winKey: opt.winKey || 'win-1', focus: 7, tierCap: 160, agents });
  for (const a of agents) {
    const slot = rec.agent(a);
    if (opt.cropLie === a.id) { rec.outcome(slot, 'cropped'); continue; }
    if (!CORE.patchVisible(a.x, a.y)) { rec.outcome(slot, 'cropped'); continue; }
    if (opt.omit === a.id) { rec.outcome(slot, 'capacity'); continue; }
    const spec = CORE.modelSpec(a.sp), g = RF.expectedGroup(a, win, CORE);
    let wrote = 0;
    for (let pi = 0; pi < spec.parts.length; pi++) {
      const p = spec.parts[pi];
      const mesh = RF.MESH_ALIAS[p.shape] || p.shape;
      if (!RF.MESH_SHAPES.includes(mesh)) continue;             /* no category and no alias: production skips it */
      if (opt.dropPart === a.id + ':' + pi) continue;            /* planted missing anatomy */
      const i = opt.gap && pi === 0 ? 1 : (counts[mesh] || 0);
      const local = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, p.pos[0], p.pos[1], p.pos[2], 1];
      let world = RF.mul4(g, local);
      if (opt.displace === a.id) world = world.map((v, k) => (k === 12 ? v + 0.05 : v));
      if (opt.rotate === a.id) world = RF.mul4(RF.mul4(g, [0.99955, 0, -0.03, 0, 0, 1, 0, 0, 0.03, 0, 0.99955, 0, 0, 0, 0, 1]), local);
      if (opt.nan === a.id) world = world.map((v, k) => (k === 13 ? NaN : v));
      /* `wrongShapeAt`/`wrongMeshAt` corrupt only the two recorded identity fields, leaving the real submission alone. */
      const recShape = opt.wrongShapeAt === a.id + ':' + pi ? 'wing' : p.shape;
      const recMesh = opt.wrongMeshAt === a.id + ':' + pi ? 'body' : mesh;
      put(i, world, buffer);
      rec.submit(slot, a.id, pi, recShape, recMesh, i, local, buffer.array, i);
      counts[mesh] = Math.max(counts[mesh] || 0, i + 1);
      wrote++;
      if (opt.duplicatePart === a.id && pi === 0) {
        const j = counts[mesh];
        put(j, world, buffer);
        rec.submit(slot, a.id, pi, p.shape, mesh, j, local, buffer.array, j);
        counts[mesh] = j + 1; wrote++;
      }
      if (opt.slotCollide === a.id && pi === 1) rec.submit(slot, a.id, pi, p.shape, mesh, 0, local, buffer.array, 0);
    }
    rec.outcome(slot, wrote ? 'submitted' : 'capacity');
  }
  const meshes = {};
  for (const s of RF.MESH_SHAPES) meshes[s] = (counts[s] || 0) + (opt.meshBump || 0);
  if (opt.phantom) meshes[opt.phantom] = 3;
  if (opt.dropCount) delete meshes[opt.dropCount];
  rec.meshCounts(meshes);
  return rec.snapshot(opt.winKey || 'win-1');
}

(async () => {
  const { createFrameRecorder, FRAME_LIMITS } = await import('../vis3d-frame-record.js');
  const rec = () => createFrameRecorder(FRAME_LIMITS);
  const verdict = (label, v, code, expected) => check(label, codes(v).includes(code), expected, RF.describe(v));

  /* ---- real descriptors: repeated categories are legitimate parts ---- */
  const quadSpec = CORE.modelSpec(SPECIES.quad);
  check('The real quadruped descriptor carries four legs, two eyes and four ends=2 feet',
    shapeOf(quadSpec, 'leg') === 4 && shapeOf(quadSpec, 'eye') === 2 && shapeOf(quadSpec, 'box') === 4, '4 legs, 2 eyes, 4 box feet',
    shapeOf(quadSpec, 'leg') + ' legs, ' + shapeOf(quadSpec, 'eye') + ' eyes, ' + shapeOf(quadSpec, 'box') + ' box feet');

  const quad = buildFrame(rec(), [at(1, SPECIES.quad, 2.5, 1.5), OUTSIDE]);
  const vq = RF.verify(quad, CORE, { frameId: quad.frameId, focus: 7 });
  check('A real quadruped with four legs and two eyes passes', structural(vq).length === 0, '0 structural failures',
    structural(vq).length + ' — ' + RF.describe({ failures: structural(vq) }));
  check('Four legs and two eyes are not mistaken for duplicate parts', !codes(vq).includes('duplicate'), 'no duplicate',
    codes(vq).filter(c => c === 'duplicate').length + ' duplicate failures');
  check('A cropped agent is not required to submit anatomy', !codes(vq).includes('missing-part'), 'no missing parts',
    codes(vq).filter(c => c === 'missing-part').length + ' missing-part failures');

  /* ---- A: the ends=2 feet are drawn by the existing foot mesh ---- */
  const feet = quad.captured.filter(i => i.shape === 'box');
  check('All four ends=2 feet are submitted, as distinct descriptor parts on the foot mesh',
    feet.length === 4 && feet.every(i => i.mesh === 'foot') && new Set(feet.map(i => i.part)).size === 4,
    '4 box parts on the foot mesh', feet.length + ' box parts → ' + [...new Set(feet.map(i => i.mesh))].join(',') + ', ' + new Set(feet.map(i => i.part)).size + ' ordinals');
  check('The foot mesh carries those four feet and no separate box category exists',
    quad.meshes.foot === 4 && quad.meshes.box === undefined, 'foot 4, no box mesh',
    'foot ' + quad.meshes.foot + ', box ' + quad.meshes.box);
  check('The ends=2 animal has full descriptor coverage with no unsupported geometry',
    vq.failures.length === 0 && Object.keys(vq.stats.unsupported).length === 0 && vq.stats.aliased.box === 4,
    '4 aliased, 0 failures', JSON.stringify({ failures: vq.failures.length, unsupported: vq.stats.unsupported, aliased: vq.stats.aliased }));
  { /* A: descriptor shape is enforced for aliased parts too, not only the mesh they name */
    const cleanFeet = feet.every(i => i.shape === 'box' && i.mesh === 'foot');
    check('A correct box descriptor shape drawn by the foot mesh passes',
      cleanFeet && !codes(vq).includes('part-shape') && !codes(vq).includes('alias-mismatch'), 'box → foot accepted',
      feet.map(i => i.shape + '→' + i.mesh).join(','));
    const boxOrdinal = quadSpec.parts.findIndex(p => p.shape === 'box');
    { const f = buildFrame(rec(), [at(1, SPECIES.quad, 2.5, 1.5)], { wrongShapeAt: '1:' + boxOrdinal });
      verdict('An aliased part recorded with the wrong descriptor shape fails', RF.verify(f, CORE, { frameId: f.frameId }), 'part-shape', 'part-shape'); }
    { const f = buildFrame(rec(), [at(1, SPECIES.quad, 2.5, 1.5)], { wrongMeshAt: '1:' + boxOrdinal });
      verdict('An aliased part drawn by the wrong mesh fails', RF.verify(f, CORE, { frameId: f.frameId }), 'alias-mismatch', 'alias-mismatch'); }
  }
  { /* foot geometry, colour and gait come from the shared foot category, so nothing diverges */
    const feetParts = quadSpec.parts.filter(p => p.shape === 'box');
    const plainFeet = CORE.modelSpec(Object.assign({}, SPECIES.quad, { L: { limbs: 2, ends: 1, tail: 1, reach: 3, eyes: 1, skin: 1, size: 1 } })).parts.filter(p => p.shape === 'foot');
    const sameGeom = feetParts.length === plainFeet.length && feetParts.every((p, i) =>
      p.scale.every((v, k) => v === plainFeet[i].scale[k]) && p.color.every((v, k) => v === plainFeet[i].color[k]));
    check('The ends=2 feet keep the dimensions and colour of the supported feet', sameGeom, 'identical scale and colour',
      JSON.stringify({ box: feetParts[0] && feetParts[0].scale, foot: plainFeet[0] && plainFeet[0].scale }));
  }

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

  /* ---- every descriptor shape is either an instanced category or a documented alias ---- */
  const usedShapes = [...new Set([quadSpec, wingSpec, finSpec].flatMap(s => s.parts.map(p => p.shape)))];
  const unhandled = usedShapes.filter(s => !RF.MESH_SHAPES.includes(s) && !RF.MESH_ALIAS[s]);
  check('Every descriptor category is instanced directly or through a documented alias',
    unhandled.length === 0 && RF.MESH_ALIAS.box === 'foot', 'box → foot only', unhandled.join(',') || 'none');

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
  { const f = buildFrame(rec(), [at(1, SPECIES.quad, 2.5, 1.5)], { phantom: 'wing' });
    verdict('A positive mesh count with no recorded instances fails', RF.verify(f, CORE, { frameId: f.frameId }), 'mesh-phantom', 'mesh-phantom'); }
  { const f = buildFrame(rec(), [at(1, SPECIES.quad, 2.5, 1.5)], { dropCount: 'tooth' });
    verdict('A missing required mesh-count entry fails', RF.verify(f, CORE, { frameId: f.frameId }), 'mesh-missing', 'mesh-missing'); }
  { const f = buildFrame(rec(), [at(1, SPECIES.quad, 2.5, 1.5)], { displace: 1 });
    verdict('A deliberately displaced submitted instance fails', RF.verify(f, CORE, { frameId: f.frameId }), 'transform', 'transform'); }
  { const f = buildFrame(rec(), [at(1, SPECIES.quad, 2.5, 1.5)], { rotate: 1 });
    verdict('A deliberately rotated submitted instance fails', RF.verify(f, CORE, { frameId: f.frameId }), 'transform', 'transform'); }
  { const f = buildFrame(rec(), [at(1, SPECIES.quad, 2.5, 1.5)], { nan: 1 });
    verdict('A non-finite matrix component fails', RF.verify(f, CORE, { frameId: f.frameId }), 'nonfinite', 'nonfinite'); }

  /* ---- A1 (GPT audit): the transform comparison must reject non-finite values itself, on either side, before any
     tolerance is applied. `Math.abs(NaN) > slack` is false, so a NaN used to pass the comparison exactly as if the
     transform were right — a submitted NaN was only caught by the identity pass, and a NaN the verifier computed was
     caught by nothing. ---- */
  {
    const at13 = value => (i, m, buf) => { for (let k = 0; k < 16; k++) buf.array[i * 16 + k] = m[k]; buf.array[i * 16 + 13] = value; };
    const shift = (k, delta) => (i, m, buf) => { for (let x = 0; x < 16; x++) buf.array[i * 16 + x] = m[x]; buf.array[i * 16 + k] += delta; };
    const badCore = value => Object.assign(Object.create(CORE), { bodyY: () => value });

    { const f = buildFrame(rec(), [at(1, SPECIES.quad, 2.5, 1.5)], { put: at13(NaN) });
      const v = RF.verify(f, CORE, { frameId: f.frameId });
      check('A submitted NaN is rejected by the transform comparison, not only by the identity pass',
        codes(v).includes('transform-nonfinite'), 'transform-nonfinite', RF.describe(v)); }
    { const f = buildFrame(rec(), [at(1, SPECIES.quad, 2.5, 1.5)], { put: at13(Infinity) });
      verdict('A submitted +Infinity component fails', RF.verify(f, CORE, { frameId: f.frameId }), 'transform-nonfinite', 'transform-nonfinite'); }
    { const f = buildFrame(rec(), [at(1, SPECIES.quad, 2.5, 1.5)], { put: at13(-Infinity) });
      verdict('A submitted -Infinity component fails', RF.verify(f, CORE, { frameId: f.frameId }), 'transform-nonfinite', 'transform-nonfinite'); }
    { const f = buildFrame(rec(), [at(1, SPECIES.quad, 2.5, 1.5)]);
      verdict('An expected NaN fails instead of being excused by the tolerance', RF.verify(f, badCore(NaN), { frameId: f.frameId }), 'transform-nonfinite', 'transform-nonfinite'); }
    { const f = buildFrame(rec(), [at(1, SPECIES.quad, 2.5, 1.5)]);
      verdict('An expected +Infinity fails', RF.verify(f, badCore(Infinity), { frameId: f.frameId }), 'transform-nonfinite', 'transform-nonfinite'); }
    { const f = buildFrame(rec(), [at(1, SPECIES.quad, 2.5, 1.5)]);
      verdict('An expected -Infinity fails', RF.verify(f, badCore(-Infinity), { frameId: f.frameId }), 'transform-nonfinite', 'transform-nonfinite'); }

    /* the swimming allowance stays bounded, vertical, and only for a swimming body */
    const SEA = { n: 5, cell: 4, size: 16, centre: 0, min: 0, max: 0, heights: new Float32Array(25) };
    const fish = at(3, SPECIES.fin, 0, 0, 0.3), dry = at(1, SPECIES.quad, 2.5, 1.5);
    { const f = buildFrame(rec(), [fish], { win: SEA, winKey: 'sea' });
      check('A finned body in water still verifies exactly as the renderer posed it',
        RF.verify(f, CORE, { frameId: f.frameId }).failures.length === 0, '0 failures', RF.describe(RF.verify(f, CORE, { frameId: f.frameId }))); }
    { const f = buildFrame(rec(), [fish], { win: SEA, winKey: 'sea', put: shift(13, CORE.BODY_BOB * 3) });
      verdict('A swimming bob beyond the allowed bound fails', RF.verify(f, CORE, { frameId: f.frameId }), 'transform', 'transform'); }
    { const f = buildFrame(rec(), [fish], { win: SEA, winKey: 'sea', put: shift(13, CORE.BODY_BOB * 0.5) });
      check('A swimming bob inside the allowed bound is still accepted',
        RF.verify(f, CORE, { frameId: f.frameId }).failures.length === 0, '0 failures', RF.describe(RF.verify(f, CORE, { frameId: f.frameId }))); }
    { const f = buildFrame(rec(), [fish], { win: SEA, winKey: 'sea', put: shift(12, 0.01) });
      verdict('A horizontal offset on a swimming body fails: the allowance is vertical only', RF.verify(f, CORE, { frameId: f.frameId }), 'transform', 'transform'); }
    { const f = buildFrame(rec(), [fish], { win: SEA, winKey: 'sea', put: shift(4, 0.02) });
      verdict('A non-vertical matrix component on a swimming body fails', RF.verify(f, CORE, { frameId: f.frameId }), 'transform', 'transform'); }
    { const f = buildFrame(rec(), [dry], { put: shift(13, CORE.BODY_BOB) });
      verdict('A non-swimming body gets no vertical allowance at all', RF.verify(f, CORE, { frameId: f.frameId }), 'transform', 'transform'); }
  }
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

  /* ---- B: production capacity, from the production call itself ---- */
  { const src = fs.readFileSync(path.join(__dirname, '..', 'vis3d-surface.js'), 'utf8');
    const call = (src.match(/createFrameRecorder\(([^)]*)\)/) || [])[1] || '';
    check('The production renderer uses the shared capacity constants, not a local literal',
      call.trim() === 'FRAME_LIMITS' && !/\d/.test(call), 'createFrameRecorder(FRAME_LIMITS)', JSON.stringify(call.trim()));
    let worst = 0, worstPlan = '';
    for (const limbs of [0, 1, 2, 3]) for (const ends of [0, 1, 2]) for (const tail of [0, 1]) for (const reach of [0, 1, 2, 3]) for (const eyes of [0, 1]) for (const diet of ['herb', 'carn']) {
      const n = CORE.modelSpec({ id: 1, animal: true, diet, color: [1, 2, 3], L: { limbs, ends, tail, reach, eyes, skin: 1, size: 1 } }).parts.length;
      if (n > worst) { worst = n; worstPlan = 'limbs ' + limbs + ', ends ' + ends + ', tail ' + tail + ', reach ' + reach + ', eyes ' + eyes + ', ' + diet; }
    }
    const tier = 160, prod = createFrameRecorder(FRAME_LIMITS);
    check('The production capacity covers the worst real body plan at the declared tier',
      prod.caps.maxAgents >= tier && prod.caps.maxInstances >= tier * worst && prod.caps.maxInstances >= 4104,
      '>= ' + tier + ' agents and ' + (tier * worst) + ' instances', prod.caps.maxAgents + ' agents, ' + prod.caps.maxInstances + ' instances; worst ' + worst + ' parts (' + worstPlan + ')');
    const f = buildFrame(rec(), Array.from({ length: tier }, (_, i) => at(1000 + i, SPECIES.quad, (i % 8) - 4, Math.floor(i / 8) - 4)));
    check('A full tier of real animals fits the production record without truncation',
      !f.truncated && f.captured.length === f.instances && f.agentCount === tier && f.instances > 0,
      tier + ' agents, no truncation', JSON.stringify({ agents: f.agentCount, instances: f.instances, truncated: f.truncated, caps: f.caps })); }

  /* ---- D: a returned snapshot is isolated from authoritative species state ---- */
  { const sp = { id: 71, name: 'iso', animal: true, diet: 'herb', color: [150, 120, 100], L: { limbs: 2, ends: 2, tail: 1, reach: 3, eyes: 1, skin: 1, size: 1 } };
    const r = rec(); buildFrame(r, [{ id: 71, sp, x: CORE.PATCH_W / 2, y: CORE.PATCH_H / 2, th: 0.2 }]);
    const before = JSON.stringify(r.snapshot('win-1').inputs[0].sp);
    const view = r.snapshot('win-1');
    view.inputs[0].sp.color[0] = 999; view.inputs[0].sp.L.limbs = 0;
    const after = JSON.stringify(r.snapshot('win-1').inputs[0].sp);
    check('Mutating the data returned by diagnostics cannot change the record', after === before, 'record unchanged', after === before ? 'unchanged' : 'changed');
    check('Mutating the data returned by diagnostics cannot change the authoritative species',
      sp.color[0] === 150 && sp.L.limbs === 2, 'species untouched', JSON.stringify({ color: sp.color[0], limbs: sp.L.limbs })); }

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
    check('The submission path clears the record when the surface exits', /recorder\.clear\(\)/.test(src), 'recorder.clear()', 'found');
    check('The production submission passes the descriptor shape and the mesh that drew it',
      /recorder\.submit\(slotA, a\.id, pi, p\.shape, cat, i,/.test(src), 'shape and mesh recorded', 'found'); }
  { const small = createFrameRecorder({ maxAgents: 2, maxInstances: 3 });
    const f = buildFrame(small, [at(1, SPECIES.quad, 1, 1), at(2, SPECIES.quad, 2, 2), at(3, SPECIES.quad, 3, 3)]);
    const v = RF.verify(f, CORE, { frameId: f.frameId, requireComplete: true });
    check('Storage stays bounded and overflow fails explicitly',
      f.captured.length === 3 && f.truncated === true && f.dropped.instances > 0 && codes(v).includes('truncated'),
      '3 instances, truncated', JSON.stringify({ kept: f.captured.length, dropped: f.dropped })); }

  /* ---- the placement rule, checked against the renderer's own pose (Codex's M5 R2 finding) ----------------------
     The rest of this file builds its frames *from* `expectedGroup`, so it cannot see a disagreement between the
     verifier's idea of where a body stands and the renderer's. Here the two are compared directly: `CORE.agentPose` is
     the function the renderer poses with, and `RF.expectedGroup` is what the verifier expects. Before M5 R2 they agreed
     on land and disagreed in water by up to 4.4 cm, because the verifier still pinned bodies to the seabed. */
  {
    const SEA = { n: 5, cell: 4, size: 16, centre: 0, min: 0, max: 0, heights: new Float32Array(25) };
    const posed = (sp, win) => {
      const a = Object.assign(at(5, sp, 0, 0, 0.3), { alive: true });
      return { a: a, pose: CORE.agentPose(CORE.agentState(), a, 0.016, win) };
    };
    const dry = posed(SPECIES.quad, WIN), wader = posed(SPECIES.quad, SEA), fish = posed(SPECIES.fin, SEA);
    const yOf = (x, win) => RF.expectedGroup(x.a, win, CORE)[13];

    check('The placement rule is one exported function, not a copy in each consumer', typeof CORE.bodyY === 'function', 'core.bodyY', typeof CORE.bodyY);
    check('A body on dry land is posed at the ground, and the verifier agrees exactly',
      Math.abs(yOf(dry, WIN) - (dry.pose.y + 0.02)) < 1e-12 && Math.abs(dry.pose.y - CORE.heightAtWorld(WIN, 0, 0)) < 1e-12,
      'ground + the 0.02 lift', yOf(dry, WIN).toFixed(4));
    check('A wading body in water is posed at the waterline, and the verifier agrees exactly',
      Math.abs(yOf(wader, SEA) - (wader.pose.y + 0.02)) < 1e-12 && Math.abs(wader.pose.y - (CORE.WATER_Y + 0.012)) < 1e-12,
      'waterline + 0.012', yOf(wader, SEA).toFixed(4));
    check('A finned body in water is posed just under the surface, and the verifier agrees to the bob',
      Math.abs(yOf(fish, SEA) - (fish.pose.y + 0.02)) <= CORE.BODY_BOB + 1e-9 && Math.abs(fish.pose.y - (CORE.WATER_Y - 0.012)) < 1e-12,
      'waterline - 0.012 ± ' + CORE.BODY_BOB, yOf(fish, SEA).toFixed(4));
    check('The pre-M5-R2 seabed expectation is rejected by more than the tolerance',
      Math.abs((CORE.heightAtWorld(SEA, 0, 0) + 0.02) - yOf(wader, SEA)) > 0.01,
      '> 0.01 apart', Math.abs((CORE.heightAtWorld(SEA, 0, 0) + 0.02) - yOf(wader, SEA)).toFixed(3));
    check('The swimming bob is allowed only for a finned body, and only in water',
      RF.wobbleOf(fish.a, SEA, CORE) > 0 && RF.wobbleOf(wader.a, SEA, CORE) === 0 && RF.wobbleOf(fish.a, WIN, CORE) === 0,
      'fish in water only', JSON.stringify({ fish: RF.wobbleOf(fish.a, SEA, CORE), wader: RF.wobbleOf(wader.a, SEA, CORE) }));

    /* teeth: a frame built on the corrected rule passes, and one body left on the seabed still fails */
    const okFrame = buildFrame(rec(), [at(7, SPECIES.quad, 0, 0, 0.3)], { win: SEA, winKey: 'sea' });
    const okV = RF.verify(okFrame, CORE, { frameId: okFrame.frameId, requireComplete: true });
    check('A wader in water verifies frame-by-frame against the rule', okV.failures.length === 0, '0 failures', RF.describe(okV));
    const sankFrame = buildFrame(rec(), [at(7, SPECIES.quad, 0, 0, 0.3)], {
      win: SEA, winKey: 'sea',
      put: (i, m, buf) => { for (let k = 0; k < 16; k++) buf.array[i * 16 + k] = m[k]; buf.array[i * 16 + 13] -= 0.044; }
    });
    const sankV = RF.verify(sankFrame, CORE, { frameId: sankFrame.frameId, requireComplete: true });
    check('A body drawn on the seabed instead of the waterline is caught', codes(sankV).includes('transform'), 'transform', RF.describe(sankV));
  }

  done();
})().catch(err => { console.error('TEST ERROR', (err && err.stack) || err); process.exitCode = 1; });
