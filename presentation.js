/* presentation.js — VISUAL-003 (M2): the presentation clock and everything derived from it.
 *
 * Contract — Owns: presentation time (wall-clock driven, never the simulation's), planetary rotation rates and phase,
 * tidal locking, the displayed orbital time, the activity an interface should offer, the atmosphere palette derived
 * from recorded planet properties, and the one rendering-budget configuration. Reads: body records and planet
 * properties passed in. Writes: nothing. Never touches the simulation: no step, no clock, no random draw, no save field.
 *
 * Node-testable (tests/t_presentation.js). The rules implemented here are the accepted R3 amendment's:
 *   §3.6  unlocked: ω = C / D (D = p.day in hours, C set so a 24-hour world turns once in 90 s);
 *         locked: the model rotates by the orbital angle, so the sub-stellar face stays fixed;
 *         a body with no loaded planet keeps the old constant, TAU/60.
 *   §4.4  the budget bands, floors and ceilings live in ONE configuration object (POOL below).
 */
(function (root) {
  'use strict';
  const TAU = Math.PI * 2;
  const REFERENCE_DAY_HOURS = 24;   // the world whose turn the readability constant is set by
  const REFERENCE_TURN_S = 90;      // R3 §3.6: a 24-hour world turns once in about 90 s of watching
  const C = TAU * REFERENCE_DAY_HOURS / REFERENCE_TURN_S; // radians per second, per hour of the world's day
  const UNLOADED_RATE = TAU / 60;   // R3 §3.6: a body with no loaded planet keeps the old constant
  const ORBIT_YEARS_PER_SEC = 1 / 60; // presentation acceleration for orbital motion: one year a minute (disclosed)
  const DT_CAP = 0.25;              // a tab that was away for a second does not spin the world a full turn

  /* ---------- presentation time ---------- */
  const state = { seconds: 0, orbitSeconds: 0, frames: 0, advanced: 0 };

  function advance(dt) {
    const d = Math.max(0, Math.min(DT_CAP, Number(dt) || 0));
    state.seconds += d;
    state.orbitSeconds += d;
    state.frames++;
    state.advanced += d;
    return state.seconds;
  }
  function reset() { state.seconds = 0; state.orbitSeconds = 0; state.frames = 0; state.advanced = 0; }
  /* Test seam (VISUAL-003 rev 4, A2): place the *display* clock at an orbital phase so a complete cycle can be checked
   * in one page session instead of being waited out in wall-clock time. It moves only the disclosed presentation
   * acceleration — never system.t, never a save field, never the simulation. */
  function setOrbitSeconds(v) { state.orbitSeconds = Math.max(0, Number(v) || 0); }

  /* ---------- rotation ---------- */
  const dayOf = b => {
    const p = b && b.planet && b.planet.p;
    if (p && Number.isFinite(p.day)) return Math.max(1, Math.min(4000, p.day));
    return REFERENCE_DAY_HOURS;
  };
  const hasPlanet = b => !!(b && b.planet && b.planet.p);
  const lockedOf = b => {
    const p = b && b.planet && b.planet.p;
    if (p) return !!p.locked;
    return !!(b && b.locked);
  };

  /** Radians a second for a world with this recorded day length, under the readability constant C. */
  function spinRate(dayHours) { return C / Math.max(1, Math.min(4000, Number(dayHours) || REFERENCE_DAY_HOURS)); }

  /** A body's orbital angle at a system time in years — Vis3DMath.orbitAngle's formula (render.js sysPos uses it too). */
  function orbitAngle(b, tYears) {
    const period = Math.max(1e-6, Number(b && b.period) || 1);
    return (Number(b && b.angle) || 0) + TAU * (Number(tYears) || 0) / period;
  }

  /**
   * The world azimuth (atan2(x, z), the same convention the sphere mapping uses) of the direction from a body to the
   * star, for a body at orbital angle `a`. The body sits at (cos a, sin a) and the star at the origin.
   */
  const starAzimuth = a => -(a + Math.PI / 2);

  /**
   * The angle to turn a body's model by, in radians, at presentation time `seconds`, given its orbital angle.
   * Locked: the model turns with the orbit, so local longitude 0 — the simulation's fixed sub-solar meridian, cell
   * W/2 — faces the star at every phase. Unlocked: its own rate from the recorded day length.
   */
  function bodyRotation(b, seconds, orbitAng) {
    const s = Number(seconds) || 0;
    if (!hasPlanet(b)) {
      const phase = Number(b && b.angle) || 0;
      return { angle: phase + UNLOADED_RATE * s, rate: UNLOADED_RATE, locked: false, day: null, basis: 'unloaded' };
    }
    if (lockedOf(b)) {
      const orb = Number.isFinite(orbitAng) ? orbitAng : orbitAngle(b, 0);
      return { angle: starAzimuth(orb), rate: null, locked: true, day: dayOf(b), basis: 'locked', orbitAngle: orb };
    }
    const day = dayOf(b), rate = spinRate(day), phase = Number(b && b.angle) || 0;
    return { angle: phase + rate * s, rate, locked: false, day, basis: 'day' };
  }

  /** The local longitude facing the star, for a body at an orbital angle and turned by `angle`. Used by the tests. */
  function substellarLongitude(b, angle, systemT) {
    const orb = orbitAngle(b, systemT);
    let lon = starAzimuth(orb) - angle;
    lon = ((lon + Math.PI) % TAU + TAU) % TAU - Math.PI;
    return lon;
  }

  /** A body's axial tilt in radians: the loaded planet's record first, then the body's own, clamped as the renderer does. */
  function tiltOf(b) {
    const p = b && b.planet && b.planet.p;
    const t = p && Number.isFinite(p.tilt) ? p.tilt : b && Number.isFinite(b.tilt) ? b.tilt : 0;
    return Math.max(-85, Math.min(85, t)) * Math.PI / 180;
  }

  /**
   * The renderer's rotation of a body's model frame, as a column-major matrix (what `three.Matrix4.fromArray` takes).
   * Both cases lean the axis by `tilt` and turn the world by `angle`:
   *
   *   free world    Rz(-tilt) · Ry(angle)   the axis keeps its lean in space, so the world has seasons
   *   locked world  Ry(angle) · Rz(-tilt)   the axis follows the orbit (the Cassini state a 1:1 lock settles into),
   *                                         so the same meridian keeps facing the star
   *
   * vis3d.js builds every body's quaternion from this one function, so what the tests transform is what is drawn.
   */
  function rotationMatrix(angle, tilt, locked) {
    const a = Number(angle) || 0, t = Number(tilt) || 0;
    const ca = Math.cos(a), sa = Math.sin(a), ct = Math.cos(t), st = Math.sin(t);
    const ex = locked ? [ct * ca, -st, -ct * sa] : [ca * ct, -ca * st, -sa];
    const ey = locked ? [st * ca, ct, -st * sa] : [st, ct, 0];
    const ez = locked ? [sa, 0, ca] : [sa * ct, -sa * st, ca];
    return [ex[0], ex[1], ex[2], 0, ey[0], ey[1], ey[2], 0, ez[0], ez[1], ez[2], 0, 0, 0, 0, 1];
  }

  /** A model-space direction as it is drawn, through that same matrix. */
  function surfaceDirection(angle, tilt, local, locked) {
    const m = rotationMatrix(angle, tilt, locked), v = local || { x: 0, y: 0, z: 1 };
    return {
      x: m[0] * v.x + m[4] * v.y + m[8] * v.z,
      y: m[1] * v.x + m[5] * v.y + m[9] * v.z,
      z: m[2] * v.x + m[6] * v.y + m[10] * v.z
    };
  }

  /** The inverse of surfaceDirection (a rotation's transpose): a world direction as a point in the model's own frame.
   * The tests ask it "which point of this world is facing the star", through the transform the renderer applies. */
  function localFromWorld(dir, angle, tilt, locked) {
    const m = rotationMatrix(angle, tilt, locked);
    return {
      x: m[0] * dir.x + m[1] * dir.y + m[2] * dir.z,
      y: m[4] * dir.x + m[5] * dir.y + m[6] * dir.z,
      z: m[8] * dir.x + m[9] * dir.y + m[10] * dir.z
    };
  }

  /** The unit direction from a body toward its star, at the orbital angle the display is showing. */
  function sunFromAngle(a) { return { x: -Math.cos(a), y: 0.1, z: -Math.sin(a) }; }
  /** Sun direction for a body as displayed: the same clock the bodies are drawn on, never the record alone. */
  function sunForBody(b, systemT) { return sunFromAngle(orbitAngle(b, systemDisplayT(systemT))); }

  /** What identifies a surface texture: the planet, its grid, its year and the tier. Two worlds of the same age differ. */
  function textureKey(planet, tier, index) {
    if (!planet) return 'none';
    const p = planet.p || {};
    return [p.seed, planet.W, planet.H, planet.year, tier || '', Number.isFinite(index) ? index : ''].join(':');
  }

  /** One coverage sample as a three.js alpha map reads it: the green channel carries opacity, alpha stays opaque. */
  function coveragePixel(v) {
    const q = Math.round(255 * Math.pow(clamp01(v), 0.8));
    return [q, q, q, 255];
  }

  /* ---------- orbital presentation ---------- */
  /** The system time the display uses: recorded time plus a disclosed presentation advance. Never written back. */
  const systemDisplayT = systemT => (Number(systemT) || 0) + state.orbitSeconds * ORBIT_YEARS_PER_SEC;
  const orbitAcceleration = () => ORBIT_YEARS_PER_SEC;

  /* ---------- the interface an activity offers ---------- */
  /** Activity profiles (R3 §2.2 / directive §4.7): which job the player is doing, not which tab is open. */
  function activityFor(view) {
    if (view === 'system') return 'system';
    if (view === 'globe') return 'planet';
    if (view === 'close' || view === 'ground' || view === 'cells' || view === 'town' || view === 'battle') return 'surface';
    return 'planet'; // the flat map is the shaping surface
  }

  /* ---------- atmosphere, derived from recorded properties ---------- */
  const clamp01 = v => Math.max(0, Math.min(1, Number(v) || 0));
  /**
   * An atmosphere's look from what the world records, never from a stored colour: thickness from pressure, warmth from
   * the mean temperature, and a sea/ice tint from ocean and ice cover. Returns 0–255 triples.
   */
  function atmosphere(p, stats) {
    const pr = Math.max(0.01, Math.min(10, (p && p.pressure) || 1));
    const t = stats && Number.isFinite(stats.meanT) ? stats.meanT : 10;
    const ocean = stats ? clamp01(stats.ocean) : 0.5;
    const ice = stats ? clamp01(stats.ice) : 0;
    const thick = clamp01(Math.log10(pr * 10) / 2);          // 0.1 atm → 0, 10 atm → 1
    const warm = clamp01((t + 40) / 100);
    const rim = [70 + 90 * thick, 140 + 70 * thick, 235 - 55 * thick * (1 - warm)]; // thin: violet-blue, thick: pale cyan
    const night = [18 + 10 * warm, 24 + 14 * warm, 40 + 20 * warm];
    const haze = [90 + 120 * warm, 120 + 90 * warm, 180 + 40 * warm];
    const iceTint = Math.round(255 * Math.min(0.5, ice));
    return {
      rim: rim.map(v => Math.round(v)),
      night: night.map(v => Math.round(v)),
      haze: haze.map(v => Math.round(v)),
      glow: 0.45 + 0.45 * thick,       // an outer shell's opacity
      cloud: 0.22 + 0.45 * clamp01(ocean), // cloud legibility: a sea world shows more of it
      ice: iceTint
    };
  }

  /* ---------- VISUAL-005 M4: one planet's presentation, derived from its record ---------------- */
  /**
   * Everything the globe draws about one world, in one place: the atmosphere's colours, a sunrise band at the
   * terminator, two cloud decks with their own drift, and the sea's colour and glint. Each term is computed from the
   * recorded pressure, temperature, ocean and ice cover, so two worlds of the same age still look like themselves.
   * Presentation only: nothing here is a physical model, and nothing is written back to the record.
   */
  function planetLook(p, stats) {
    const air = atmosphere(p, stats);
    const t = stats && Number.isFinite(stats.meanT) ? stats.meanT : 10;
    const ocean = stats ? clamp01(stats.ocean) : 0.5;
    const ice = stats ? clamp01(stats.ice) : 0;
    const pr = Math.max(0.01, Math.min(10, (p && p.pressure) || 1));
    const thick = clamp01(Math.log10(pr * 10) / 2);
    const warm = clamp01((t + 40) / 100);
    /* Cloud legibility from the recorded cover where it is known, from the atmosphere's own hint otherwise. */
    const cover = stats && Number.isFinite(stats.cloud) ? clamp01(stats.cloud) : air.cloud;
    return {
      rim: air.rim, night: air.night, haze: air.haze, glow: air.glow, ice: air.ice,
      /* A warm band where the star grazes the horizon, strongest through thick, warm air. */
      sunrise: [Math.round(206 + 48 * warm), Math.round(118 + 100 * warm), Math.round(64 + 46 * (1 - thick))],
      sunriseStrength: 0.3 + 0.55 * thick,
      /* Two decks: high, thin and fast; low, thick and slow. Speeds are display rates (radians a second). */
      clouds: [
        { altitude: 1.014, speed: 0.009 + 0.006 * ocean, opacity: 0.08 + 0.38 * cover },
        { altitude: 1.021, speed: 0.017 + 0.009 * ocean, opacity: 0.04 + 0.22 * cover }
      ],
      /* Ocean colour follows the recorded mean temperature; the glint is a sea world's, not a desert's. */
      sea: [Math.round(26 + 28 * warm + 22 * ocean), Math.round(72 + 62 * warm + 30 * ocean), Math.round(116 + 52 * warm + 34 * ocean)],
      oceanGlint: 0.2 + 0.65 * ocean,
      iceCap: ice
    };
  }

  /**
   * A system body's orbital plane tilt, in radians. A perfectly flat system read as a diagram; a small, deterministic
   * inclination per body gives depth. This is a *presentation* angle, not the recorded orbit: nothing here claims the
   * simulation models inclination.
   */
  function orbitInclination(b, index) {
    if (b && Number.isFinite(b.inc)) return Math.max(-0.12, Math.min(0.12, b.inc));
    const i = Number.isFinite(index) ? index | 0 : 0;
    return ((i * 37) % 9 - 4) * 0.011;
  }

  /* ---------- VISUAL-006 M5: one planet, seen from orbit and from the ground ---------------- */
  /**
   * The star's height over a point on a world, from the sub-stellar point the globe is already lit by.
   *
   * `sunLocal` is the star direction in the world's own frame — presentation.localFromWorld(sun, angle, tilt, locked) —
   * so the ground and the globe read the same light instead of each keeping its own clock. `lon`/`lat` are the ground
   * point's own coordinates in radians, longitude in the atan2(x, z) convention the surface mapping uses, latitude from
   * the equator. Returns the cosine of the star's zenith angle (`height`), a `daylight` ramp, the strength of the
   * sunrise/sunset band, and the star's bearing from that point (0 = north, +east). Pure geometry: no clock, no state.
   */
  function sunOver(sunLocal, lon, lat) {
    const s = sunLocal || { x: 0, y: 0, z: 1 };
    const len = Math.hypot(s.x || 0, s.y || 0, s.z || 0) || 1;
    const y = Math.max(-1, Math.min(1, (s.y || 0) / len));
    const subLat = Math.asin(y), subLon = Math.atan2((s.x || 0) / len, (s.z || 0) / len);
    const la = Number(lat) || 0, lo = Number(lon) || 0, dLon = subLon - lo;
    const height = Math.sin(la) * Math.sin(subLat) + Math.cos(la) * Math.cos(subLat) * Math.cos(dLon);
    const daylight = clamp01((height + 0.11) / 0.32);            // full day above ~12°, night below ~-6°
    const warm = Math.exp(-Math.pow((height - 0.03) / 0.14, 2));  // the band where the star grazes the horizon
    const east = Math.sin(dLon) * Math.cos(subLat);
    const north = Math.cos(la) * Math.sin(subLat) - Math.sin(la) * Math.cos(subLat) * Math.cos(dLon);
    return { height, daylight, warm, azimuth: Math.atan2(east, north), subLat, subLon };
  }

  /**
   * The camera's arrival curve: fast away from the old vantage, settling as it reaches the new one. `k` is the fraction
   * of the move that has elapsed. Monotonic on [0,1], 0 at 0 and 1 at 1, so a transition can be interrupted at any
   * point and continued from where it is.
   */
  function arrivalEase(k) { const t = clamp01(k); return 1 - Math.pow(1 - t, 3); }

  /**
   * Where the ground camera starts when a descent begins: the heading the player was already looking along, and an eye
   * height that follows the orbit's tilt. Passing the globe's own yaw through is what makes the descent continuous —
   * the horizon ahead of the player is the horizon they were flying toward, not a fixed north.
   */
  function descentPose(globe) {
    const g = globe || {};
    const yaw = Number.isFinite(g.yaw) ? g.yaw : 0.62;
    const pitch = Number.isFinite(g.pitch) ? g.pitch : 0.22;
    return { yaw, pitch: Math.max(0.08, Math.min(1.1, 0.16 + pitch * 0.8)) };
  }

  /* ---------- one rendering-budget configuration (R3 §4.4, D-J) ---------- */
  const POOL = Object.freeze({
    ceilings: Object.freeze({ high: Object.freeze({ tris: 135000, calls: 48 }), low: Object.freeze({ tris: 88000, calls: 40 }) }),
    /* Conditional reservations: capacity guaranteed to a class *if that class exists*, returned to the pool when it does
     * not. A barren tile spends terrain and water only; nothing is invented to fill a reservation. */
    floors: Object.freeze({ terrain: 9000, water: 1400, vegetationPerLineage: 2400, fungiPerForm: 900, animals: 1800, effects: 1200 }),
    bands: Object.freeze({ near: 0.35, mid: 0.75, far: 1 }),
    weights: Object.freeze({ distance: 2, coverage: 1, importance: 1.5, density: 1 }),
    hysteresis: Object.freeze({ releaseAt: 0.82, minimumStep: 0.04, settleFrames: 3 }),
    rules: Object.freeze({ nearBandNoReduce: true, subjectPromotion: 'next-frame', billboards: 'far-only', transitionsExempt: false }),
    disclosure: 'triangles and calls are measured; a reservation is spent only by content that exists'
  });
  const tierOf = t => (t === 'low' ? 'low' : 'high');
  function budgetFor(tier) { const t = tierOf(tier); return { tier: t, ceilings: POOL.ceilings[t] }; }
  /** A missing or non-finite measurement is not compliance: the budget is met only by numbers that were measured. */
  const measured = v => (v === null || v === undefined || v === '' ? NaN : Number(v));
  function within(tier, tris, calls) {
    const c = POOL.ceilings[tierOf(tier)];
    const tr = measured(tris), ca = measured(calls);
    if (!Number.isFinite(tr) || !Number.isFinite(ca)) return false;
    return tr <= c.tris && ca <= c.calls;
  }
  /** What the interface should say about the clock it is showing (directive §4.3: disclose acceleration). */
  function disclosure() {
    return { turnSecondsAt24h: Math.round(TAU / C * REFERENCE_DAY_HOURS), orbitYearsPerSecond: ORBIT_YEARS_PER_SEC, orbitSecondsPerYear: Math.round(1 / ORBIT_YEARS_PER_SEC) };
  }

  const api = {
    TAU, C, REFERENCE_DAY_HOURS, REFERENCE_TURN_S, UNLOADED_RATE, ORBIT_YEARS_PER_SEC, DT_CAP,
    POOL, advance, reset, setOrbitSeconds, seconds: () => state.seconds, orbitSeconds: () => state.orbitSeconds, frames: () => state.frames,
    spinRate, orbitAngle, bodyRotation, substellarLongitude, starAzimuth, dayOf, lockedOf, hasPlanet,
    tiltOf, rotationMatrix, surfaceDirection, localFromWorld, sunFromAngle, sunForBody, textureKey, coveragePixel,
    systemDisplayT, orbitAcceleration, activityFor, atmosphere, planetLook, orbitInclination, sunOver, arrivalEase, descentPose, budgetFor, within, disclosure
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Presentation = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
