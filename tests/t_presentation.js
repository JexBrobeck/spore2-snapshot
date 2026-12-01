// VISUAL-003 (M2): the presentation clock — rotation from recorded day length, tidal locking as synchronous rotation,
// orbital presentation time, and the single rendering-budget configuration. R3 §3.6, §3.7, §4.4.
//  1. An unlocked world's rate follows 1/day, under one readability constant: 24 h turns once in 90 s.
//  2. The inverse relation is exact: a 12-hour world turns 3.33x faster than a 40-hour one.
//  3. A locked world rotates with its orbit and keeps the sub-stellar meridian fixed — it is not still.
//  4. Presentation time moves the display and nothing else: no clock, no step, no random draw.
//  5. The budget is one configuration, and its ceilings are the accepted ones.
const fs = require('fs'), path = require('path');
const T = require('./lib.js'), { check, num, done } = T;
const P = require(path.join(T.GAME, 'presentation.js'));
const Clock = require(path.join(T.GAME, 'clock.js'));

const TAU = Math.PI * 2;
const body = (over) => Object.assign({ angle: 0, period: 2, dist: 1, day: 24, tilt: 20 }, over || {});
const withPlanet = (p, b) => Object.assign({}, p, { planet: { p: Object.assign({ day: 24, locked: 0, tilt: 20, pressure: 1 }, b || {}) } });

/* 1. the readability constant */
const rate24 = P.spinRate(24), period24 = TAU / rate24;
check('A 24-hour world turns once in 90 s of presentation time', Math.abs(period24 - 90) < 1e-9, '90 s', period24.toFixed(6) + ' s');

/* 2. the inverse relation */
const r12 = P.spinRate(12), r40 = P.spinRate(40), ratio = r12 / r40;
check('A 12-hour world turns 3.33x faster than a 40-hour world', Math.abs(ratio - 40 / 12) < 1e-12, (40 / 12).toFixed(6), ratio.toFixed(6));
check('Doubling the day halves the rate', Math.abs(P.spinRate(48) * 2 - P.spinRate(24)) < 1e-12, 'equal', (P.spinRate(48) * 2).toFixed(9) + ' vs ' + P.spinRate(24).toFixed(9));
check('A degenerate day length cannot divide by zero or go negative', Number.isFinite(P.spinRate(0)) && P.spinRate(0) > 0 && Number.isFinite(P.spinRate(-5)) && P.spinRate(-5) > 0,
  'finite and positive', P.spinRate(0).toFixed(4) + ', ' + P.spinRate(-5).toFixed(4));

/* 3. tidal locking is synchronous rotation */
const locked = withPlanet(body({ day: 24, angle: 0.4, period: 3 }), { locked: 1 });
let worst = 0, angles = [];
for (let n = 0; n <= 8; n++) {
  const t = n * 0.5, orb = P.orbitAngle(locked, t), rot = P.bodyRotation(locked, 12.5, orb);
  angles.push(rot.angle);
  worst = Math.max(worst, Math.abs(P.substellarLongitude(locked, rot.angle, t)));
}
check('A locked world keeps the sub-stellar meridian fixed through its orbit', worst < 1e-9, '< 1e-9 rad', worst.toExponential(2));
check('A locked world still rotates (synchronous, not still)', new Set(angles.map(a => a.toFixed(6))).size === angles.length, angles.length + ' distinct angles', new Set(angles.map(a => a.toFixed(6))).size + ' distinct');
const loose = withPlanet(body({ day: 24, angle: 0, period: 3 }), { locked: 0 });
const looseDrift = Math.abs(P.substellarLongitude(loose, P.bodyRotation(loose, 30, 0).angle, 0.5) - P.substellarLongitude(loose, P.bodyRotation(loose, 0, 0).angle, 0));
check('An unlocked world does not keep a fixed face (control)', looseDrift > 0.01, '> 0.01 rad', looseDrift.toFixed(4) + ' rad');

/* 4. presentation time is its own clock */
const unloaded = body({ day: 4, period: 2 });
check('A body with no loaded planet keeps the old constant, TAU/60', Math.abs(P.bodyRotation(unloaded, 1, 0).rate - TAU / 60) < 1e-12, (TAU / 60).toFixed(6), P.bodyRotation(unloaded, 1, 0).rate.toFixed(6));
P.reset();
const steps0 = Clock.steps, t0 = Clock.last;
P.advance(0.016); P.advance(0.016);
check('Advancing presentation time never advances the simulation clock', Clock.steps === steps0 && Clock.last === t0, 'Clock untouched', `steps ${Clock.steps - steps0}, last ${Clock.last === t0 ? 'untouched' : 'changed'}`);
check('Presentation time is counted, not read from anything else', Math.abs(P.seconds() - 0.032) < 1e-12, '0.032 s', P.seconds().toFixed(6) + ' s');
check('A long gap is clamped, so a backgrounded tab does not spin the world', (P.reset(), P.advance(10), P.seconds()) === P.DT_CAP, P.DT_CAP + ' s', P.seconds() + ' s');
check('Negative or non-finite intervals are ignored', (P.reset(), P.advance(-3), P.advance(NaN), P.advance(undefined), P.seconds()) === 0, '0 s', P.seconds() + ' s');

/* determinism, and independence from the recorded time */
P.reset();
for (let i = 0; i < 40; i++) P.advance(1 / 60);
const a1 = P.bodyRotation(withPlanet(body(), {}), P.seconds(), 0).angle;
P.reset();
for (let i = 0; i < 40; i++) P.advance(1 / 60);
const a2 = P.bodyRotation(withPlanet(body(), {}), P.seconds(), 0).angle;
check('The same presentation intervals give the same angle', a1 === a2, 'identical', a1.toFixed(9));
const u = withPlanet(body({ day: 30 }), { day: 30 });
const sameTime = P.bodyRotation(u, 5, 0).angle === P.bodyRotation(u, 5, P.orbitAngle(u, 99)).angle;
check('An unlocked world\'s angle ignores recorded system time', sameTime, 'identical at any system t', sameTime ? 'identical' : 'differs');

/* 5. orbital presentation time */
const sysT = 4.2, disp = P.systemDisplayT(sysT);
check('Displayed orbital time starts at the recorded time plus zero advance', (P.reset(), P.systemDisplayT(sysT)) === sysT, sysT, P.systemDisplayT(sysT).toFixed(6));
P.reset(); for (let i = 0; i < 240; i++) P.advance(0.25); // 60 s of presentation, in 0.25 s frames
const moved = P.orbitAngle(loose, P.systemDisplayT(sysT)) - P.orbitAngle(loose, sysT);
check('One minute of presentation advances the displayed orbit by one year', Math.abs(moved - TAU / loose.period) < 1e-9, (TAU / loose.period).toFixed(6) + ' rad', moved.toFixed(6) + ' rad');
check('The recorded system time is not changed by the display', P.systemDisplayT(sysT) !== sysT && sysT === 4.2, 'display moves, record does not', sysT);
let V = null; try { V = require(path.join(T.GAME, 'vis3d-core.js')); } catch (e) { V = null; }
check('The orbit formula matches the renderer\'s own', !V || Math.abs(P.orbitAngle(loose, 7.25) - V.orbitAngle(loose, 7.25)) < 1e-12,
  'same angle', V ? Math.abs(P.orbitAngle(loose, 7.25) - V.orbitAngle(loose, 7.25)).toExponential(2) : 'vis3d-core not loadable');

/* 6. the budget: one configuration, the accepted ceilings */
const hi = P.POOL.ceilings.high, lo = P.POOL.ceilings.low;
check('The high budget ceiling is 135,000 triangles and 48 calls', hi.tris === 135000 && hi.calls === 48, '135000/48', `${hi.tris}/${hi.calls}`);
check('The low budget ceiling is 88,000 triangles and 40 calls', lo.tris === 88000 && lo.calls === 40, '88000/40', `${lo.tris}/${lo.calls}`);
check('The pool is one frozen configuration object, not scattered constants', Object.isFrozen(P.POOL) && Object.isFrozen(P.POOL.ceilings.high) && P.POOL === P.POOL, 'frozen and identical', Object.isFrozen(P.POOL) ? 'frozen' : 'mutable');
check('A transition gets no ceiling exemption', P.POOL.rules.transitionsExempt === false, 'false', String(P.POOL.rules.transitionsExempt));
check('The ceiling is inclusive, and one over it is not', P.within('high', 135000, 48) && !P.within('high', 135001, 48) && !P.within('high', 135000, 49), 'inclusive', `${P.within('high', 135000, 48)}/${P.within('high', 135001, 48)}`);
check('A reservation is a floor, not an expenditure', P.POOL.floors.terrain > 0 && Object.isFrozen(P.POOL.floors), 'floors are reservations', 'terrain ' + P.POOL.floors.terrain);

/* 7. atmosphere is derived from recorded properties */
const cold = P.atmosphere({ pressure: 0.2 }, { meanT: -35, ocean: 0.1, ice: 0.7 });
const warm = P.atmosphere({ pressure: 4 }, { meanT: 30, ocean: 0.9, ice: 0 });
const bounded = c => c.every(v => Number.isInteger(v) && v >= 0 && v <= 255);
check('An atmosphere\'s look comes from recorded pressure, warmth, sea and ice', bounded(cold.rim) && bounded(warm.rim) && cold.rim.join() !== warm.rim.join(), 'bounded and different', cold.rim.join('/') + ' vs ' + warm.rim.join('/'));
check('A thicker, warmer world gets a denser rim than a thin cold one', warm.glow > cold.glow, 'warmer glow', cold.glow.toFixed(2) + ' → ' + warm.glow.toFixed(2));
check('The same properties give the same atmosphere', P.atmosphere({ pressure: 1 }, { meanT: 10, ocean: 0.6, ice: 0.1 }).rim.join() === P.atmosphere({ pressure: 1 }, { meanT: 10, ocean: 0.6, ice: 0.1 }).rim.join(), 'deterministic', 'identical');

/* 8. the interface activity follows the view */
check('System, planet and surface are different activities', P.activityFor('system') === 'system' && P.activityFor('globe') === 'planet' && P.activityFor('close') === 'surface', 'system/planet/surface',
  [P.activityFor('system'), P.activityFor('globe'), P.activityFor('close')].join('/'));

/* 9. source assertion: the presentation path cannot drive the simulation */
/* Source assertions ignore comments: a module is allowed to *say* it never calls rand(). */
const codeOf = f => fs.readFileSync(path.join(T.GAME, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/[^\n]*/g, '$1');
const src = codeOf('presentation.js');
const forbidden = ['planet.step', 'Clock.frame', 'stepAll', 'rand(', 'Math.random'];
const hits = forbidden.filter(f => src.includes(f));
check('The presentation module never steps, clocks or draws the simulation', hits.length === 0, 'no stepping entry point', hits.length ? hits.join(', ') : 'none');

/* 9b. V-01: the transform the renderer applies, and the star it is lit by */
const axis = P.surfaceDirection(1.1, 0.4, { x: 0, y: 1, z: 0 });
check('The model transform matches Three.js\'s ZYX Euler result', Math.abs(axis.x - 0.389418) < 2e-4 && Math.abs(axis.y - 0.921061) < 2e-4 && Math.abs(axis.z) < 1e-9,
  'axis (0.389418, 0.921061, 0)', `(${axis.x.toFixed(6)}, ${axis.y.toFixed(6)}, ${axis.z.toFixed(6)})`);
const wrapA = a => ((a + Math.PI) % TAU + TAU) % TAU - Math.PI;
const unit = v => { const l = Math.hypot(v.x, v.y, v.z) || 1; return { x: v.x / l, y: v.y / l, z: v.z / l }; };
P.reset();
const tiltLocked = withPlanet(body({ angle: 0.2, period: 3, tilt: 55 }), { locked: 1, tilt: 55 });
const tiltFree = withPlanet(body({ angle: 0.2, period: 3, tilt: 55 }), { locked: 0, tilt: 55 });
const place = (b, secs, t) => ({ angle: P.bodyRotation(b, secs, P.orbitAngle(b, P.systemDisplayT(t))).angle, tilt: P.tiltOf(b), locked: !!P.lockedOf(b) });
const subStellar = (b, secs, t) => { const s = place(b, secs, t); return P.localFromWorld(unit(P.sunForBody(b, t)), s.angle, s.tilt, s.locked); };
const lonOf = v => wrapA(Math.atan2(v.x, v.z)), latOf = v => Math.asin(Math.max(-1, Math.min(1, v.y)));
let worstLon = 0, worstRound = 0, worstLat = 0, refLon = null;
for (let n = 0; n <= 12; n++) {
  const t = n * 0.37, sun = unit(P.sunForBody(tiltLocked, t)), s = place(tiltLocked, 7.5, t);
  /* Which point of this world faces the star, read back through the transform the renderer uses? */
  const local = subStellar(tiltLocked, 7.5, t);
  if (refLon === null) refLon = lonOf(local);
  worstLon = Math.max(worstLon, Math.abs(wrapA(lonOf(local) - refLon)));
  worstLat = Math.max(worstLat, Math.abs(latOf(local)));
  const back = unit(P.surfaceDirection(s.angle, s.tilt, local, s.locked));
  worstRound = Math.max(worstRound, Math.abs(back.x - sun.x) + Math.abs(back.y - sun.y) + Math.abs(back.z - sun.z));
}
check('A tilted, locked world turns the same model meridian toward the display\'s star at every phase', worstLon < 1e-9, '< 1e-9 rad', worstLon.toExponential(2));
check('Its sub-stellar point stays within its own obliquity of the equator', worstLat <= Math.abs(P.tiltOf(tiltLocked)) + 1e-9, '|lat| <= 0.9599 rad', worstLat.toFixed(4) + ' rad');
check('The transform round-trips that direction (so the test sees the renderer\'s own frame)', worstRound < 1e-9, '< 1e-9', worstRound.toExponential(2));
const freeDrift = Math.abs(wrapA(lonOf(subStellar(tiltFree, 40, 1)) - lonOf(subStellar(tiltFree, 0, 1))));
check('A free, tilted world does not keep one face to the star (control)', freeDrift > 0.01, '> 0.01 rad', freeDrift.toFixed(3) + ' rad');
let freeAxisDrift = 0;
for (let n = 0; n <= 6; n++) {
  const s = place(tiltFree, 7.5, n * 0.37), pole = P.surfaceDirection(s.angle, s.tilt, { x: 0, y: 1, z: 0 }, s.locked);
  freeAxisDrift = Math.max(freeAxisDrift, Math.abs(pole.x - Math.sin(s.tilt)) + Math.abs(pole.y - Math.cos(s.tilt)) + Math.abs(pole.z));
}
check('A free world keeps its lean fixed in space while it turns', freeAxisDrift < 1e-9, 'the pole never moves', freeAxisDrift.toExponential(2));
check('The star direction is taken from the displayed orbit, not the recorded one',
  (() => { P.reset(); const a0 = P.sunForBody(loose, 2.5); for (let i = 0; i < 240; i++) P.advance(0.25); const a1 = P.sunForBody(loose, 2.5); return Math.abs(a1.x - a0.x) + Math.abs(a1.z - a0.z) > 0.01; })(),
  'the light follows the display clock', 'it does');

/* 9c. V-02: a texture belongs to a planet */
const worldA = { p: { seed: 11 }, W: 128, H: 64, year: 7 }, worldB = { p: { seed: 12 }, W: 128, H: 64, year: 7 };
check('Two worlds of the same age do not share a texture key', P.textureKey(worldA, 'high', 0) !== P.textureKey(worldB, 'high', 0), 'different', P.textureKey(worldA, 'high', 0) + ' / ' + P.textureKey(worldB, 'high', 0));
check('The same world at the same tier keeps one key', P.textureKey(worldA, 'high', 0) === P.textureKey(Object.assign({}, worldA, { p: { seed: 11 } }), 'high', 0), 'identical', P.textureKey(worldA, 'high', 0));
check('A new terrain year, grid or tier is a new texture', P.textureKey(worldA, 'high', 0) !== P.textureKey(Object.assign({}, worldA, { year: 8 }), 'high', 0) &&
  P.textureKey(worldA, 'high', 0) !== P.textureKey(worldA, 'low', 0) && P.textureKey(worldA, 'high', 0) !== P.textureKey(Object.assign({}, worldA, { W: 256 }), 'high', 0),
  'year, tier and grid all count', 'all differ');

/* 9d. V-04: what an alpha map actually samples */
const px = P.coveragePixel(0.5);
check('Cloud coverage rides in the channel a three.js alpha map reads', px[1] === Math.round(255 * Math.pow(0.5, 0.8)) && px[3] === 255 && px[0] === px[1] && px[2] === px[1],
  'green = coverage, alpha = 255', JSON.stringify(px));
check('Clear sky is fully transparent and full cover is opaque', P.coveragePixel(0)[1] === 0 && P.coveragePixel(1)[1] === 255, '0 and 255', P.coveragePixel(0)[1] + ' / ' + P.coveragePixel(1)[1]);

/* 9e. V-06: the checker cannot be satisfied by a missing number */
check('A missing or non-finite measurement is not compliance',
  !P.within('high', NaN, 10) && !P.within('high', 10, undefined) && !P.within('high', null, null) && !P.within('high', Infinity, 1),
  'false for each', [P.within('high', NaN, 10), P.within('high', 10, undefined), P.within('high', null, null), P.within('high', Infinity, 1)].join('/'));

/* 10. the same assertion for the layers that draw: presenting cannot step the world, and the sky is not random */
const layerHits = ['vis3d.js', 'vis3d-loader.js'].map(f => ({ f, hits: forbidden.concat(['Math.random']).filter(t => codeOf(f).includes(t)) })).filter(x => x.hits.length);
check('The 3D layer never steps the simulation and draws no random sky', layerHits.length === 0, 'no stepping entry point and no Math.random', layerHits.length ? layerHits.map(x => x.f + ': ' + x.hits.join()).join('; ') : 'none');
check('The loader lights the scene from the displayed orbit, not the recorded one', codeOf('vis3d-loader.js').includes('systemDisplayT'),
  'systemDisplayT in the loader', codeOf('vis3d-loader.js').includes('systemDisplayT') ? 'present' : 'absent');
check('The group is traversed before its children are removed', (() => {
  const src2 = codeOf('vis3d.js');
  const trav = src2.indexOf('g.traverse('), rem = src2.indexOf('g.children.slice()', trav > 0 ? trav : 0);
  return trav > 0 && rem > trav;
})(), 'traverse before remove', 'ordered');

num('period24', +period24.toFixed(3));
num('ratio12to40', +ratio.toFixed(4));
num('lockedSubstellarError', worst);
done();
