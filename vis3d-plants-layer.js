/* vis3d-plants-layer.js — T45 (VISIBLE-001): the plants layer (VIEW-CONTRACT.md section 4).
 *
 * Contract — Owns: every plant and fungus drawn at ground level, and cell-level vegetation clusters at region level.
 * Reads: ctx (THREE, P, focus, level, tier, group, tile, groundY, heightAt, cellToLocal) and the pure surface core.
 * Writes: nothing but its own GPU objects; never the planet, its RNG, a save or a snapshot.
 *
 * Factory: createPlantsLayer(). vis3d.js imports this module and calls registerLayer(createPlantsLayer()) once;
 * gpt(astra) wires the ground attachment in vis3d-surface.js and retires its built-in plant and fungus instancing.
 * Ground budgets: 9 draws (<= 5 plant + <= 3 fungus species, 1 spare), 64000 triangles desktop / 30000 phone,
 * 320 instances, 16 MiB. Region budgets: 5 draws, 12000 triangles. Placement is deterministic from P.seed and the
 * species id (S.placeVegetation / S.placeFungi); frame() only sways, with no simulation step. T50: both plants
 * and fungi are drawn from the grown growth graph (PG.plantGrowth / PG.fungusGrowth); no descriptor geometry.
 */
import * as THREE from './vendor/three/three.module.min.js';
import { plantLatticeGeometry } from './vis3d-models.js';

const REGION_HALF = 12; // 24x24 cells round the focus (VIEW-CONTRACT.md section 3)
const TAU = Math.PI * 2;
const UP = new THREE.Vector3(0, 1, 0);
const SWAY_CALM = 0.12; // calm rows (windU = windV = 0) keep a small residual sway
const LEAN_PLANT = 0.12; // radians downwind for plants at full recorded wind
const LEAN_FUNGUS = 0.07; // radians downwind for fungi at full recorded wind
/* T63 seasons: colour and leaf count only, from the focus cell's recorded fields. */
const AUTUMN = [200, 124, 44], DRY = [176, 148, 92], SNOW = [236, 241, 247];
const mixRgb = (c, target, t) => [c[0] + (target[0] - c[0]) * t, c[1] + (target[1] - c[1]) * t, c[2] + (target[2] - c[2]) * t];
function seasonOf(P, k) {
  const N = P && P.W && P.H ? P.W * P.H : (P && P.N) || 0;
  const ok = Number.isInteger(k) && k >= 0 && k < N;
  const mean = ok && P.Tmean && Number.isFinite(P.Tmean[k]) ? P.Tmean[k] : null;
  const ts = ok && P.Ts && Number.isFinite(P.Ts[k]) ? P.Ts[k] : mean;
  const ice = ok && P.ice && Number.isFinite(P.ice[k]) ? P.ice[k] : 0;
  const soil = ok && P.soil && Number.isFinite(P.soil[k]) ? P.soil[k] : 1;
  const deficit = mean === null || ts === null ? 0 : Math.max(0, mean - ts);
  const cold = Math.max(0, Math.min(1, deficit / 12));
  return {
    cold, turn: Math.min(1, cold / 0.6),
    snow: ice > 0.3 ? Math.min(1, (ice - 0.3) / 0.4) : 0,
    dry: soil < 0.3 ? Math.min(1, (0.3 - soil) / 0.3) : 0
  };
}
function tintGrowth(G, target, t) {
  if (!(t > 0)) return;
  const paint = c => { const m = mixRgb(c, target, t); c[0] = m[0]; c[1] = m[1]; c[2] = m[2]; };
  for (const key of ['segments', 'knots', 'caps', 'sheets', 'berries']) for (const item of G[key] || []) if (item.color) paint(item.color);
}
/* Deciduous leaves turn and thin as Ts falls below Tmean; low soil dries the tint; ice above 0.3 adds snow. */
function applySeason(G, sp, season) {
  if (!G) return;
  if (sp && sp.leafType === 'deciduous' && season.cold > 0 && G.sheets && G.sheets.length) {
    for (const s of G.sheets) { const m = mixRgb(s.color, AUTUMN, season.turn); s.color[0] = m[0]; s.color[1] = m[1]; s.color[2] = m[2]; }
    const keep = Math.max(1, Math.round(G.sheets.length * (1 - 0.65 * season.cold)));
    if (keep < G.sheets.length) {
      for (const s of G.sheets.splice(keep)) G.triangles -= s.kind === 'needle' ? 3 : 2;
    }
  }
  tintGrowth(G, DRY, season.dry * 0.55);
  tintGrowth(G, SNOW, season.snow * 0.75);
}

/* T79: read the recorded prevailing wind for the focus cell's latitude row (windU east, windV north).
   Local +x is east and local -z is north, so the local wind direction is (windU, -windV). Read only. */
function windOf(P, k, out) {
  const W = P && P.W, H = P && P.H;
  const row = W && H ? Math.max(0, Math.min(H - 1, (k / W) | 0)) : 0;
  const wu = P && P.windU && Number.isFinite(P.windU[row]) ? P.windU[row] : 0;
  const wv = P && P.windV && Number.isFinite(P.windV[row]) ? P.windV[row] : 0;
  const wm = Math.hypot(wu, wv);
  const wind = out || {};
  wind.strength = Math.min(1, wm);
  wind.x = wm > 0 ? wu / wm : 0;
  wind.z = wm > 0 ? -wv / wm : 1;
  return wind;
}

export function createPlantsLayer() {
  /* Resolved at build time, not factory time, so the layer may be created before the surface scripts load. */
  let S = null, PG = null;
  function libs() {
    S = S || (typeof window !== 'undefined' && window.Vis3DSurface) || null;
    PG = PG || (typeof window !== 'undefined' && window.Vis3DPlant) || null;
  }
  const mat4 = new THREE.Matrix4(), quat = new THREE.Quaternion(), euler = new THREE.Euler(), pos = new THREE.Vector3(), scl = new THREE.Vector3();
  const yawQ = new THREE.Quaternion(), tiltQ = new THREE.Quaternion(), windAxis = new THREE.Vector3();
  const color = new THREE.Color();

  let cur = null; // { level, group, meshes: [{ mesh, list, kind, sway }], geoms: [], mats: [], time, stats }

  function fail(msg) { throw new Error('plants layer: ' + msg); }

  function addMesh(group, geo, material, list, kind, sway, swayAmp, leanAmp) {
    const mesh = new THREE.InstancedMesh(geo, material, list.length);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.frustumCulled = false;
    mesh.userData.kind = kind;
    mesh.userData.layer = 'plants';
    group.add(mesh);
    const rec = { mesh, list, kind, sway, swayAmp, leanAmp };
    for (let i = 0; i < list.length; i++) {
      const q = list[i];
      if (q.tint) mesh.setColorAt(i, color.setRGB(q.tint, q.tint, q.tint));
    }
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    return rec;
  }

  /* T79: lean downwind from the focus row's recorded wind (windU east, windV north; local +x is east, -z is north).
     The row is read only, never written; calm rows keep a small residual sway and no lean. */
  function poseGround(rec, i, t, wind) {
    const q = rec.list[i];
    const strength = wind ? wind.strength : 0;
    const amp = rec.swayAmp * (SWAY_CALM + (1 - SWAY_CALM) * strength);
    const angle = rec.leanAmp * strength + Math.sin(t * rec.sway + q.phase) * amp;
    const dx = strength > 0 ? wind.x : 0, dz = strength > 0 ? wind.z : 1;
    windAxis.set(dz, 0, -dx); // up x downwind: a positive turn leans +Y toward (dx, 0, dz)
    yawQ.setFromAxisAngle(UP, q.rotY);
    tiltQ.setFromAxisAngle(windAxis, angle);
    quat.copy(tiltQ).multiply(yawQ);
    pos.set(q.x, q.y, q.z);
    scl.set(q.scale, q.scale, q.scale);
    mat4.compose(pos, quat, scl);
    rec.mesh.setMatrixAt(i, mat4);
  }

  function buildGround(ctx) {
    const P = ctx.P, k = ctx.focus, tier = ctx.tier || 'high';
    const prof = S.tierProfile(tier), group = ctx.group;
    const wind = windOf(P, k);
    const win = S.terrainWindow(P, k, prof.grid);
    const groundY = ctx.groundY || ((x, z) => S.heightAtWorld(win, x, z));
    const seed = (P.p && P.p.seed) | 0;
    const season = seasonOf(P, k);
    const geoms = [], meshes = [], mats = [];
    const plants = S.placeVegetation(P, k, tier);
    const fungi = S.placeFungi(P, k, tier);
    /* T87: the declared ground budget is read from ctx.budget (64000 desktop, 30000 phone); ctx.triBudget from
       the surface may lower it further to keep the whole surface inside its tier. build() trims to triCap.
       A low-tier desktop window takes the 30000 phone figure on purpose. */
    const decl = ctx.budget || {};
    const phoneBudget = tier === 'low' || ctx.phone;
    const fallback = phoneBudget ? 30000 : 64000;
    const declared = Number.isFinite(phoneBudget ? decl.trisPhone : decl.tris) ? (phoneBudget ? decl.trisPhone : decl.tris) : fallback;
    const hardCap = Math.max(1, Math.floor(declared));
    const triCap = Math.max(1, Math.min(hardCap, Number.isFinite(ctx.triBudget) ? Math.floor(ctx.triBudget) : hardCap));
    /* T45-F13: keep a small share of the triangle budget for fungi before plants take the rest; unused plant
       budget falls through to fungi. A fungi-free tile gives plants the whole budget. */
    const fungiReserve = fungi.length ? Math.max(1, Math.floor(triCap * 0.125)) : 0;
    const plantAlloc = Math.max(0, triCap - fungiReserve);
    const matGround = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0, flatShading: true, side: THREE.DoubleSide });
    const matFungus = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.86, metalness: 0, flatShading: true, side: THREE.DoubleSide });
    mats.push(matGround, matFungus);
    const triOf = g => (g.index ? g.index.count : g.attributes.position.count) / 3;

    const build = (items, cap, kind, maxSpecies, triAlloc) => {
      const by = new Map();
      for (const q of items) { const id = q.sp.id; let a = by.get(id); if (!a) by.set(id, a = []); a.push(q); }
      /* Highest instance counts first, at most maxSpecies meshes, so the draw budget holds in a species-rich world. */
      const groups = [...by.entries()].sort((a, b) => (b[1].length - a[1].length) || (a[0] - b[0])).slice(0, maxSpecies);
      let total = 0, left = Math.max(0, triAlloc);
      for (const [id, raw] of groups) {
        if (total >= cap || left <= 0) break;
        const sp = raw[0].sp;
        /* T50: fungi grow from the same growth grammar as plants; no descriptor geometry path. */
        let geo = null;
        if (PG) {
          const growth = kind === 'plant' ? PG.plantGrowth(sp, tier) : PG.fungusGrowth(sp, tier);
          if (kind === 'plant') applySeason(growth, sp, season); // T63: colour and leaf count only
          geo = plantLatticeGeometry(growth);
        }
        if (!geo) continue;
        /* Trim instances so the layer never draws more triangles than its allocation allows. */
        const triPer = triOf(geo), room = Math.min(cap - total, Math.floor(left / Math.max(1, triPer)));
        if (room <= 0) { geo.dispose(); continue; }
        const take = raw.slice(0, room);
        geoms.push(geo);
        const list = take.map((q, i) => {
          const tint = 0.9 + 0.2 * S.hash(seed, sp.id * (kind === 'plant' ? 97 : 89) + i);
          return { x: q.x, z: q.z, y: groundY(q.x, q.z), rotX: 0, rotY: q.rot, rotZ: 0, scale: q.scale, phase: q.phase, tint };
        });
        meshes.push(addMesh(group, geo, kind === 'plant' ? matGround : matFungus, list, kind, kind === 'plant' ? 1.3 : 0.9, kind === 'plant' ? 0.018 : 0.012, kind === 'plant' ? LEAN_PLANT : LEAN_FUNGUS));
        total += list.length;
        left -= triPer * list.length;
      }
      return { n: total, tris: Math.max(0, triAlloc) - left };
    };
    const bp = build(plants, 260, 'plant', 5, plantAlloc);
    const bf = build(fungi, 60, 'fungus', 3, Math.max(0, triCap - bp.tris));
    const nPlants = bp.n, nFungi = bf.n;
    const inst = nPlants + nFungi;
    let tris = 0;
    for (const rec of meshes) tris += triOf(rec.mesh.geometry) * rec.list.length;
    const level = 'ground';
    cur = {
      level, group, meshes, geoms, mats, time: 0, wind, focus: k,
      stats: { level, draws: meshes.length, instances: inst, triangles: tris, species: meshes.length, dropped: (plants.length - nPlants) + (fungi.length - nFungi), budgetTris: triCap }
    };
  }

  function buildRegion(ctx) {
    const P = ctx.P, k = ctx.focus, group = ctx.group;
    const W = P.W, H = P.H, ki = k % W, kj = (k / W) | 0;
    const species = P.species || [];
    const seed = (P.p && P.p.seed) | 0;
    const cell = S.SIZE / 9; // close-up units per cell (VIEW-CONTRACT.md section 1)
    const triOf = g => (g.index ? g.index.count : g.attributes.position.count) / 3;
    /* One cluster per cell, coloured by the dominant plant lineage recorded there (SPEC-LIFE section 5). */
    const cells = new Map(), count = new Map();
    let dropped = 0, skipped = 0;
    for (let dj = -REGION_HALF; dj <= REGION_HALF; dj++) {
      const j = Math.min(H - 1, Math.max(0, kj + dj));
      if (j !== kj + dj) { skipped++; continue; }
      for (let di = -REGION_HALF; di <= REGION_HALF; di++) {
        const i = ((ki + di) % W + W) % W, kk = j * W + i;
        if (P.elev && P.elev[kk] <= 0) { skipped++; continue; }
        let best = null, bc = 0.02;
        for (const sp of species) {
          const c = sp.cover ? sp.cover[kk] : 0;
          if (c > bc) { bc = c; best = sp; }
        }
        if (!best) { skipped++; continue; }
        let a = cells.get(best); if (!a) cells.set(best, a = []);
        a.push({ i, j, cover: Math.min(1, bc), sp: best });
        count.set(best, (count.get(best) || 0) + 1);
      }
    }
    /* Keep the five best-covered lineages so the layer stays inside its 5-draw region budget. */
    const ranked = [...cells.entries()].sort((a, b) => (count.get(b[0]) - count.get(a[0])) || (a[0].id - b[0].id));
    const keep = ranked.slice(0, 5);
    for (const [sp, list] of ranked.slice(5)) dropped += list.length;
    const geoms = [], meshes = [], mats = [];
    let cap = 12000;
    if (Number.isFinite(ctx.triBudget)) cap = Math.min(cap, Math.floor(ctx.triBudget));
    if (ctx.budget && Number.isFinite(ctx.budget.tris)) cap = Math.min(cap, Math.floor(ctx.budget.tris));
    cap = Math.max(0, cap);
    let drawCap = 5;
    if (ctx.budget && Number.isFinite(ctx.budget.draws)) drawCap = Math.min(drawCap, Math.floor(ctx.budget.draws));
    drawCap = Math.max(0, drawCap);
    const matCluster = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0, flatShading: true, side: THREE.DoubleSide });
    mats.push(matCluster);
    let inst = 0, tris = 0, triLeft = cap;
    for (const [sp, list] of keep) {
      if (meshes.length >= drawCap || triLeft <= 0) { dropped += list.length; continue; }
      /* T61: one small grown silhouette per lineage from the growth grammar (low detail, colours as at ground). */
      const geo = plantLatticeGeometry(PG.plantGrowth(sp, 'low'));
      if (!geo) { dropped += list.length; continue; }
      const triPer = triOf(geo);
      const room = Math.min(list.length, Math.floor(triLeft / Math.max(1, triPer)));
      if (room <= 0) { geo.dispose(); dropped += list.length; continue; }
      const ordered = list.slice().sort((a, b) => (b.cover - a.cover) || (a.j - b.j) || (a.i - b.i));
      const keepCells = ordered.slice(0, room);
      if (keepCells.length < list.length) dropped += list.length - keepCells.length;
      geo.computeBoundingBox();
      const bb = geo.boundingBox || { min: { x: 0, y: 0, z: 0 }, max: { x: 0, y: 0, z: 1 } };
      const gh = Math.max(1e-6, bb.max.y - bb.min.y), gw = Math.max(1e-6, Math.max(bb.max.x - bb.min.x, bb.max.z - bb.min.z));
      const recs = [];
      for (let n = 0; n < keepCells.length; n++) {
        const c = keepCells[n], p = ctx.cellToLocal(c.i, c.j);
        const h = (0.55 + 1.25 * c.cover) * cell; // silhouette height in close-up units
        const scale = Math.min(h / gh, (0.9 * cell) / gw);
        const tint = 0.9 + 0.2 * S.hash(seed, sp.id * 97 + n); // same tint expression as the ground plants
        recs.push({ x: p.x, y: p.y - bb.min.y * scale, z: p.z, rotY: S.hash(seed, c.i * 7 + c.j * 13) * TAU, scale, tint });
      }
      geoms.push(geo);
      const mesh = new THREE.InstancedMesh(geo, matCluster, recs.length);
      mesh.instanceMatrix.setUsage(THREE.StaticDrawUsage);
      mesh.frustumCulled = false;
      mesh.userData.kind = 'plantCluster';
      mesh.userData.layer = 'plants';
      for (let n = 0; n < recs.length; n++) {
        const q = recs[n];
        quat.setFromEuler(euler.set(0, q.rotY, 0));
        pos.set(q.x, q.y, q.z); scl.set(q.scale, q.scale, q.scale);
        mat4.compose(pos, quat, scl); mesh.setMatrixAt(n, mat4);
        mesh.setColorAt(n, color.setRGB(q.tint, q.tint, q.tint));
      }
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      group.add(mesh);
      meshes.push({ mesh, list: recs, kind: 'cluster', sway: 0, swayAmp: 0, leanAmp: 0 });
      inst += recs.length;
      tris += triPer * recs.length;
      triLeft -= triPer * recs.length;
    }
    cur = {
      level: 'region', group, meshes, geoms, mats, time: 0,
      stats: { level: 'region', draws: meshes.length, instances: inst, triangles: tris, species: meshes.length, dropped, skipped }
    };
  }

  function dispose() {
    if (!cur) return;
    for (const rec of cur.meshes) {
      if (cur.group) cur.group.remove(rec.mesh);
      rec.mesh.dispose();
    }
    for (const g of cur.geoms) g.dispose();
    for (const m of cur.mats) m.dispose();
    cur = null;
  }

  function build(ctx) {
    if (!ctx || !ctx.group || !ctx.P) fail('build needs ctx.group and ctx.P');
    libs();
    if (!S) fail('window.Vis3DSurface is not loaded');
    if (!PG) fail('window.Vis3DPlant is not loaded');
    dispose();
    if (ctx.level === 'ground') buildGround(ctx);
    else if (ctx.level === 'region') buildRegion(ctx);
    else fail('unknown level ' + ctx.level);
    /* First pose is written at build so a frame is never needed for the layer to be valid. */
    if (cur && cur.level === 'ground') {
      for (const rec of cur.meshes) {
        for (let i = 0; i < rec.list.length; i++) poseGround(rec, i, 0, cur.wind);
        rec.mesh.instanceMatrix.needsUpdate = true;
      }
    }
    return cur.stats;
  }

  function frame(ctx, snap, dt) {
    /* Read snap only (never used to step); animate sway from presentation time. */
    if (!cur) return;
    if (cur.level !== 'ground') return;
    const P = (snap && snap.planet) || (ctx && ctx.P);
    if (P) windOf(P, cur.focus, cur.wind);
    cur.time += Math.min(0.1, Math.max(0, dt || 0));
    const t = cur.time;
    for (const rec of cur.meshes) {
      for (let i = 0; i < rec.list.length; i++) poseGround(rec, i, t, cur.wind);
      rec.mesh.instanceMatrix.needsUpdate = true;
    }
  }

  return {
    id: 'plants',
    owner: 'freebuff',
    levels: ['region', 'ground'],
    budget: {
      ground: { draws: 9, tris: 64000, trisPhone: 30000, instances: 320, gpuMiB: 16 },
      region: { draws: 5, tris: 12000 }
    },
    build,
    frame,
    dispose,
    stats() { return cur ? Object.assign({}, cur.stats) : { level: null, draws: 0, instances: 0, triangles: 0, species: 0 }; }
  };
}
