// VISUAL-002 M1 / PERF-003-A: the terrain identity a recorded frame carries, and when it may be reused.
//  1. An unchanged planet rebuilds neither the terrain window nor its signature for each frame.
//  2. The frame's identity is the mounted window's own signature, not a name for an older one.
//  3. A real terrain change, an ecology-only change, a remount and a window replaced without a recorded frame each
//     leave the diagnostic able to tell which window a frame belongs to.
// The surface needs `window.Vis3DSurface` exactly as the page provides it. Three.js scene geometry needs no WebGL
// context, so this runs in Node, like tests/t_vis3d_surface_render.js.
const path = require('path'), { pathToFileURL } = require('url');
const T = require('./lib.js'), { check, done } = T;
const S = require(path.join(T.GAME, 'vis3d-surface-core.js'));
global.window = { Vis3DSurface: S };

const W = 144, H = 72, N = W * H, K = 50 * W + 70, TIER = 'high';
const GRID = S.tierProfile(TIER).grid;
const covers = v => new Float32Array(N).fill(v);
/** The window's signature, computed independently of the surface under test. */
const keyOf = P => S.reliefKey(S.terrainWindow(P, K, GRID));

function world() {
  const plant = {
    id: 1, name: 'plant1', L: { roots: 1, stem: 3, branches: 2, leaves: 2, repro: 1 },
    leafType: 'broad', color: [80, 140, 70], cover: covers(0.1), g: { h: 0.5 }
  };
  const fungus = {
    id: 2, name: 'fungus2', fungus: true, L: { roots: 1, stalk: 1, cap: 3, digest: 0 },
    mode: 'rot', color: [150, 110, 100], cover: covers(0.4)
  };
  const grazer = {
    id: 3, name: 'grazer', animal: true, diet: 'herb', land: true, color: [160, 130, 100],
    speed: { land: 1, water: 0, air: 0 }, L: { limbs: 2, ends: 1, tail: 1, reach: 1, eyes: 1, skin: 1, size: 1 },
    cover: covers(0.5)
  };
  return {
    W, H, N, p: { seed: 7 },
    elev: new Float32Array(N).fill(1000),
    biome: new Uint8Array(N).fill(8),
    flow: new Float32Array(N), ice: new Float32Array(N), cloud: new Float32Array(N),
    plantTot: new Float32Array(N).fill(0.5), Tmean: new Float32Array(N).fill(12), rain: new Float32Array(N).fill(800),
    species: [plant], fungi: [fungus], animals: [grazer], settlements: []
  };
}

(async () => {
  let surface = null, remounted = null;
  try {
    const scene = await import(pathToFileURL(path.join(T.GAME, 'vis3d-surface.js')).href);
    const { createFrameRecorder } = await import(pathToFileURL(path.join(T.GAME, 'vis3d-frame-record.js')).href);

    /* Count the signature builds the module actually performs. The surface holds the same object this test patched. */
    const realKey = S.reliefKey;
    let calls = 0;
    S.reliefKey = function (win) { calls += 1; return realKey(win); };

    const P = world();
    const agent = { id: 1, alive: true, x: 300, y: 150, th: 0.4, thrust: 1, sick: 0, sp: P.animals[0] };
    const patch = { k: K, agents: [agent] };
    const snap = { planet: P, biomes: null, patch, focus: K, tier: TIER, sun: { x: 0.5, y: 0.8, z: 0.3 }, view: 'close' };

    const mounted0 = keyOf(P);
    surface = scene.createSurface({ tier: TIER });
    surface.enter(snap);
    surface.frame(snap, 0.016);

    /* 1 — the steady state */
    calls = 0; surface.frame(snap, 0.016);
    check('An unchanged planet does not rebuild the terrain identity for each frame', calls === 0, '0 builds per frame', calls);

    calls = 0; const d0 = surface.debug();
    check('The diagnostic rebuilds its own terrain signature instead of trusting the recorded one', calls === 1, '1 build', calls);
    check('The recorded frame carries the mounted window\'s own signature',
      d0.frame.winKey === mounted0 && d0.frame.winStale === false, 'that signature, not stale',
      (d0.frame.winKey === mounted0 ? 'same' : 'different') + ' / stale ' + d0.frame.winStale);
    check('The diagnostic still reports every authoritative sample of the mounted window',
      !!d0.frame.win && d0.frame.win.heights.length === (GRID + 1) * (GRID + 1) && d0.win.n === GRID + 1,
      (GRID + 1) + 'x' + (GRID + 1) + ' samples', d0.frame.win ? d0.frame.win.heights.length : 'withheld');

    /* 2 — a real terrain change */
    P.elev[K - 1] += 3000;
    surface.frame(snap, 0.016);
    const mounted1 = keyOf(P), d1 = surface.debug();
    check('A real terrain change replaces the window and its recorded identity',
      d1.frame.winKey === mounted1 && d1.frame.winKey !== mounted0, 'a new signature',
      (d1.frame.winKey === mounted0 ? 'unchanged' : 'changed'));
    check('A refreshed window is not reported as stale', d1.frame.winStale === false && !!d1.frame.win,
      'fresh, heights present', d1.frame.winStale + ' / ' + (d1.frame.win ? 'present' : 'withheld'));

    /* 3 — an ecology-only change: the scene refreshes, the terrain identity must not move */
    const plants0 = surface.surfaceInfo().plants;
    P.species[0].cover[K] = 0.9;
    surface.frame(snap, 0.016);
    const d2 = surface.debug(), plants1 = surface.surfaceInfo().plants;
    check('An ecology change alone leaves the terrain identity unchanged', d2.frame.winKey === mounted1,
      'the same signature', (d2.frame.winKey === mounted1 ? 'same' : 'changed'));
    check('An ecology change still refreshes the scene rather than only the key', plants1 > plants0,
      'more plants from denser cover', plants0 + ' -> ' + plants1);

    /* 4 — a window replaced with no frame recorded must read stale, never be reported for the wrong window */
    P.elev[K - 1] += 2500;
    surface.frame(Object.assign({}, snap, { patch: null }), 0.016);
    const d3 = surface.debug();
    check('A window replaced without a recorded frame is reported stale, with the heights withheld',
      d3.frame.winStale === true && d3.frame.win === null, 'stale and withheld',
      'stale ' + d3.frame.winStale + ' / ' + (d3.frame.win ? 'reported' : 'withheld'));

    const mounted2 = keyOf(P);
    surface.frame(snap, 0.016);
    const d4 = surface.debug();
    check('The next recorded frame names the current window again',
      d4.frame.winKey === mounted2 && d4.frame.winStale === false && !!d4.frame.win,
      'current signature, fresh', (d4.frame.winKey === mounted2 ? 'same' : 'different') + ' / stale ' + d4.frame.winStale);

    /* 5 — remounting takes the identity from the planet, never from the surface that is gone */
    surface.dispose(); surface = null;
    const ref = S.terrainWindow(P, K, GRID);
    remounted = scene.createSurface({ tier: TIER });
    remounted.enter(snap);
    remounted.frame(snap, 0.016);
    const d5 = remounted.debug();
    check('Remounting establishes the identity afresh from the planet',
      d5.frame.winKey === mounted2 && d5.frame.winKey !== mounted0 && d5.frame.winStale === false,
      'the current signature, fresh', (d5.frame.winKey === mounted2 ? 'current' : 'stale value') + ' / stale ' + d5.frame.winStale);
    check('Remounting keeps every authoritative sample of the window it mounted',
      !!d5.win && Math.abs(d5.win.min - ref.min) < 1e-6 && Math.abs(d5.win.max - ref.max) < 1e-6 &&
      Math.abs(d5.win.centre - ref.centre) < 1e-6 && d5.frame.win.heights.length === ref.heights.length,
      'the recomputed window\'s min, max, centre and length', d5.win ? 'matched' : 'withheld');
    check('The same planet mounts under the same identity twice', keyOf(P) === mounted2, 'deterministic', 'matched');

    /* 6 — the freshness comparison itself, on the recorder alone: no Three.js, no surface */
    const rec = createFrameRecorder();
    const win = S.terrainWindow(P, K, GRID);
    rec.begin({ time: 0, win, winKey: realKey(win), focus: K, tierCap: 160, agents: [] });
    const same = rec.snapshot(realKey(win)), other = rec.snapshot('a-different-signature');
    check('The recorder withholds heights when the window\'s own signature differs from the frame\'s',
      same.winStale === false && !!same.win && other.winStale === true && other.win === null,
      'same: fresh; different: stale and withheld',
      'same stale ' + same.winStale + ', different stale ' + other.winStale);
  } catch (err) {
    check('The terrain identity path runs without throwing', false, 'no exception',
      (err && err.stack || err).toString().split('\n')[0]);
  } finally {
    if (surface) surface.dispose();
    if (remounted) remounted.dispose();
    done();
  }
})();
