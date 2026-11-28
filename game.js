/* game.js — build 60: part of the game page, moved out of index.html.
   The game: the star system, its planets and the shared state of play (which world, which view, playing or paused).
   Contract — Owns: system, cur, sel, view, groundK, planet, layer, playing, fastOn, probeAt and the helpers that build worlds (makeSystem, ensurePlanet, makeCustom); the map canvas handles ($, cv, ctx, off).
   Reads: PlanetSim. Writes: nothing outside itself. Runs: once at start; its functions when a world is made or claimed.
   The parts share one scope: they are classic scripts loaded in order by the page (see index.html, BOOT), so a name declared here is visible to the parts after it.
   The order is load-bearing: game, render, closeview, places, ui, input, powers, view, loop. */
'use strict';
    const { Planet, BIOMES, LINES, LEAF_TYPES, plantEnergy, plantCheck, FLINES, FMODES, fungusEnergy, fungusCheck, ALINES, ADIETS, animalEnergy, animalCheck, ARTIFACTS, DEFAULTS, STEPS_PER_YEAR, SETTLE } = PlanetSim;
  const SYLS = ['ka', 'lo', 'mi', 'ren', 'tau', 'ves', 'ori', 'nu', 'sha', 'bel', 'dra', 'eth', 'gor', 'hal', 'ix', 'jun', 'zar', 'qui'];
  /** A star and its planets. One is the home world; the rest start as barren rock waiting to be claimed. */
  function makeSystem(seed, plain) {
    let rs = (seed * 9301 + 49297) % 233280; const rnd = () => (rs = (rs * 9301 + 49297) % 233280) / 233280;
    const lum = plain ? 1 : 0.7 + rnd() * 0.8, n = 4 + Math.floor(rnd() * 3), bodies = []; let d = 0.32 + rnd() * 0.12;
    for (let i = 0; i < n; i++) { bodies.push({ dist: d }); d *= 1.5 + rnd() * 0.45; }
    let home = 0; bodies.forEach((b, i) => { if (Math.abs(Math.log(lum / (b.dist * b.dist))) < Math.abs(Math.log(lum / (bodies[home].dist * bodies[home].dist)))) home = i; });
    bodies[home].dist = Math.sqrt(lum); // the home world gets Earth's share of sunlight
    bodies.forEach((b, i) => {
      const nm = SYLS[Math.floor(rnd() * SYLS.length)] + SYLS[Math.floor(rnd() * SYLS.length)]; b.name = nm[0].toUpperCase() + nm.slice(1);
      b.seed = Math.floor(rnd() * 1e6); b.tilt = rnd() * rnd() * 70; b.day = 8 + rnd() * 70; b.size = 0.5 + rnd() * 1.5; b.angle = rnd() * 6.283; b.period = Math.pow(b.dist, 1.5) / Math.sqrt(lum > 0 ? 1 : 1);
      b.pressure = Math.max(0.02, Math.pow(b.size, 1.5) * (0.2 + rnd() * 1.2)); b.co2 = Math.round(300 * Math.pow(60, rnd()));
      const nm2 = rnd(); b.moons = []; for (let m = nm2 < 0.35 ? 0 : nm2 < 0.8 ? 1 : 2; m > 0; m--) b.moons.push({ mass: 0.1 + rnd() * 1.8, dist: 0.6 + rnd() * 1.4 });
      b.claimed = false; b.planet = null; b.flux = 1361 * lum / (b.dist * b.dist);
    });
    const h = bodies[home]; h.home = true; h.claimed = true; h.tilt = 23.4; h.day = 24; h.size = 1; h.pressure = 1; h.co2 = 280; h.moons = [{ mass: 1, dist: 1 }]; h.seed = seed;
    return { seed, lum, bodies, home, t: 0 };
  }
  /** Build a body's planet the first time it is needed. */
  function ensurePlanet(b) {
    if (b.planet) return b.planet;
    const m = b.moons.slice().sort((x, y) => y.mass / Math.pow(y.dist, 3) - x.mass / Math.pow(x.dist, 3));
    const base = { seed: b.seed, solar: b.flux, tilt: b.tilt, day: b.day, pressure: b.pressure, co2: b.co2, moonMass: m[0] ? m[0].mass : 0, moonDist: m[0] ? m[0].dist : 1, extraTide: m[1] ? m[1].mass / Math.pow(m[1].dist, 3) : 0 };
    if (b.spec && !b.home) { /* a world set up on the start screen: water or dry rock, balanced (settled air, fit for life once seeded) or not */
      Object.assign(base, { ocean: b.spec.type === 'water' ? (b.spec.balanced ? 0.62 : 0.4) : 0, o2: 0, relief: 6000 * Math.sqrt(b.size) });
      if (b.spec.balanced) Object.assign(base, { pressure: Math.max(0.6, Math.min(2, b.size)), co2: 400 });
      b.planet = new Planet(base);
    } else b.planet = new Planet(b.home ? base : Object.assign(base, { ocean: 0, o2: 0 })); // other worlds start dry, with no free oxygen
    if (!b.home) b.planet.wipePlants();
    b.planet.runYears(1); return b.planet;
  }
  /** A star system set up on the start screen: one row per orbit, inner to outer (type, balanced, size, moons). The home world sits at Earth's
   *  distance: the first balanced world with water, else the first balanced one, else the second slot; the others spaced out from it. */
  function makeCustom(spec, seed) {
    const sys = makeSystem(seed, true), n = Math.max(1, Math.min(6, spec.length));
    let home = spec.findIndex(x => x.balanced && x.type === 'water'); if (home < 0) home = spec.findIndex(x => x.balanced); if (home < 0) home = Math.min(1, n - 1);
    const SZ = { small: 0.6, medium: 1, big: 1.6 };
    sys.bodies = sys.bodies.slice(0, n); while (sys.bodies.length < n) sys.bodies.push(Object.assign({}, sys.bodies[sys.bodies.length - 1], { name: SYLS[sys.bodies.length % SYLS.length].replace(/^./, c => c.toUpperCase()) + 'ra', seed: seed * 7 + sys.bodies.length * 131, angle: sys.bodies.length * 1.7 }));
    sys.bodies.forEach((b, i) => { const q = spec[i]; b.dist = Math.pow(1.45, i - home); b.flux = 1361 / (b.dist * b.dist); b.period = Math.pow(b.dist, 1.5); b.size = SZ[q.size] || 1; b.spec = q; b.home = i === home; b.claimed = i === home; b.planet = null;
      b.moons = Array.from({ length: Math.max(0, Math.min(2, q.moons | 0)) }, (_, m) => ({ mass: m ? 0.4 : 1, dist: m ? 1.7 : 1 })); });
    const h = sys.bodies[home]; h.tilt = 23.4; h.day = 24; h.pressure = 1; h.co2 = 280; h.seed = seed;
    sys.home = home; return sys;
  }
  let system = makeSystem(12, true), cur = system.home, sel = cur, view = 'surface', groundK = -1;
  let planet = ensurePlanet(system.bodies[cur]);
  const owned = () => system.bodies[cur].claimed;
  const $ = id => document.getElementById(id);
  const cv = $('map'), ctx = cv.getContext('2d');
  const off = document.createElement('canvas'); off.width = planet.W; off.height = planet.H;
  const octx = off.getContext('2d'), img = octx.createImageData(planet.W, planet.H);
  window.__off = () => off; /* the frame's minimap copies the current layer */
  window.__pos = (i, j) => pos(i, j); window.__cellAt = ev => cellAt(ev); window.__setTool = t => setTool(t);
  let layer = 'biome', playing = true, fastOn = false, probeAt = null;

