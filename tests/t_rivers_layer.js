// T64 rivers layer (VISIBLE-001, VIEW-CONTRACT.md section 4), checked without a browser.
//  1. Shape: id 'rivers', owner freebuff, levels region and ground, agreed budgets.
//  2. Region: ribbons only from cells with recorded P.flow above 6000, from cell centre to the
//     downhill neighbour, y from ctx.cellToLocal, width grows with log flow, longitude wrap and
//     clipped poles, radius window, 2 draws / 4000 triangles.
//  3. Purity and budgets: no planet RNG, arrays untouched, deterministic, triangle cap trims
//     highest-flow ribbons first, zero budget draws nothing, dispose frees geometry and material.
//  4. Ground: 9x9 tile around focus, 2 draws / 8000 triangles, same trimming.
const path = require('path'), { pathToFileURL } = require('url');
const T = require('./lib.js'), { check, num, done } = T;
const W = 12, H = 8, N = W * H, cell = 2;
const RIVER_MIN = 6000;

function blank(extra) {
  const flow = new Float32Array(N).fill(3000);
  const elev = new Float32Array(N).fill(420);
  const down = new Int32Array(N).fill(-1);
  return Object.assign({ W, H, N, p: { seed: 13 }, flow, elev, down }, extra || {});
}
// A river along row j=3 from i=10 across the seam to i=3, then the sea at i=4.
const CHAIN = [[10, 7000, 350], [11, 9000, 320], [0, 12000, 300], [1, 16000, 270], [2, 22000, 240], [3, 30000, 200]];
const OCEAN = [4, -200];
function chainWorld(extra) {
  const P = blank(extra);
  P.flow[3 * W + 4] = 0; P.elev[3 * W + 4] = OCEAN[1]; P.down[3 * W + 4] = -1;
  CHAIN.forEach(([i, f, e], n) => {
    const k = 3 * W + i; P.flow[k] = f; P.elev[k] = e;
    const next = n + 1 < CHAIN.length ? CHAIN[n + 1][0] : OCEAN[0];
    P.down[k] = 3 * W + next;
  });
  return P;
}
const K = 3 * W + 0; // focus on the seam row
function ctxFor(P, k, level, group, extra) {
  const ki = k % P.W, kj = (k / P.W) | 0;
  return Object.assign({
    THREE: null, P, focus: k, level, tier: 'high', group,
    cellToLocal(i, j) {
      let di = i - ki;
      if (di > P.W / 2) di -= P.W;
      if (di < -P.W / 2) di += P.W;
      return { x: di * cell, y: 1 + 0.5 * j + 0.125 * i, z: (j - kj) * cell };
    }
  }, extra || {});
}
function ribbonList(group) {
  const out = [];
  for (const mesh of group.children) {
    const pos = mesh.geometry && mesh.geometry.attributes && mesh.geometry.attributes.position;
    if (!pos) continue;
    for (let r = 0; r < pos.count; r += 6) {
      const s0 = { x: pos.getX(r), y: pos.getY(r), z: pos.getZ(r) };
      const d0 = { x: pos.getX(r + 1), y: pos.getY(r + 1), z: pos.getZ(r + 1) };
      const s1 = { x: pos.getX(r + 2), y: pos.getY(r + 2), z: pos.getZ(r + 2) };
      const d1 = { x: pos.getX(r + 5), y: pos.getY(r + 5), z: pos.getZ(r + 5) };
      const p0 = { x: (s0.x + s1.x) / 2, y: (s0.y + s1.y) / 2, z: (s0.z + s1.z) / 2 };
      const p1 = { x: (d0.x + d1.x) / 2, y: (d0.y + d1.y) / 2, z: (d0.z + d1.z) / 2 };
      out.push({ s0, d0, s1, d1, p0, p1, w0: Math.hypot(s0.x - s1.x, s0.z - s1.z), w1: Math.hypot(d0.x - d1.x, d0.z - d1.z) });
    }
  }
  return out;
}
const mid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z: (a.z + b.z) / 2 });
const r3 = v => Math.round(v * 1000) / 1000;
const key = p => [r3(p.x), r3(p.y), r3(p.z)].join(',');
const widthOf = flow => cell * Math.min(0.45, 0.10 + 0.14 * Math.max(0, Math.log10(Math.max(flow, RIVER_MIN) / RIVER_MIN)));
const srcCell = (rib, P, k) => {
  const ki = k % P.W, kj = (k / P.W) | 0;
  const i = (((ki + Math.round(rib.p0.x / cell)) % P.W) + P.W) % P.W;
  const j = kj + Math.round(rib.p0.z / cell);
  return j * P.W + i;
};

(async () => {
  try {
    const THREE = await import(pathToFileURL(path.join(T.GAME, 'vendor/three/three.module.min.js')).href);
    const L = await import(pathToFileURL(path.join(T.GAME, 'vis3d-rivers-layer.js')).href);
    const layer = L.createRiversLayer();

    /* 1 — shape and budgets */
    {
      check('The rivers layer id is rivers and the owner is freebuff', layer.id === 'rivers' && layer.owner === 'freebuff', 'rivers / freebuff', layer.id + ' / ' + layer.owner);
      check('The rivers layer serves region and ground levels', Array.isArray(layer.levels) && layer.levels.join(',') === 'region,ground', 'region,ground', layer.levels && layer.levels.join(','));
      const b = layer.budget;
      check('Region budget is 2 draws and 4000 triangles', b.region.draws === 2 && b.region.tris === 4000, '2 / 4000', JSON.stringify(b.region));
      check('Ground budget is 2 draws and 8000 triangles', b.ground.draws === 2 && b.ground.tris === 8000, '2 / 8000', JSON.stringify(b.ground));
      check('build, frame and dispose are functions and stats starts empty', typeof layer.build === 'function' && typeof layer.frame === 'function' && typeof layer.dispose === 'function' && layer.stats().draws === 0, '3 functions, empty stats', layer.stats().draws);
    }

    /* 2 — region build on a stub ctx */
    const P = chainWorld();
    P.rand = () => { throw new Error('planet RNG used'); };
    {
      const { groundRivers } = await import(pathToFileURL(path.join(T.GAME,'vis3d-current.js')).href);
      const current=groundRivers(),p=chainWorld(),group=new THREE.Group();
      const ctx=ctxFor(p,K,'ground',group,{THREE});
      current.build(ctx);
      const m=group.children[0],pos=m.geometry.attributes.position.array.slice();
      const sh={uniforms:{},vertexShader:'#include <begin_vertex>',fragmentShader:'#include <color_fragment>'};
      m.material.onBeforeCompile(sh);
      current.frame(ctx,null,.05);
      check('T65 animates only the ground material on the six original ribbons',
        current.stats().ribbons===6&&sh.uniforms.riverTime.value===.05&&
        pos.every((x,i)=>x===m.geometry.attributes.position.array[i]),'6, .05',current.stats().ribbons);
      p.flow.fill(0);p.step_=1;current.frame(ctx,null,.05);
      check('T65 releases vanished rivers on the next recorded step',!group.children.length,'0',group.children.length);
      current.dispose();
    }
    const flow0 = P.flow.slice(), elev0 = P.elev.slice(), down0 = P.down.slice();
    let g = new THREE.Group(), threw = '';
    try { layer.build(ctxFor(P, K, 'region', g)); } catch (e) { threw = e.message; }
    check('Region build runs on a stub ctx and does not call the planet RNG', threw === '', 'no throw', threw || 'ok');
    const st = layer.stats(), mesh = g.children[0];
    check('Region rivers draw at most 2 tagged Mesh draws', st.draws >= 1 && st.draws <= 2 && g.children.length === st.draws && g.children.every(m => m.isMesh && !m.isInstancedMesh && m.userData.layer === 'rivers' && m.userData.kind === 'river'), '1..2 tagged Mesh', st.draws + ' draws');
    check('Region rivers stay at or below 4000 triangles', st.triangles > 0 && st.triangles <= 4000, '<= 4000', st.triangles);
    check('Six river cells give six two-triangle ribbons', st.ribbons === 6 && st.triangles === 12 && mesh.geometry.attributes.position.count === 36 && mesh.geometry.index === null, '6 ribbons / 12 tris', st.ribbons + ' / ' + st.triangles);
    num('rivers_region_ribbons', st.ribbons); num('rivers_region_tris', st.triangles);

    const ribs = ribbonList(g), c = ctxFor(P, K, 'region', new THREE.Group());
    const exp = CHAIN.map(([i]) => { const k = 3 * W + i, d = P.down[k]; return { k, f: P.flow[k], d, p0: c.cellToLocal(i, 3), p1: c.cellToLocal(d % W, (d / W) | 0) }; });
    const find = e => ribs.find(r => key(mid(r.p0, r.p1)) === key(mid(e.p0, e.p1)));
    check('Each ribbon runs from its river cell centre to its recorded downhill neighbour', exp.every(e => { const r = find(e); return r && Math.hypot(r.p0.x - e.p0.x, r.p0.z - e.p0.z) < 1e-5 && Math.hypot(r.p1.x - e.p1.x, r.p1.z - e.p1.z) < 1e-5; }), 'cell centre to P.down', ribs.length + ' ribbons');
    check('The seam ribbon connects i=11 to i=0 across the wrap, one cell apart', (() => { const r = find(exp[1]); return r && Math.abs(r.p1.x - r.p0.x) === cell; })(), 'one cell across the seam', find(exp[1]) && (find(exp[1]).p1.x - find(exp[1]).p0.x));
    check('Every ribbon vertex takes its y from ctx.cellToLocal on the ground', exp.every(e => { const r = find(e); return r && Math.abs(r.s0.y - e.p0.y) < 1e-5 && Math.abs(r.s1.y - e.p0.y) < 1e-5 && Math.abs(r.d0.y - e.p1.y) < 1e-5 && Math.abs(r.d1.y - e.p1.y) < 1e-5; }), 'endpoint y from cellToLocal', ribs.length + ' checked');
    const wok = exp.every(e => Math.abs(find(e).w0 - widthOf(e.f)) < 1e-4);
    const ordered = exp.slice().sort((a, b) => a.f - b.f).map(e => find(e).w0);
    const grows = ordered.every((w, i) => i === 0 || w > ordered[i - 1]);
    check('Ribbon width follows log flow and grows downstream', wok && grows, 'log10(flow/6000)', ordered.map(v => r3(v)).join(' < '));
    check('The coastal ribbon keeps its width at the sea and does not thin', Math.abs(find(exp[5]).w1 - find(exp[5]).w0) < 1e-4, 'w1 = w0', r3(find(exp[5]).w0) + ' / ' + r3(find(exp[5]).w1));
    const col = mesh.geometry.attributes.color;
    check('Ribbon vertices carry vertex colours in 0..1', !!col && col.count === mesh.geometry.attributes.position.count && Array.from(col.array).every(v => v >= 0 && v <= 1), 'colours per vertex', col ? col.count : 0);

    /* 3 — purity, threshold, wrap, budgets, dispose */
    const posBefore = Array.from(mesh.geometry.attributes.position.array);
    let frameErr = '';
    try { layer.frame(ctxFor(P, K, 'region', g), { planet: P }, 0.016); } catch (e) { frameErr = e.message; }
    const sameArr = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
    check('The recorded flow, elev and down arrays are untouched by build and frame', sameArr(flow0, P.flow) && sameArr(elev0, P.elev) && sameArr(down0, P.down), 'arrays unchanged', flow0.length + ' cells');
    check('frame neither moves the geometry nor throws', frameErr === '' && posBefore.every((v, i) => Math.abs(v - mesh.geometry.attributes.position.array[i]) < 1e-6), 'static', frameErr || 'ok');

    const P6000 = chainWorld(); P6000.flow[1 * W + 6] = 6000; P6000.elev[1 * W + 6] = 500;
    const g6000 = new THREE.Group(); layer.build(ctxFor(P6000, K, 'region', g6000));
    const ribs6000 = ribbonList(g6000);
    const P6001 = chainWorld(); P6001.flow[1 * W + 6] = 6001; P6001.elev[1 * W + 6] = 500;
    const g6001 = new THREE.Group(); layer.build(ctxFor(P6001, K, 'region', g6001));
    const ribs6001 = ribbonList(g6001);
    check('A cell at 6000 draws no ribbon; at 6001 it draws one more', ribs6000.length === 6 && ribs6001.length === 7, '6 at 6000, 7 at 6001', ribs6000.length + ' / ' + ribs6001.length);
    check('Every ribbon starts on a cell above the 6000 line', ribs6001.every(r => P6001.flow[srcCell(r, P6001, K)] > RIVER_MIN), 'all sources > 6000', ribs6001.map(r => P6001.flow[srcCell(r, P6001, K)]).sort((a, b) => a - b).join(','));

    const Pn = chainWorld(); Pn.down.fill(-1);
    const gn = new THREE.Group(); layer.build(ctxFor(Pn, K, 'region', gn));
    const recKeys = ribs.map(r => key(mid(r.p0, r.p1))).sort().join('|');
    const derKeys = ribbonList(gn).map(r => key(mid(r.p0, r.p1))).sort().join('|');
    check('Without recorded P.down the ribbons still follow increasing flow to the coast', layer.stats().ribbons === 6 && derKeys === recKeys, 'same six ribbons', derKeys === recKeys ? 'identical' : 'differ');
    const Palt = chainWorld(); Palt.down[3 * W + 0] = 2 * W + 0;
    const ga = new THREE.Group(); layer.build(ctxFor(Palt, K, 'region', ga));
    const altSrc = c.cellToLocal(0, 3), altRib = ribbonList(ga).find(r => Math.abs(r.p0.x - altSrc.x) < 1e-5 && Math.abs(r.p0.z - altSrc.z) < 1e-5);
    const altDest = c.cellToLocal(0, 2);
    check('When P.down is recorded the ribbon follows it', !!altRib && Math.abs(altRib.p1.x - altDest.x) < 1e-5 && Math.abs(altRib.p1.z - altDest.z) < 1e-5, 'to recorded P.down', altRib ? key(altRib.p1) : 'missing');

    const gr1 = new THREE.Group(); layer.build(ctxFor(P, K, 'region', gr1, { radius: 1 }));
    const r1 = layer.stats(), cells1 = ribbonList(gr1).map(r => srcCell(r, P, K)).sort((a, b) => a - b);
    check('A radius-1 region draws only the river cells inside its window', r1.ribbons === 3 && cells1.join(',') === [3 * W + 0, 3 * W + 1, 3 * W + 11].join(','), '3 inside window', r1.ribbons + ' ribbons');
    const Pp = blank(), gp = new THREE.Group();
    [[0, 7000, 300], [1, 8000, 280], [2, 9000, 260]].forEach(([i, f, e], n, arr) => { const k = i; Pp.flow[k] = f; Pp.elev[k] = e; Pp.down[k] = n + 1 < arr.length ? n + 1 : 3; });
    Pp.elev[3] = -50; Pp.flow[3] = 0; Pp.down[3] = -1;
    let poleErr = '';
    try { layer.build(ctxFor(Pp, 0, 'region', gp, { radius: 4 })); } catch (e) { poleErr = e.message; }
    check('A river along the polar row builds inside the clipped grid', poleErr === '' && layer.stats().ribbons === 3 && gp.children.length === 1, '3 ribbons, no throw', poleErr || layer.stats().ribbons + ' ribbons');

    const gA = new THREE.Group(), gB = new THREE.Group();
    layer.build(ctxFor(P, K, 'region', gA));
    const sA = layer.stats(), posA = Array.from(gA.children[0].geometry.attributes.position.array);
    layer.build(ctxFor(P, K, 'region', gB));
    const sB = layer.stats(), posB = Array.from(gB.children[0].geometry.attributes.position.array);
    check('Two builds of the same snapshot give identical ribbons', sA.draws === sB.draws && sA.triangles === sB.triangles && posA.length === posB.length && posA.every((v, i) => Math.abs(v - posB[i]) < 1e-9), 'identical geometry', posA.length + ' floats');
    check('A rebuild replaces the old set and leaves one populated group', gA.children.length === 0 && gB.children.length === 1, 'old 0, new 1', gA.children.length + ' / ' + gB.children.length);

    const gt = new THREE.Group(); layer.build(ctxFor(P, K, 'region', gt, { triBudget: 8 }));
    const sT = layer.stats(), ribsT = ribbonList(gt);
    const keptFlows = ribsT.map(r => P.flow[srcCell(r, P, K)]).sort((a, b) => a - b);
    check('A tight triangle budget trims ribbons to triBudget and counts the dropped ones', sT.triangles === 8 && sT.ribbons === 4 && sT.dropped === 2 && sT.budgetTris === 8 && gt.children[0].geometry.attributes.position.count === 24, '8 tris, 4 ribbons, 2 dropped', sT.triangles + ' tris, ' + sT.ribbons + ' ribbons');
    check('A tight budget keeps the widest (highest-flow) ribbons first', keptFlows.join(',') === '12000,16000,22000,30000', 'top four flows', keptFlows.join(','));
    const sb = new THREE.Group(); layer.build(ctxFor(P, K, 'region', sb, { budget: { draws: 2, tris: 4 } }));
    check('ctx.budget.tris lowers the cap as well', layer.stats().budgetTris === 4 && layer.stats().triangles === 4 && layer.stats().ribbons === 2, '4 tris, 2 ribbons', layer.stats().triangles + ' tris');
    const sd = new THREE.Group(); layer.build(ctxFor(P, K, 'region', sd, { budget: { draws: 0, tris: 4000 } }));
    check('ctx.budget.draws 0 draws nothing', layer.stats().draws === 0 && sd.children.length === 0 && layer.stats().triangles === 0, '0 draws', layer.stats().draws);
    const gz = new THREE.Group(); layer.build(ctxFor(P, K, 'region', gz, { triBudget: 0 }));
    check('A zero triangle budget draws nothing at region', layer.stats().draws === 0 && layer.stats().ribbons === 0 && gz.children.length === 0 && layer.stats().budgetTris === 0, 'nothing', layer.stats().draws);
    const Pend = blank(), gend = new THREE.Group(); layer.build(ctxFor(Pend, K, 'region', gend));
    check('A region with no cell above 6000 draws nothing', layer.stats().draws === 0 && layer.stats().ribbons === 0 && gend.children.length === 0, '0 draws', layer.stats().candidates + ' candidates');

    const gD = new THREE.Group(); layer.build(ctxFor(P, K, 'region', gD));
    const mD = gD.children[0]; let freedGeo = 0, freedMat = 0;
    mD.geometry.addEventListener('dispose', () => freedGeo++);
    mD.material.addEventListener('dispose', () => freedMat++);
    layer.dispose();
    check('dispose empties the group, frees geometry and material, and zeroes stats', gD.children.length === 0 && freedGeo === 1 && freedMat === 1 && layer.stats().draws === 0 && layer.stats().triangles === 0, 'freed both, empty group', freedGeo + ' geo / ' + freedMat + ' mat');

    /* 4 — ground build: 9x9 tile */
    const Pg = chainWorld(); Pg.rand = () => { throw new Error('planet RNG used'); };
    {
      const {groundRivers}=await import(pathToFileURL(path.join(T.GAME,'vis3d-current.js')).href);
      const current=groundRivers(),group=new THREE.Group();
      const ctx=ctxFor(Pg,K,'ground',group,{radius:12});
      current.build(ctx);const prior=group.children[0];
      current.build({...ctx,triBudget:0});
      check('T118 zero allowance removes the old current',prior&&!prior.parent&&!group.children.length&&current.stats().draws===0,'empty',group.children.length);
      current.dispose();
    }
    const gG = new THREE.Group(); let gErr = '';
    try { layer.build(ctxFor(Pg, K, 'ground', gG, { radius: 12 })); } catch (e) { gErr = e.message; }
    const sG = layer.stats();
    check('Ground build runs on a stub ctx and does not call the planet RNG', gErr === '', 'no throw', gErr || 'ok');
    check('Ground rivers draw at most 2 tagged Mesh draws', sG.level === 'ground' && sG.draws >= 1 && sG.draws <= 2 && gG.children.length === sG.draws && gG.children.every(m => m.isMesh && m.userData.layer === 'rivers'), 'ground 1..2 draws', sG.draws + ' draws');
    check('Ground rivers stay inside 8000 triangles and the 9x9 tile gives the six chain ribbons', sG.triangles === 12 && sG.ribbons === 6 && sG.triangles <= 8000, '6 ribbons / 12 tris', sG.ribbons + ' / ' + sG.triangles);
    num('rivers_ground_ribbons', sG.ribbons); num('rivers_ground_tris', sG.triangles);
    const gGT = new THREE.Group(); layer.build(ctxFor(Pg, K, 'ground', gGT, { triBudget: 4 }));
    const sGT = layer.stats(), gTFlows = ribbonList(gGT).map(r => Pg.flow[srcCell(r, Pg, K)]).sort((a, b) => a - b);
    check('Ground trims to triBudget and keeps the highest-flow ribbons', sGT.triangles === 4 && sGT.ribbons === 2 && sGT.dropped === 4 && gTFlows.join(',') === '22000,30000', '2 ribbons, top flows', sGT.triangles + ' tris, flows ' + gTFlows.join(','));
    const gGZ = new THREE.Group(); layer.build(ctxFor(Pg, K, 'ground', gGZ, { triBudget: 0 }));
    check('A zero triangle budget draws nothing at ground', layer.stats().draws === 0 && gGZ.children.length === 0, 'nothing', layer.stats().draws);

    /* Real recorded planet from the kept fixture: land river cells exist and both levels stay in budget. */
    {
      const { cur: real } = T.openFixture('settled.s2w.txt');
      let bestK = -1, bestF = 0, landRivers = 0;
      for (let k = 0; k < real.N; k++) if (real.flow[k] > RIVER_MIN && real.elev[k] > 0) { landRivers++; if (real.flow[k] > bestF) { bestF = real.flow[k]; bestK = k; } }
      const RW = real.W, rki = bestK % RW, rkj = (bestK / RW) | 0;
      const ctxReal = (level, group) => ({ THREE: null, P: real, focus: bestK, level, tier: 'high', group,
        cellToLocal(i, j) { let di = i - rki; if (di > RW / 2) di -= RW; if (di < -RW / 2) di += RW; return { x: di * cell, y: 0, z: (j - rkj) * cell }; } });
      const gR = new THREE.Group(); layer.build(ctxReal('region', gR));
      const sR = layer.stats(), realRibs = ribbonList(gR);
      const landOk = realRibs.length > 0 && realRibs.every(r => { const k = srcCell(r, real, bestK); return real.flow[k] > RIVER_MIN && real.elev[k] > 0; });
      check('On the settled fixture the region rivers build inside 4000 triangles from land cells', landRivers > 0 && sR.draws >= 1 && sR.draws <= 2 && sR.triangles > 0 && sR.triangles <= 4000 && landOk, '<= 4000 tris, land sources', landRivers + ' land river cells; ' + sR.ribbons + ' ribbons, ' + sR.triangles + ' tris');
      const gRG = new THREE.Group(); layer.build(ctxReal('ground', gRG));
      const sRG = layer.stats();
      check('On the settled fixture the ground rivers build inside 8000 triangles', sRG.draws >= 1 && sRG.draws <= 2 && sRG.triangles > 0 && sRG.triangles <= 8000 && sRG.ribbons > 0, '<= 8000 tris', sRG.ribbons + ' ribbons, ' + sRG.triangles + ' tris');
      num('rivers_fixture_region_tris', sR.triangles); num('rivers_fixture_ground_tris', sRG.triangles);
    }
    /* 5 — T83: change key keeps the mesh/material when window and record are unchanged */
    {
      const P = chainWorld();
      const g = new THREE.Group();
      const ctxWith = (group, shift) => {
        const c = ctxFor(P, K, 'region', group, { h: 0.5, radius: 12 });
        const base = ctxFor(P, K, 'region', group).cellToLocal;
        c.cellToLocal = (i, j) => { const p = base(i, j); p.y += shift || 0; return p; };
        return c;
      };
      layer.build(ctxWith(g, 0));
      const m1 = g.children[0], mat1 = m1.material, geo1 = m1.geometry, st1 = layer.stats();
      let matDisposed = 0; const origDispose = mat1.dispose;
      mat1.dispose = function () { matDisposed++; return origDispose.call(this); };
      let err = '';
      try { layer.build(ctxWith(g, 0)); } catch (e) { err = e.message; }
      check('T83: building twice with the same window and record keeps the mesh, geometry and material',
        err === '' && g.children.length === 1 && g.children[0] === m1 && m1.material === mat1 && m1.geometry === geo1 && matDisposed === 0 && layer.stats().ribbons === st1.ribbons && layer.stats().triangles === st1.triangles,
        'same mesh/material/geometry, no dispose', err || ('children ' + g.children.length + ', material disposed ' + matDisposed));

      const posA = Array.from(geo1.attributes.position.array);
      try { layer.build(ctxWith(g, 0.25)); } catch (e) { err = e.message; }
      const posB = Array.from(geo1.attributes.position.array);
      const moved = posB.some((v, i) => Math.abs(v - posA[i]) > 1e-6);
      const keptMesh = g.children.length === 1 && g.children[0] === m1 && m1.material === mat1 && m1.geometry === geo1 && matDisposed === 0;
      const keptStats = layer.stats();
      const fresh = new THREE.Group();
      try { layer.build(ctxWith(fresh, 0.25)); } catch (e) { err = e.message; }
      const posF = Array.from(fresh.children[0].geometry.attributes.position.array);
      const sameFresh = posB.length === posF.length && posB.every((v, i) => Math.abs(v - posF[i]) < 1e-6);
      check('T83: a same-key rebuild updates vertex heights in place when the projection changes, matching a fresh build',
        err === '' && moved && keptMesh && sameFresh, 'mesh kept, heights match fresh', err || ('moved ' + moved + ', kept ' + keptMesh + ', match ' + sameFresh));
      const freshStats = layer.stats();
      check('T83-F1: a same-key projection refresh reports the kept mesh triangle and ribbon counts',
        keptStats.triangles === keptStats.ribbons * 2 && keptStats.triangles === geo1.attributes.position.count / 3 &&
        freshStats.triangles === keptStats.triangles && freshStats.ribbons === keptStats.ribbons,
        'kept mesh counts match fresh build', keptStats.ribbons + ' ribbons / ' + keptStats.triangles + ' tris, mesh ' + geo1.attributes.position.count / 3 + ', fresh ' + freshStats.triangles);

      const m2 = fresh.children[0], mat2 = m2.material, geo2 = m2.geometry;
      P.flow[3 * W + 1] += 500;
      try { layer.build(ctxWith(fresh, 0.25)); } catch (e) { err = e.message; }
      const m3 = fresh.children[0];
      check('T83: a changed record (flow value) changes the key and rebuilds the mesh and material',
        err === '' && m3 !== m2 && m3.material !== mat2 && m3.geometry !== geo2 && fresh.children.length === 1 && layer.stats().triangles === 12,
        'new mesh and material after flow change', err || ('draws ' + layer.stats().draws + ', children ' + fresh.children.length));

      const m4 = fresh.children[0];
      const ctxWin = ctxFor(P, 3 * W + 2, 'region', fresh, { h: 0.5, radius: 12 });
      try { layer.build(ctxWin); } catch (e) { err = e.message; }
      check('T83: a changed window position (focus) changes the key and rebuilds the mesh',
        err === '' && fresh.children.length === 1 && fresh.children[0] !== m4 && layer.stats().ribbons > 0,
        'new mesh after focus change', err || ('children ' + fresh.children.length + ', ribbons ' + layer.stats().ribbons));
      layer.dispose();
    }
    /* T83-F3 / T94: a dense record over a wide region window exceeds 2000 ribbons; the rivers layer holds its own
       declared 4000-triangle budget even when the caller allows the general 12000 clamp. */
    {
      const bW = 80, bH = 40, bN = bW * bH;
      const dense = blank({ W: bW, H: bH, N: bN });
      dense.flow = new Float32Array(bN).fill(9000);
      dense.elev = new Float32Array(bN).fill(500);
      dense.down = new Int32Array(bN).fill(-1);
      for (let j = 0; j < bH; j++) for (let i = 0; i < bW - 1; i++) dense.down[j * bW + i] = j * bW + i + 1;
      const gD = new THREE.Group(), kD = 20 * bW + 20;
      let errD = '';
      try { layer.build(ctxFor(dense, kD, 'region', gD, { radius: 30, triBudget: 12000 })); } catch (e) { errD = e.message; }
      const sD = layer.stats();
      check('T83-F3: a dense region record is held to the rivers declared 4000-triangle budget, not the general 12000 clamp',
        errD === '' && gD.children.length === 1 && sD.candidates > 2000 && sD.ribbons === 2000 && sD.triangles === 4000 &&
        sD.dropped > 0 && sD.budgetTris === 4000 && sD.triangles <= 4000,
        'candidates > 2000, 2000 ribbons / 4000 tris', errD || ('candidates ' + sD.candidates + ', ' + sD.ribbons + ' ribbons, ' + sD.triangles + ' tris, budget ' + sD.budgetTris + ', dropped ' + sD.dropped));
      layer.dispose();
    }
    layer.dispose();
    check('After ground dispose the groups are empty', gG.children.length === 0 && gGT.children.length === 0, 'empty', gG.children.length + ' / ' + gGT.children.length);
  } catch (e) { check('No exception in the rivers layer test', false, 'no error', e.stack || e.message); }
  done();
})();
