/* vis3d-rivers-layer.js — T64 (VISIBLE-001): the rivers layer (VIEW-CONTRACT.md section 4).
 *
 * Contract — Owns: water ribbons along recorded river cells at region and ground level.
 * Reads: ctx (P, focus, level, tier, group, radius, triBudget, budget, cellToLocal).
 * Writes: nothing but its own GPU objects; never the planet, its RNG, a save or a snapshot.
 *
 * Factory: createRiversLayer(). Levels: region and ground.
 * A cell starts a ribbon when its recorded P.flow is above 6000, the globe tint's river line.
 * The ribbon runs from that cell's centre to its downhill neighbour: P.down[k] when recorded,
 * else the neighbour with the greatest recorded flow, else (at a coast or sink) the steepest
 * lower neighbour. Width grows with log10(flow / 6000) as a share of the local cell size, and
 * every vertex takes its y from ctx.cellToLocal, on the visible ground.
 * Region window: ctx.radius cells around focus (default 12), longitude wrapped, latitude clipped,
 * each cell once. Ground window: the 9x9 cell tile around focus.
 * Budgets: region 2 draws / 4000 triangles; ground 2 draws / 8000 triangles. ctx.triBudget and
 * ctx.budget may lower the triangle cap; zero draws nothing. No simulation step, no RNG, no animation.
 */
import * as THREE from './vendor/three/three.module.min.js';

const RIVER_MIN = 6000;
const REGION_HALF = 12;
const GROUND_HALF = 4;
const LIGHT = [120, 175, 220];
const DEEP = [36, 108, 186];
const f32 = new Float32Array(1), u32 = new Uint32Array(f32.buffer);

export function createRiversLayer() {
  let cur = null; // { level, group, mesh, geo, mat, stats }

  function fail(msg) { throw new Error('rivers layer: ' + msg); }
  const mod = (a, n) => ((a % n) + n) % n;

  /* T83: change key = window position (level, focus, radius, W, H) + the record the ribbons read
     (P.year/revision and flow/elev/down over the window plus one ring for downstream neighbours)
     + the budgets. A build with the same key keeps the mesh, geometry and material. */
  function recordHash(ctx, half) {
    const P = ctx.P, W = P.W, H = P.H, k = ctx.focus;
    let h1 = 0x811c9dc5, h2 = 0x9e3779b9;
    const mix = v => { h1 = Math.imul(h1 ^ (v >>> 0), 16777619) >>> 0; h2 = Math.imul(h2 ^ ((v << 16) | (v >>> 16)), 2246822519) >>> 0; };
    const mixNum = v => { if (!Number.isFinite(v)) { mix(0x7ff80000); return; } f32[0] = v; mix(u32[0]); };
    mix(W); mix(H); mix(k | 0); mix(half | 0);
    mix((P.year ?? ctx.revision ?? 0) | 0); mix(P.elev ? 1 : 0); mix(P.down ? 1 : 0);
    const ci = k % W, cj = (k / W) | 0, ext = half + 1;
    for (let dj = -ext; dj <= ext; dj++) {
      const j = cj + dj;
      if (j < 0 || j >= H) continue;
      for (let di = -ext; di <= ext; di++) {
        const kk = j * W + mod(ci + di, W);
        mixNum(P.flow[kk] || 0);
        if (P.elev) mixNum(P.elev[kk] || 0);
        if (P.down) mix((P.down[kk] | 0) || 0);
      }
    }
    return h1.toString(16) + ':' + h2.toString(16);
  }

  function keyOf(ctx, level, half, budgetTris, drawCap) {
    const P = ctx.P, N = P.W * P.H, k = ctx.focus;
    if (!Number.isInteger(k) || k < 0 || k >= N) fail('focus must be a cell in P');
    if (!P.flow || P.flow.length < N) fail('P.flow is required');
    return [level, k, half, P.W, P.H, P.year ?? ctx.revision ?? '', budgetTris, drawCap,
      ctx.budget && ctx.budget.draws, ctx.budget && ctx.budget.tris, recordHash(ctx, half)].join('|');
  }

  /* A small sample of ctx.cellToLocal: the projection changes with the relief blend (h) even when the
     window and record stay the same, so a kept mesh refreshes its vertex heights in place. */
  function projectionSig(ctx) {
    const P = ctx.P, W = P.W, H = P.H, k = ctx.focus, i = k % W, j = (k / W) | 0;
    const a = ctx.cellToLocal(i, j), b = ctx.cellToLocal((i + 1) % W, j);
    return [a.x, a.y, a.z, b.x, b.y, b.z].map(v => Number.isFinite(v) ? v.toPrecision(7) : 'x').join(',');
  }

  function widthOf(flow, cell) {
    const t = Math.max(0, Math.log10(Math.max(flow, RIVER_MIN) / RIVER_MIN));
    return cell * Math.min(0.45, 0.10 + 0.14 * t);
  }

  function colourAt(flow, out) {
    const t = Math.min(1, Math.max(0, Math.log10(Math.max(flow, RIVER_MIN) / RIVER_MIN) / 1.2));
    out[0] = (LIGHT[0] + (DEEP[0] - LIGHT[0]) * t) / 255;
    out[1] = (LIGHT[1] + (DEEP[1] - LIGHT[1]) * t) / 255;
    out[2] = (LIGHT[2] + (DEEP[2] - LIGHT[2]) * t) / 255;
  }

  function downstream(P, k) {
    const W = P.W, H = P.H, i = k % W, j = (k / W) | 0;
    const down = P.down;
    if (down && down.length > k) {
      const d = down[k];
      if (Number.isInteger(d) && d >= 0 && d < W * H && d !== k) return d;
    }
    let best = -1, bestFlow = -Infinity, bestElev = Infinity;
    for (let dj = -1; dj <= 1; dj++) {
      const jj = j + dj;
      if (jj < 0 || jj >= H) continue;
      for (let di = -1; di <= 1; di++) {
        if (!di && !dj) continue;
        const ii = mod(i + di, W), kk = jj * W + ii;
        const f = P.flow[kk] || 0, e = P.elev ? P.elev[kk] : 0;
        if (f > bestFlow || (f === bestFlow && (e < bestElev || (e === bestElev && (best < 0 || kk < best))))) {
          best = kk; bestFlow = f; bestElev = e;
        }
      }
    }
    if (best < 0) return -1;
    if (bestFlow >= P.flow[k]) return best;
    /* No neighbour carries more flow: take the steepest lower neighbour (usually the coast). */
    if (!P.elev) return -1;
    let low = -1, lowElev = P.elev[k];
    for (let dj = -1; dj <= 1; dj++) {
      const jj = j + dj;
      if (jj < 0 || jj >= H) continue;
      for (let di = -1; di <= 1; di++) {
        if (!di && !dj) continue;
        const kk = jj * W + mod(i + di, W), e = P.elev[kk];
        if (e < lowElev || (e === lowElev && low >= 0 && kk < low)) { low = kk; lowElev = e; }
      }
    }
    return low;
  }

  function cellSpacing(ctx, i, j) {
    const W = ctx.P.W;
    const p = ctx.cellToLocal(i, j), q = ctx.cellToLocal(mod(i + 1, W), j);
    const d = Math.hypot(q.x - p.x, q.z - p.z);
    return Number.isFinite(d) && d > 1e-6 ? d : 1;
  }

  function collect(ctx, half) {
    const P = ctx.P, W = P.W, H = P.H, N = W * H, k = ctx.focus;
    if (!Number.isInteger(k) || k < 0 || k >= N) fail('focus must be a cell in P');
    if (!P.flow || P.flow.length < N) fail('P.flow is required');
    const ci = k % W, cj = (k / W) | 0;
    const width = Math.min(W, 2 * half + 1);
    const seen = new Set(), out = [];
    for (let dj = -half; dj <= half; dj++) {
      const j = cj + dj;
      if (j < 0 || j >= H) continue;
      for (let x = 0; x < width; x++) {
        const i = mod(ci - half + x, W), kk = j * W + i;
        if (seen.has(kk)) continue;
        seen.add(kk);
        if (P.flow[kk] <= RIVER_MIN) continue;
        if (P.elev && P.elev[kk] <= 0) continue; // rivers are land water; the sea has its own material
        const d = downstream(P, kk);
        if (d < 0) continue;
        out.push({ k: kk, d, i, j, di: d % W, dj: (d / W) | 0, flow: P.flow[kk] });
      }
    }
    return out;
  }

  function fillGeometry(list, ctx, reuse) {
    const P = ctx.P, positions = [], colors = [], c0 = [0, 0, 0], c1 = [0, 0, 0];
    let ribbons = 0;
    const put = (x, y, z, c) => { positions.push(x, y, z); colors.push(c[0], c[1], c[2]); };
    for (const seg of list) {
      const p0 = ctx.cellToLocal(seg.i, seg.j), p1 = ctx.cellToLocal(seg.di, seg.dj);
      const dx = p1.x - p0.x, dz = p1.z - p0.z, len = Math.hypot(dx, dz);
      if (!(len > 1e-9)) continue;
      const nx = -dz / len, nz = dx / len;
      const f1 = P.flow[seg.d] >= seg.flow ? P.flow[seg.d] : seg.flow;
      const w0 = widthOf(seg.flow, cellSpacing(ctx, seg.i, seg.j));
      const w1 = Math.max(w0, widthOf(f1, cellSpacing(ctx, seg.di, seg.dj)));
      const s0x = p0.x + nx * w0 / 2, s0z = p0.z + nz * w0 / 2;
      const s1x = p0.x - nx * w0 / 2, s1z = p0.z - nz * w0 / 2;
      const d0x = p1.x + nx * w1 / 2, d0z = p1.z + nz * w1 / 2;
      const d1x = p1.x - nx * w1 / 2, d1z = p1.z - nz * w1 / 2;
      colourAt(seg.flow, c0); colourAt(f1, c1);
      /* Corners: s0 = source +, s1 = source -, d0 = downstream +, d1 = downstream -. */
      put(s0x, p0.y, s0z, c0); put(d0x, p1.y, d0z, c1); put(s1x, p0.y, s1z, c0);
      put(s1x, p0.y, s1z, c0); put(d0x, p1.y, d0z, c1); put(d1x, p1.y, d1z, c1);
      ribbons++;
    }
    if (!ribbons) return { geo: reuse || null, ribbons: 0, triangles: 0 };
    const posArr = new Float32Array(positions), colArr = new Float32Array(colors);
    let geo = reuse;
    if (geo) {
      const pa = geo.getAttribute('position'), ca = geo.getAttribute('color');
      if (pa && ca && pa.array.length === posArr.length && ca.array.length === colArr.length) {
        pa.array.set(posArr); pa.needsUpdate = true;
        ca.array.set(colArr); ca.needsUpdate = true;
      } else {
        geo.setAttribute('position', new THREE.Float32BufferAttribute(posArr, 3));
        geo.setAttribute('color', new THREE.Float32BufferAttribute(colArr, 3));
      }
      geo.computeVertexNormals();
      geo.computeBoundingSphere();
    } else {
      geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(posArr, 3));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(colArr, 3));
      geo.computeVertexNormals();
      geo.computeBoundingSphere();
    }
    return { geo, ribbons, triangles: ribbons * 2 };
  }

  function build(ctx) {
    if (!ctx || !ctx.group || !ctx.P) fail('build needs ctx.group and ctx.P');
    const level = ctx.level;
    if (level !== 'region' && level !== 'ground') fail('unknown level ' + level);
    const P = ctx.P;
    const isRegion = level === 'region';
    const hard = isRegion ? 4000 : 8000;
    let budgetTris = hard;
    if (Number.isFinite(ctx.triBudget)) budgetTris = Math.min(budgetTris, Math.floor(ctx.triBudget));
    if (ctx.budget && Number.isFinite(ctx.budget.tris)) budgetTris = Math.min(budgetTris, Math.floor(ctx.budget.tris));
    budgetTris = Math.max(0, budgetTris);
    let drawCap = 2;
    if (ctx.budget && Number.isFinite(ctx.budget.draws)) drawCap = Math.min(drawCap, Math.floor(ctx.budget.draws));
    drawCap = Math.max(0, drawCap);
    const half = isRegion ? (Number.isFinite(ctx.radius) ? Math.max(0, Math.floor(ctx.radius)) : REGION_HALF) : GROUND_HALF;
    const key = keyOf(ctx, level, half, budgetTris, drawCap);
    if (cur && cur.key === key && cur.P === P && cur.group === ctx.group) {
      /* T83: same window and record keep the mesh, geometry and material; refresh heights only when the projection moved. */
      const proj = projectionSig(ctx);
      if (proj !== cur.proj && cur.geo && cur.picked) {
        const res = fillGeometry(cur.picked, ctx, cur.geo);
        cur.stats.ribbons = res.ribbons; cur.stats.triangles = res.triangles;
      }
      /* T94 (T83-F1): report the kept mesh's own triangle and ribbon counts on the same-key path. */
      if (cur.mesh && cur.mesh.geometry) {
        const pos = cur.mesh.geometry.getAttribute ? cur.mesh.geometry.getAttribute('position') : cur.mesh.geometry.attributes && cur.mesh.geometry.attributes.position;
        const tris = pos ? Math.floor(pos.count / 3) : 0;
        cur.stats.triangles = tris;
        cur.stats.ribbons = Math.floor(tris / 2);
        cur.stats.dropped = Math.max(0, cur.stats.candidates - cur.stats.ribbons);
      }
      cur.proj = proj;
      return Object.assign({}, cur.stats);
    }
    dispose();
    const candidates = collect(ctx, half);
    let picked = [];
    if (drawCap >= 1 && budgetTris >= 2) {
      /* Keep the widest (highest-flow) ribbons when the triangle cap is tight, then draw in cell order. */
      const sorted = candidates.slice().sort((a, b) => (b.flow - a.flow) || (a.k - b.k));
      picked = sorted.slice(0, Math.floor(budgetTris / 2)).sort((a, b) => a.k - b.k);
    }
    let geo = null, mat = null, mesh = null, made = 0, triangles = 0;
    if (picked.length) {
      const res = fillGeometry(picked, ctx, null);
      if (res) {
        geo = res.geo; made = res.ribbons; triangles = res.triangles;
        mat = new THREE.MeshStandardMaterial({
          vertexColors: true, roughness: 0.28, metalness: 0, side: THREE.DoubleSide,
          polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1
        });
        mesh = new THREE.Mesh(geo, mat);
        mesh.frustumCulled = false;
        mesh.userData.layer = 'rivers';
        mesh.userData.kind = 'river';
        ctx.group.add(mesh);
      }
    }
    const stats = {
      level, draws: mesh ? 1 : 0, triangles, ribbons: made,
      candidates: candidates.length, dropped: Math.max(0, candidates.length - made), budgetTris
    };
    cur = { level, group: ctx.group, mesh, geo, mat, stats, key, P, picked, proj: projectionSig(ctx) };
    return Object.assign({}, stats);
  }

  function frame(ctx, snap, dt) { /* Static ribbons: no animation, no simulation step, no RNG. */ }

  function dispose() {
    if (!cur) return;
    if (cur.mesh && cur.group) cur.mesh.removeFromParent ? cur.mesh.removeFromParent() : cur.group.remove(cur.mesh);
    if (cur.mesh && typeof cur.mesh.dispose === 'function') cur.mesh.dispose();
    if (cur.geo) cur.geo.dispose();
    if (cur.mat) cur.mat.dispose();
    cur = null;
  }

  return {
    id: 'rivers',
    owner: 'freebuff',
    levels: ['region', 'ground'],
    budget: {
      ground: { draws: 2, tris: 8000 },
      region: { draws: 2, tris: 4000 }
    },
    build,
    frame,
    dispose,
    stats() { return cur ? Object.assign({}, cur.stats) : { level: null, draws: 0, triangles: 0, ribbons: 0, candidates: 0, dropped: 0, budgetTris: 0 }; }
  };
}
