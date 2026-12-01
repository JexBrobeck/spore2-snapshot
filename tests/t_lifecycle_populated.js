// VISUAL-003 rev 4 (M2 acceptance, A3): fifty descents into populated ground, and what the renderer holds afterwards.
//
// R3 measured fifty transitions, but they were mostly empty surface scenes: the interesting case — a tile with plants,
// fungi and animals on it — was captured once. This test descends repeatedly into three *populated* tiles of a committed
// world, across all three quality tiers, and records what each descent built.
//
// What this can and cannot say:
//   · It measures WHAT THE SURFACE MODULE CREATES: geometry count, triangles, draw calls, plants, fungi, animals. Those are
//     real numbers from the same code the GPU draws through (no WebGL context is needed to build the scene).
//   · It does NOT prove that no GPU resource leaks. Textures and buffers live in the driver, and a Node process cannot see
//     them; the browser evidence beside this test records renderer.info().textures for the same descents. Neither number
//     is a heap profile, and neither is claimed to be one.
//   · The animals are rendering fixtures placed on the focus tile, not simulated agents: the question here is geometry
//     lifecycle, and the save's lineages are the authoritative source of what lives where.
const path = require('path'), { pathToFileURL } = require('url');
const T = require('./lib.js'), { check, num, done } = T;
const S = require(path.join(T.GAME, 'vis3d-surface-core.js'));
/* The page's global shape, as vis3d-surface.js expects it. CloseUp travels too: saves.js resolves saved class instances
 * through `window` when one exists, and a window without it refuses a world that stores a Roamer. */
global.window = { Vis3DSurface: S, CloseUp: require(path.join(T.GAME, 'closeup.js')) };

const FIXTURE = 'settled.s2w.txt';
const CELLS_WANTED = 3, CYCLES = 50, TIERS = ['high', 'mid', 'low'];

/* Deterministic agents for the focus tile: three individuals of the tile's own recorded animal lineages, placed inside
 * the visible crop. They are render fixtures (there is no simulation running here) and are labelled as such. */
function fixtureAgents(P, k, W) {
  const sp = (P.animals || []).filter(a => a.cover && a.cover[k] > 0.02);
  if (!sp.length) return [];
  const out = [];
  for (let i = 0; i < 3; i++) {
    out.push({ id: 1000 + i, alive: true, x: 300 + (i - 1) * 26, y: 150 + (i % 2) * 18, th: 0.4 + i * 0.7, thrust: 0.7, sick: 0, sp: sp[i % sp.length] });
  }
  return out;
}

(async () => {
  let surface = null;
  try {
    const models = await import(pathToFileURL(path.join(T.GAME, 'vis3d-models.js')).href);
    const scene = await import(pathToFileURL(path.join(T.GAME, 'vis3d-surface.js')).href);

    const { planets, cur } = T.openFixture(FIXTURE);
    const P = cur || planets.find(Boolean);
    const here = (function pickCells() {
      const found = [];
      for (let k = 0; k < P.N; k++) {
        if (!(P.elev[k] > 20)) continue;                                  // land, above the shoreline
        const plants = (P.species || []).filter(s => s.cover && s.cover[k] > 0.02).length;
        const fungi = (P.fungi || []).filter(s => s.cover && s.cover[k] > 0.02).length;
        const animals = (P.animals || []).filter(s => s.cover && s.cover[k] > 0.02).length;
        if (plants + fungi + animals < 2) continue;
        found.push({ k, plants, fungi, animals, score: plants * 3 + fungi * 2 + animals });
      }
      return found.sort((a, b) => b.score - a.score).slice(0, CELLS_WANTED);
    })();
    check('The committed world has three populated land tiles to descend into', here.length === CELLS_WANTED,
      CELLS_WANTED + ' tiles', here.map(c => `(${c.k % P.W},${(c.k / P.W) | 0}) ${c.plants}p/${c.fungi}f/${c.animals}a`).join(' '));
    if (here.length < CELLS_WANTED) { done(); return; }

    const snapFor = (cell, tier) => ({
      planet: P, biomes: null, patch: { k: cell.k, agents: fixtureAgents(P, cell.k, P.W) },
      focus: cell.k, tier, sun: { x: 0.5, y: 0.8, z: 0.3 }, view: 'close'
    });

    const rows = [];
    const heapAt = [];
    const heap = () => { const m = process.memoryUsage(); return { rss: m.rss, heap: m.heapUsed }; };
    heapAt.push(heap());
    for (let n = 0; n < CYCLES; n++) {
      /* Tile and tier vary independently: with both stepping by 1 each tile would only ever meet one tier. */
      const cell = here[n % here.length], tier = TIERS[Math.floor(n / here.length) % TIERS.length];
      const snap = snapFor(cell, tier);
      surface = scene.createSurface({ tier });          // one descent, exactly as vis3d.setMode creates one
      surface.resize(900, 520);
      surface.enter(snap);
      for (let f = 0; f < 3; f++) surface.frame(snap, 0.016);
      const info = surface.surfaceInfo(), dbg = surface.debug();
      rows.push({ n, k: cell.k, tier, calls: info.calls, tris: info.triangles, geoms: info.geometries,
        plants: info.plants, fungi: info.fungi, animals: info.animals, hidden: dbg.hidden, agents: dbg.agents,
        built: !!(dbg.win && dbg.win.n > 0) });
      surface.dispose(); surface = null;                // and one ascent
      if (n % 10 === 9) heapAt.push(heap());
    }

    check('Every one of the fifty descents built a surface (terrain window, not an empty scene)',
      rows.every(r => r.built && r.tris > 0), '50 built surfaces', rows.filter(r => r.built && r.tris > 0).length + '/50');
    check('Every populated descent placed the recorded life, not a bare tile',
      rows.every(r => r.plants > 0 || r.fungi > 0), 'plants or fungi on every descent',
      rows.filter(r => r.plants > 0 || r.fungi > 0).length + '/50');
    check('The animal fixture drew its agents on the tile it was placed on',
      rows.every(r => r.animals === 3 && r.hidden === 0), '3 drawn, 0 hidden', rows.map(r => r.animals).join(','));

    /* Determinism: the same cell and tier must build the same scene every time it is visited. */
    const byKey = new Map();
    for (const r of rows) { const key = r.k + ':' + r.tier; if (!byKey.has(key)) byKey.set(key, []); byKey.get(key).push(r); }
    const unstable = [...byKey.entries()].filter(([, list]) => new Set(list.map(r => [r.tris, r.calls, r.geoms, r.plants, r.fungi].join('/'))).size > 1);
    check('Repeated descents into the same tile at the same tier build exactly the same scene', unstable.length === 0,
      'one scene per tile and tier', unstable.length ? unstable.map(([k]) => k).join(' ') : 'all identical');

    /* No monotonic growth in what the module holds: geometry count is a function of the tile, not of how often it was
       visited. A cache that never released its per-descent geometry would climb across these fifty rows. */
    const geoms = rows.map(r => r.geoms);
    check('The geometry count never grows across the fifty descents', Math.max(...geoms) <= Math.max(...geoms.slice(0, 3)),
      'no growth after the first visits', geoms.join(','));
    check('No descent left more geometries behind than it built', rows.every(r => r.geoms <= r.plants + r.fungi + 20),
      'a geometry per lineage plus terrain and animal parts', Math.max(...geoms) + ' geometries');

    /* Tier discipline: the same tile costs less on a smaller tier, and the ceiling is respected at every tier. */
    const tri = (k, tier) => rows.filter(r => r.k === k && r.tier === tier).map(r => r.tris);
    const low = tri(here[0].k, 'low'), high = tri(here[0].k, 'high');
    check('A low-tier descent of the same tile draws fewer triangles than a high-tier one', low.length && high.length && low[0] < high[0],
      'low < high', (low[0] || 0) + ' < ' + (high[0] || 0));
    const over = rows.filter(r => !require(path.join(T.GAME, 'presentation.js')).within(r.tier, r.tris, r.calls));
    check('Every descent stayed inside the configured triangle and call ceilings', over.length === 0,
      '0 over budget', over.length + ' over (' + rows.map(r => r.tris).sort((a, b) => b - a)[0] + ' max triangles)');

    /* Heap: reported, not asserted. Node's heap is not the GPU's memory, and without a forced GC the number drifting up
       is not evidence of a leak. It is recorded so the next run can compare like with like. */
    const first = heapAt[0], last = heapAt[heapAt.length - 1];
    num('heapStartMB', +(first.heap / 1048576).toFixed(1));
    num('heapEndMB', +(last.heap / 1048576).toFixed(1));
    num('rssStartMB', +(first.rss / 1048576).toFixed(1));
    num('rssEndMB', +(last.rss / 1048576).toFixed(1));
    check('Heap and RSS were sampled across the run (for comparison, not as a leak verdict)', heapAt.length >= 5,
      'at least 5 samples', heapAt.length + ' samples, heap ' + (first.heap / 1048576).toFixed(1) + '→' + (last.heap / 1048576).toFixed(1) + ' MB');

    num('descents', rows.length);
    num('tiles', here.length);
    num('triMax', Math.max(...rows.map(r => r.tris)));
    num('callsMax', Math.max(...rows.map(r => r.calls)));
    num('geomsMax', Math.max(...geoms));
  } catch (err) {
    check('The populated descent lifecycle runs without throwing', false, 'no exception', (err && err.stack || err).toString().split('\n')[0]);
  } finally {
    if (surface) surface.dispose();
    done();
  }
})();
