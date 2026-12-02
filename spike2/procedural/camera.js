/* spike2/procedural/camera.js — AOD-002, ground-level camera exploration.
 *
 * Isolated, dependency-free camera mathematics. No three.js, no DOM: matrices are plain arrays so the same code runs in
 * the browser renderer and in Node tests. The renderer owns drawing; this module owns where the eye is and how it moved.
 *
 * The one rule that matters here: the authoritative position is kept in world metres as ordinary doubles, and the local
 * (rebased) position is only ever derived from it. A local position stored in Float32 and integrated each frame loses
 * centimetres over a walk, and the loss never comes back. Rebase therefore recentres the origin and recomputes local
 * coordinates from the world ones rather than shifting the local ones by a rounded delta.
 */

const TAU = Math.PI * 2;
const HALF_PI = Math.PI / 2;
const EPS = 1e-9;

export const DEFAULTS = Object.freeze({
  eyeHeight: 1.7,
  radius: 0.35,
  walkSpeed: 4.2,
  runSpeed: 11.0,
  accel: 26.0,
  decel: 34.0,
  pitchLimit: HALF_PI - 0.02,
  rebaseDistance: 150,
  maxStep: 0.6,             // highest surface rise accepted in one step; above it the move is treated as a wall
  groundDamp: 14.0,
  flySpeed: 18.0,
  fov: 60 * Math.PI / 180,
  near: 0.1,
  far: 12000,
});

function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }

export function wrapAngle(a) {
  a = (a + Math.PI) % TAU;
  if (a < 0) a += TAU;
  return a - Math.PI;
}

/* Frame-rate independent exponential approach. dt in seconds. */
export function damp(current, target, rate, dt) {
  if (dt <= 0) return current;
  return target + (current - target) * Math.exp(-rate * dt);
}

/* Fixed-timestep helper: the caller accumulates real time and takes whole steps, so movement is reproducible regardless
 * of the frame rate the cloud browser manages. */
export function makeStepper(stepSeconds) {
  const step = stepSeconds > 0 ? stepSeconds : 1 / 60;
  let acc = 0;
  return {
    step,
    advance(dt) {
      acc += Math.max(0, dt);
      let n = 0;
      while (acc >= step && n < 8) { acc -= step; n += 1; }
      if (n === 8) acc = 0;              // drop the backlog rather than spiral after a stall
      return n;
    },
    get remainder() { return acc; },
  };
}

export function createRig(options = {}) {
  const cfg = { ...DEFAULTS, ...options };
  return {
    world: { x: options.x || 0, y: typeof options.y === 'number' ? options.y : 0, z: options.z || 0 },
    origin: { x: 0, y: 0, z: 0 },
    yaw: options.yaw || 0,
    pitch: clamp(options.pitch || 0, -cfg.pitchLimit, cfg.pitchLimit),
    vel: { x: 0, z: 0 },
    eyeHeight: cfg.eyeHeight,
    radius: cfg.radius,
    mode: options.mode === 'fly' ? 'fly' : 'walk',
    grounded: true,
    distanceWalked: 0,
    rebases: 0,
    config: cfg,
  };
}

/* Local coordinates are derived, never integrated. */
export function localOf(rig) {
  return {
    x: rig.world.x - rig.origin.x,
    y: rig.world.y - rig.origin.y,
    z: rig.world.z - rig.origin.z,
  };
}

/* What a GPU would receive: Float32 precision, freshly derived from the authoritative doubles. */
export function localForGPU(rig) {
  const l = localOf(rig);
  return new Float32Array([l.x, l.y, l.z]);
}

export function rebase(rig) {
  rig.origin.x = rig.world.x;
  rig.origin.y = rig.world.y;
  rig.origin.z = rig.world.z;
  rig.rebases += 1;
  return rig;
}

export function setLook(rig, yaw, pitch) {
  rig.yaw = wrapAngle(yaw);
  rig.pitch = clamp(pitch, -rig.config.pitchLimit, rig.config.pitchLimit);
  return rig;
}

export function lookBy(rig, dYaw, dPitch) {
  return setLook(rig, rig.yaw + dYaw, rig.pitch + dPitch);
}

/* World-space basis. yaw 0 faces -Z, positive yaw turns left. */
export function basis(rig) {
  const cy = Math.cos(rig.yaw), sy = Math.sin(rig.yaw);
  const cp = Math.cos(rig.pitch), sp = Math.sin(rig.pitch);
  const forward = { x: -sy * cp, y: sp, z: -cy * cp };
  const right = { x: cy, y: 0, z: -sy };
  const up = {
    x: right.y * forward.z - right.z * forward.y,
    y: right.z * forward.x - right.x * forward.z,
    z: right.x * forward.y - right.y * forward.x,
  };
  return { forward, right, up };
}

function heightAt(world, x, z) {
  if (!world || typeof world.heightAt !== 'function') return 0;
  const h = world.heightAt(x, z);
  return Number.isFinite(h) ? h : 0;
}

function blocked(world, x, z, radius) {
  return !!(world && typeof world.occupied === 'function' && world.occupied(x, z, radius));
}

function tryMove(rig, world, nx, nz) {
  if (!blocked(world, nx, nz, rig.radius)) return { x: nx, z: nz };
  if (!blocked(world, nx, rig.world.z, rig.radius)) return { x: nx, z: rig.world.z };
  if (!blocked(world, rig.world.x, nz, rig.radius)) return { x: rig.world.x, z: nz };
  return { x: rig.world.x, z: rig.world.z };
}

export function stepWalk(rig, input, dt, world) {
  const cfg = rig.config;
  const step = clamp(dt || 0, 0, 0.1);
  const fwd = clamp((input && input.forward) || 0, -1, 1);
  const str = clamp((input && input.strafe) || 0, -1, 1);
  const speed = input && input.run ? cfg.runSpeed : cfg.walkSpeed;

  /* Normalise diagonals so strafing cannot outrun walking. */
  const mag = Math.hypot(fwd, str);
  const nf = mag > 1 ? fwd / mag : fwd;
  const ns = mag > 1 ? str / mag : str;

  const cy = Math.cos(rig.yaw), sy = Math.sin(rig.yaw);
  const targetX = (-sy * nf + cy * ns) * speed;
  const targetZ = (-cy * nf - sy * ns) * speed;

  const rate = mag > EPS ? cfg.accel : cfg.decel;
  rig.vel.x = damp(rig.vel.x, targetX, rate, step);
  rig.vel.z = damp(rig.vel.z, targetZ, rate, step);
  if (Math.abs(rig.vel.x) < 1e-4) rig.vel.x = 0;
  if (Math.abs(rig.vel.z) < 1e-4) rig.vel.z = 0;

  const here = heightAt(world, rig.world.x, rig.world.z);
  const moved = tryMove(rig, world, rig.world.x + rig.vel.x * step, rig.world.z + rig.vel.z * step);
  const there = heightAt(world, moved.x, moved.z);

  /* A rise taller than maxStep is a wall, not a slope: refuse the horizontal move and keep the eye where it is. */
  if (there - here > cfg.maxStep) {
    rig.vel.x = 0;
    rig.vel.z = 0;
  } else {
    rig.distanceWalked += Math.hypot(moved.x - rig.world.x, moved.z - rig.world.z);
    rig.world.x = moved.x;
    rig.world.z = moved.z;
    const ground = there + rig.eyeHeight;
    /* Smooth the eye onto the surface, but never let it sink under the ground it is standing on. A rig that starts
     * below the surface pops up on the first step rather than easing through it. */
    const smoothed = damp(rig.world.y, ground, cfg.groundDamp, step);
    rig.world.y = Math.max(smoothed, there);
    rig.grounded = Math.abs(rig.world.y - ground) < 0.05;
  }

  const l = localOf(rig);
  if (Math.hypot(l.x, l.z) >= cfg.rebaseDistance) rebase(rig);
  return rig;
}

export function stepFly(rig, input, dt) {
  const cfg = rig.config;
  const step = clamp(dt || 0, 0, 0.1);
  const fwd = clamp((input && input.forward) || 0, -1, 1);
  const str = clamp((input && input.strafe) || 0, -1, 1);
  const rise = clamp((input && input.rise) || 0, -1, 1);
  const b = basis(rig);
  const speed = cfg.flySpeed * (input && input.run ? 3 : 1);
  rig.world.x += (b.forward.x * fwd + b.right.x * str) * speed * step;
  rig.world.y += (b.forward.y * fwd + rise) * speed * step;
  rig.world.z += (b.forward.z * fwd + b.right.z * str) * speed * step;
  const l = localOf(rig);
  if (Math.hypot(l.x, l.y, l.z) >= cfg.rebaseDistance) rebase(rig);
  return rig;
}

export function step(rig, input, dt, world) {
  return rig.mode === 'fly' ? stepFly(rig, input, dt) : stepWalk(rig, input, dt, world);
}

/* Column-major 4x4 view matrix, the layout WebGL and three.js expect. Translation is the negative local eye. */
export function viewMatrix(rig) {
  const { forward: f, right: r } = basis(rig);
  const u = {
    x: r.y * f.z - r.z * f.y,
    y: r.z * f.x - r.x * f.z,
    z: r.x * f.y - r.y * f.x,
  };
  const eye = localOf(rig);
  const m = new Float32Array(16);
  m[0] = r.x; m[1] = u.x; m[2] = -f.x; m[3] = 0;
  m[4] = r.y; m[5] = u.y; m[6] = -f.y; m[7] = 0;
  m[8] = r.z; m[9] = u.z; m[10] = -f.z; m[11] = 0;
  m[12] = -(r.x * eye.x + r.y * eye.y + r.z * eye.z);
  m[13] = -(u.x * eye.x + u.y * eye.y + u.z * eye.z);
  m[14] = (f.x * eye.x + f.y * eye.y + f.z * eye.z);
  m[15] = 1;
  return m;
}

export function projectionMatrix(rig, aspect) {
  const cfg = rig.config;
  const a = aspect > 0 ? aspect : 1;
  const t = 1 / Math.tan(cfg.fov / 2);
  const m = new Float32Array(16);
  m[0] = t / a;
  m[5] = t;
  m[10] = (cfg.far + cfg.near) / (cfg.near - cfg.far);
  m[11] = -1;
  m[14] = (2 * cfg.far * cfg.near) / (cfg.near - cfg.far);
  return m;
}

/* World point -> camera-space + normalised device coordinates. Used by the HUD to place labels at real positions. */
export function projectPoint(rig, p, aspect) {
  const { forward: f, right: r } = basis(rig);
  const u = { x: r.y * f.z - r.z * f.y, y: r.z * f.x - r.x * f.z, z: r.x * f.y - r.y * f.x };
  const eye = localOf(rig);
  const dx = p.x - rig.origin.x - eye.x;
  const dy = p.y - rig.origin.y - eye.y;
  const dz = p.z - rig.origin.z - eye.z;
  const cx = dx * r.x + dy * r.y + dz * r.z;
  const cy = dx * u.x + dy * u.y + dz * u.z;
  const cz = -(dx * f.x + dy * f.y + dz * f.z);   // camera looks down -Z
  const cfg = rig.config;
  const t = 1 / Math.tan(cfg.fov / 2);
  const a = aspect > 0 ? aspect : 1;
  const w = -cz;
  const ndcX = w > 0 ? (cx * t / a) / w : NaN;
  const ndcY = w > 0 ? (cy * t) / w : NaN;
  return { x: cx, y: cy, z: cz, w, ndcX, ndcY, inFront: w > cfg.near };
}

export function serialise(rig) {
  return {
    world: { ...rig.world },
    origin: { ...rig.origin },
    local: localOf(rig),
    yaw: rig.yaw,
    pitch: rig.pitch,
    vel: { ...rig.vel },
    mode: rig.mode,
    rebases: rig.rebases,
    distanceWalked: rig.distanceWalked,
  };
}
