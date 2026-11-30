// VISUAL-002 M1: exercise the animal rendering path, not only the pure descriptor.
// The surface module needs `window.Vis3DSurface` exactly as the page provides it. Three.js scene geometry does not
// need a WebGL context, so this runs in Node and catches argument/accumulation errors the pure tests cannot see.
const path = require('path'), { pathToFileURL } = require('url');
const T = require('./lib.js'), { check, done } = T;
const S = require(path.join(T.GAME, 'vis3d-surface-core.js'));
global.window = { Vis3DSurface: S };

const W = 144, H = 72, N = W * H, K = 50 * W + 70;

(async () => {
  let surface = null;
  try {
    const models = await import(pathToFileURL(path.join(T.GAME, 'vis3d-models.js')).href);
    const scene = await import(pathToFileURL(path.join(T.GAME, 'vis3d-surface.js')).href);

    const elev = new Float32Array(N).fill(1000), biome = new Uint8Array(N).fill(8);
    const cover = new Float32Array(N); cover[K] = 0.5;
    const sp = {
      id: 7, name: 'render-grazer', animal: true, diet: 'herb', land: true, color: [160, 130, 100], speed: { land: 1, water: 0, air: 0 },
      L: { limbs: 2, ends: 1, tail: 1, reach: 1, eyes: 1, skin: 1, size: 1 }, cover
    };
    const P = {
      W, H, N, p: { seed: 11 }, elev, biome,
      flow: new Float32Array(N), ice: new Float32Array(N), cloud: new Float32Array(N),
      plantTot: new Float32Array(N).fill(0.5), Tmean: new Float32Array(N).fill(12), rain: new Float32Array(N).fill(800),
      species: [], fungi: [], animals: [sp]
    };
    const agent = { id: 1, alive: true, x: 300, y: 150, th: 0.4, thrust: 1, sick: 0, sp };
    const patch = { k: K, agents: [agent] };
    const snap = { planet: P, biomes: null, patch, focus: K, tier: 'high', sun: { x: 0.5, y: 0.8, z: 0.3 }, view: 'close' };

    check('Animal batching has thirteen shared part geometries', Object.keys(models.animalGeometries('high')).length === 13, '13 geometries', Object.keys(models.animalGeometries('high')).length);

    surface = scene.createSurface({ tier: 'high' });
    surface.resize(640, 360);
    surface.enter(snap);

    const seen = [];
    for (let i = 0; i < 3; i++) { surface.frame(snap, 0.016); seen.push(surface.surfaceInfo().animals); }
    const info = surface.surfaceInfo(), dbg = surface.debug();
    check('The animal render path builds part matrices without throwing', true, 'no exception', 'rendered ' + info.animals);
    check('The rendered animal count resets each frame instead of accumulating', seen.join(',') === '1,1,1', '1,1,1', seen.join(','));
    check('Debug reports one visible agent and no hidden agent', dbg.animals === 1 && dbg.hidden === 0 && dbg.agents === 1, '1 / 0 / 1', [dbg.animals, dbg.hidden, dbg.agents].join(' / '));
    check('Draw calls stay inside thirteen animal categories plus terrain and water', info.calls > 0 && info.calls <= 15, '<= 15 total calls', info.calls);
    check('The animal path draws triangles and creates the shared geometries', info.triangles > 0 && info.geometries >= 13, '> 0 and >= 13', info.triangles + ' tris, ' + info.geometries + ' geoms');
    check('No plants or fungi are invented for an animal-only tile', info.plants === 0 && info.fungi === 0, '0 / 0', info.plants + ' / ' + info.fungi);

    const w0 = surface.debug().win;
    P.elev[K - 1] += 3000;
    surface.frame(snap, 0.016);
    const w1 = surface.debug().win;
    check('A neighbouring relief change refreshes the rendered terrain window', !!(w0 && w1 && w1.max > w0.max + 1e-4), 'a taller neighbour window', (w0 && w0.max).toFixed(2) + ' → ' + (w1 && w1.max).toFixed(2));

    agent.x = 5; // outside the central 80 % crop
    surface.frame(snap, 0.016);
    const hidden = surface.surfaceInfo(), hdbg = surface.debug();
    check('An agent outside the crop is hidden, not counted as rendered', hidden.animals === 0 && hdbg.hidden === 1, '0 drawn / 1 hidden', hidden.animals + ' / ' + hdbg.hidden);

    agent.x = 300;
    surface.frame(snap, 0.016);
    check('A returning agent is counted once, not cumulatively', surface.surfaceInfo().animals === 1, '1', surface.surfaceInfo().animals);
  } catch (err) {
    check('The animal render path builds part matrices without throwing', false, 'no exception', (err && err.stack || err).toString().split('\n')[0]);
  } finally {
    if (surface) surface.dispose();
    done();
  }
})();
