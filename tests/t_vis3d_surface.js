// VISUAL-002 M1: the pure surface layer, checked without a browser.
//  1. Every biome has a complete profile; aquatic and cold worlds are marked.
//  2. The tile window samples the recorded grid, stays finite, and respects the land/sea level.
//  3. Structure keys rebuild only for forms; cover and relief changes refresh the scene instead (safeguard D).
//  4. Placement is deterministic and fabricates nothing: no lineage, no organism (safeguard C).
//  5. Agent poses use recorded position, heading and movement; wrap, death and sickness are handled (safeguard F).
//  6. Descriptors give each trait a different outline at the right scale (safeguard E).
//  7. Tier budgets add up inside their aggregates, and calls stay inside the ceiling (safeguard A).
const T = require('./lib.js'), { check, num, done } = T;
const S = require(T.GAME + '/vis3d-surface-core.js');
const W = 144, H = 72, N = W * H, K = 50 * W + 70;

function world(extra) {
  const P = Object.assign({
    W, H, N, p: { seed: 7 },
    elev: new Float32Array(N).fill(1000),
    biome: new Uint8Array(N).fill(8),
    flow: new Float32Array(N), ice: new Float32Array(N), plantTot: new Float32Array(N).fill(0.5),
    Tmean: new Float32Array(N).fill(12), cloud: new Float32Array(N), rain: new Float32Array(N).fill(800),
    species: [], fungi: [], animals: []
  }, extra || {});
  return P;
}
const covers = v => new Float32Array(N).fill(v);
const plant = (id, cover, stem, branches) => ({
  id, name: 'plant' + id, L: { roots: 1, stem: stem === undefined ? 3 : stem, branches: branches === undefined ? 2 : branches, leaves: 2, repro: 1 },
  leafType: 'broad', color: [80, 140, 70], cover: covers(cover), g: { h: 0.55 }
});
const fungus = (id, cover, cap) => ({ id, name: 'fungus' + id, fungus: true, L: { roots: 1, stalk: 1, cap: cap === undefined ? 3 : cap, digest: 0 }, mode: 'rot', color: [150, 110, 100], cover: covers(cover) });
const animal = (id, cover, limbs) => ({
  id, name: 'animal' + id, animal: true, diet: 'herb', land: limbs === 2, size: 1, color: [140, 120, 100],
  L: { limbs: limbs === undefined ? 2 : limbs, ends: 1, tail: 1, reach: 1, eyes: 1, skin: 1, size: 1 },
  speed: { land: 1, water: 0.4, air: 0 }, cover: covers(cover)
});

/* 1 — all sixteen biome profiles */
{
  let ok = 0, water = 0, cold = 0;
  const seen = new Set();
  for (let id = 0; id < 16; id++) {
    const p = S.biomeProfile(id, null);
    const good = p && p.ground.length === 3 && p.skyTop.length === 3 && p.fog.length === 3 && Number.isFinite(p.density);
    if (good) ok++;
    if (p.water) water++;
    if (p.cold) cold++;
    seen.add(p.ground.join(','));
  }
  check('Every biome has a complete ground, sky and fog profile', ok === 16, '16', ok + '/16');
  check('Aquatic biomes are marked as water', water === 3, '3', water);
  check('Cold biomes are marked for snow', cold >= 4, '>= 4', cold);
  check('Biome ground colours are not all the same', seen.size >= 8, '>= 8 distinct', seen.size);
}

/* 2 — the tile window comes from the recorded grid */
{
  const P = world();
  const win = S.terrainWindow(P, K, 9);
  let finite = 0;
  for (const v of win.heights) if (Number.isFinite(v)) finite++;
  check('The window is (cells + 1) squared vertices', win.n === 10 && win.heights.length === 100, '10x10', win.n + 'x' + win.n);
  check('Every sampled height is finite', finite === win.heights.length, win.heights.length, finite);
  check('Land above sea level rises above the water plane', win.centre > 0.1, '> 0.1', win.centre.toFixed(3));
  check('A flat world gives a flat window', win.max - win.min < 1e-6, '< 1e-6', (win.max - win.min).toExponential(2));

  const P2 = world({ elev: new Float32Array(N).fill(-800) });
  const sea = S.terrainWindow(P2, K, 9);
  check('A sea tile sits below the water plane', sea.max < 0, '< 0', sea.max.toFixed(3));

  const P3 = world({ elev: new Float32Array(N) });
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) P3.elev[j * W + i] = 400 + 1200 * Math.sin(i * 0.4) + 300 * Math.cos(j * 0.7);
  const hill = S.terrainWindow(P3, K, 9);
  check('A varied world gives a varied window', hill.max - hill.min > 0.2, '> 0.2', (hill.max - hill.min).toFixed(2));
  check('The window centre is where the focus tile says', S.heightAtWorld(hill, 0, 0) > hill.min && S.heightAtWorld(hill, 0, 0) < hill.max, 'inside the window relief', S.heightAtWorld(hill, 0, 0).toFixed(2));
  const atCell = S.heightAtCell(P3, K % W, (K / W) | 0);
  check('Sampling a cell centre returns that cell\'s recorded value', Math.abs(atCell - P3.elev[K]) < 1e-4, P3.elev[K].toFixed(3), atCell.toFixed(3));
}

/* 3 — structure keys vs ecology keys (safeguard D) */
{
  const P = world({ species: [plant(1, 0.5, 3, 2)], fungi: [fungus(2, 0.4)], animals: [animal(3, 0.2, 2)] });
  const s0 = S.surfaceStructureKey(P, K, 'high'), e0 = S.surfaceEcologyKey(P, K);
  P.species[0].cover[K] = 0.9;
  const s1 = S.surfaceStructureKey(P, K, 'high'), e1 = S.surfaceEcologyKey(P, K);
  check('Changing cover leaves the geometry key unchanged', s0 === s1, 'same key', s0 === s1 ? 'same' : 'changed');
  check('Changing cover changes the ecology key', e0 !== e1, 'different key', e0 === e1 ? 'same' : 'different');
  P.elev[K] = 1800;
  const s2 = S.surfaceStructureKey(P, K, 'high'), e2 = S.surfaceEcologyKey(P, K);
  check('Changing relief leaves the geometry key unchanged', s1 === s2, 'same key', s1 === s2 ? 'same' : 'changed');
  check('Changing relief changes the ecology key', e1 !== e2, 'different key', e1 === e2 ? 'same' : 'different');
  P.elev[K - 1] += 400;
  const e3 = S.surfaceEcologyKey(P, K);
  check('A neighbouring relief change changes the ecology key', e2 !== e3, 'different key', e2 === e3 ? 'same' : 'different');
  P.elev[K + 20 * W] += 400;
  const e4 = S.surfaceEcologyKey(P, K);
  check('Relief outside the sampled window does not change the ecology key', e3 === e4, 'same key', e3 === e4 ? 'same' : 'different');
  const win = S.terrainWindow(P, K, 9), signature = win.n + ',' + S.reliefWindow(P, K).join(',');
  check('The terrain window and ecology key use the same relief signature', S.reliefKey(win) === signature, 'same samples', S.reliefKey(win) === signature ? 'same' : 'different');
  P.species[0].L.stem = 1;
  check('A changed body plan does change the geometry key', s2 !== S.surfaceStructureKey(P, K, 'high'), 'different key', 'changed');
  P.species[0].cover[K] = 0.01;
  check('A lineage that leaves the tile leaves the key', !S.surfaceStructureKey(P, K, 'high').includes('"p",1'), 'gone', S.surfaceStructureKey(P, K, 'high'));
}

/* 4 — placement is deterministic and never invents life */
{
  let threw = false; const P = world({ species: [plant(1, 0.6, 3, 2)] }); P.rand = () => { threw = true; throw new Error('planet RNG used'); };
  const a = S.placeVegetation(P, K, 'high'), b = S.placeVegetation(P, K, 'high');
  check('Placement never consumes the planet RNG', !threw, 'no planet RNG', threw ? 'used it' : 'none');
  check('Placement is deterministic', a.length === b.length && a.every((q, i) => q.x === b[i].x && q.z === b[i].z && q.sp.id === b[i].sp.id), 'same instances', a.length + ' vs ' + b.length);
  check('One lineage gives plants of that lineage only', a.length > 0 && a.every(q => q.sp.id === 1), 'all lineage 1', a.length + ' instances');
  const empty = S.placeVegetation(world(), K, 'high');
  check('A world with no plant lineage grows no plants', empty.length === 0, '0', empty.length);
  const none = S.placeVegetation(world({ species: [plant(1, 0.01, 3, 2)] }), K, 'high');
  check('A lineage below the cover threshold is not drawn', none.length === 0, '0', none.length);
  const f = S.placeFungi(world({ fungi: [fungus(2, 0.5)] }), K, 'high');
  check('Fungi come only from the recorded fungal lineage', f.length > 0 && f.every(q => q.sp.id === 2), 'all lineage 2', f.length + ' instances');
}

/* 5 — agents: recorded state only (safeguard F) */
{
  const P = world(), win = S.terrainWindow(P, K, 9);
  const st = S.agentState();
  const a = { id: 1, alive: true, x: 300, y: 150, th: 0, thrust: 0, sick: 0 };
  const p0 = S.agentPose(st, a, 0.016, win);
  check('A stationary agent does not advance its gait', p0.phase === 0 && p0.moving === false, 'phase 0, still', p0.phase + ', ' + p0.moving);
  check('Heading maps to the scene yaw with the right sign', Math.abs(p0.yaw) < 1e-9, '0', p0.yaw.toFixed(3));
  check('The patch centre maps to the middle of the window', Math.abs(p0.x) < 1e-9 && Math.abs(p0.z) < 1e-9, '0,0', p0.x + ',' + p0.z);
  a.x = 320; a.thrust = 1;
  const p1 = S.agentPose(st, a, 0.016, win);
  check('Real movement advances the gait', p1.phase > 0 && p1.moving === true, 'phase > 0', p1.phase.toFixed(3));
  a.x = 595;
  const p2 = S.agentPose(st, a, 0.016, win);
  const p3 = S.agentPose(st, { id: 1, alive: true, x: 5, y: 150, th: 1, thrust: 1, sick: 0 }, 0.016, win);
  check('A seam crossing uses the short way round', p3.phase - p2.phase > 0 && p3.phase - p2.phase < 5, 'a short step, not 590 units', (p3.phase - p2.phase).toFixed(3));
  check('An agent outside the visible crop is flagged hidden', p3.visible === false, 'hidden', p3.visible);
  const sickState = S.agentState();
  const s0 = S.agentPose(sickState, { id: 2, alive: true, x: 100, y: 100, th: 0, thrust: 1, sick: 0 }, 0.016, win);
  const s1 = S.agentPose(sickState, { id: 2, alive: true, x: 140, y: 100, th: 0, thrust: 0, sick: 2 }, 0.016, win);
  check('The worst sickness stops both gait and effort', s1.moving === false && s1.effort === 0 && s1.phase === s0.phase, 'no movement', s1.moving + ', ' + s1.effort);
  check('A dead agent has no pose', S.agentPose(S.agentState(), { id: 3, alive: false }, 0.016, win) === null, 'null', 'null');
}

/* 6 — descriptors and silhouettes (safeguard E) */
{
  const mk = (stem, branches) => ({ id: 1, name: 'p', L: { roots: 1, stem, branches, leaves: 2, repro: 1 }, leafType: 'broad', color: [80, 140, 70], g: { h: 0.55 } });
  const D = [0, 1, 2, 3].map(v => S.silhouette(S.plantDescriptor(mk(v, v === 3 ? 3 : 1)), 64));
  const diff = (a, b) => S.silhouetteDiff(D[a], D[b]);
  check('A ground mat and a herb have different outlines', diff(0, 1) > 0.2, '> 0.2', diff(0, 1).toFixed(3));
  check('A shrub and a tree have different outlines', diff(2, 3) > 0.15, '> 0.15', diff(2, 3).toFixed(3));

  const f0 = S.fungusDescriptor({ id: 2, name: 'f', fungus: true, L: { roots: 1, stalk: 0, cap: 0, digest: 0 }, mode: 'rot', color: [150, 110, 100] });
  const f1 = S.fungusDescriptor({ id: 2, name: 'f', fungus: true, L: { roots: 1, stalk: 1, cap: 3, digest: 0 }, mode: 'rot', color: [150, 110, 100] });
  check('A crust and a gilled mushroom have different outlines', S.silhouetteDiff(S.silhouette(f0, 64), S.silhouette(f1, 64)) > 0.3, '> 0.3', S.silhouetteDiff(S.silhouette(f0, 64), S.silhouette(f1, 64)).toFixed(3));

  const A = [0, 1, 2, 3].map(limbs => S.animalDescriptor({ id: 3, name: 'a', animal: true, diet: 'herb', L: { limbs, ends: 1, tail: 1, reach: 1, eyes: 1, skin: 1, size: 1 }, color: [140, 120, 100] }));
  check('Limbless and four-legged animals have different outlines', S.silhouetteDiff(S.silhouette(A[0], 64), S.silhouette(A[2], 64)) > 0.15, '> 0.15', S.silhouetteDiff(S.silhouette(A[0], 64), S.silhouette(A[2], 64)).toFixed(3));
  check('Finned and winged animals have different outlines', S.silhouetteDiff(S.silhouette(A[1], 64), S.silhouette(A[3], 64)) > 0.12, '> 0.12', S.silhouetteDiff(S.silhouette(A[1], 64), S.silhouette(A[3], 64)).toFixed(3));
  const eyed = S.animalDescriptor({ id: 3, name: 'a', animal: true, diet: 'herb', L: { limbs: 2, ends: 1, tail: 1, reach: 1, eyes: 0, skin: 1, size: 1 }, color: [140, 120, 100] });
  const noEyes = S.silhouetteDiff(S.silhouette(A[2], 64), S.silhouette(eyed, 64));
  check('Small features are not forced to change the whole outline', noEyes < 0.12, '< 0.12', noEyes.toFixed(3));
  check('Every animal body plan is named', A.map(d => d.plan).join(',') === 'limbless,finned,quadruped,winged', 'four plans', A.map(d => d.plan).join(','));
}

/* 7 — budgets (safeguard A) */
{
  for (const tier of ['high', 'mid', 'low']) {
    const b = S.budget(tier), sum = S.budgetSums(tier);
    check(`The ${tier} category triangles fit inside the aggregate`, sum.tris <= b.total[0], '<= ' + b.total[0], sum.tris);
    check(`The ${tier} category draw calls fit inside the aggregate`, sum.calls <= b.total[1], '<= ' + b.total[1], sum.calls);
    check(`The ${tier} aggregate is below the cap`, b.total[0] <= 150000, '<= 150000', b.total);
    num('surface_' + tier + '_category_tris', sum.tris); num('surface_' + tier + '_total_tris', b.total[0]); num('surface_' + tier + '_calls', sum.calls);
  }
  check('Animal batching declares the thirteen shared part categories', S.budget('high').animals[1] === 13, '13 animal calls', S.budget('high').animals[1]);
  const h = S.tierProfile('high'), l = S.tierProfile('low');
  check('The low tier never renders more organisms than the high tier', l.plants <= h.plants && l.fungi <= h.fungi, 'non-increasing', l.plants + '/' + l.fungi);
  check('Every tier keeps every animal of the tile', h.animals === l.animals && h.animals >= 128, '>= 128 on both', h.animals + '/' + l.animals);
}

done();
