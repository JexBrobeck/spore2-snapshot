// VISUAL-006 M5.2/M5.4 (seamless exploration, environmental coherence): the numbers a descent is built from.
//
// What this test is for:
//   · the light on the ground is the light on the globe: the star's height over a point is the dot product of the
//     world-frame star direction with that point's own normal, computed through the same transform the globe is drawn
//     with — not a second day/night cycle that happens to look plausible;
//   · the sub-stellar point is full day, its antipode is night, and the band between them is the sunrise/sunset band;
//   · a descent inherits the heading the player was looking along, and the arrival curve is a monotone ease-out that
//     can be interrupted at any point;
//   · none of it moves a rendering ceiling or a recording rule.
const path = require('path');
const T = require('./lib.js'), { check, num, done } = T;
const P = require(path.join(T.GAME, 'presentation.js'));

const TAU = Math.PI * 2;
const norm = v => { const n = Math.hypot(v[0], v[1], v[2]) || 1; return { x: v[0] / n, y: v[1] / n, z: v[2] / n }; };
/** The world-frame normal of a point at (lon, lat) — the same mapping the sphere uses. */
const normalAt = (lon, lat) => ({ x: Math.cos(lat) * Math.sin(lon), y: Math.sin(lat), z: Math.cos(lat) * Math.cos(lon) });
const dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;

(async () => {
  try {
    /* A star over longitude 0, just north of the equator — a world with a real axial tilt, as the globe would pass in. */
    const star = norm([0.15, 0.25, 1]);
    const subLat = Math.asin(star.y), subLon = Math.atan2(star.x, star.z);

    /* ---------------- M5.4.1: the ground sees the globe's own light ---------------- */
    let worst = 0;
    for (let i = 0; i < 40; i++) for (let j = 0; j < 20; j++) {
      const lon = (i / 40 - 0.5) * TAU, lat = (j / 20 - 0.5) * Math.PI;
      const s = P.sunOver(star, lon, lat);
      worst = Math.max(worst, Math.abs(s.height - dot(normalAt(lon, lat), star)));
    }
    check('The star\'s height over any point is the dot product of that point\'s normal with the star',
      worst < 1e-12, 'exact at every sample', 'worst error ' + worst.toExponential(2) + ' over 800 points');

    /* ---------------- M5.4.2: day, night and the band between ---------------- */
    const noon = P.sunOver(star, subLon, subLat);
    check('The sub-stellar point is in full daylight, with the star overhead',
      noon.daylight === 1 && Math.abs(noon.height - 1) < 1e-9, 'daylight 1, height 1', 'daylight ' + noon.daylight + ', height ' + noon.height.toFixed(6));

    const anti = P.sunOver(star, subLon + Math.PI, -subLat);
    check('The antipode is night, with the star below the horizon',
      anti.daylight === 0 && anti.height < -0.99, 'daylight 0, height near -1', 'daylight ' + anti.daylight + ', height ' + anti.height.toFixed(4));

    const dusk = P.sunOver(star, subLon + Math.PI / 2, 0), dawn = P.sunOver(star, subLon - Math.PI / 2, 0);
    check('The terminator is a band of low sun, not a switch',
      Math.abs(dusk.height) < 1e-9 && dusk.daylight > 0.2 && dusk.daylight < 0.6 && dusk.daylight === dawn.daylight,
      'height 0, daylight between 0.2 and 0.6 on both sides', 'height ' + dusk.height.toExponential(1) + ', daylight ' + dusk.daylight.toFixed(3));
    check('The sunrise/sunset band is strongest at the terminator and absent at noon',
      dusk.warm > 0.85 && noon.warm < 0.2, 'warm above 0.85 at the terminator, below 0.2 overhead',
      'terminator ' + dusk.warm.toFixed(3) + ' vs noon ' + noon.warm.toFixed(3));

    /* ---------------- M5.4.3: the star's bearing ---------------- */
    const starNorth = norm([0, 1, 0.6]);            // over the northern hemisphere, same meridian
    const fromSouth = P.sunOver(starNorth, 0, -0.4);
    check('A star to the north is borne on the point\'s meridian, not off it',
      Math.abs(Math.abs(fromSouth.azimuth) - 0) < 1e-6 || Math.abs(Math.abs(fromSouth.azimuth) - Math.PI) < 1e-6,
      'bearing 0 (or π from the far side)', fromSouth.azimuth.toFixed(4));
    const eastStar = norm([1, 0, 0]);               // over the equator, 90° east of the point at longitude 0
    const eastward = P.sunOver(eastStar, 0, 0);
    check('A star 90° east is borne due east', Math.abs(eastward.azimuth - Math.PI / 2) < 1e-9, 'bearing π/2', eastward.azimuth.toFixed(6));

    let mono = true, prev = 2;
    for (let i = 0; i <= 32; i++) {
      const s = P.sunOver(star, subLon + (i / 32) * Math.PI, 0);
      if (s.height > prev + 1e-12) mono = false;
      prev = s.height;
    }
    check('Walking from the sub-stellar point to the antipode, the star only ever sinks',
      mono, 'monotone height', 'monotone over 32 steps');

    /* ---------------- M5.4.4: nothing degenerates ---------------- */
    const zero = P.sunOver({ x: 0, y: 0, z: 0 }, NaN, NaN);
    const finite = [zero.height, zero.daylight, zero.warm, zero.azimuth].every(Number.isFinite);
    check('A missing star or an absurd coordinate still yields usable numbers',
      finite && zero.daylight >= 0 && zero.daylight <= 1, 'finite, daylight inside [0, 1]', 'daylight ' + zero.daylight.toFixed(2));
    const again = P.sunOver(star, 0.3, 0.2);
    check('The same star over the same point gives the same answer', JSON.stringify(again) === JSON.stringify(P.sunOver(star, 0.3, 0.2)),
      'a pure function of its inputs', 'identical');
    check('The star vector is not modified', star.x === norm([0.15, 0.25, 1]).x && star.z === norm([0.15, 0.25, 1]).z, 'input untouched', 'unmodified');

    /* ---------------- M5.2: the arrival and the descent ---------------- */
    check('The arrival curve starts at 0 and ends at 1',
      P.arrivalEase(0) === 0 && P.arrivalEase(1) === 1, '0 -> 1', P.arrivalEase(0) + ' -> ' + P.arrivalEase(1));
    check('The arrival is an ease-out: most of the move happens early',
      P.arrivalEase(0.5) > 0.8 && P.arrivalEase(0.25) > 0.5, 'more than 80% done at half time', P.arrivalEase(0.5).toFixed(3) + ' at half');
    let rising = true, last = -1;
    for (let i = 0; i <= 50; i++) { const e = P.arrivalEase(i / 50); if (e < last) rising = false; last = e; }
    check('The arrival curve never goes backwards, so an interrupted move can continue from where it is',
      rising, 'monotone over 51 samples', 'monotone');

    const pose = P.descentPose({ yaw: 1.234, pitch: 0.2 });
    check('A descent inherits the heading the player was looking along, unchanged',
      pose.yaw === 1.234, 'the globe\'s yaw exactly', pose.yaw);
    check('The ground pitch is bounded to something a camera can stand at',
      pose.pitch >= 0.08 && pose.pitch <= 1.1 && P.descentPose({}).pitch >= 0.08 && P.descentPose({ yaw: NaN, pitch: NaN }).pitch >= 0.08,
      'inside [0.08, 1.1], even with no input', pose.pitch.toFixed(3) + ' / ' + P.descentPose({}).pitch.toFixed(3));

    /* ---------------- M5: the ceilings did not move ---------------- */
    const high = P.budgetFor('high'), low = P.budgetFor('low');
    check('No rendering ceiling moved for M5',
      high.ceilings.calls === 48 && high.ceilings.tris === 135000 && low.ceilings.calls === 40 && low.ceilings.tris === 88000,
      'high 48 / 135k, low 40 / 88k', high.ceilings.calls + ' / ' + high.ceilings.tris);

    num('ground_light_worst', worst);
    num('terminator_daylight', dusk.daylight);
    num('M5.2 checks', 15);
  } catch (e) { console.error(e && e.stack || e); process.exitCode = 1; }
  done();
})();
