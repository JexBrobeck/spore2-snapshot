/* tests/rendered-frame.js — decides whether a rendered frame's submitted instances are the ones the agents require.
 *
 * Input: the record produced by vis3d-frame-record.js inside the production submission path — the authoritative agent
 * inputs (including the species data), the identity and descriptor ordinal of every submitted instance, the world
 * matrix read back out of the InstancedMesh buffer, and the final mesh counts. Nothing here uses the renderer's pose;
 * every expectation is rebuilt from the species through vis3d-surface-core.js (`modelSpec`, `patchToWorld`,
 * `patchVisible`, `heightAtWorld`).
 *
 * Identity. An agent's body plan contains repeated categories (four legs, two eyes, two wings, three fins), so an
 * instance is identified by `agent` + descriptor `part` ordinal. `shape` is the mesh category and must match the
 * descriptor's part at that ordinal. A duplicate is two submissions of the same (agent, part), never two legs.
 *
 * What this proves: the matrices submitted equal the matrices the agents require, every descriptor part with a mesh
 * category was submitted exactly once, unsupported categories are reported rather than dropped, identities and slots are
 * unique, and the frame token, terrain window and patch focus are current. What it does not prove: GPU pixels.
 *
 * Pure: no browser, no files, no clock.
 */
'use strict';

const REL_TOL = 1e-5;      // matrices come back from a Float32Array, so compare relatively
const ABS_TOL = 1e-6;
const LOCAL_LIMIT = 6;     // a part's body-frame offset; outside this is not a body plan
const MESH_SHAPES = ['body', 'belly', 'head', 'eye', 'leg', 'tail', 'fin', 'wing', 'beak', 'trunk', 'arm', 'foot', 'tooth'];

/** Column-major 4x4 multiply, the layout Three.js uses. */
function mul4(a, b) {
  const o = new Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
    o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
  }
  return o;
}

/** The group transform an agent's parts hang from: patch position, terrain height + the 0.02 lift, heading -th. */
function expectedGroup(input, win, core) {
  const w = core.patchToWorld(input.x, input.y);
  const y = core.heightAtWorld(win, w.x, w.z) + 0.02;
  const th = -(input.th || 0), c = Math.cos(th), s = Math.sin(th);
  return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, w.x, y, w.z, 1];
}

const same = (a, e) => Number.isFinite(a) && Math.abs(a - e) <= Math.max(ABS_TOL, REL_TOL * Math.abs(e));

function verify(frame, core, opts) {
  const o = opts || {}, failures = [];
  const stats = {
    agents: 0, recorded: 0, instances: 0, visible: 0, submitted: 0, cropped: 0,
    partsExpected: 0, partsSubmitted: 0, unsupported: {}, missing: 0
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

  /* ---- identities: (agent, descriptor part), never (agent, shape) ---- */
  const partKeys = new Set(), slotKeys = new Map(), perAgent = new Map();
  for (const it of inst) {
    if (!Number.isFinite(it.agentId) || !Number.isFinite(it.part)) fail('nonfinite', 'instance identity');
    const pk = it.agentId + '|' + it.part;
    if (partKeys.has(pk)) fail('duplicate', 'agent ' + it.agentId + ' submitted part ordinal ' + it.part + ' twice');
    partKeys.add(pk);
    const sk = it.shape + '#' + it.slot;
    if (slotKeys.has(sk)) fail('slot-collision', it.shape + ' slot ' + it.slot + ' written twice (agents ' + slotKeys.get(sk) + ' and ' + it.agentId + ')');
    slotKeys.set(sk, it.agentId);
    if (!perAgent.has(it.agentId)) perAgent.set(it.agentId, new Map());
    perAgent.get(it.agentId).set(it.part, it.shape);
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
      if (MESH_SHAPES.indexOf(shape) < 0) {
        /* A descriptor category with no mesh. Reported, never silently dropped: this is a production gap. */
        stats.unsupported[shape] = (stats.unsupported[shape] || 0) + 1;
        fail('unsupported', 'agent ' + f.id + ' part ' + i + ' uses shape "' + shape + '", which has no mesh category');
        continue;
      }
      const have = got.get(i);
      if (have === undefined) { stats.missing++; fail('missing-part', 'agent ' + f.id + ' part ' + i + ' (' + shape + ') was never submitted'); }
      else if (have !== shape) fail('part-shape', 'agent ' + f.id + ' part ' + i + ' is a ' + shape + ' in the descriptor but was submitted as ' + have);
    }
    for (const p of got.keys()) if (!(p >= 0 && p < parts.length)) fail('unexpected-part', 'agent ' + f.id + ' submitted part ordinal ' + p + ', which the descriptor does not have');
  }

  /* ---- the buffers agree with the counts the renderer finished with ---- */
  if (frame.meshes) {
    const maxSlot = new Map(), slots = new Map();
    for (const it of inst) {
      maxSlot.set(it.shape, Math.max(maxSlot.get(it.shape) === undefined ? -1 : maxSlot.get(it.shape), it.slot));
      if (!slots.has(it.shape)) slots.set(it.shape, new Set());
      slots.get(it.shape).add(it.slot);
    }
    for (const shape of Object.keys(frame.meshes)) {
      if (!MESH_SHAPES.includes(shape)) continue;
      const count = frame.meshes[shape] | 0;
      const top = maxSlot.get(shape);
      if (top === undefined) continue;
      if (count !== top + 1) fail('mesh-count', shape + ': mesh count ' + count + ' but the highest submitted slot is ' + top);
      const set = slots.get(shape);
      for (let s = 0; s < count; s++) if (!set.has(s)) { fail('slot-gap', shape + ' slot ' + s + ' is inside the mesh count but never written'); break; }
    }
  } else if (o.requireComplete !== false) fail('no-mesh-counts', 'the record has no final mesh counts');

  if (frame.win) for (const it of inst) {
    const f = byId.get(it.agentId);
    if (!f) { fail('unknown-agent', 'instances for agent ' + it.agentId + ', which this frame did not record'); continue; }
    if (!Array.isArray(it.local) || !Array.isArray(it.world) || it.local.length !== 16 || it.world.length !== 16) continue;
    const expect = mul4(expectedGroup(f, frame.win, core), it.local);
    for (let k = 0; k < 16; k++) {
      if (!same(it.world[k], expect[k])) {
        fail('transform', 'agent ' + it.agentId + ' part ' + it.part + ' (' + it.shape + ') component ' + k + ': submitted ' + it.world[k] + ', expected ' + expect[k].toFixed(6));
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

module.exports = { REL_TOL, ABS_TOL, LOCAL_LIMIT, MESH_SHAPES, mul4, expectedGroup, verify, describe };
