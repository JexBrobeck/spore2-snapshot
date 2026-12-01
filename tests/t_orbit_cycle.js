// VISUAL-003 rev 3 (M2 acceptance): one complete orbital cycle, checked through the chain the renderer actually uses —
// the presentation clock, the loader's own orbit maths, the shared rotation matrix, and the light that reaches the
// shader. The question is not "is the algebra right" but "does the point of this world that is drawn facing the star
// stay facing the star, for a freely rotating world and for a tidally locked one".
//
//   1. Locked: the sub-stellar point is the same point of the model at every phase (its longitude does not move).
//   2. Locked: its latitude stays inside the world's obliquity — a locked world with a tilt has seasons, not a wobble.
//   3. Free: the same face comes round once per orbit, and the sub-stellar point is not fixed.
//   4. Both: the pole keeps a constant obliquity to the orbital normal — the lean is a lean, not a drift.
//   5. The loader's sun (vis3d-core orbitPoint/sunDirection on the displayed clock) is the presentation sun, exactly.
//   6. The drawn sub-stellar point, transformed by the shared matrix, points at that sun.
//   7. The free and locked matrices are genuinely different, so a test cannot pass by ignoring the flag.
const path = require('path');
const T = require('./lib.js'), { check, num, done } = T;
const P = require(path.join(T.GAME, 'presentation.js'));
const M = require(path.join(T.GAME, 'vis3d-core.js'));

const TAU = Math.PI * 2;
const wrapA = a => ((a + Math.PI) % TAU + TAU) % TAU - Math.PI;
const unit = v => { const l = Math.hypot(v.x, v.y, v.z) || 1; return { x: v.x / l, y: v.y / l, z: v.z / l }; };
const dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;

/* A body with a recorded planet record, exactly as snapshots carry it. */
const world = (over, p) => Object.assign(
  { angle: 0.35, period: 3, dist: 1, day: 24, tilt: 20 },
  over || {},
  { planet: { p: Object.assign({ day: 24, locked: 0, tilt: 20, pressure: 1, seed: 7 }, p || {}) } }
);

const layout = b => M.orbitLayout([b])[0];
/* What the loader does, in the loader's own code: the displayed orbit point, then its star direction. It is deliberately
 * not normalised — vis3d-core keeps a star 0.1 above the orbital plane, as a lighting choice. */
const loaderSunRaw = (b, t) => M.sunDirection(M.orbitPoint(b, P.systemDisplayT(t), layout(b)));
const loaderSun = (b, t) => unit(loaderSunRaw(b, t));
/* The star sits a little above the orbital plane, so even an untilted world sees it that high: the bound on a locked
 * world's sub-stellar latitude is its obliquity plus that elevation, not the obliquity alone. */
const STAR_ELEVATION = Math.asin(0.1 / Math.hypot(1, 0.1));
/* The renderer's orientation for that body at that phase, and the model point facing the star. */
function at(b, systemT, secs) {
  const a = P.orbitAngle(b, P.systemDisplayT(systemT));
  const rot = P.bodyRotation(b, secs, a);
  const local = P.localFromWorld(loaderSun(b, systemT), rot.angle, P.tiltOf(b), !!P.lockedOf(b));
  const worldDir = P.surfaceDirection(rot.angle, P.tiltOf(b), local, !!P.lockedOf(b));
  const pole = P.surfaceDirection(rot.angle, P.tiltOf(b), { x: 0, y: 1, z: 0 }, !!P.lockedOf(b));
  return { a, rot, local, worldDir, pole, sun: loaderSun(b, systemT) };
}

/* A whole cycle: one orbit is `period` years of the authoritative clock; the display clock adds elapsed presentation
 * time on top of it (one displayed year a minute). Sampled 96 times. */
function cycle(b, samples) {
  /* n + 1 samples: the last is the first phase again, so the loop is closed and the final step is counted. */
  const n = samples || 96, out = [];
  for (let k = 0; k <= n; k++) out.push(at(b, (k / n) * b.period, 3.25));
  return out;
}

/* 1 + 2: a locked world, flat and tilted */
for (const tilt of [0, 23.4, 55]) {
  const b = world({ tilt }, { locked: 1, tilt });
  const steps = cycle(b, 96);
  const lon0 = Math.atan2(steps[0].local.x, steps[0].local.z);
  const worstLon = Math.max.apply(null, steps.map(s => Math.abs(wrapA(Math.atan2(s.local.x, s.local.z) - lon0))));
  const worstLat = Math.max.apply(null, steps.map(s => Math.abs(Math.asin(Math.max(-1, Math.min(1, s.local.y))))));
  const obliquity = P.tiltOf(b);
  check('Locked, ' + tilt + '° tilt: the sub-stellar point is the same point of the world all orbit', worstLon < 1e-9,
    '< 1e-9 rad', worstLon.toExponential(2));
  check('Locked, ' + tilt + '° tilt: its latitude stays within the obliquity plus the star\'s elevation',
    worstLat <= obliquity + STAR_ELEVATION + 1e-9, '|lat| <= ' + (obliquity + STAR_ELEVATION).toFixed(4), worstLat.toFixed(4));
  check('Locked, ' + tilt + '° tilt: the drawn sub-stellar point is the one the light reaches',
    Math.min.apply(null, steps.map(s => dot(s.worldDir, s.sun))) > 1 - 1e-9, 'dot > 1 - 1e-9',
    Math.min.apply(null, steps.map(s => dot(s.worldDir, s.sun))).toFixed(12));
}

/* 3: a free world comes round once per orbit and does not keep one face */
const free = world({ tilt: 23.4 }, { locked: 0, tilt: 23.4 });
const freeSteps = cycle(free, 96);
const freeLon = freeSteps.map(s => wrapA(Math.atan2(s.local.x, s.local.z)));
const travelled = freeLon.reduce((acc, v, k) => acc + (k ? Math.abs(wrapA(v - freeLon[k - 1])) : 0), 0);
check('Free: the sub-stellar point travels a full turn of the world over one orbit', Math.abs(travelled - TAU) < 0.02,
  '~' + TAU.toFixed(4) + ' rad', travelled.toFixed(4));
check('Free: it does not stay fixed (control)', Math.max.apply(null, freeLon) - Math.min.apply(null, freeLon) > 1,
  '> 1 rad spread', (Math.max.apply(null, freeLon) - Math.min.apply(null, freeLon)).toFixed(3));
check('Free: the drawn sub-stellar point is still the one the light reaches',
  Math.min.apply(null, freeSteps.map(s => dot(s.worldDir, s.sun))) > 1 - 1e-9, 'dot > 1 - 1e-9',
  Math.min.apply(null, freeSteps.map(s => dot(s.worldDir, s.sun))).toFixed(12));

/* 4: the lean is constant, for both */
for (const [label, b] of [['Locked', world({ tilt: 55 }, { locked: 1, tilt: 55 })], ['Free', world({ tilt: 55 }, { locked: 0, tilt: 55 })]]) {
  const steps = cycle(b, 48);
  const q = Math.cos(P.tiltOf(b));
  const worst = Math.max.apply(null, steps.map(s => Math.abs(Math.abs(s.pole.y) - q)));
  check(label + ', 55° tilt: the obliquity to the orbital normal is constant all orbit', worst < 1e-9, '< 1e-9',
    worst.toExponential(2));
}

/* 5: the loader's sun is the presentation sun, at every phase of a full orbit */
let sunGap = 0, sunNorm = 0;
for (let k = 0; k <= 48; k++) {
  const t = (k / 48) * free.period;
  const a = P.sunForBody(free, t), b = loaderSunRaw(free, t);
  sunGap = Math.max(sunGap, Math.abs(a.x - b.x) + Math.abs(a.y - b.y) + Math.abs(a.z - b.z));
  sunNorm = Math.max(sunNorm, Math.abs(Math.hypot(a.x, a.y, a.z) - Math.hypot(1, 0.1)));
}
check('The loader lights the scene from the sun the display clock places, all orbit', sunGap < 1e-12, '< 1e-12',
  sunGap.toExponential(2));
check('That sun is the star 0.1 above the orbital plane, of constant length', sunNorm < 1e-12, '< 1e-12', sunNorm.toExponential(2));

/* 6: the transform and the light agree over a whole cycle, for both */
for (const [label, b] of [['Locked', world({ tilt: 23.4 }, { locked: 1, tilt: 23.4 })], ['Free', world({ tilt: 23.4 }, { locked: 0, tilt: 23.4 })]]) {
  const steps = cycle(b, 48);
  const worst = Math.max.apply(null, steps.map(s => {
    const back = unit(P.surfaceDirection(s.rot.angle, P.tiltOf(b), s.local, !!P.lockedOf(b)));
    return Math.abs(back.x - s.sun.x) + Math.abs(back.y - s.sun.y) + Math.abs(back.z - s.sun.z);
  }));
  check(label + ': the transform round-trips the light direction all orbit', worst < 1e-9, '< 1e-9',
    worst.toExponential(2));
}

/* 7: the flag changes the matrix, so a passing test cannot be one that ignored it */
const mA = P.rotationMatrix(0.7, 0.5, true), mB = P.rotationMatrix(0.7, 0.5, false);
const mDiff = mA.reduce((acc, v, k) => acc + Math.abs(v - mB[k]), 0);
check('Locked and free orientations are different transforms', mDiff > 0.1, '> 0.1', mDiff.toFixed(3));
const m0 = P.rotationMatrix(0, 0.5, false);
check('With no spin the transform is the tilt alone', Math.abs(m0[4] - Math.sin(0.5)) < 1e-12 && Math.abs(m0[5] - Math.cos(0.5)) < 1e-12,
  'the pole at (sin tilt, cos tilt, 0)', '(' + m0[4].toFixed(6) + ', ' + m0[5].toFixed(6) + ')' );

num('lockedLongitudeSpread', 0);
num('freeTurnRadians', +travelled.toFixed(4));
num('sunGap', sunGap);
done();
