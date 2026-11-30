/* tests/rendered-frame.js — decides whether a rendered frame's submitted instances are the ones the agents require.
 *
 * The input is the record produced by vis3d-frame-record.js inside the production submission path: the authoritative
 * agent inputs the frame used, the identity and part of every submitted instance, and the world matrix read back out of
 * the InstancedMesh buffer. Nothing here reads or recomputes the renderer's pose; every expectation is derived
 * independently from the agents through vis3d-surface-core.js (`patchToWorld`, `patchVisible`, `heightAtWorld`).
 *
 * What this proves: the matrices that were submitted equal the matrices the agents require, every visible agent is
 * accounted for, identities are unique, and the frame token is current. What it does not prove: that the GPU drew the
 * pixels those matrices describe. Screenshots remain a separate gate.
 *
 * Pure: no browser, no files, no clock.
 */
'use strict';

const REL_TOL = 1e-5;      // matrices come back from a Float32Array, so compare relatively
const ABS_TOL = 1e-6;
/* A part's local transform is a body-frame position plus its animation offset; every real body plan stays well inside
   this box. It is a sanity bound on garbage, not a model of the animation. */
const LOCAL_LIMIT = 6;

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
  const stats = { agents: 0, recorded: 0, instances: 0, visible: 0, submitted: 0, cropped: 0, omitted: 0 };
  const fail = (code, detail) => failures.push({ code, detail: String(detail) });
  const done = () => ({ ok: failures.length === 0, failures, stats });

  if (!frame) { fail('missing', 'no rendered-frame record'); return done(); }
  if (o.frameId !== undefined && frame.frameId !== o.frameId) fail('stale', 'record is frame ' + frame.frameId + ', comparison names ' + o.frameId);
  if (frame.truncated && o.requireComplete !== false) fail('truncated', JSON.stringify(frame.dropped));
  if (frame.winStale) fail('stale-window', 'the terrain window changed after this frame was built');
  if (!frame.win) fail('no-window', 'no terrain window, so world heights cannot be checked');

  const inputs = Array.isArray(frame.inputs) ? frame.inputs : [];
  const inst = Array.isArray(frame.captured) ? frame.captured : [];
  stats.agents = frame.agentCount || 0;
  stats.recorded = inputs.length;
  stats.instances = inst.length;
  if (inputs.length !== stats.agents) fail('missing-inputs', inputs.length + ' recorded of ' + stats.agents + ' agents');

  const byId = new Map(), seenIds = new Set(), partKeys = new Set(), slotKeys = new Set();
  for (const f of inputs) {
    if (!Number.isFinite(f.id) || !Number.isFinite(f.x) || !Number.isFinite(f.y) || !Number.isFinite(f.th)) fail('nonfinite', 'agent input ' + f.id);
    if (seenIds.has(f.id)) fail('duplicate-input', 'agent ' + f.id + ' appears twice in one frame');
    seenIds.add(f.id); byId.set(f.id, f);
  }

  const perAgent = new Map();
  for (const it of inst) {
    if (!Number.isFinite(it.agentId)) fail('nonfinite', 'instance agent id');
    const pk = it.agentId + '|' + it.shape;
    if (partKeys.has(pk)) fail('duplicate', 'agent ' + it.agentId + ' submitted ' + it.shape + ' twice');
    partKeys.add(pk);
    const sk = it.shape + '#' + it.slot;
    if (slotKeys.has(sk)) fail('slot-collision', it.shape + ' slot ' + it.slot + ' written twice');
    slotKeys.add(sk);
    perAgent.set(it.agentId, (perAgent.get(it.agentId) || 0) + 1);
    for (const m of [it.local, it.world]) {
      if (!Array.isArray(m) || m.length !== 16) { fail('matrix', 'agent ' + it.agentId + ' ' + it.shape + ' has no 16-element matrix'); continue; }
      for (let k = 0; k < 16; k++) if (!Number.isFinite(m[k])) fail('nonfinite', 'agent ' + it.agentId + ' ' + it.shape + ' component ' + k);
    }
    if (Array.isArray(it.local) && it.local.length === 16) {
      const off = Math.max(Math.abs(it.local[12]), Math.abs(it.local[13]), Math.abs(it.local[14]));
      if (off > LOCAL_LIMIT) fail('local', 'agent ' + it.agentId + ' ' + it.shape + ' local offset ' + off.toFixed(3) + ' is outside any body plan');
    }
  }

  for (const f of inputs) {
    const visible = !!core.patchVisible(f.x, f.y);
    if (visible) stats.visible++;
    const submitted = perAgent.has(f.id);
    if (f.outcome === 'submitted' && !visible) fail('crop', 'agent ' + f.id + ' reported submitted but is outside the crop');
    if (f.outcome === 'cropped' && visible) fail('crop', 'agent ' + f.id + ' reported cropped but is inside the crop');
    if (!visible && submitted) fail('crop', 'agent ' + f.id + ' submitted instances outside the crop');
    if (visible && !submitted) { stats.omitted++; fail('omitted', 'agent ' + f.id + ' is visible but submitted no instance (' + f.outcome + ')'); }
    if (visible && submitted) stats.submitted++;
    if (!visible) stats.cropped++;
  }

  if (frame.win) for (const it of inst) {
    const f = byId.get(it.agentId);
    if (!f) { fail('unknown-agent', 'instances for agent ' + it.agentId + ', which this frame did not record'); continue; }
    if (!Array.isArray(it.local) || !Array.isArray(it.world) || it.local.length !== 16 || it.world.length !== 16) continue;
    const expect = mul4(expectedGroup(f, frame.win, core), it.local);
    for (let k = 0; k < 16; k++) {
      if (!same(it.world[k], expect[k])) {
        fail('transform', 'agent ' + it.agentId + ' ' + it.shape + ' component ' + k + ': submitted ' + it.world[k] + ', expected ' + expect[k].toFixed(6));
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

module.exports = { REL_TOL, ABS_TOL, LOCAL_LIMIT, mul4, expectedGroup, verify, describe };
