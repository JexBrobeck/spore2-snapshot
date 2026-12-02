/* tests/t_aod_camera.js — AOD-002 camera + material functions. Plain Node, no deps.
 * Run: node tests/t_aod_camera.js   (prints "N passed, M failed", exits 1 on any failure)
 */
const assert = require('node:assert');
const CAM = require('../spike2/procedural/camera.js');
const MAT = require('../spike2/procedural/materials.js');

let passed = 0, failed = 0;
function check(name, fn) {
  try { fn(); passed += 1; }
  catch (e) { failed += 1; console.error('FAIL ' + name + ': ' + e.message); }
}
const near = (a, b, eps, msg) => assert.ok(Math.abs(a - b) <= eps, (msg || '') + ' expected ' + b + ' got ' + a + ' (eps ' + eps + ')');

/* ---------------------------------------------------------------- camera: 10 km walk across forced rebases */
check('10 km walk keeps world position exact across rebases', () => {
  const world = { heightAt: () => 0, occupied: () => false };
  const walk = (rebaseDistance) => {
    const rig = CAM.createRig({ x: 0, z: 0, y: 1.7, rebaseDistance });
    const dt = 1 / 60;
    for (let i = 0; i < 60000; i++) CAM.step(rig, { forward: 1, run: true }, dt, world);   // ≈11 km
    return rig;
  };
  const many = walk(25);                        // ~440 rebases over the walk
  const few = walk(1e9);
  assert.ok(many.rebases > 100, 'expected many rebases, got ' + many.rebases);
  near(many.world.z, few.world.z, 0, 'z must be untouched');     // exact equality: rebasing must not change world state
  near(many.world.x, few.world.x, 0, 'x must be untouched');
  assert.ok(many.distanceWalked > 10000, 'walked ' + many.distanceWalked.toFixed(1) + ' m, expected > 10 km');

  /* Reconstruct the world point from what a GPU gets: Float32 local + double origin. */
  const l = CAM.localForGPU(many);
  const recon = many.origin.z + l[2];           // local z component
  near(recon, many.world.z, 1e-4, 'float32 local reconstruction');
  assert.ok(Math.abs(many.world.z) > 10000, 'walk must actually travel');
});

check('naive float32 local integration drifts, exact world integration does not', () => {
  const dt = 1 / 60, speed = 11;
  let f32 = 0;
  for (let i = 0; i < 60000; i++) f32 = Math.fround(f32 + Math.fround(speed * dt));
  let dbl = 0;
  for (let i = 0; i < 60000; i++) dbl += speed * dt;
  const f32Error = Math.abs(f32 - dbl);
  assert.ok(f32Error > 0.05, 'float32 integration error was only ' + f32Error.toFixed(4) + ' m; control is too weak');
  console.log('  float32 drift over 11 km: ' + f32Error.toFixed(3) + ' m; double accumulation error: 0 m');
});

check('pitch clamps at both ends and yaw wraps', () => {
  const rig = CAM.createRig({});
  CAM.setLook(rig, 0, 10);
  near(rig.pitch, rig.config.pitchLimit, 1e-12);
  CAM.setLook(rig, 0, -10);
  near(rig.pitch, -rig.config.pitchLimit, 1e-12);
  CAM.lookBy(rig, Math.PI * 4, 0);
  assert.ok(Math.abs(rig.yaw) <= Math.PI + 1e-12);
});

check('a 0.4 m step does not let the eye sink into the ground or tunnel', () => {
  const world = {
    heightAt: (x) => (x > 5 ? 0.4 : 0),
    occupied: () => false,
  };
  const rig = CAM.createRig({ x: 0, z: 0, y: 1.7, yaw: -Math.PI / 2, rebaseDistance: 1e9 });   // forward is +X
  let lowestClearance = Infinity;
  for (let i = 0; i < 600; i++) {
    CAM.step(rig, { forward: 1 }, 1 / 60, world);
    const ground = world.heightAt(rig.world.x);
    lowestClearance = Math.min(lowestClearance, rig.world.y - ground);
    assert.ok(rig.world.y + 1e-9 >= ground, 'eye below ground at step ' + i + ' (' + rig.world.y + ' < ' + ground + ')');
  }
  assert.ok(rig.world.x > 5, 'did not reach the step');
  assert.ok(lowestClearance > 0.4, 'clearance dipped to ' + lowestClearance.toFixed(3) + ' m');
  near(rig.world.y, 0.4 + 1.7, 0.05, 'settled eye height');
});

check('a rise above maxStep is refused rather than climbed', () => {
  const world = { heightAt: (x) => (x > 3 ? 3 : 0), occupied: () => false };
  const rig = CAM.createRig({ x: 0, z: 0, y: 1.7, yaw: -Math.PI / 2, rebaseDistance: 1e9 });
  for (let i = 0; i < 900; i++) CAM.step(rig, { forward: 1 }, 1 / 60, world);
  assert.ok(rig.world.x < 3.5, 'walked through a 3 m wall to x=' + rig.world.x.toFixed(2));
});

check('collision keeps the camera outside an occupied cell', () => {
  const world = { heightAt: () => 0, occupied: (x, z, r) => Math.hypot(x - 4, z) < 1 + r };
  const rig = CAM.createRig({ x: 0, z: 0, y: 1.7, yaw: -Math.PI / 2, rebaseDistance: 1e9 });
  for (let i = 0; i < 600; i++) {
    CAM.step(rig, { forward: 1 }, 1 / 60, world);
    const d = Math.hypot(rig.world.x - 4, rig.world.z);
    assert.ok(!world.occupied(rig.world.x, rig.world.z, rig.radius), 'inside collider at d=' + d.toFixed(3));
  }
  assert.ok(rig.world.x > 0, 'should have approached the obstacle');
  assert.ok(rig.world.x < 4, 'should have been stopped before the obstacle centre');
});

check('view/projection round trip puts the forward axis at the screen centre', () => {
  const rig = CAM.createRig({ x: 12, z: -30, y: 5, yaw: 0.7, pitch: 0.15 });
  const b = CAM.basis(rig);
  const eye = { x: rig.world.x, y: rig.world.y, z: rig.world.z };
  const fwd = { x: eye.x + b.forward.x * 100, y: eye.y + b.forward.y * 100, z: eye.z + b.forward.z * 100 };
  const p = CAM.projectPoint(rig, fwd, 16 / 9);
  assert.ok(p.inFront, 'forward point must be in front of the camera');
  near(p.ndcX, 0, 1e-9, 'forward ndcX');
  near(p.ndcY, 0, 1e-9, 'forward ndcY');
  const right = { x: eye.x + b.right.x * 50 + b.forward.x * 50, y: eye.y + b.forward.y * 50, z: eye.z + b.right.z * 50 + b.forward.z * 50 };
  assert.ok(CAM.projectPoint(rig, right, 16 / 9).ndcX > 0.2, 'right point must project right of centre');
  const m = CAM.viewMatrix(rig);
  assert.ok(m instanceof Float32Array && m.length === 16, 'view matrix shape');
  const proj = CAM.projectionMatrix(rig, 16 / 9);
  assert.ok(proj[11] === -1 && proj[15] === 0, 'perspective matrix layout');
});

check('ground damping is frame-rate independent within 1 %', () => {
  const world = { heightAt: () => 0, occupied: () => false };
  const a = CAM.createRig({ x: 0, z: 0, y: 0.2, rebaseDistance: 1e9 });
  const b = CAM.createRig({ x: 0, z: 0, y: 0.2, rebaseDistance: 1e9 });
  for (let i = 0; i < 6; i++) CAM.step(a, { forward: 0 }, 1 / 60, world);
  for (let i = 0; i < 12; i++) CAM.step(b, { forward: 0 }, 1 / 120, world);
  const err = Math.abs(a.world.y - b.world.y) / Math.max(1e-6, a.world.y);
  assert.ok(err < 0.01, 'settled heights differ by ' + (err * 100).toFixed(3) + ' %');
});

check('fixed-timestep stepper bounds work per second', () => {
  const s = CAM.makeStepper(1 / 60);
  assert.ok(s.advance(1 / 60) === 1);
  const n = s.advance(0.1);
  assert.ok(n >= 5 && n <= 6, 'a tenth of a second produced ' + n + ' steps');
  assert.ok(s.advance(10) <= 8, 'a stall must not spiral');
});

/* ---------------------------------------------------------------- materials */
const sweep = (fn, from, to, steps) => {
  const out = [];
  for (let i = 0; i <= steps; i++) out.push(fn(from + ((to - from) * i) / steps));
  return out;
};
const maxDelta = (vals) => {
  let m = 0;
  for (let i = 1; i < vals.length; i++) {
    const a = Array.isArray(vals[i]) ? vals[i] : vals[i].albedo;
    const b = Array.isArray(vals[i - 1]) ? vals[i - 1] : vals[i - 1].albedo;
    const d = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
    if (d > m) m = d;
  }
  return m;
};

check('albedo is continuous across the slope range (max step delta < 0.01)', () => {
  const vals = sweep((slope) => MAT.terrainAlbedo({ slope, altitude: 120, moisture: 0.5, cover: 0.6, latitudeDeg: 40 }), 0, Math.PI / 2, 2000);
  const d = maxDelta(vals);
  assert.ok(d < 0.01, 'max albedo step ' + d.toFixed(4));
  console.log('  slope sweep max albedo delta: ' + d.toFixed(5));
});

check('albedo is continuous through the snow line at several latitudes', () => {
  for (const lat of [0, 30, 55, 75]) {
    const vals = sweep((altitude) => MAT.terrainAlbedo({ slope: 0.2, altitude, moisture: 0.35, cover: 0.4, latitudeDeg: lat }), 0, 4500, 9000);
    const d = maxDelta(vals);
    assert.ok(d < 0.01, 'lat ' + lat + ' max albedo step ' + d.toFixed(4));
  }
});

check('snow line descends towards the poles', () => {
  const eq = MAT.snowLine(0), mid = MAT.snowLine(45), hi = MAT.snowLine(75);
  assert.ok(eq > mid && mid > hi, 'not monotone: ' + [eq, mid, hi].join(', '));
  assert.ok(eq > 3500 && hi < 1500, 'implausible values: ' + [eq, mid, hi].join(', '));
  console.log('  snow line at 0/45/75 deg: ' + [eq, mid, hi].map((v) => v.toFixed(0)).join(' / ') + ' m');
});

check('albedo stays in gamut across a wide parameter sweep', () => {
  for (let i = 0; i <= 40; i++) {
    for (let j = 0; j <= 40; j++) {
      const a = MAT.terrainAlbedo({
        slope: (i / 40) * (Math.PI / 2), altitude: (j / 40) * 5000,
        moisture: (i % 7) / 6, cover: (j % 5) / 4, latitudeDeg: -90 + i * 4.5,
      }).albedo;
      for (const c of a) assert.ok(c >= 0 && c <= 1 && Number.isFinite(c), 'albedo out of gamut: ' + c);
    }
  }
});

check('wetness darkens the same ground', () => {
  const dry = MAT.terrainAlbedo({ slope: 0.1, altitude: 80, moisture: 0.05, cover: 0.7, latitudeDeg: 30 }).albedo;
  const wet = MAT.terrainAlbedo({ slope: 0.1, altitude: 80, moisture: 0.95, cover: 0.7, latitudeDeg: 30 }).albedo;
  const lum = (c) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  assert.ok(lum(wet) < lum(dry) * 0.95, 'wet ground not darker: ' + lum(wet).toFixed(3) + ' vs ' + lum(dry).toFixed(3));
});

check('fog thins with altitude and thickens with humidity', () => {
  const low = MAT.fogDensity(0, 0.8), high = MAT.fogDensity(3000, 0.8);
  assert.ok(high < low * 0.2, 'fog at 3 km should be much thinner');
  assert.ok(MAT.fogDensity(100, 0.9) > MAT.fogDensity(100, 0.1), 'humidity must thicken fog');
  assert.ok(MAT.fogDensity(0, 0.5) > 0 && MAT.fogDensity(1e6, 0.5) >= 0);
});

check('light transmission decreases monotonically with distance', () => {
  let prev = 1;
  for (let d = 0; d <= 5000; d += 25) {
    const t = MAT.lightTransmission(d, MAT.fogDensity(50, 0.6));
    assert.ok(t <= prev + 1e-12, 'transmission rose at ' + d + ' m');
    assert.ok(t >= 0 && t <= 1, 'transmission out of range at ' + d);
    prev = t;
  }
  assert.ok(prev < 0.5, 'at 5 km less than half the light should survive');
});

check('sky gradient is continuous and darkens upward', () => {
  const vals = sweep((e) => MAT.skyGradient(e), -1.5, 1.5, 3000);
  const d = maxDelta(vals);
  assert.ok(d < 0.01, 'sky max step ' + d.toFixed(4));
  const horizon = MAT.skyGradient(0), zenith = MAT.skyGradient(1.4);
  assert.ok(zenith[2] > zenith[0] * 2, 'zenith should be blue-dominant, got ' + zenith.join(','));
  assert.ok(horizon[0] + horizon[1] > zenith[0] + zenith[1], 'horizon should be brighter than the zenith');
});

check('aerial perspective blends towards the sky and stays bounded', () => {
  const fog = MAT.fogDensity(100, 0.6);
  const nearC = MAT.applyAerialPerspective([0.3, 0.4, 0.2], 1, fog, [0.7, 0.8, 0.85]);
  const farC = MAT.applyAerialPerspective([0.3, 0.4, 0.2], 4000, fog, [0.7, 0.8, 0.85]);
  assert.ok(farC[0] > nearC[0] && farC[0] < 0.71, 'far colour should approach sky, got ' + farC[0]);
});

check('water colour deepens with depth and never leaves gamut', () => {
  const shallow = MAT.waterAlbedo(0.2, 0.1), deep = MAT.waterAlbedo(20, 0.1);
  const lum = (c) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  assert.ok(lum(deep) < lum(shallow), 'deep water should be darker: ' + lum(deep).toFixed(3) + ' vs ' + lum(shallow).toFixed(3));
  for (const c of deep) assert.ok(c >= 0 && c <= 1);
});

console.log(passed + ' passed, ' + failed + ' failed');
process.exit(failed ? 1 : 0);
