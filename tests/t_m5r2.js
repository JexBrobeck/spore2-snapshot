/* t_m5r2.js — VISUAL-006 M5 R2: the checks this refinement package has to keep true.
 *
 * Three claims are tested here, and each one is a way the code could quietly go back to what it was:
 *
 *   1. A body in the water is at the waterline, not on the seabed, and the animal pose and the water mesh use one
 *      constant for it. The reported defect was a body drawn below the surface with its legs through it.
 *   2. A field's cache identity names the data it was drawn from, not only the planet's seed, so loading a save or
 *      replacing a world cannot leave the previous geography on screen.
 *   3. The field worker exists, imports the same pure builder, is instantiated as a module worker, and its reply is
 *      installed only under the key it was requested for — the property that makes an asynchronous field safe.
 *
 * Nothing here draws: these are the numbers and the contracts behind the picture.
 */
'use strict';
const fs = require('fs'), path = require('path');

let pass = 0, fail = 0;
function check(name, ok, detail) {
  if (ok) { pass++; console.log('ok   ' + name + (detail ? '  [' + detail + ']' : '')); }
  else { fail++; console.log('FAIL ' + name + (detail ? '  [' + detail + ']' : '')); }
}
function eq(name, got, want) { check(name, got === want, 'got ' + got + ', want ' + want); }
function near(name, got, want, tol) { check(name, Math.abs(got - want) <= (tol || 1e-9), 'got ' + got + ', want ' + want + ' ±' + (tol || 1e-9)); }

const ROOT = path.resolve(__dirname, '..');
const S = require(path.join(ROOT, 'vis3d-surface-core.js'));
const GEO = require(path.join(ROOT, 'vis3d-geo.js'));

/* ---- a small synthetic world: one ocean cell, one land cell ---------------------------------------------- */
function world(oceanFirst) {
  const W = 12, H = 8, n = W * H;
  const P = {
    W, H, year: 40, cur: 0,
    p: { seed: 4242 },
    elev: new Float32Array(n), ice: new Float32Array(n), flow: new Float32Array(n),
    plank: new Float32Array(n), biome: new Uint8Array(n),
    settlements: [], stats: {}
  };
  for (let k = 0; k < n; k++) {
    const i = k % W, j = (k / W) | 0;
    /* A vertical split: the west half is deep water, the east half is land that rises eastward. */
    P.elev[k] = i < W / 2 ? -2200 : 200 + 260 * (i - W / 2);
    P.biome[k] = i < W / 2 ? 1 : 8;
    P.flow[k] = 0;
  }
  if (oceanFirst) { P.elev[3 * W + 3] = -2400; P.biome[3 * W + 3] = 1; }
  return P;
}

function poseAt(P, cell, limbs) {
  const win = S.terrainWindow(P, cell, 9);
  const st = S.agentState();
  const a = { id: 1, alive: true, x: S.PATCH_W / 2, y: S.PATCH_H / 2, th: 0, thrust: 0,
    sp: { L: { limbs }, diet: 'herb' }, sick: 0 };
  return { pose: S.agentPose(st, a, 0.016, win), win };
}

/* ---- 1. the waterline ----------------------------------------------------------------------------------- */
const WATER_Y = S.WATER_Y;
check('the waterline is exported as one number', Number.isFinite(WATER_Y) && WATER_Y > 0, 'WATER_Y=' + WATER_Y);

const sea = poseAt(world(), 3 * 12 + 2, 1);   // a finned body in the west half
check('a body in the water is reported wet', sea.pose.wet === true, 'wet=' + sea.pose.wet);
check('its pose is at the waterline, not the seabed',
  sea.pose.y >= WATER_Y - 0.02, 'y=' + sea.pose.y.toFixed(4) + ', waterline=' + WATER_Y);
check('the seabed under it really is below the waterline',
  sea.win && S.heightAtWorld(sea.win, sea.pose.x, sea.pose.z) < WATER_Y,
  'ground=' + (sea.win ? S.heightAtWorld(sea.win, sea.pose.x, sea.pose.z).toFixed(4) : 'n/a'));

const dry = poseAt(world(), 6 * 12 + 9, 2);   // a legged body on the east half
check('a body on land is not reported wet', dry.pose.wet === false, 'wet=' + dry.pose.wet);
near('a land body keeps the recorded ground height', dry.pose.y, S.heightAtWorld(dry.win, dry.pose.x, dry.pose.z), 1e-9);

const surfaceSrc = fs.readFileSync(path.join(ROOT, 'vis3d-surface.js'), 'utf8');
check('the water mesh is drawn at the same constant the pose uses',
  /water\.position\.y = S\.WATER_Y/.test(surfaceSrc), 'vis3d-surface.js');

/* ---- 2. the cache identity names the data --------------------------------------------------------------- */
const A = world(), B = world();
eq('two copies of the same arrays fingerprint the same', GEO.fingerprint(A), GEO.fingerprint(B));

const C = world(); C.elev[7] = 1234;
check('a changed elevation fingerprint differs', GEO.fingerprint(C) !== GEO.fingerprint(A), GEO.fingerprint(C));

const D = world(); D.biome[7] = 4;
check('a changed biome fingerprint differs', GEO.fingerprint(D) !== GEO.fingerprint(A), GEO.fingerprint(D));

const E = world(); E.year = 99;
eq('a changed year does not change the fingerprint (a refresh, not a new world)', GEO.fingerprint(E), GEO.fingerprint(A));

const F = world(); F.plank[5] = 0.9;
check('a changed plankton field fingerprint differs', GEO.fingerprint(F) !== GEO.fingerprint(A), GEO.fingerprint(F));

/* ---- 3. the worker contract ----------------------------------------------------------------------------- */
const workerPath = path.join(ROOT, 'vis3d-geo-worker.js');
check('the field worker exists', fs.existsSync(workerPath));
const workerSrc = fs.existsSync(workerPath) ? fs.readFileSync(workerPath, 'utf8') : '';
check('it imports the same pure builder instead of a copy', /from '\.\/vis3d-geo\.js'/.test(workerSrc) && /buildPixels/.test(workerSrc));
check('it transfers the pixel buffer rather than copying it back', /\[built\.pixels\.buffer\]/.test(workerSrc));
check('it answers with the key it was asked for', /key: m\.key/.test(workerSrc));

const visSrc = fs.readFileSync(path.join(ROOT, 'vis3d.js'), 'utf8');
check('the module worker is created as a module', /new Worker\(new URL\('\.\/vis3d-geo-worker\.js', import\.meta\.url\), \{ type: 'module' \}\)/.test(visSrc));
check('a reply is installed only under the requested key', /m\.id !== geoSeq \|\| m\.key !== geoPending/.test(visSrc));
/* M5 R3 renamed this test's key: the immediate branch now keys on the *world* (seed, grid, view target, tier), because
 * keying it on the data fingerprint made every simulated year an undeferrable rebuild. The property is unchanged and is
 * checked in its new form: a different world is still drawn at once, never shown late. */
/* `8503589` rewrote the immediate branch this check used to pin by regex, and the check was left pointing at the code it
 * had replaced, so it failed from that commit on. What the property actually is: the world branch installs this world's
 * own field on *every* path in the same frame — a cache hit, a fast build behind a worker that may refine it, or a full
 * build when no worker can — so another world's geography is never shown while this one loads. */
{
  const wb = (visSrc.match(/if \(job === 'world'\) \{[\s\S]*?\n      \} else if \(job === 'refresh'\)/) || [''])[0];
  check('a different world is still drawn synchronously (never shown late)',
    !!wb && (wb.match(/refreshTextures\(/g) || []).length >= 3 && !/onGeoResult|await/.test(wb));
}
check('the worker is terminated with the module', /geoWorker\.terminate\(\)/.test(visSrc));
check('the build mode is reported as evidence', /mode, ms, pixels: field\.summary\.width, builds: geoBuilt\.builds \+ 1/.test(visSrc));

/* ---- 4. the entry wash is presentation, and it is bounded ----------------------------------------------- */
check('the descent wash is tied to the existing entry animation', /washNow = 1 - S\.smooth\(0, 1, Math\.min\(1, entering\)\)/.test(surfaceSrc));
check('the fog is scaled from the biome density, never replaced', /scene\.fog\.density = fogBase \* \(1 \+ 1\.8 \* washNow\)/.test(surfaceSrc));
check('the entry starts on the inherited heading', /y0 = yaw;/.test(surfaceSrc));

/* ---- 5. no regression in the shapes the models produce --------------------------------------------------- */
const herb = S.animalDescriptor({ animal: true, id: 11, diet: 'herb', color: [140, 120, 90], L: { limbs: 2, ends: 2, tail: 1, reach: 0, eyes: 2, skin: 2, size: 2, brain: 2 } });
const carn = S.animalDescriptor({ animal: true, id: 12, diet: 'carn', color: [120, 90, 80], L: { limbs: 2, ends: 1, tail: 2, reach: 1, eyes: 2, skin: 1, size: 2, brain: 3 } });
check('a grazer and a hunter still differ in silhouette', S.silhouetteDiff(S.silhouette(herb), S.silhouette(carn)) > 0.25,
  'diff=' + S.silhouetteDiff(S.silhouette(herb), S.silhouette(carn)).toFixed(3));
const swimmer = S.animalDescriptor({ animal: true, id: 13, diet: 'carn', color: [90, 110, 130], L: { limbs: 1, ends: 0, tail: 1, reach: 0, eyes: 1, skin: 1, size: 1, brain: 1 } });
check('a finned body differs from both', S.silhouetteDiff(S.silhouette(swimmer), S.silhouette(herb)) > 0.25,
  'diff=' + S.silhouetteDiff(S.silhouette(swimmer), S.silhouette(herb)).toFixed(3));
check('a finned body carries no legs', !swimmer.parts.some(p => p.shape === 'leg'));

console.log('\n' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
