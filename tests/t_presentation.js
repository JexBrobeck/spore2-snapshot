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

/* 10. the same assertion for the layers that draw: presenting cannot step the world, and the sky is not random */
const layerHits = ['vis3d.js', 'vis3d-loader.js'].map(f => ({ f, hits: forbidden.concat(['Math.random']).filter(t => codeOf(f).includes(t)) })).filter(x => x.hits.length);
check('The 3D layer never steps the simulation and draws no random sky', layerHits.length === 0, 'no stepping entry point and no Math.random', layerHits.length ? layerHits.map(x => x.f + ': ' + x.hits.join()).join('; ') : 'none');

num('period24', +period24.toFixed(3));
num('ratio12to40', +ratio.toFixed(4));
num('lockedSubstellarError', worst);
done();
