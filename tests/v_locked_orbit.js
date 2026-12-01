// VISUAL-003 rev 4 (M2 acceptance, A2): a tidally locked world, rendered.
//
// Every body the canonical generator makes is free, so a locked world never appears in a normal session. The R3 orbit
// cycle was therefore checked in Node, through presentation.js's own matrix — the same matrix the renderer consumes, but
// not the drawn mesh. This page test closes that gap: it builds a fixture body by setting the *supported* record field
// (`planet.p.locked`) on the world the player already has, pauses the simulation so the sweep is presentation only, then
// asks the renderer itself (`window.__vis3d.orientation()`) which point of that world faces the star, once per phase of a
// complete orbit.
//
// What is checked, and why each one matters:
//   · locked: the sub-stellar longitude is the same point of the model at every phase   (that is what a lock means)
//   · locked: its latitude stays put, and the pole keeps a constant obliquity           (a lean, not a wobble)
//   · the drawn sub-stellar point, through the mesh's own quaternion, is the one lit    (the draw and the light agree)
//   · the mesh really turns, by a full orbit's worth of orientation                    (a lock turns, it does not freeze)
//   · free control: the same world, one flag apart, shows the star travelling across it
//
// Two traps this fixture had to be built around, both caught by running it rather than by reading it:
//   1. A quaternion and its negation are the same rotation, so a half-turn measures as 0 with a raw dot product. The
//      distances below are rotation distances (2·acos|dot|), never signed quaternion differences.
//   2. The simulation clock keeps running during a long sweep, so "sample 48 of 96" is not necessarily half an orbit.
//      The test pauses the world and measures the orbit angle it actually covered, then requires that to be one turn.
//
// The fixture mutates a simulation record, so it restores it and never saves. It changes no generation rule: the body is
// the one the generator produced, with one recorded flag flipped and flipped back.
const TAU = Math.PI * 2;
const dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;

/* Rotate a model-space direction by the mesh's quaternion (x, y, z, w), as THREE.Quaternion does. v is the [x,y,z] the
 * renderer reports. */
function rotate(q, v) {
  const [x, y, z, w] = q, vx = v[0], vy = v[1], vz = v[2];
  const tx = 2 * (y * vz - z * vy), ty = 2 * (z * vx - x * vz), tz = 2 * (x * vy - y * vx);
  return { x: vx + w * tx + (y * tz - z * ty), y: vy + w * ty + (z * tx - x * tz), z: vz + w * tz + (x * ty - y * tx) };
}
/* How far a sequence of angles travelled, following the shortest way round at each step: a wrapped difference would
 * report 2π − 0.29 for a full turn and make a complete sweep look incomplete. */
function travelled(lons) {
  let total = 0;
  for (let i = 1; i < lons.length; i++) total += ((lons[i] - lons[i - 1] + Math.PI) % TAU + TAU) % TAU - Math.PI;
  return total;
}
/* The angle between two orientations, in radians (0 = the same orientation). q and −q are the same orientation. */
function rotDist(a, b) {
  const d = Math.min(1, Math.abs(a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3]));
  return 2 * Math.acos(d);
}

module.exports = async (page, log) => {
  const s = ms => new Promise(r => setTimeout(r, ms));
  let pass = 0, fail = 0;
  const check = (n, ok, x) => { ok ? pass++ : fail++; log((ok ? 'PASS ' : 'FAIL ') + n + (x !== undefined ? ' — ' + x : '')); };

  await s(6000);
  /* The globe, entered the way a player enters it. */
  await page.evaluate(() => { const b = document.querySelector('#views [data-v="globe"]'); if (b) b.click(); });
  await s(500);
  if (!await page.evaluate(() => window.__vis3d.active())) await page.evaluate(() => document.getElementById('btn3d').click());
  await s(2500);
  const on = await page.evaluate(() => ({ active: window.__vis3d.active(), view: window.__sys().view, info: window.__vis3d.info() }));
  check('The 3D globe is running the current world before the fixture is applied',
    on.active && on.view === 'globe' && !!(on.info && on.info.triangles > 0),
    'active on the globe with triangles', JSON.stringify({ active: on.active, view: on.view, tris: on.info && on.info.triangles }));

  /* A deterministic sweep needs the simulation still. Pause the world the way the Pause control does. */
  const paused = await page.evaluate(async () => {
    const wasPlaying = eval('playing');
    if (wasPlaying) document.getElementById('play').click();
    await new Promise(r => setTimeout(r, 50));
    return { wasPlaying, playing: eval('playing'), year: eval('planet').year, step: eval('planet').step_ };
  });
  check('The simulation is paused for the fixture, so the cycle is presentation only', paused.playing === false,
    'playing false', JSON.stringify(paused));

  /* ---- the fixture: flip the supported flag on the current body, remember what it was ---- */
  const fixture = await page.evaluate(() => {
    const P = eval('planet'), sys = eval('system'), i = eval('cur');
    const b = sys.bodies[i];
    if (!b || !b.planet || !b.planet.p) return { ok: false, reason: 'the current body has no loaded planet record' };
    const was = { body: b.planet.p.locked, live: P.p.locked };
    b.planet.p.locked = 1; P.p.locked = 1;
    return { ok: true, i, name: b.name || 'planet', period: Number(b.period) || 1, tilt: Number(P.p.tilt) || 0, was };
  });
  check('A locked-world fixture is built from the supported body record', fixture.ok, 'a body with planet.p', JSON.stringify(fixture));
  if (!fixture.ok) return { passed: pass, failed: fail + 1 };

  /* ---- one complete orbit, sampled through the renderer ----
   * A sample is only evidence if a frame was actually presented for that phase: the renderer reports the orientation it
   * last used, so reading it twice without a frame would report one moment as two. Each phase therefore waits until the
   * page's own frame counter has advanced, and the sample carries whether it did. */
  const samples = await page.evaluate(async period => {
    const out = [], n = 96, sys = eval('system'), b = sys.bodies[eval('cur')];
    const waitFrame = async () => {
      const f0 = window.Presentation.frames(), t0 = performance.now();
      while (performance.now() - t0 < 2000) {
        await new Promise(r => requestAnimationFrame(() => r()));
        if (window.Presentation.frames() > f0) return true;
      }
      return false;
    };
    for (let k = 0; k <= n; k++) {                      // n + 1: the last sample closes the loop
      window.Presentation.setOrbitSeconds(k / n * period * 60); // display-clock phases, never system.t
      const fresh = await waitFrame();
      const o = window.__vis3d.orientation();
      const info = window.__vis3d.info();
      const orb = window.Presentation.orbitAngle(b, window.Presentation.systemDisplayT(sys.t));
      out.push(o ? {
        k, orb, lon: o.longitude, lat: o.latitude, q: o.quaternion, sub: o.subStellarLocal, sun: o.sun, pole: o.pole,
        locked: o.locked, mode: o.mode, tris: info ? info.triangles : 0, fresh
      } : { k, orb, missing: true, fresh: false });
    }
    window.Presentation.setOrbitSeconds(0);
    return out;
  }, fixture.period);

  const locked = samples.filter(x => !x.missing);
  check('The renderer answered every phase of the cycle', locked.length === samples.length, samples.length + ' samples', locked.length + ' answered');
  check('Every sample was taken on the drawn globe', locked.every(x => x.mode === 'globe'), "'globe'", locked.length ? locked[0].mode : 'none');
  check('The renderer read the fixture as tidally locked', locked.every(x => x.locked === true), 'locked true at every phase',
    locked.filter(x => x.locked).length + '/' + locked.length);
  check('The globe kept drawing through the whole cycle', locked.every(x => x.tris > 0), '> 0 triangles', Math.min(...locked.map(x => x.tris)) + ' min triangles');
  check('Every sample followed a presented frame (so two phases were never read as one)', locked.every(x => x.fresh === true),
    'a fresh frame per phase', locked.filter(x => x.fresh).length + '/' + locked.length);

  const sweep = Math.abs(travelled(locked.map(x => x.orb)));
  check('The sweep covered exactly one orbit of the displayed clock', Math.abs(sweep - TAU) < 0.05, '≈ 2π rad', sweep.toFixed(6) + ' rad');

  const lons = locked.map(x => x.lon), lats = locked.map(x => x.lat);
  const spread = a => Math.max(...a) - Math.min(...a);
  check('Locked: the sub-stellar longitude is the same point of the world all orbit', spread(lons) < 0.01,
    '< 0.01 rad', spread(lons).toExponential(3) + ' rad');
  check('Locked: its latitude stays put too', spread(lats) < 0.01, '< 0.01 rad', spread(lats).toExponential(3) + ' rad');

  /* Longitude 0 IS the lock's anchor: presentation.bodyRotation turns the world so local longitude 0 faces the star. A
   * constant 0 would also be produced by a mesh that never turns, so the control is the mesh's own orientation path. */
  let turn = 0;
  for (const a of locked) for (const b of locked) turn = Math.max(turn, rotDist(a.q, b.q));
  check('Locked: the mesh really turns through the cycle (so the constant longitude is a lock, not a still image)',
    turn > 2.5, '> 2.5 rad of orientation', turn.toFixed(3) + ' rad');

  const obl = locked.map(x => Math.acos(Math.max(-1, Math.min(1, Math.abs(x.pole[1])))));
  check('Locked: the pole keeps a constant obliquity all orbit (a lean, not a wobble)', spread(obl) < 1e-6,
    '< 1e-6 rad', spread(obl).toExponential(3) + ' rad');

  const agree = locked.map(x => dot(rotate(x.q, x.sub), { x: x.sun[0], y: x.sun[1], z: x.sun[2] }));
  check('The illumination agreement was actually measured (not a NaN read as agreement)', agree.every(Number.isFinite),
    'every dot finite', agree.filter(Number.isFinite).length + '/' + agree.length);
  check('The drawn sub-stellar point is the one the light reaches, at every phase', Math.min(...agree) > 0.999,
    'dot > 0.999', Math.min(...agree).toFixed(12));

  /* ---- the control: the same world, free ---- */
  const free = await page.evaluate(async period => {
    const P = eval('planet'), sys = eval('system');
    P.p.locked = 0;
    sys.bodies[eval('cur')].planet.p.locked = 0;
    const out = [];
    const waitFrame = async () => {
      const f0 = window.Presentation.frames(), t0 = performance.now();
      while (performance.now() - t0 < 2000) {
        await new Promise(r => requestAnimationFrame(() => r()));
        if (window.Presentation.frames() > f0) return true;
      }
      return false;
    };
    for (let k = 0; k <= 24; k++) {
      window.Presentation.setOrbitSeconds(k / 24 * period * 60);
      const fresh = await waitFrame();
      const o = window.__vis3d.orientation();
      if (o) out.push({ locked: o.locked, longitude: o.longitude, fresh });
    }
    window.Presentation.setOrbitSeconds(0);
    return out;
  }, fixture.period);
  const freeLon = free.map(x => x.longitude);
  const freeTurn = Math.abs(travelled(freeLon));
  check('Free control: the same world does sweep a full turn of its own face', freeTurn > 5.5 && freeTurn < 7,
    'a full turn (6.28 rad)', freeTurn.toFixed(4) + ' rad');
  check('Free control: every sample followed a presented frame', free.every(x => x.fresh), '25 fresh samples',
    free.filter(x => x.fresh).length + '/' + free.length);
  check('Free control: the renderer stops reporting a lock', free.every(x => x.locked === false), 'locked false',
    free.filter(x => !x.locked).length + '/' + free.length);

  /* ---- put the record back, and the world back to playing if it was ---- */
  const restored = await page.evaluate(was => {
    const P = eval('planet'), b = eval('system').bodies[eval('cur')];
    P.p.locked = was.live; b.planet.p.locked = was.body;
    return { live: P.p.locked, body: b.planet.p.locked };
  }, fixture.was);
  check('The fixture left the record exactly as it found it', restored.live === fixture.was.live && restored.body === fixture.was.body,
    JSON.stringify(fixture.was), JSON.stringify(restored));
  if (paused.wasPlaying) await page.evaluate(() => document.getElementById('play').click());

  log('NUMBERS ' + JSON.stringify({
    body: fixture.name, period: fixture.period, tilt: fixture.tilt, samples: locked.length,
    lockedLonSpread: spread(lons), lockedLatSpread: spread(lats), lockedTurn: turn,
    lockedDotMin: Math.min(...agree), sweep, freeTurn
  }));
  return { passed: pass, failed: fail };
};
