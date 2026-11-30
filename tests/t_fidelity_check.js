// The fidelity comparator, tested without a browser (VISUAL-002 M1 correction).
// The M1 gate exits green only if tests/fidelity-check.js finds zero mismatches in a real frame. This proves that
// verdict is not vacuous: a single deliberately wrong position, heading or visibility must be reported, and the
// tolerance must stay exact rather than being widened until everything passes.
const T = require('./lib.js'), { check, done } = T;
const F = require('./fidelity-check.js');
const CORE = require('../vis3d-surface-core.js');

const row = o => Object.assign({ id: 1, x: 1.5, z: -0.25, yaw: 0.4, visible: true }, o || {});
const exp = o => Object.assign({ id: 1, x: 1.5, z: -0.25, yaw: 0.4, visible: true }, o || {});
const fields = m => m.map(x => x.field).join(',');

{ const m = F.mismatches([row()], [exp()]);
  check('A faithful frame has no mismatches', m.length === 0, '0 mismatches', m.length + ' (' + fields(m) + ')'); }
{ const m = F.mismatches([row({ x: 1.501 })], [exp()]);
  check('A position wrong by 1 mm is caught', fields(m) === 'x', 'x', fields(m) + ' ' + F.describe(m)); }
{ const m = F.mismatches([row({ z: -0.251 })], [exp()]);
  check('A depth wrong by 1 mm is caught', fields(m) === 'z', 'z', fields(m)); }
{ const m = F.mismatches([row({ yaw: 0.401 })], [exp()]);
  check('A heading wrong by 1 mrad is caught', fields(m) === 'yaw', 'yaw', fields(m) + ' ' + F.describe(m)); }
{ const m = F.mismatches([row({ visible: false })], [exp()]);
  check('A flipped crop visibility is caught', fields(m) === 'visible', 'visible', fields(m)); }
{ const m = F.mismatches([row({ x: 1.5000001 })], [exp()]);
  check('A difference inside 1e-6 is not a mismatch', m.length === 0, '0 mismatches', m.length); }
{ const m = F.mismatches([row({ x: 1.500005 })], [exp()]);
  check('The tolerance is still 1e-6, not widened to hide drift', fields(m) === 'x' && F.TOL === 1e-6, 'x at 5e-6', fields(m) + ' tol ' + F.TOL); }
{ const m = F.mismatches([row({ x: NaN })], [exp()]);
  check('A non-finite rendered position cannot pass as equal', fields(m) === 'x', 'x', fields(m)); }
{ const m = F.mismatches([row(), row({ id: 2 })], [exp()]);
  check('A row count that does not match the sample is caught', fields(m).includes('length'), 'length', fields(m)); }
{ const m = F.mismatches([row({ id: 2 })], [exp()]);
  check('A row drawn for the wrong agent is caught', fields(m).includes('id'), 'id', fields(m)); }

/* A realistic stale sample: rows rendered from the agent as it was, expectations built from the agent after a step.
   This is the exact shape of the race the gate had, and it must be a failure rather than a green. */
{ const before = { id: 7, x: 30.0, y: 20.0, th: 0.5 }, after = { id: 7, x: 30.02, y: 20.0, th: 0.5 };
  const stale = [{ id: 7, x: CORE.patchToWorld(before.x, before.y).x, z: CORE.patchToWorld(before.x, before.y).z, yaw: -before.th, visible: CORE.patchVisible(before.x, before.y) }];
  const m = F.mismatches(stale, [F.expectedFrom(after, CORE)]);
  check('A frame compared with an agent that has since moved is caught (the race this gate now avoids)', fields(m) === 'x', 'x', fields(m)); }

/* expectedFrom must derive from the agent through the shared geometry, not from anything the renderer reported. */
{ const a = { id: 9, x: 25.5, y: 12.5, th: 0.9 };
  const e = F.expectedFrom(a, CORE), w = CORE.patchToWorld(a.x, a.y);
  check('Expectations come from the agent and the shared patch geometry', e.id === 9 && e.x === w.x && e.z === w.z && e.yaw === -0.9 && e.visible === CORE.patchVisible(a.x, a.y), 'patchToWorld(x,y) and -th', JSON.stringify(e)); }
{ const e = F.expectedFrom(null, CORE);
  check('A row with no matching agent has no expected value and cannot pass', e.id === null && e.x === null, 'nulls', JSON.stringify(e)); }
{ const d = F.describe([{ i: 3, field: 'z', got: 0.42, want: 0.44 }]);
  check('A failure line names the row, the field and both values', d === '#3 z 0.42≠0.44', '#3 z 0.42≠0.44', d); }

done();
