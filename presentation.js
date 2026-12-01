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
  function within(tier, tris, calls) {
    const c = POOL.ceilings[tierOf(tier)];
    const tr = Number(tris), ca = Number(calls);
    return (Number.isFinite(tr) ? tr <= c.tris : true) && (Number.isFinite(ca) ? ca <= c.calls : true);
  }
  /** What the interface should say about the clock it is showing (directive §4.3: disclose acceleration). */
  function disclosure() {
    return { turnSecondsAt24h: Math.round(TAU / C * REFERENCE_DAY_HOURS), orbitYearsPerSecond: ORBIT_YEARS_PER_SEC, orbitSecondsPerYear: Math.round(1 / ORBIT_YEARS_PER_SEC) };
  }

  const api = {
    TAU, C, REFERENCE_DAY_HOURS, REFERENCE_TURN_S, UNLOADED_RATE, ORBIT_YEARS_PER_SEC, DT_CAP,
    POOL, advance, reset, seconds: () => state.seconds, orbitSeconds: () => state.orbitSeconds, frames: () => state.frames,
    spinRate, orbitAngle, bodyRotation, substellarLongitude, starAzimuth, dayOf, lockedOf, hasPlanet,
    systemDisplayT, orbitAcceleration, activityFor, atmosphere, budgetFor, within, disclosure
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Presentation = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
