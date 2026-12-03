// VISUAL-004 M3 (Living Worlds): morphology follows the record, behaviour follows the simulation, and a tap names what
// it found — all checked without a browser, against the same modules the renderer uses.
//
// What this test is for:
//   · a lineage's appearance is deterministic and stable, so an individual looks like itself on every visit;
//   · the recorded traits actually change the silhouette, rather than only the colour (a "distinct silhouette" that is
//     the same shape in a different tint would pass a screenshot and fail a player);
//   · behaviour shown on screen is derived from recorded state — movement, sickness, stillness, diet, limbs — and not
//     invented by the animation;
//   · atmospheric depth is a property of the biome;
//   · organism selection works on a populated tile, names the thing, and is reported;
//   · a richer M3 tile still fits the unchanged ceilings.
const path = require('path'), { pathToFileURL } = require('url');
const T = require('./lib.js'), { check, num, done } = T;
const S = require(path.join(T.GAME, 'vis3d-surface-core.js'));
global.window = { Vis3DSurface: S, CloseUp: require(path.join(T.GAME, 'closeup.js')) };

const sp = (over) => Object.assign({ id: 1, name: 'test', color: [120, 150, 90], cover: new Float32Array(4), g: { h: 0.5 } }, over || {});
const animal = (id, L, diet) => sp({ id, animal: true, diet: diet || 'herb', land: true, L: Object.assign({ limbs: 2, ends: 1, tail: 1, reach: 0, eyes: 1, skin: 0, size: 1 }, L || {}) });
const countShape = (d, shape) => (d.parts || []).filter(p => p.shape === shape).length;

(async () => {
  let surface = null;
  try {
    /* ---------------- C1/C3: morphology ---------------- */
    const herb = animal(10, { size: 3, reach: 0 }, 'herb');
    const herbSmall = animal(11, { size: 0, reach: 0 }, 'herb');
    check('A lineage descriptor is deterministic (same record, same plant, twice)', JSON.stringify(S.plantDescriptor(sp({ L: { stem: 3, branches: 3, leaves: 2, repro: 1 } }))) ===
      JSON.stringify(S.plantDescriptor(sp({ L: { stem: 3, branches: 3, leaves: 2, repro: 1 } }))), 'identical JSON', 'identical');

    const thin = S.plantDescriptor(sp({ id: 2, L: { stem: 3, branches: 1, leaves: 1, repro: 0 }, leafType: 'broad', g: { h: 0.8 } }));
    const dense = S.plantDescriptor(sp({ id: 2, L: { stem: 3, branches: 4, leaves: 3, repro: 1 }, leafType: 'broad', g: { h: 0.8 } }));
    check('More recorded branches build more branches', countShape(dense, 'cyl') > countShape(thin, 'cyl'),
      'more branch geometry', countShape(thin, 'cyl') + ' vs ' + countShape(dense, 'cyl'));
    check('A branching crown has secondaries, not one spoke per branch', countShape(dense, 'cyl') >= 4 + 4 + 1,
      '≥ 9 cylinders (trunk, 4 limbs, 8 secondaries)', countShape(dense, 'cyl'));
    check('Dense foliage adds a second canopy layer', countShape(dense, 'leafBroad') > countShape(thin, 'leafBroad'),
      'more leaf clusters', countShape(thin, 'leafBroad') + ' vs ' + countShape(dense, 'leafBroad'));

    const shrub = S.plantDescriptor(sp({ id: 4, L: { stem: 2, branches: 1, leaves: 1, repro: 0 }, leafType: 'broad', g: { h: 0.3 } }));
    const bushSkirt = S.silhouetteDiff(S.silhouette(shrub), S.silhouette(S.plantDescriptor(sp({ id: 4, L: { stem: 1, branches: 0, leaves: 1, repro: 0 }, leafType: 'broad', g: { h: 0.3 } }))));
    check('A shrub and a herb differ in silhouette, not only in colour', bushSkirt > 0.2, '> 0.2 outline difference', bushSkirt.toFixed(3));

    /* In this vocabulary a bracket is a capped fungus with no stalk: that is the shape the record describes. */
    const bracketLow = S.fungusDescriptor(sp({ id: 5, fungus: true, L: { roots: 1, stalk: 0, cap: 1, digest: 0 } }));
    const bracketHigh = S.fungusDescriptor(sp({ id: 5, fungus: true, L: { roots: 1, stalk: 0, cap: 1, digest: 3 } }));
    check('A bracket fungus grows a stack of shelves as its digest trait rises', countShape(bracketHigh, 'cap') > countShape(bracketLow, 'cap'),
      'more shelves', countShape(bracketLow, 'cap') + ' vs ' + countShape(bracketHigh, 'cap'));
    const mat = S.fungusDescriptor(sp({ id: 7, fungus: true, L: { roots: 0, stalk: 0, cap: 0, digest: 1 } }));
    check('A mat fungus is a colony with caps, not a bare disc', mat.type === 'mat' && countShape(mat, 'cap') >= 3,
      'a mat with ≥ 3 caps', mat.type + ' with ' + countShape(mat, 'cap') + ' caps');

    const heavy = S.animalDescriptor(herb), small = S.animalDescriptor(herbSmall);
    check('A large herbivore carries horns and a small one does not', countShape(heavy, 'tooth') >= 2 && countShape(small, 'tooth') === 0,
      'horns only on the large body', countShape(heavy, 'tooth') + ' vs ' + countShape(small, 'tooth'));
    const hunter = S.animalDescriptor(animal(12, { limbs: 2, reach: 1, size: 2 }, 'carn'));
    check('A beaked predator carries a crest', countShape(hunter, 'fin') >= 1, 'a crest fin', countShape(hunter, 'fin') + ' fins');
    check('A heavy body stands on thicker legs than a light one', heavy.parts.find(p => p.shape === 'leg').scale[0] > small.parts.find(p => p.shape === 'leg').scale[0],
      'thicker legs', heavy.parts.find(p => p.shape === 'leg').scale[0].toFixed(3) + ' vs ' + small.parts.find(p => p.shape === 'leg').scale[0].toFixed(3));
    check('The body plan still has exactly four legs', countShape(heavy, 'leg') === 4, '4 legs', countShape(heavy, 'leg'));

    const quad = S.silhouette(S.animalDescriptor(animal(13, { limbs: 2, size: 1 })));
    const swimmer = S.silhouette(S.animalDescriptor(animal(14, { limbs: 1, ends: 0, tail: 1, size: 1 })));
    const flyer = S.silhouette(S.animalDescriptor(animal(15, { limbs: 3, ends: 0, tail: 0, size: 1 })));
    check('A quadruped, a swimmer and a flyer are distinguishable by outline alone',
      S.silhouetteDiff(quad, swimmer) > 0.2 && S.silhouetteDiff(quad, flyer) > 0.2 && S.silhouetteDiff(swimmer, flyer) > 0.2,
      '> 0.2 between every pair',
      [S.silhouetteDiff(quad, swimmer), S.silhouetteDiff(quad, flyer), S.silhouetteDiff(swimmer, flyer)].map(v => v.toFixed(2)).join('/'));

    /* ---------------- C2: behaviour derived from the simulation ---------------- */
    const grazer = animal(20, { limbs: 2, size: 1 }, 'herb');
    const st = S.agentState();
    const agent = { id: 1, alive: true, x: 300, y: 150, th: 0, thrust: 0, sick: 0, sp: grazer };
    S.agentPose(st, agent, 0.016, null);                       // first sight sets the reference position
    agent.x += 6;
    const walk1 = S.agentPose(st, agent, 0.016, null);
    agent.x += 6;
    const walk2 = S.agentPose(st, agent, 0.016, null);
    check('A moving animal reports movement and its gait advances with distance', walk1.moving && walk2.phase > walk1.phase,
      'gait advanced', walk1.phase.toFixed(3) + ' -> ' + walk2.phase.toFixed(3));

    const st2 = S.agentState();
    const idle = { id: 2, alive: true, x: 200, y: 150, th: 0, thrust: 0, sick: 0, sp: grazer };
    S.agentPose(st2, idle, 0.016, null);
    const standing = S.agentPose(st2, idle, 0.016, null);
    check('A standing herbivore is shown grazing', standing.grazing && !standing.resting, 'grazing', 'grazing=' + standing.grazing);
    for (let i = 0; i < 20; i++) S.agentPose(st2, idle, 0.25, null); // 5 s still
    const settled = S.agentPose(st2, idle, 0.25, null);
    check('An animal still for several seconds is shown resting', settled.resting && !settled.grazing, 'resting', 'still ' + settled.still.toFixed(2) + ' s');

    const sick = { id: 3, alive: true, x: 200, y: 150, th: 0, thrust: 1, sick: 2, sp: animal(21, { limbs: 2 }) };
    const st3 = S.agentState(); S.agentPose(st3, sick, 0.016, null); sick.x += 10;
    const ill = S.agentPose(st3, sick, 0.016, null);
    check('A sick animal rests and does not walk, even if its position moved', ill.resting && !ill.moving,
      'resting, not moving', 'resting=' + ill.resting + ' moving=' + ill.moving);

    const bird = { id: 4, alive: true, x: 200, y: 150, th: 0, thrust: 1, sick: 0, sp: animal(22, { limbs: 3, ends: 0, tail: 0 }) };
    const st4 = S.agentState(); S.agentPose(st4, bird, 0.016, null); bird.x += 8;
    const flying = S.agentPose(st4, bird, 0.016, null);
    const fish = { id: 5, alive: true, x: 200, y: 150, th: 0, thrust: 0, sick: 0, sp: animal(23, { limbs: 1, ends: 0, tail: 1 }) };
    const st5 = S.agentState(); S.agentPose(st5, fish, 0.016, null);
    const swimming = S.agentPose(st5, fish, 0.016, null);
    check('A moving winged body flies and a finned body swims', flying.flying && swimming.swimming,
      'flying / swimming', 'flying=' + flying.flying + ' swimming=' + swimming.swimming);
    check('The same state and inputs produce the same pose (nothing random in the animation)', (() => {
      const a = S.agentState(), b = S.agentState();
      const x = { id: 9, alive: true, x: 290, y: 150, th: 0.4, thrust: 1, sick: 0, sp: grazer };
      S.agentPose(a, x, 0.016, null); S.agentPose(b, x, 0.016, null);
      const p = S.agentPose(a, x, 0.016, null), q = S.agentPose(b, x, 0.016, null);
      return p.phase === q.phase && p.grazing === q.grazing && p.resting === q.resting;
    })(), 'identical poses', 'identical');

    /* ---------------- C4: environment ---------------- */
    const profs = []; for (let id = 0; id < 16; id++) profs.push(S.biomeProfile(id, null));
    check('Every biome has an atmospheric density and a moisture value in range',
      profs.every(p => Number.isFinite(p.fogDensity) && p.fogDensity > 0 && p.moisture >= 0 && p.moisture <= 1),
      'all 16 biomes', profs.map(p => p.id).length + ' biomes');
    check('A hot desert holds less haze than a rainforest', profs[10].fogDensity < profs[13].fogDensity,
      'desert < rainforest', profs[10].fogDensity + ' < ' + profs[13].fogDensity);

    /* ---------------- C5/C6: selection on a populated tile, inside the ceilings ---------------- */
    const models = await import(pathToFileURL(path.join(T.GAME, 'vis3d-models.js')).href);
    const sceneMod = await import(pathToFileURL(path.join(T.GAME, 'vis3d-surface.js')).href);
    const { planets, cur } = T.openFixture('settled.s2w.txt');
    const P = cur || planets.find(Boolean);
    let best = -1, bestK = -1;
    for (let k = 0; k < P.N; k++) {
      if (!(P.elev[k] > 20)) continue;
      const n = (P.species || []).filter(s => s.cover[k] > 0.02).length + (P.animals || []).filter(s => s.cover[k] > 0.02).length;
      if (n > best) { best = n; bestK = k; }
    }
    const herd = (P.animals || []).filter(a => a.cover && a.cover[bestK] > 0.02);
    const agents = herd.slice(0, 4).map((s, i) => ({ id: 500 + i, alive: true, x: 300 + i * 20, y: 150, th: i, thrust: 0.4, sick: 0, sp: s }));
    const snap = { planet: P, biomes: null, patch: { k: bestK, agents }, focus: bestK, tier: 'high', sun: { x: 0.5, y: 0.8, z: 0.3 }, view: 'close' };

    surface = sceneMod.createSurface({ tier: 'high' });
    surface.resize(1280, 720);
    surface.enter(snap);
    for (let i = 0; i < 90; i++) surface.frame(snap, 0.016); // let the descent settle so the camera is in place

    const hits = [];
    for (let gx = -4; gx <= 4; gx++) for (let gy = -3; gy <= 3; gy++) {
      const h = surface.pick(gx / 5, gy / 4);
      if (h) hits.push(h);
    }
    check('A tap on populated ground names an organism', hits.length > 0, '> 0 named organisms', hits.length + ' of 63 points');
    check('Every named organism says what kingdom it is, what it is called and how it lives',
      hits.every(h => (h.kind === 'animal' || h.kind === 'plant' || h.kind === 'fungus') && h.name && typeof h.detail === 'string' && h.point),
      'kind, name, detail, point', JSON.stringify(hits[0] || null));
    const kinds = new Set(hits.map(h => h.kind));
    check('The tile names more than one kingdom (the player can tell them apart before opening a panel)', kinds.size >= 2,
      '≥ 2 kingdoms', [...kinds].join('/'));
    check('The same tap twice names the same individual', (() => {
      const a = surface.pick(0, 0), b = surface.pick(0, 0);
      return (!a && !b) || (a && b && a.id === b.id && a.kind === b.kind);
    })(), 'deterministic', 'deterministic');
    check('The selection is reported by the surface', !!surface.surfaceInfo().selected, 'a reported selection',
      JSON.stringify(surface.surfaceInfo().selected && surface.surfaceInfo().selected.name));
    const miss = surface.pick(0.995, 0.995);
    check('Tapping empty sky selects nothing and clears the marker', miss === null && surface.surfaceInfo().selected === null,
      'no selection', 'null');

    const info = surface.surfaceInfo();
    const PRES = require(path.join(T.GAME, 'presentation.js'));
    check('The richer M3 tile still fits the unchanged configured ceilings', PRES.within('high', info.triangles, info.calls),
      'inside 135000 tris / 48 calls', info.calls + ' calls / ' + info.triangles + ' tris');
    check('The richer tile draws all three kingdoms', info.plants > 0 && info.fungi > 0 && info.animals > 0,
      'plants, fungi and animals', info.plants + ' / ' + info.fungi + ' / ' + info.animals);
    const geomsBefore = info.geometries;
    surface.enter(snap); for (let i = 0; i < 5; i++) surface.frame(snap, 0.016);
    check('Re-entering the same tile does not grow the geometry set', surface.surfaceInfo().geometries === geomsBefore,
      'same geometry count', geomsBefore + ' -> ' + surface.surfaceInfo().geometries);

    num('m3Calls', info.calls); num('m3Triangles', info.triangles);
    num('pickHits', hits.length); num('kingdoms', kinds.size);
    num('fogDesert', profs[10].fogDensity); num('fogRainforest', profs[13].fogDensity);
  } catch (err) {
    check('The M3 visual checks run without throwing', false, 'no exception', (err && err.stack || err).toString().split('\n')[0]);
  } finally {
    if (surface) surface.dispose();
    done();
  }
})();
