/* spike2/procedural/fauna-inspect.js — AOD-002 WP-03c R4 (LIVE-08a): the inspection verdict, single-sourced.
 *
 * R3's inspector returned `{ found, blocked }`. That is not a qualification: an animal the camera never framed and an
 * animal behind a tree both left `blocked` null, and a camera buried inside a canopy could report no intersection at all
 * because the only surfaces it tested were instanced vegetation. "No ray hit" was read as "clear view".
 *
 * The state is decided here, in order, and reported as one value with its inputs attached. The renderer measures; this
 * module judges. `qualified` means every gate passed, not that a ray happened to miss.
 */

export const VISIBILITY = Object.freeze({
  NOT_FOUND: 'subject-not-found',
  OUTSIDE_FRAME: 'subject-outside-frame',
  CAMERA_INSIDE: 'camera-inside-geometry',
  OBSTRUCTED: 'line-of-sight-obstructed',
  QUALIFIED: 'qualified-unobstructed',
});

/**
 * @param {object} gates
 * @param {boolean} gates.found          a representative was located and is resident
 * @param {boolean} gates.framed         the subject's volume projects inside the camera frustum with margin
 * @param {boolean} gates.cameraInside   the camera's own clearance volume intersects opaque geometry
 * @param {boolean} gates.obstructed     an opaque surface lies between camera and subject
 * @returns {{state:string, qualified:boolean, gates:object}}
 */
export function visibilityState(gates = {}) {
  const g = { found: !!gates.found, framed: !!gates.framed, cameraInside: !!gates.cameraInside,
    obstructed: !!gates.obstructed };
  let state;
  if (!g.found) state = VISIBILITY.NOT_FOUND;
  else if (!g.framed) state = VISIBILITY.OUTSIDE_FRAME;
  else if (g.cameraInside) state = VISIBILITY.CAMERA_INSIDE;
  else if (g.obstructed) state = VISIBILITY.OBSTRUCTED;
  else state = VISIBILITY.QUALIFIED;
  return { state, qualified: state === VISIBILITY.QUALIFIED, gates: g };
}

/* Lift policy: the inspector may raise the camera to clear vegetation, but it must stop and say so rather than turning a
 * blind lift into a pass. `attempts` counts real re-measurements, not the first placement. */
export function liftExhausted(attempts, maxAttempts, obstructed) {
  return !!(obstructed && attempts >= Math.max(0, maxAttempts));
}

export default { VISIBILITY, visibilityState, liftExhausted };
