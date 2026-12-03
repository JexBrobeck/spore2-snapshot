/* tests/rendered-frame.js — decides whether a rendered frame's submitted instances are the ones the agents require.
 *
 * Input: the record produced by vis3d-frame-record.js inside the production submission path — the authoritative agent
 * inputs (including the species data), the identity and descriptor ordinal of every submitted instance, the descriptor
 * shape and the mesh category that drew it, the world matrix read back out of the InstancedMesh buffer, and the final
 * mesh counts. Nothing here uses the renderer's pose; every expectation is rebuilt from the species through
 * vis3d-surface-core.js (`modelSpec`, `patchToWorld`, `patchVisible`, `heightAtWorld`).
 *
 * Identity. An agent's body plan contains repeated categories (four legs, two eyes, two wings, three fins), so an
 * instance is identified by `agent` + descriptor `part` ordinal. `shape` is the descriptor's category and must match the
 * descriptor's part at that ordinal; `mesh` is the instanced category that drew it. A duplicate is two submissions of
 * the same (agent, part), never two legs.
 *
 * What this proves: the matrices submitted equal the matrices the agents require, every descriptor part was submitted
 * exactly once through the category the descriptor contract allows, a positive mesh count without recorded instances
 * fails, identities and slots are unique, and the frame token, terrain window and patch focus are current.
 * What it does not prove: GPU pixels.
 *
 * Pure: no browser, no files, no clock.
 */
'use strict';

const REL_TOL = 1e-5;      // matrices come back from a Float32Array, so compare relatively
const ABS_TOL = 1e-6;
const LOCAL_LIMIT = 6;     // a part's body-frame offset; outside this is not a body plan
const MESH_SHAPES = ['body', 'belly', 'head', 'eye', 'leg', 'tail', 'fin', 'wing', 'beak', 'trunk', 'arm', 'foot', 'tooth'];
/* Descriptor categories the renderer draws through an existing mesh because the geometry is the same. The animal
 * descriptor writes `box` feet for `L.ends === 2`; `box` is not an instanced animal category, and the foot mesh is the
 * same unit box, so those four parts are drawn by `foot`. Anything else without a mesh is a real gap and fails. */
const MESH_ALIAS = Object.freeze({ box: 'foot' });

/** Column-major 4x4 multiply, the layout Three.js uses. */
function mul4(a, b) {
  const o = new Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
    o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
  }
  return o;
}

/**
 * The group transform an agent's parts hang from: patch position, the placement rule's height + the 0.02 lift, heading
 * -th. The height is asked of `core.bodyY` — the same function the renderer poses with — instead of restating a ground
 * rule here. Restating it is what produced the M5 R2 disagreement: this file pinned every animal to the terrain height,
 * while the renderer had (rightly) moved every body in water to the waterline, so each one failed by up to 4.4 cm.
 */
function expectedGroup(input, win, core) {
  const w = core.patchToWorld(input.x, input.y);
  const y = bodyOf(input, win, core) + 0.02;
  const th = -(input.th || 0), c = Math.cos(th), s = Math.sin(th);
  return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, w.x, y, w.z, 1];
}

/** A finned body swims whenever it is in water; every other body wades. The rule the renderer uses, from the record. */
const isSwimming = input => (((input.sp && input.sp.L) || {}).limbs | 0) === 1;

function bodyOf(input, win, core) {
  const w = core.patchToWorld(input.x, input.y);
  const ground = core.heightAtWorld(win, w.x, w.z);
  return core.bodyY ? core.bodyY(ground, isSwimming(input)) : ground;
}

/**
 * The part of the height the record cannot predict: a swimming body in water bobs by up to `core.BODY_BOB`. Allowed for
 * exactly that, and only there — a wader in water gets no allowance, so the waterline rule is still checked strictly.
 */
function wobbleOf(input, win, core) {
  if (!core.bodyY) return 0;
  const w = core.patchToWorld(input.x, input.y);
  const ground = core.heightAtWorld(win, w.x, w.z);
  return ground < core.WATER_Y && isSwimming(input) ? (core.BODY_BOB || 0) + 1e-6 : 0;
}

const same = (a, e) => Number.isFinite(a) && Math.abs(a - e) <= Math.max(ABS_TOL, REL_TOL * Math.abs(e));

function verify(frame, core, opts) {
  const o = opts || {}, failures = [];
  const stats = {
    agents: 0, recorded: 0, instances: 0, visible: 0, submitted: 0, cropped: 0,
    partsExpected: 0, partsSubmitted: 0, unsupported: {}, aliased: {}, missing: 0
  };
  const fail = (code, detail) => failures.push({ code, detail: String(detail) });
  const done = () => ({ ok: failures.length === 0, failures, stats });

  if (!frame) { fail('missing', 'no rendered-frame record'); return done(); }
  if (o.frameId !== undefined && frame.frameId !== o.frameId) fail('stale', 'record is frame ' + frame.frameId + ', comparison names ' + o.frameId);
  if (frame.truncated && o.requireComplete !== false) fail('truncated', JSON.stringify(frame.dropped));
  if (frame.winStale) fail('stale-window', 'the terrain window changed after this frame was built');
  if (!frame.win) fail('no-window', 'no terrain window, so world heights cannot be checked');
  if (o.focus !== undefined && frame.focus !== o.focus) fail('wrong-patch', 'record is focus ' + frame.focus + ', observation is ' + o.focus);
  if (o.winKey !== undefined && frame.winKey !== o.winKey) fail('stale-window', 'record keeps terrain key ' + frame.winKey + ', observation is ' + o.winKey);

  const inputs = Array.isArray(frame.inputs) ? frame.inputs : [];
  const inst = Array.isArray(frame.captured) ? frame.captured : [];
  stats.agents = frame.agentCount || 0;
  stats.recorded = inputs.length;
  stats.instances = inst.length;
  if (inputs.length !== stats.agents) fail('missing-inputs', inputs.length + ' recorded of ' + stats.agents + ' agents');

  const byId = new Map(), seenIds = new Set();
  for (const f of inputs) {
    if (!Number.isFinite(f.id) || !Number.isFinite(f.x) || !Number.isFinite(f.y) || !Number.isFinite(f.th)) fail('nonfinite', 'agent input ' + f.id);
    if (seenIds.has(f.id)) fail('duplicate-input', 'agent ' + f.id + ' appears twice in one frame');
    seenIds.add(f.id); byId.set(f.id, f);
  }

  /* ---- identities: (agent, descriptor part), never (agent, shape); slots are per mesh ---- */
  const partKeys = new Set(), slotKeys = new Map(), perAgent = new Map();
  for (const it of inst) {
    if (!Number.isFinite(it.agentId) || !Number.isFinite(it.part)) fail('nonfinite', 'instance identity');
    const pk = it.agentId + '|' + it.part;
    if (partKeys.has(pk)) fail('duplicate', 'agent ' + it.agentId + ' submitted part ordinal ' + it.part + ' twice');
    partKeys.add(pk);
    if (MESH_SHAPES.indexOf(it.mesh) < 0) fail('unknown-mesh', 'agent ' + it.agentId + ' part ' + it.part + ' was drawn by "' + it.mesh + '", which is not an instanced animal category');
    const sk = it.mesh + '#' + it.slot;
    if (slotKeys.has(sk)) fail('slot-collision', it.mesh + ' slot ' + it.slot + ' written twice (agents ' + slotKeys.get(sk) + ' and ' + it.agentId + ')');
    slotKeys.set(sk, it.agentId);
    if (!perAgent.has(it.agentId)) perAgent.set(it.agentId, new Map());
    perAgent.get(it.agentId).set(it.part, { shape: it.shape, mesh: it.mesh });
    for (const m of [it.local, it.world]) {
      if (!Array.isArray(m) || m.length !== 16) { fail('matrix', 'agent ' + it.agentId + ' part ' + it.part + ' has no 16-element matrix'); continue; }
      for (let k = 0; k < 16; k++) if (!Number.isFinite(m[k])) fail('nonfinite', 'agent ' + it.agentId + ' part ' + it.part + ' component ' + k);
    }
    if (Array.isArray(it.local) && it.local.length === 16) {
      const off = Math.max(Math.abs(it.local[12]), Math.abs(it.local[13]), Math.abs(it.local[14]));
      if (off > LOCAL_LIMIT) fail('local', 'agent ' + it.agentId + ' part ' + it.part + ' local offset ' + off.toFixed(3) + ' is outside any body plan');
    }
  }

  /* ---- expected parts, rebuilt from the species descriptor ---- */
  for (const f of inputs) {
    const visible = !!core.patchVisible(f.x, f.y);
    if (visible) stats.visible++;
    if (!visible) stats.cropped++;
    const got = perAgent.get(f.id) || new Map();
    const submitted = got.size > 0;
    if (f.outcome === 'submitted' && !visible) fail('crop', 'agent ' + f.id + ' reported submitted but is outside the crop');
    if (f.outcome === 'cropped' && visible) fail('crop', 'agent ' + f.id + ' reported cropped but is inside the crop');
    if (!visible && submitted) fail('crop', 'agent ' + f.id + ' submitted instances outside the crop');
    if (visible && !submitted) fail('omitted', 'agent ' + f.id + ' is visible but submitted no instance (' + f.outcome + ')');
    if (visible && submitted) stats.submitted++;
    /* A cropped agent is expected to submit nothing; its anatomy is not required to be covered. */
    if (!visible) continue;

    const spec = f.sp ? core.modelSpec(f.sp) : null;
    const parts = spec && Array.isArray(spec.parts) ? spec.parts : null;
    if (!parts) { fail('no-descriptor', 'agent ' + f.id + ' has no species descriptor in the record'); continue; }
    stats.partsExpected += parts.length;
    stats.partsSubmitted += got.size;
    for (let i = 0; i < parts.length; i++) {
      const shape = parts[i].shape;
      const have = got.get(i);
      if (have === undefined) { stats.missing++; fail('missing-part', 'agent ' + f.id + ' part ' + i + ' (' + shape + ') was never submitted'); continue; }
      /* The descriptor shape is checked for every expected part, aliased or not: a part recorded as another shape is a
         false record even when the mesh it names is the right one. */
      if (have.shape !== shape) {
        fail('part-shape', 'agent ' + f.id + ' part ' + i + ' is a ' + shape + ' in the descriptor but was recorded as ' + have.shape);
        continue;
      }
      if (MESH_SHAPES.indexOf(shape) >= 0) {
        if (have.mesh !== shape) fail('part-shape', 'agent ' + f.id + ' part ' + i + ' (' + shape + ') was drawn by the ' + have.mesh + ' mesh rather than its own category');
        continue;
      }
      const alias = MESH_ALIAS[shape];
      if (!alias) { stats.unsupported[shape] = (stats.unsupported[shape] || 0) + 1; fail('unsupported', 'agent ' + f.id + ' part ' + i + ' uses shape "' + shape + '", which has no mesh category and no documented alias'); continue; }
      if (have.mesh !== alias) fail('alias-mismatch', 'agent ' + f.id + ' part ' + i + ' (' + shape + ') must be drawn by the ' + alias + ' mesh, but was drawn by ' + have.mesh);
      else stats.aliased[shape] = (stats.aliased[shape] || 0) + 1;
    }
    for (const p of got.keys()) if (!(p >= 0 && p < parts.length)) fail('unexpected-part', 'agent ' + f.id + ' submitted part ordinal ' + p + ', which the descriptor does not have');
  }

  /* ---- the buffers agree with the counts the renderer finished with ---- */
  if (frame.meshes) {
    const absent = Array.isArray(frame.meshMissing) ? frame.meshMissing : [];
    for (const shape of absent) fail('mesh-missing', 'the renderer finished without reporting a final count for the ' + shape + ' mesh');
    const byMesh = new Map();
    for (const it of inst) {
      let e = byMesh.get(it.mesh); if (!e) byMesh.set(it.mesh, e = { max: -1, slots: new Set() });
      e.max = Math.max(e.max, it.slot); e.slots.add(it.slot);
    }
    for (const shape of MESH_SHAPES) {
      if (!Object.prototype.hasOwnProperty.call(frame.meshes, shape)) { fail('mesh-missing', 'the record has no final count for the ' + shape + ' mesh'); continue; }
      const raw = frame.meshes[shape], count = Number.isFinite(raw) ? raw | 0 : -1;
      const e = byMesh.get(shape);
      if (count < 0) { fail('mesh-count', shape + ': final count ' + JSON.stringify(raw) + ' is not a count'); continue; }
      if (count > 0 && !e) { fail('mesh-phantom', shape + ': final count ' + count + ' but no instance of that mesh was recorded'); continue; }
      if (!e) continue;
      if (count !== e.max + 1) fail('mesh-count', shape + ': mesh count ' + count + ' but the highest submitted slot is ' + e.max);
      for (let s = 0; s < count; s++) if (!e.slots.has(s)) { fail('slot-gap', shape + ' slot ' + s + ' is inside the mesh count but never written'); break; }
    }
  } else if (o.requireComplete !== false) fail('no-mesh-counts', 'the record has no final mesh counts');

  if (frame.win) for (const it of inst) {
    const f = byId.get(it.agentId);
    if (!f) { fail('unknown-agent', 'instances for agent ' + it.agentId + ', which this frame did not record'); continue; }
    if (!Array.isArray(it.local) || !Array.isArray(it.world) || it.local.length !== 16 || it.world.length !== 16) continue;
    const expect = mul4(expectedGroup(f, frame.win, core), it.local);
    const wobble = wobbleOf(f, frame.win, core);
    /* The allowance must be a usable number before it can excuse anything: `Math.abs(got - want) > NaN` is false, so a
     * broken allowance would silently approve every component it was meant to police. */
    if (!Number.isFinite(wobble) || wobble < 0) {
      fail('transform-nonfinite', 'agent ' + it.agentId + ' part ' + it.part + ' (' + it.shape + ') swimming allowance is ' + wobble);
      continue;
    }
    for (let k = 0; k < 16; k++) {
      const got = it.world[k], want = expect[k];
      /* Non-finite components are rejected here, explicitly and on either side, before any tolerance is applied. They
       * used to be decided by the allowance test below, where `Math.abs(NaN) > slack` is false — so a NaN the renderer
       * submitted, or one this verifier computed from a bad core, slipped through as though the transform were correct.
       * A non-swimming transform is still checked strictly, and a swimming one still gets an allowance on its height
       * alone. */
      if (!Number.isFinite(got) || !Number.isFinite(want)) {
        fail('transform-nonfinite', 'agent ' + it.agentId + ' part ' + it.part + ' (' + it.shape + ') component ' + k + ': submitted ' + got + ', expected ' + want);
        break;
      }
      const slack = k === 13 ? wobble : 0; /* the swimming bob moves the body's height only */
      if (!same(got, want) && Math.abs(got - want) > slack) {
        fail('transform', 'agent ' + it.agentId + ' part ' + it.part + ' (' + it.shape + ') component ' + k + ': submitted ' + got + ', expected ' + want.toFixed(6));
        break;
      }
    }
  }

  return done();
}

function describe(v, max) {
  const cap = Number.isFinite(max) ? max : 3;
  const list = (v && v.failures) || [];
  if (!list.length) return 'ok';
  return list.slice(0, cap).map(f => f.code + ' (' + f.detail + ')').join('; ') + (list.length > cap ? ' (+' + (list.length - cap) + ' more)' : '');
}

module.exports = { REL_TOL, ABS_TOL, LOCAL_LIMIT, MESH_SHAPES, MESH_ALIAS, mul4, expectedGroup, bodyOf, wobbleOf, isSwimming, verify, describe };
