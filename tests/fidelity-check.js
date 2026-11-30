/* tests/fidelity-check.js — compares the rows the surface renderer reported with the agents they were drawn from.
 *
 * Pure: no browser, no files, no console. The rule lives here so it can be tested without a GPU
 * (tests/t_fidelity_check.js), which is how the M1 gate knows that it would actually notice a wrong position,
 * heading or visibility rather than merely reporting green.
 *
 * Why this exists at all: the gate used to read `surfaceDebug().rows` in one page.evaluate() and the patch agents in a
 * second one. Between those two calls the page kept animating, so a rendered row could be compared with an agent that
 * had already stepped — a harness race and a source of false failures. The gate now takes one coherent frame and this
 * module decides it, with the same exact tolerance the gate has always used (1e-6, world units and radians).
 *
 * The expected values are always built from the patch agents (agent.x/agent.y/agent.th) through the same pure
 * geometry the renderer uses (vis3d-surface-core.js). Renderer-reported values are never substituted for them.
 */
'use strict';

const TOL = 1e-6;
const FIELDS = ['x', 'z', 'yaw'];

/** The world position, heading and crop visibility an agent must be drawn at. Independent of any reported row. */
function expectedFrom(agent, core) {
  if (!agent) return { id: null, x: null, z: null, yaw: null, visible: null };
  const w = core.patchToWorld(agent.x, agent.y);
  return { id: agent.id, x: w.x, z: w.z, yaw: -(agent.th || 0), visible: core.patchVisible(agent.x, agent.y) };
}

/** Every field that differs, as [{ i, field, got, want, delta? }]. An empty list means the frame is faithful. */
function mismatches(rows, expected, tol) {
  const t = Number.isFinite(tol) ? tol : TOL;
  if (!Array.isArray(rows) || !Array.isArray(expected)) return [{ i: -1, field: 'sample', got: typeof rows, want: typeof expected }];
  const out = [];
  if (rows.length !== expected.length) out.push({ i: -1, field: 'length', got: rows.length, want: expected.length });
  for (let i = 0; i < Math.min(rows.length, expected.length); i++) {
    const r = rows[i] || {}, e = expected[i] || {};
    if (r.id !== e.id) out.push({ i, field: 'id', got: r.id, want: e.id });
    for (const f of FIELDS) {
      const a = r[f], b = e[f];
      if (!Number.isFinite(a) || !Number.isFinite(b)) { if (!(a === b)) out.push({ i, field: f, got: a, want: b }); continue; }
      if (Math.abs(a - b) > t) out.push({ i, field: f, got: a, want: b, delta: +(a - b).toFixed(9) });
    }
    if (r.visible !== e.visible) out.push({ i, field: 'visible', got: r.visible, want: e.visible });
  }
  return out;
}

/** A short one-line account for a failure log: `#3 z 0.4200≠0.4400`. */
function describe(list, max) {
  const cap = Number.isFinite(max) ? max : 4;
  if (!Array.isArray(list) || !list.length) return '';
  const parts = list.slice(0, cap).map(m => '#' + m.i + ' ' + m.field + ' ' + m.got + '≠' + m.want);
  return parts.join('; ') + (list.length > cap ? ' (+' + (list.length - cap) + ' more)' : '');
}

module.exports = { TOL, FIELDS, expectedFrom, mismatches, describe };
