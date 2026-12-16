// T45 plants layer (VISIBLE-001, VIEW-CONTRACT.md section 4): the layer factory, checked without a browser.
//  1. Shape: id 'plants', owner freebuff, levels region and ground, agreed budgets.
//  2. Ground: plants and fungi only from recorded cover, instanced meshes inside 9 draws / 320 instances / 64000
//     triangles (30000 on phone/low tier); no built-in duplicates; geometry follows the T45 growth grammar.
//  3. Purity: planet RNG untouched, species records frozen, deterministic across two builds, frame sways only.
//  4. Dispose frees every mesh and geometry and empties the group; a rebuild replaces the old set.
//  5. Region: clusters per cell (not single plants), <= 5 draws, <= 12000 triangles, longitude wrap and poles.
const path = require('path'), { pathToFileURL } = require('url');
const T = require('./lib.js'), { check, num, done } = T;
const S = require(path.join(T.GAME, 'vis3d-surface-core.js'));
const PG = require(path.join(T.GAME, 'vis3d-plant-growth.js'));
const W = 144, H = 72, N = W * H, K = 36 * W + 3; // near the longitude seam on purpose

global.window = { Vis3DSurface: S, Vis3DPlant: PG };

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
const plant = (id, cover, stem, extra) => Object.assign({
  id, name: 'plant' + id, L: { roots: 1, stem: stem === undefined ? 3 : stem, branches: 2, leaves: 2, repro: 1 },
  leafType: 'broad', color: [60 + id * 20, 120 + id * 10, 70], cover: covers(cover), g: { h: 0.55 }
}, extra || {});
const fungus = (id, cover, cap) => ({ id, name: 'fungus' + id, fungus: true, L: { roots: 1, stalk: 1, cap: cap === undefined ? 3 : cap, digest: 0 }, mode: 'rot', color: [150, 110, 100], cover: covers(cover), g: { h: 0.2 } });

function groundCtx(P, k, tier, group) {
  const S2 = S, win = S2.terrainWindow(P, k, S2.tierProfile(tier).grid);
  return { THREE: null, P, focus: k, level: 'ground', tier: tier || 'high', group, tile: { size: S2.SIZE, crop: S2.CROP },
    groundY: (x, z) => S2.heightAtWorld(win, x, z), heightAt: (i, j) => S2.heightAtCell(P, i, j),
    cellToLocal: (i, j) => ({ x: (i - k % P.W) * S2.SIZE / 9, y: S2.heightAtCell(P, i, j) / 5000 * 4.2, z: (j - ((k / P.W) | 0)) * S2.SIZE / 9 }) };
}
function regionCtx(P, k, group) {
  const cell = S.SIZE / 9, ki = k % P.W, kj = (k / P.W) | 0;
  return { THREE: null, P, focus: k, level: 'region', tier: 'high', group,
    heightAt: (i, j) => S.heightAtCell(P, i, j),
    cellToLocal: (i, j) => {
      let di = i - ki; if (di > P.W / 2) di -= P.W; if (di < -P.W / 2) di += P.W;
      return { x: di * cell, y: S.heightAtCell(P, i, j) / 5000 * 4.2, z: (j - kj) * cell };
    } };
}
const triCount = g => (g.index ? g.index.count : g.attributes.position.count) / 3;

(async () => {
  try {
    const THREE = await import(pathToFileURL(path.join(T.GAME, 'vendor/three/three.module.min.js')).href);
    const L = await import(pathToFileURL(path.join(T.GAME, 'vis3d-plants-layer.js')).href);
    const layer = L.createPlantsLayer();

    /* 1 â€” shape and budgets */
    {
      check('The layer id is plants and the owner is freebuff', layer.id === 'plants' && layer.owner === 'freebuff', 'plants / freebuff', layer.id + ' / ' + layer.owner);
      check('The layer serves region and ground levels', Array.isArray(layer.levels) && layer.levels.join(',') === 'region,ground', 'region,ground', layer.levels.join(','));
      const b = layer.budget;
      check('Ground budget matches the agreed numbers', b.ground.draws === 9 && b.ground.tris === 64000 && b.ground.trisPhone === 30000 && b.ground.instances === 320 && b.ground.gpuMiB === 16, '9 / 64000 / 30000 / 320 / 16 MiB', JSON.stringify(b.ground));
      check('Region budget matches the agreed numbers', b.region.draws === 5 && b.region.tris === 12000, '5 / 12000', JSON.stringify(b.region));
      check('build, frame and dispose are functions', typeof layer.build === 'function' && typeof layer.frame === 'function' && typeof layer.dispose === 'function', '3 functions', typeof layer.build);
      /* T45-F9: the factory defers reading window.Vis3DSurface / window.Vis3DPlant to build time. */
      const savedWindow = global.window;
      global.window = {};
      const lazy = L.createPlantsLayer();
      global.window = savedWindow;
      const lazyGroup = new THREE.Group();
      let lazyErr = '';
      try { lazy.build(groundCtx(world({ species: [plant(1, 0.5)] }), K, 'high', lazyGroup)); } catch (e) { lazyErr = e.message; }
      check('createPlantsLayer works when made before the surface scripts load', lazyErr === '' && lazy.stats().draws > 0, 'builds after scripts load', lazyErr || lazy.stats().draws + ' meshes');
      lazy.dispose();
    }

    /* 2 â€” ground build: recorded plants and fungi only, inside budget */
    {
      const P = world({ species: [plant(1, 0.6, 3), plant(2, 0.4, 1), plant(3, 0.3, 0)], fungi: [fungus(4, 0.5), fungus(5, 0.3, 1)] });
      P.rand = () => { throw new Error('planet RNG used'); };
      P.species.forEach(sp => Object.freeze(sp));
      P.fungi.forEach(sp => Object.freeze(sp));
      const group = new THREE.Group();
      let threw = '';
      try { layer.build(groundCtx(P, K, 'high', group)); } catch (e) { threw = e.message; }
      check('Ground build does not use the planet RNG and reads frozen records', threw === '', 'no RNG, frozen accepted', threw || 'ok');
      const st = layer.stats();
      check('The ground layer draws at most 9 instanced meshes', st.draws > 0 && st.draws <= 9 && group.children.length === st.draws, '1..9', st.draws + ' meshes');
      check('Every ground child is an InstancedMesh with the plants layer tag', group.children.every(m => m.isInstancedMesh && m.userData.layer === 'plants'), 'all tagged', group.children.length);
      check('The ground layer stays at or below 320 instances', st.instances > 0 && st.instances <= 320, '<= 320', st.instances);
      check('The ground layer stays at or below 64000 triangles', st.triangles > 0 && st.triangles <= 64000, '<= 64000', st.triangles);
      const kinds = group.children.map(m => m.userData.kind);
      check('Both plants and fungi are owned by the layer', kinds.includes('plant') && kinds.includes('fungus'), 'plant and fungus', [...new Set(kinds)].join(','));
      const pms = group.children.filter(m => m.userData.kind === 'plant');
      const plantTri = pms.reduce((a, m) => a + triCount(m.geometry), 0);
      const grown = pms.every(m => m.geometry.attributes.position.count === triCount(m.geometry) * 3 && m.geometry.attributes.color && m.geometry.attributes.normal);
      check('Plant geometry is the grown lattice (flat vertex-coloured triangles)', grown && plantTri > 60, 'grown geometry', plantTri + ' tris total');
      const fms = group.children.filter(m => m.userData.kind === 'fungus');
      const fungusTri = fms.reduce((a, m) => a + triCount(m.geometry), 0);
      const grownF = fms.length > 0 && fms.every(m => m.geometry.index === null && m.geometry.attributes.color && m.geometry.attributes.normal && m.geometry.attributes.position.count === triCount(m.geometry) * 3);
      const fungusAllowed = new Set(P.fungi.map(sp => PG.fungusGrowth(sp, 'high').triangles));
      check('T50: fungus geometry is the grown lattice (flat vertex-coloured triangles, no descriptor mesh)', grownF && fungusTri > 0 && fms.every(m => fungusAllowed.has(triCount(m.geometry))), 'grown fungus lattice', fungusTri + ' tris in ' + fms.length + ' meshes');
      const ids = new Set(); P.species.concat(P.fungi).forEach(sp => { if (sp.cover[K] > 0.02) ids.add(sp.id); });
      check('Every present lineage is drawn once (no double draw)', group.children.length === ids.size, ids.size + ' lineages', group.children.length);
      const placedPlants = S.placeVegetation(P, K, 'high').length, placedFungi = S.placeFungi(P, K, 'high').length;
      check('Ground instances are exactly the recorded placement', st.instances === placedPlants + placedFungi, placedPlants + placedFungi, st.instances);

      const snap = { planet: P };
      layer.frame(null, snap, 0.016);
      const before = group.children.map(m => { const a = new Float32Array(m.count * 16); for (let i = 0; i < m.count; i++) { const M = new THREE.Matrix4(); m.getMatrixAt(i, M); a.set(M.elements, i * 16); } return a; });
      for (let n = 0; n < 5; n++) layer.frame(null, snap, 0.1);
      let moved = 0;
      group.children.forEach((m, gi) => { const M = new THREE.Matrix4(); for (let i = 0; i < m.count; i++) { m.getMatrixAt(i, M); if (M.elements.some((v, e) => Math.abs(v - before[gi][i * 16 + e]) > 1e-6)) moved++; } });
      let sameCounts = true; group.children.forEach((m, gi) => { const w = group.children[gi]; if (w.count * 16 !== before[gi].length) sameCounts = false; });
      check('frame sways instances without changing counts', moved > 0 && sameCounts && snap.planet === P, moved + ' matrices moved', 'counts ' + st.instances);
      num('layer_ground_draws', st.draws); num('layer_ground_instances', st.instances); num('layer_ground_tris', st.triangles);

      /* T87: the layer reads its declared ground budget from ctx.budget; ctx.triBudget can lower it further. */
      const bHigh = groundCtx(world({ species: [plant(1, 0.6, 3)] }), K, 'high', new THREE.Group());
      bHigh.budget = { draws: 9, tris: 64000, trisPhone: 30000, instances: 320, gpuMiB: 16 };
      layer.build(bHigh);
      const sHigh = layer.stats();
      const bLow = groundCtx(world({ species: [plant(1, 0.6, 3)] }), K, 'low', new THREE.Group());
      bLow.budget = { draws: 9, tris: 64000, trisPhone: 21000, instances: 320, gpuMiB: 16 };
      layer.build(bLow);
      const sLow = layer.stats();
      const bRoom = groundCtx(world({ species: [plant(1, 0.6, 3)] }), K, 'high', new THREE.Group());
      bRoom.budget = { draws: 9, tris: 64000, trisPhone: 30000, instances: 320, gpuMiB: 16 };
      bRoom.triBudget = 5000;
      layer.build(bRoom);
      const sRoom = layer.stats();
      check('T87: ground plants read their declared desktop/phone budget from ctx.budget and trim to a lower ctx.triBudget',
        sHigh.budgetTris === 64000 && sHigh.triangles <= 64000 && sLow.budgetTris === 21000 && sLow.triangles <= 21000 && sRoom.budgetTris === 5000 && sRoom.triangles <= 5000,
        '64000 / 21000 / 5000', [sHigh.budgetTris, sLow.budgetTris, sRoom.budgetTris].join(' / '));

      /* Worst case: one mature tree lineage, full cover: 260 instances on the high tier. */
      const worstP = world({ species: [plant(1, 1, 3)] });
      layer.build(groundCtx(worstP, K, 'high', new THREE.Group()));
      const ws = layer.stats();
      check('A full-cover mature tree tile fits the 64000-triangle ground budget', ws.instances === 260 && ws.triangles <= 64000, '260 instances, <= 64000', ws.instances + ' instances, ' + ws.triangles + ' tris');

      /* T45-F5: build trims instances to the triangle budget, not only draws and counts. */
      const tight = groundCtx(P, K, 'high', new THREE.Group()); tight.triBudget = 1000;
      layer.build(tight);
      const ts = layer.stats();
      check('A tight triangle budget trims instances in build (triangles never exceed it)', ts.triangles > 0 && ts.triangles <= 1000 && ts.instances < placedPlants + placedFungi && ts.dropped > 0, '<= 1000 tris, fewer instances', ts.triangles + ' tris, ' + ts.instances + ' instances, ' + ts.dropped + ' dropped');
      layer.build(groundCtx(P, K, 'low', new THREE.Group()));
      check('Low tier reports the 30000-triangle phone budget', layer.stats().budgetTris <= 30000 && layer.stats().triangles <= 30000, '<= 30000', layer.stats().budgetTris + ' / ' + layer.stats().triangles);

      /* T45-F13: a tight triangle budget keeps a share for fungi before plants take the rest. */
      const dense = world({ species: [plant(1, 1, 3), plant(2, 1, 2), plant(3, 1, 1)], fungi: [fungus(4, 1), fungus(5, 0.8)] });
      const fOnly = world({ species: [plant(1, 1, 3), plant(2, 1, 2)], fungi: [] });
      const both = groundCtx(dense, K, 'high', new THREE.Group()); both.triBudget = 3000;
      layer.build(both);
      const bs = layer.stats(), bKinds = both.group.children.map(m => m.userData.kind);
      check('T45-F13: plants cannot spend the whole triangle budget; fungi keep a share', bs.triangles <= 3000 && bKinds.includes('fungus') && bKinds.includes('plant'), 'fungus and plant inside 3000', bs.triangles + ' tris, kinds ' + [...new Set(bKinds)].join(','));
      const oneW = groundCtx(fOnly, K, 'high', new THREE.Group()); oneW.triBudget = 3000;
      layer.build(oneW);
      const os = layer.stats();
      check('T45-F13: a fungi-free tile still gives plants the whole triangle budget', os.triangles > bs.triangles - 1 && os.triangles <= 3000, 'plants use the budget', os.triangles + ' vs ' + bs.triangles);

      /* T45-F16: the drawn scale comes from q.scale, not the old re-hash expression. */
      const fone = world({ fungi: [fungus(6, 0.8)] });
      const gFo = new THREE.Group();
      layer.build(groundCtx(fone, K, 'high', gFo));
      const plF = S.placeFungi(fone, K, 'high'), fmO = gFo.children.find(m => m.userData.kind === 'fungus');
      const oldScale = i => 0.72 + 0.55 * S.hash2(7, i, K + 5);
      const drawnScales = [];
      if (fmO) { const M = new THREE.Matrix4(); for (let i = 0; i < fmO.count; i++) { fmO.getMatrixAt(i, M); drawnScales.push(Math.hypot(M.elements[0], M.elements[1], M.elements[2])); } }
      const f16ok = drawnScales.length > 0 && drawnScales.every((v, i) => Math.abs(v - plF[i].scale) < 1e-6) && drawnScales.some((v, i) => Math.abs(v - oldScale(i)) > 1e-6);
      check('T45-F16: drawn fungus scales differ from the old re-hash expression', f16ok, 'q.scale, not old hash', drawnScales.length + ' fungi');

      /* T45-F12: each drawn plant and fungus keeps its own q.scale from placeVegetation / placeFungi, so trimming never re-rolls it. */
      const scales = mesh => { const M = new THREE.Matrix4(), out = []; for (let i = 0; i < mesh.count; i++) { mesh.getMatrixAt(i, M); out.push(Math.hypot(M.elements[0], M.elements[1], M.elements[2])); } return out; };
      const near = (a, b) => a.length === b.length && a.every((v, i) => Math.abs(v - b[i]) < 1e-6);
      const one = world({ species: [plant(1, 0.8, 3)] });
      const gFull = new THREE.Group();
      layer.build(groundCtx(one, K, 'high', gFull));
      const placed = S.placeVegetation(one, K, 'high'), pm = gFull.children.find(m => m.userData.kind === 'plant');
      check('T45-F12: ground plants keep the scale placeVegetation gave them', !!pm && near(scales(pm), placed.slice(0, pm.count).map(q => q.scale)), 'q.scale', pm ? pm.count + ' plants' : 'no plant mesh');
      const gTight = groundCtx(one, K, 'high', new THREE.Group()); gTight.triBudget = 2000;
      layer.build(gTight);
      const tm = gTight.group.children.find(m => m.userData.kind === 'plant');
      check('T45-F12: trimming keeps each remaining plant’s own scale', !!tm && tm.count > 0 && tm.count < placed.length && near(scales(tm), placed.slice(0, tm.count).map(q => q.scale)), 'prefix scales', tm ? tm.count + ' of ' + placed.length : 'no plant mesh');
      const fon = world({ fungi: [fungus(6, 0.8)] });
      const gF = new THREE.Group();
      layer.build(groundCtx(fon, K, 'high', gF));
      const fplaced = S.placeFungi(fon, K, 'high'), fm = gF.children.find(m => m.userData.kind === 'fungus');
      check('T45-F12: ground fungi keep the scale placeFungi gave them', !!fm && fm.count > 0 && near(scales(fm), fplaced.slice(0, fm.count).map(q => q.scale)), 'q.scale', fm ? fm.count + ' fungi' : 'no fungus mesh');
      const fTight = groundCtx(fon, K, 'high', new THREE.Group()); fTight.triBudget = 250;
      layer.build(fTight);
      const ftm = fTight.group.children.find(m => m.userData.kind === 'fungus');
      check('T45-F12: trimmed fungi keep their own scales', !!ftm && ftm.count > 0 && ftm.count < fplaced.length && near(scales(ftm), fplaced.slice(0, ftm.count).map(q => q.scale)), 'prefix scales', ftm ? ftm.count + ' of ' + fplaced.length : 'no fungus mesh');
    }

    /* 3 â€” determinism and low tier (phone budget) */
    {
      const P = world({ species: [plant(1, 0.7, 3), plant(2, 0.5, 2)], fungi: [fungus(3, 0.4)] });
      const g1 = new THREE.Group(), g2 = new THREE.Group();
      layer.build(groundCtx(P, K, 'high', g1)); const s1 = layer.stats();
      layer.build(groundCtx(P, K, 'high', g2)); const s2 = layer.stats();
      check('Two builds of the same snapshot give the same counts', s1.draws === s2.draws && s1.instances === s2.instances && s1.triangles === s2.triangles, 'same', s1.instances + ' vs ' + s2.instances);
      check('A rebuild replaces the old set and leaves only one group populated', g1.children.length === 0 && g2.children.length === s2.draws, 'old 0, new ' + s2.draws, g1.children.length + ' / ' + g2.children.length);
      layer.build(groundCtx(P, K, 'low', g1)); const lo = layer.stats();
      check('Low tier stays inside the 30000-triangle phone budget', lo.triangles > 0 && lo.triangles <= 30000, '<= 30000', lo.triangles);
      check('Low tier draws no more instances than high tier', lo.instances <= s2.instances, '<= ' + s2.instances, lo.instances);
      /* T45-F6: the layer's materials are freed with it. */
      const mats = new Set(); g1.children.concat(g2.children).forEach(m => mats.add(m.material));
      let matDisposed = 0; mats.forEach(m => m.addEventListener('dispose', () => { matDisposed++; }));
      layer.dispose();
      check('dispose empties the group and zeroes the stats', g1.children.length === 0 && g2.children.length === 0 && layer.stats().draws === 0, 'empty', g1.children.length + ' / ' + g2.children.length);
      check('dispose frees every material the layer made', mats.size > 0 && matDisposed === mats.size, mats.size + ' materials freed', matDisposed + ' of ' + mats.size);
    }

    /* 4 â€” region clusters */
    {
      const species = [];
      for (let id = 1; id <= 8; id++) {
        const sp = plant(id, 0.5, 2 + (id % 2));
        for (let kk = 0; kk < N; kk++) sp.cover[kk] = 0.15 + 0.85 * S.hash2(id, kk, 91);
        species.push(sp);
      }
      const P = world({ species });
      P.rand = () => { throw new Error('planet RNG used'); };
      const group = new THREE.Group();
      let threw = '';
      try { layer.build(regionCtx(P, K, group)); } catch (e) { threw = e.message; }
      check('Region build does not use the planet RNG', threw === '', 'no RNG', threw || 'ok');
      const st = layer.stats();
      check('Region draws at most 5 cluster meshes', st.draws > 0 && st.draws <= 5 && group.children.length === st.draws, '1..5', st.draws);
      check('Region stays at or below 12000 triangles', st.triangles > 0 && st.triangles <= 12000, '<= 12000', st.triangles);
      check('Region clusters are per cell, not single plants', st.instances <= (2 * 12 + 1) * (2 * 12 + 1) && st.instances > 100, '<= 625 cells', st.instances + ' clusters');
      check('Region clusters carry a species tint', group.children.every(m => m.instanceColor !== null && m.count === m.instanceMatrix.count), 'tinted', group.children.length);
      check('Extra lineages beyond five are dropped, not overdrawn', st.dropped > 0 && st.draws === 5, 'dropped > 0, 5 draws', st.dropped + ' dropped');
      /* T61: region clusters are small grown silhouettes per lineage, not octahedra */
      const modelsR = await import(pathToFileURL(path.join(T.GAME, 'vis3d-models.js')).href);
      const eqR = (a, b) => a.length === b.length && a.every((v, i) => Math.abs(v - b[i]) < 1e-6);
      const grownClusters = group.children.length > 0 && group.children.every(m => m.isInstancedMesh && m.userData.kind === 'plantCluster' &&
        m.geometry.index === null && m.geometry.attributes.color && m.geometry.attributes.normal &&
        m.geometry.attributes.position.count === triCount(m.geometry) * 3);
      const lowTris = new Set(species.map(sp => PG.plantGrowth(sp, 'low').triangles));
      check('T61: region clusters are grown silhouettes from the growth grammar, not octahedra', grownClusters && group.children.every(m => lowTris.has(triCount(m.geometry)) && triCount(m.geometry) !== 8), 'grown lattice', group.children.map(m => triCount(m.geometry)).join(','));
      const uniqGeo = new Set(group.children.map(m => m.geometry));
      check('T61: one grown silhouette geometry per lineage', uniqGeo.size === group.children.length && group.children.length === st.species && st.draws === group.children.length, 'distinct per lineage', uniqGeo.size + ' geoms / ' + group.children.length + ' lineages');
      let latticeMatch = 0, paletteMatch = 0;
      for (const m of group.children) {
        const mp = Array.from(m.geometry.attributes.position.array), mc = Array.from(m.geometry.attributes.color.array);
        const rset = new Set();
        for (let i = 0; i < mc.length; i += 3) rset.add([...mc.slice(i, i + 3)].map(v => v.toFixed(2)).join(','));
        let lowSame = false, paletteSub = false;
        for (const sp of species) {
          const lowG = modelsR.plantLatticeGeometry(PG.plantGrowth(sp, 'low'));
          if (eqR(mp, Array.from(lowG.attributes.position.array)) && eqR(mc, Array.from(lowG.attributes.color.array))) lowSame = true;
          const highC = modelsR.plantLatticeGeometry(PG.plantGrowth(sp, 'high')).attributes.color.array;
          const hset = new Set();
          for (let i = 0; i < highC.length; i += 3) hset.add([...highC.slice(i, i + 3)].map(v => v.toFixed(2)).join(','));
          if (lowSame && [...rset].every(c => hset.has(c))) paletteSub = true;
        }
        if (lowSame) latticeMatch++;
        if (paletteSub) paletteMatch++;
      }
      check('T61: region silhouette geometry and base colours are the ground growth-grammar lattice', latticeMatch === group.children.length, 'matches ground plantGrowth', latticeMatch + '/' + group.children.length);
      check('T61: region silhouette colour palette matches the same lineage at ground', paletteMatch === group.children.length, 'palette subset of ground lineage', paletteMatch + '/' + group.children.length);
      const tintChecks = group.children.every(m => {
        for (let n = 0; n < m.count; n++) {
          const r = m.instanceColor.getX(n), g2 = m.instanceColor.getY(n), b2 = m.instanceColor.getZ(n);
          if (Math.abs(r - g2) > 1e-5 || Math.abs(r - b2) > 1e-5 || r < 0.9 - 1e-5 || r > 1.1 + 1e-5) return false;
        }
        return true;
      });
      check('T61: region instance tints use the ground tint range (grey 0.9..1.1)', tintChecks, 'ground tint range', group.children.length + ' meshes');
      const cellR = S.SIZE / 9, M4 = new THREE.Matrix4(), P4 = new THREE.Vector3(), Q4 = new THREE.Quaternion(), S4 = new THREE.Vector3();
      let smallFit = true, fitCount = 0;
      for (const m of group.children) {
        m.geometry.computeBoundingBox();
        const bb = m.geometry.boundingBox, bw = Math.max(bb.max.x - bb.min.x, bb.max.z - bb.min.z), bh = bb.max.y - bb.min.y;
        for (let n = 0; n < m.count; n++) {
          m.getMatrixAt(n, M4); M4.decompose(P4, Q4, S4);
          const fp = bw * S4.x, ht = bh * S4.y;
          if (!(S4.x > 0) || Math.abs(S4.x - S4.y) > 1e-5 || Math.abs(S4.x - S4.z) > 1e-5 || fp > 0.9 * cellR + 1e-3 || ht > 1.8 * cellR + 1e-3) smallFit = false;
          fitCount++;
        }
      }
      check('T61: each region silhouette is small (fits 0.9 cell wide, 1.8 cells tall, uniform scale)', smallFit && fitCount === st.instances, 'fits per-cell bounds', fitCount + ' instances');
      const sea = world({ species, elev: new Float32Array(N).fill(-800) });
      layer.build(regionCtx(sea, K, group));
      check('A sea region draws no clusters', layer.stats().draws === 0 && group.children.length === 0, '0', layer.stats().draws);
      layer.dispose();
      check('Region dispose empties the group', group.children.length === 0, 'empty', group.children.length);
      /* T61: region growth silhouettes obey triBudget and the 12000-triangle cap under a full tree cover */
      {
        const gTight = new THREE.Group();
        const ctxTight = regionCtx(P, K, gTight);
        ctxTight.triBudget = 40;
        layer.build(ctxTight);
        const ts = layer.stats();
        check('T61: a tight triBudget trims region silhouettes without crossing the cap', ts.draws > 0 && ts.draws <= 5 && ts.triangles > 0 && ts.triangles <= 40 && ts.instances > 0 && gTight.children.length === ts.draws, '<= 40 tris', ts.draws + ' draws, ' + ts.instances + ' instances, ' + ts.triangles + ' tris');
        layer.dispose();
        const gZero = new THREE.Group();
        const ctxZero = regionCtx(P, K, gZero);
        ctxZero.triBudget = 0;
        layer.build(ctxZero);
        const zs = layer.stats();
        check('T61: zero region triBudget draws nothing', zs.draws === 0 && zs.instances === 0 && zs.triangles === 0 && gZero.children.length === 0, '0 draws', zs.draws + ' draws');
        layer.dispose();
        const fullSp = plant(1, 1, 3);
        for (let kk = 0; kk < N; kk++) fullSp.cover[kk] = 1;
        const Pfull = world({ species: [fullSp] });
        const gFull = new THREE.Group();
        layer.build(regionCtx(Pfull, K, gFull));
        const fs = layer.stats();
        const fullTris = triCount(gFull.children[0].geometry);
        check('T61: a full 25x25 mature tree region trims to the 12000-triangle cap', fullTris === PG.plantGrowth(fullSp, 'low').triangles && fs.instances === Math.floor(12000 / fullTris) && fs.triangles === fs.instances * fullTris && fs.triangles <= 12000 && fs.dropped === 625 - fs.instances && fs.draws === 1, 'capped at 12000', fs.instances + ' of 625, ' + fs.triangles + ' tris, ' + fs.dropped + ' dropped');
        layer.dispose();
      }
      num('layer_region_draws', st.draws); num('layer_region_instances', st.instances); num('layer_region_tris', st.triangles);
    }
    /* 5 — T63 seasons: colour and leaf count only, from the focus cell's recorded fields */
    {
      const seasonWorld = (sp, state) => {
        const P = world({ species: [sp] });
        P.Ts = new Float32Array(N).fill(state.ts);
        P.Tmean.fill(state.tmean);
        P.ice = new Float32Array(N).fill(state.ice || 0);
        P.soil = new Float32Array(N).fill(state.soil === undefined ? 0.8 : state.soil);
        return P;
      };
      const buildPlant = (sp, state) => {
        const P = seasonWorld(sp, state);
        P.rand = () => { throw new Error('planet RNG used'); };
        const before = { flow: P.flow.slice(), ice: P.ice.slice(), soil: P.soil.slice(), Ts: P.Ts.slice(), Tmean: P.Tmean.slice() };
        const g = new THREE.Group();
        let threw = '';
        try { layer.build(groundCtx(P, K, 'high', g)); } catch (e) { threw = e.message; }
        const m = g.children.find(x => x.userData.kind === 'plant');
        const pos = m ? Array.from(m.geometry.attributes.position.array) : [];
        const col = m ? Array.from(m.geometry.attributes.color.array) : [];
        const mats = [];
        if (m) { const M = new THREE.Matrix4(); for (let i = 0; i < m.count; i++) { m.getMatrixAt(i, M); mats.push(...M.elements); } }
        const arraysSame = Object.keys(before).every(k => before[k].length === P[k].length && before[k].every((v, i) => v === P[k][i]));
        return { P, g, threw, m, pos, col, mats, tris: pos.length / 9, arraysSame, st: layer.stats() };
      };
      const eq = (a, b) => a.length === b.length && a.every((v, i) => Math.abs(v - b[i]) < 1e-6);
      const colDiff = (a, b) => { if (a.length !== b.length) return Infinity; let d = 0; for (let i = 0; i < a.length; i++) d = Math.max(d, Math.abs(a[i] - b[i])); return d; };
      const rgbMean = (a, c) => { let s = 0; for (let i = c; i < a.length; i += 3) s += a[i]; return s / (a.length / 3); };
      const deciduous = plant(1, 0.5, 3, { leafType: 'deciduous' });
      const warmState = { ts: 18, tmean: 15, ice: 0, soil: 0.8 };
      const warm = buildPlant(deciduous, warmState);
      const cold = buildPlant(deciduous, { ts: 5, tmean: 15, ice: 0, soil: 0.8 });
      check('T63: warm and cold builds run without RNG and leave the recorded arrays unchanged', warm.threw === '' && cold.threw === '' && warm.arraysSame && cold.arraysSame, 'no RNG, arrays same', warm.threw || cold.threw || 'ok');
      check('T63: warm and cold snapshots keep the same draws, instances and instance placement', warm.st.draws === cold.st.draws && warm.st.instances === cold.st.instances && warm.m.count === cold.m.count && eq(warm.mats, cold.mats), 'same instances and matrices', warm.st.instances + ' / ' + cold.st.instances);

      const G = PG.plantGrowth(deciduous, 'high');
      const leafTris = G.sheets.reduce((a, s) => a + (s.kind === 'needle' ? 3 : 2), 0), berryTris = G.berries.length * 8;
      const nonLeafTris = G.triangles - leafTris - berryTris;
      const warmLeafTris = warm.tris - nonLeafTris - berryTris, coldLeafTris = cold.tris - nonLeafTris - berryTris;
      check('T63: deciduous leaves thin as Ts falls below Tmean (fewer leaf triangles only)', warmLeafTris === leafTris && coldLeafTris > 0 && coldLeafTris < warmLeafTris, 'leaf triangles drop', warmLeafTris + ' -> ' + coldLeafTris);
      const prefixLen = nonLeafTris * 9, suffixLen = berryTris * 9;
      const prefixSame = eq(warm.pos.slice(0, prefixLen), cold.pos.slice(0, prefixLen)) && eq(warm.col.slice(0, prefixLen), cold.col.slice(0, prefixLen));
      const suffixSame = suffixLen === 0 || (eq(warm.pos.slice(-suffixLen), cold.pos.slice(-suffixLen)) && eq(warm.col.slice(-suffixLen), cold.col.slice(-suffixLen)));
      const leafPosSame = eq(warm.pos.slice(prefixLen, prefixLen + coldLeafTris * 9), cold.pos.slice(prefixLen, prefixLen + coldLeafTris * 9));
      const leafColDiff = colDiff(warm.col.slice(prefixLen, prefixLen + Math.min(warmLeafTris, coldLeafTris) * 9), cold.col.slice(prefixLen, prefixLen + Math.min(warmLeafTris, coldLeafTris) * 9));
      check('T63: stems, knots, caps and berries are identical; only leaf colours and count change', prefixSame && suffixSame && leafPosSame && leafColDiff > 0.05, 'non-leaf same, leaves turned', 'leaf colour delta ' + leafColDiff.toFixed(3));
      const models = await import(pathToFileURL(path.join(T.GAME, 'vis3d-models.js')).href);
      const direct = models.plantLatticeGeometry(PG.plantGrowth(deciduous, 'high'));
      check('T63: the warm snapshot leaves the plant geometry and colours unchanged', eq(warm.pos, Array.from(direct.attributes.position.array)) && eq(warm.col, Array.from(direct.attributes.color.array)), 'matches plantGrowth', warm.tris + ' tris');

      const needle = plant(2, 0.5, 3, { leafType: 'needle' });
      const nWarm = buildPlant(needle, warmState), nCold = buildPlant(needle, { ts: 5, tmean: 15, ice: 0, soil: 0.8 });
      check('T63: evergreen needle leaves keep full count and colour in cold', nWarm.tris === nCold.tris && eq(nWarm.pos, nCold.pos) && eq(nWarm.col, nCold.col), 'unchanged', nWarm.tris + ' tris');

      const snowBase = buildPlant(deciduous, { ts: 18, tmean: 15, ice: 0, soil: 0.8 });
      const icyEdge = buildPlant(deciduous, { ts: 18, tmean: 15, ice: 0.3, soil: 0.8 });
      const snowy = buildPlant(deciduous, { ts: 18, tmean: 15, ice: 0.8, soil: 0.8 });
      check('T63: snow starts only above 0.3 ice; at 0.3 colours match the snow-free plant', eq(snowBase.col, icyEdge.col) && eq(snowBase.pos, icyEdge.pos), '0.3 no snow', 'delta ' + colDiff(snowBase.col, icyEdge.col));
      check('T63: snow above 0.3 changes only vertex colours (same triangles and positions)', snowy.tris === snowBase.tris && eq(snowBase.pos, snowy.pos) && colDiff(snowBase.col, snowy.col) > 0.1, 'colour only, whiter', 'colour delta ' + colDiff(snowBase.col, snowy.col).toFixed(3));
      check('T63: snow brightens the plant colours toward white', rgbMean(snowy.col, 0) + rgbMean(snowy.col, 1) + rgbMean(snowy.col, 2) > rgbMean(snowBase.col, 0) + rgbMean(snowBase.col, 1) + rgbMean(snowBase.col, 2) + 0.09, 'brighter', ['0', '1', '2'].map(c => rgbMean(snowBase.col, +c).toFixed(2) + '->' + rgbMean(snowy.col, +c).toFixed(2)).join(' '));

      const dry = buildPlant(deciduous, { ts: 18, tmean: 15, ice: 0, soil: 0.05 });
      check('T63: low soil dries the tint without changing triangles or positions', dry.tris === snowBase.tris && eq(dry.pos, snowBase.pos) && colDiff(dry.col, snowBase.col) > 0.1, 'colour only', 'colour delta ' + colDiff(dry.col, snowBase.col).toFixed(3));
      check('T63: dry tint moves green toward straw', rgbMean(dry.col, 0) - rgbMean(dry.col, 1) > rgbMean(snowBase.col, 0) - rgbMean(snowBase.col, 1), 'drier, redder', 'R-G ' + (rgbMean(snowBase.col, 0) - rgbMean(snowBase.col, 1)).toFixed(3) + ' -> ' + (rgbMean(dry.col, 0) - rgbMean(dry.col, 1)).toFixed(3));

      const cold2 = buildPlant(deciduous, { ts: 5, tmean: 15, ice: 0, soil: 0.8 });
      check('T63: cold build is deterministic', cold2.tris === cold.tris && eq(cold2.pos, cold.pos) && eq(cold2.col, cold.col), 'identical', cold.tris + ' tris');
      check('T63: seasonal plants stay inside the ground budgets', warm.st.triangles <= 64000 && cold.st.triangles <= 64000 && warm.st.triangles <= warm.st.budgetTris && cold.st.triangles <= cold.st.budgetTris && cold.m.count === warm.m.count, 'inside 64000', warm.st.triangles + ' / ' + cold.st.triangles);

      const buildFungus = state => {
        const P = world({ fungi: [fungus(4, 0.5)] });
        P.Ts = new Float32Array(N).fill(state.ts); P.Tmean.fill(state.tmean);
        P.ice = new Float32Array(N).fill(state.ice || 0); P.soil = new Float32Array(N).fill(state.soil === undefined ? 0.8 : state.soil);
        const g = new THREE.Group(); layer.build(groundCtx(P, K, 'high', g));
        const m = g.children.find(x => x.userData.kind === 'fungus');
        return { pos: Array.from(m.geometry.attributes.position.array), col: Array.from(m.geometry.attributes.color.array) };
      };
      const fWarm = buildFungus(warmState), fCold = buildFungus({ ts: 5, tmean: 15, ice: 0.8, soil: 0.05 });
      check('T63: fungi keep their geometry and colours through cold, snow and dry soil', eq(fWarm.pos, fCold.pos) && eq(fWarm.col, fCold.col), 'fungi unchanged', fCold.pos.length / 9 + ' tris');
    }
    /* 6 — T79: ground sway follows the focus latitude row's recorded wind; region silhouettes stay still */
    {
      const windRow = (K / W) | 0;
      const makeWind = (wu, wv, rowOnly) => {
        const P = world({ species: [plant(1, 0.7, 3), plant(2, 0.5, 2)], fungi: [fungus(3, 0.4)] });
        P.windU = new Int8Array(H); P.windV = new Int8Array(H);
        for (let j = 0; j < H; j++) {
          if (!rowOnly || j === windRow) { P.windU[j] = wu; P.windV[j] = wv; }
          else { P.windU[j] = wu ? -wu : 0; P.windV[j] = wv ? -wv : 0; }
        }
        return P;
      };
      const plantPose = group => {
        let n = 0, sx = 0, sz = 0, maxTilt = 0;
        const M = new THREE.Matrix4();
        for (const m of group.children) {
          if (m.userData.kind !== 'plant') continue;
          for (let i = 0; i < m.count; i++) {
            m.getMatrixAt(i, M);
            const e = M.elements, sc = Math.hypot(e[4], e[5], e[6]) || 1;
            const hx = e[4] / sc, hz = e[6] / sc, hy = Math.max(-1, Math.min(1, e[5] / sc));
            sx += hx; sz += hz; maxTilt = Math.max(maxTilt, Math.acos(hy)); n++;
          }
        }
        return { n, hx: n ? sx / n : 0, hz: n ? sz / n : 0, maxTilt };
      };
      const snapshot = group => {
        const out = [];
        const M = new THREE.Matrix4();
        for (const m of group.children) for (let i = 0; i < m.count; i++) { m.getMatrixAt(i, M); out.push(...M.elements); }
        return out;
      };
      const eq = (a, b) => a.length === b.length && a.every((v, i) => Math.abs(v - b[i]) < 1e-9);

      const dirs = [[1, 0, 1, 0], [-1, 0, -1, 0], [0, 1, 0, -1], [0, -1, 0, 1]]; // windU, windV -> local x east, -z north
      let cardinalOk = true, cardDetail = [];
      for (const [wu, wv, ex, ez] of dirs) {
        const P = makeWind(wu, wv, true);
        const g = new THREE.Group();
        layer.build(groundCtx(P, K, 'high', g));
        const s = plantPose(g);
        const along = s.hx * ex + s.hz * ez, across = Math.abs(s.hx * ez - s.hz * ex);
        if (!(s.n > 0 && along > 0.08 && across < 0.04)) cardinalOk = false;
        cardDetail.push(`${wu},${wv}:${along.toFixed(3)}/${across.toFixed(3)}`);
      }
      check('T79: ground plants lean downwind for all four recorded wind directions on their latitude row', cardinalOk, 'along > 0.08, across < 0.04', cardDetail.join(' '));

      const calmP = makeWind(0, 0, true);
      const calmG = new THREE.Group();
      layer.build(groundCtx(calmP, K, 'high', calmG));
      const calmStats = layer.stats();
      const calm0 = snapshot(calmG);
      let calmMax = plantPose(calmG).maxTilt;
      for (let n = 0; n < 12; n++) { layer.frame(null, { planet: calmP }, 0.1); calmMax = Math.max(calmMax, plantPose(calmG).maxTilt); }
      const calmMoved = snapshot(calmG).some((v, i) => Math.abs(v - calm0[i]) > 1e-6);
      const calmChildren = calmG.children.length;
      const windP = makeWind(1, 0, true);
      const windG = new THREE.Group();
      layer.build(groundCtx(windP, K, 'high', windG));
      const windStats = layer.stats();
      let windMax = plantPose(windG).maxTilt;
      for (let n = 0; n < 12; n++) { layer.frame(null, { planet: windP }, 0.1); windMax = Math.max(windMax, plantPose(windG).maxTilt); }
      check('T79: calm rows are nearly still while the same plants sway under wind', calmMax < 0.01 && windMax > 0.08 && calmMax < windMax * 0.2 && calmMoved, 'calm max tilt < 0.01, windy max > 0.08', `calm ${calmMax.toFixed(4)} / windy ${windMax.toFixed(4)} / moved ${calmMoved}`);
      check('T79: wind changes pose only, inside the same layer frame cost and budgets', calmStats.draws === windStats.draws && calmStats.instances === windStats.instances && calmStats.triangles === windStats.triangles && calmChildren === calmStats.draws && windG.children.length === windStats.draws, 'same draws, instances and triangles', `${calmStats.draws}/${calmStats.instances}/${calmStats.triangles}`);
      windP.windU[windRow] = 0; windP.windV[windRow] = 1; // recorded row turns north: frame picks it up without a rebuild
      layer.frame(null, { planet: windP }, 0.1);
      const turned = plantPose(windG);
      check('T79: frame reads the current recorded row wind without rebuilding', turned.n > 0 && turned.hz < -0.08 && Math.abs(turned.hx) < 0.04 && windG.children.length === windStats.draws, 'north lean after row update', `hx ${turned.hx.toFixed(3)} hz ${turned.hz.toFixed(3)}`);

      const detP = makeWind(-1, 1, true);
      detP.rand = () => { throw new Error('planet RNG used'); };
      detP.species.forEach(sp => Object.freeze(sp));
      detP.fungi.forEach(sp => Object.freeze(sp));
      const wu0 = Array.from(detP.windU), wv0 = Array.from(detP.windV);
      const d1 = new THREE.Group(), d2 = new THREE.Group();
      let threw = '';
      let pose1 = null;
      try {
        layer.build(groundCtx(detP, K, 'high', d1)); layer.frame(null, { planet: detP }, 0.1);
        pose1 = snapshot(d1);
        layer.build(groundCtx(detP, K, 'high', d2)); layer.frame(null, { planet: detP }, 0.1);
      } catch (e) { threw = e.message; }
      const windSame = detP.windU.every((v, i) => v === wu0[i]) && detP.windV.every((v, i) => v === wv0[i]);
      check('T79: wind sway uses no planet RNG, leaves windU/windV unchanged and is deterministic', threw === '' && windSame && pose1 && pose1.length > 0 && eq(pose1, snapshot(d2)), 'no RNG, same poses', threw || (windSame ? 'read only' : 'wind changed'));

      const regP = makeWind(1, 1, true);
      regP.rand = () => { throw new Error('planet RNG used'); };
      const rG = new THREE.Group();
      layer.build(regionCtx(regP, K, rG));
      const rMats = snapshot(rG), rStats = layer.stats();
      layer.frame(null, { planet: regP }, 0.2);
      layer.frame(null, { planet: regP }, 0.4);
      const rAfter = snapshot(rG), rStats2 = layer.stats();
      check('T79: region silhouettes stay still under recorded wind', rMats.length > 0 && eq(rMats, rAfter) && rStats.draws === rStats2.draws && rStats.instances === rStats2.instances, 'region matrices unchanged', rStats.instances + ' clusters');
      layer.dispose();
    }
  } catch (e) { check('No exception in the plants layer test', false, 'no error', e.stack || e.message); }
  done();
})();
