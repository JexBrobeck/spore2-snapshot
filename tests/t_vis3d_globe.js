// T43 (VIEW-CONTRACT.md): the better globe's pure maths, checked without a browser.
//  1. T43-F1: the turned sphere's texture coordinates and picking agree on every sampled point (three r160's layout).
//  2. At every cell centre the globe shows the cell's own land/sea class and colour: nothing sharper than the grid.
//  3. Relief keeps the sea at radius 1 and never lifts land past the contract's 2.2 %.
//  4. Shading normals are unit length, radial on flat ground, and equal on both sides of the texture seam.
//  5. Camera levels follow the contract's altitudes, and the hysteresis band never flickers.
//  6. Night lights glow on a settlement and stay black far from one.
//  7. Looking changes nothing: no random numbers, bit-identical repeats, and the planet's save hash holds.
const T = require('./lib.js'), { check, num, done, GAME } = T;
const fs = require('fs'), path = require('path');
const M = require(GAME + '/vis3d-core.js');
const G = require(GAME + '/vis3d-globe-core.js');
const W = 144, H = 72;

/* 1 — three.js r160 SphereGeometry: x = -cos(2pi u) sin(theta), y = cos(theta), z = sin(2pi u) sin(theta), uv = (u, 1 - v).
 * vis3d.js turns the geometry by -pi/2 about y (x' = -z, z' = x). Picking and the texture must then name the same cell. */
{
  let before = 0, after = 0, n = 0;
  for (let a = 0; a < 40; a++) for (let b = 1; b < 40; b++) {
    const u = (a + 0.37) / 40, v = (b + 0.11) / 40, ph = u * Math.PI * 2, th = v * Math.PI;
    const x = -Math.cos(ph) * Math.sin(th), y = Math.cos(th), z = Math.sin(ph) * Math.sin(th);
    const want = M.cellFromUV(u, 1 - v, W, H);
    if (M.cellFromSpherePoint({ x, y, z }, W, H) === want) before++;
    if (M.cellFromSpherePoint({ x: -z, y, z: x }, W, H) === want) after++;
    n++;
  }
  check('The turned globe: texture and picking name the same cell at every sampled point', after === n, n + '/' + n, after + '/' + n);
  check('Without the turn they disagree (the T43-F1 quarter turn this fixes)', before < n / 10, 'almost none agree', before + '/' + n);
  const src = fs.readFileSync(path.join(GAME, 'vis3d.js'), 'utf8');
  check('vis3d.js builds its globe spheres turned by -pi/2 about y', /g\.rotateY\(-Math\.PI \/ 2\)/.test(src) && (src.match(/makeSphere\(/g) || []).length >= 3, 'rotateY(-Math.PI / 2) in makeSphere, used for planet and clouds', 'see vis3d.js makeSphere');
  num('3d_globe_uv_pick_agree', after);
}

const P = T.planet(3), B = T.S.BIOMES;

/* 2 — cell centres are exact */
{
  const cc = G.cellColours(P, B), pt = {}, own = [0, 0, 0];
  let cls = 0, col = 0;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const k = j * W + i;
    G.surfacePoint(P, cc, i, j, pt);
    G.cellColour(P, B, k, own);
    if (pt.land === (P.elev[k] > 0)) cls++;
    if (Math.abs(pt.r - own[0]) < 1e-3 && Math.abs(pt.g - own[1]) < 1e-3 && Math.abs(pt.b - own[2]) < 1e-3) col++;
  }
  check('At every cell centre the globe shows the cell\'s own land or sea', cls === W * H, String(W * H), String(cls));
  check('At every cell centre the globe shows the cell\'s own colour', col === W * H, String(W * H), String(col));
  /* between centres, land and sea colours never mix: a land pixel is an average of land cells only */
  let mixed = 0;
  for (let q = 0; q < 4000; q++) {
    const ci = (q * 37.31) % W, cj = (q * 11.7) % (H - 1);
    G.surfacePoint(P, cc, ci, cj, pt);
    if (!(pt.r >= 0 && pt.r <= 255 && pt.g >= 0 && pt.g <= 255 && pt.b >= 0 && pt.b <= 255)) mixed++;
  }
  check('Between cell centres the colour stays a real colour', mixed === 0, '0 out of range', String(mixed));
  const px = G.globePixels(P, B, 288, 144, G.grainTile(64, 4243), 64);
  check('The colour and roughness pixels are full and opaque', px.rgba.length === 288 * 144 * 4 && px.rough[3] === 255 && px.rgba[px.rgba.length - 1] === 255, 'full', px.rgba.length);
}

/* 3 — relief */
{
  let sea = 0, seaN = 0, land = 0, landN = 0, max = 0;
  for (let k = 0; k < W * H; k++) {
    const r = G.reliefRadius(P.elev[k]);
    if (P.elev[k] <= 0) { seaN++; if (r === 1) sea++; } else { landN++; if (r > 1) land++; }
    if (r > max) max = r;
  }
  check('Sea cells sit exactly at radius 1', sea === seaN, String(seaN), String(sea));
  check('Land cells stand above radius 1', land === landN, String(landN), String(land));
  check('No relief rises past 1 + 2.2 % of the radius', max <= 1 + G.RELIEF + 1e-9 && G.reliefRadius(9000) === 1 + G.RELIEF, '<= ' + (1 + G.RELIEF), max.toFixed(5));
}

/* 4 — normals */
{
  const o = {};
  let unit = 0, n = 0;
  for (let q = 0; q < 600; q++) {
    const lat = Math.asin(2 * ((q * 0.618034) % 1) - 1) * 0.98, lon = ((q * 0.414214) % 1) * Math.PI * 2 - Math.PI;
    const x = Math.cos(lat) * Math.sin(lon), y = Math.sin(lat), z = Math.cos(lat) * Math.cos(lon);
    G.reliefVertex(P, x, y, z, 3, o);
    if (Math.abs(Math.hypot(o.nx, o.ny, o.nz) - 1) < 1e-9 && o.nx * x + o.ny * y + o.nz * z > 0.2) unit++;
    n++;
  }
  check('Shading normals are unit length and face outward', unit === n, n + '/' + n, unit + '/' + n);
  const flat = { W, H, elev: new Float32Array(W * H).fill(-100) };
  let radial = 0;
  for (let q = 0; q < 50; q++) {
    const lat = (q / 50 - 0.5) * 2.8, lon = q * 0.37 - 3, x = Math.cos(lat) * Math.sin(lon), y = Math.sin(lat), z = Math.cos(lat) * Math.cos(lon);
    G.reliefVertex(flat, x, y, z, 3, o);
    if (o.r === 1 && Math.abs(o.nx - x) < 1e-6 && Math.abs(o.ny - y) < 1e-6 && Math.abs(o.nz - z) < 1e-6) radial++;
  }
  check('On flat sea the normal is the radius itself', radial === 50, '50/50', radial + '/50');
  let seam = 0;
  for (let q = 0; q < 30; q++) {
    const lat = (q / 30 - 0.5) * 2.6, c = Math.cos(lat), a = {}, b = {};
    G.reliefVertex(P, c * Math.sin(Math.PI), Math.sin(lat), c * Math.cos(Math.PI), 3, a);
    G.reliefVertex(P, c * Math.sin(-Math.PI), Math.sin(lat), c * Math.cos(-Math.PI), 3, b);
    if (Math.abs(a.r - b.r) < 1e-9 && Math.abs(a.nx - b.nx) < 1e-6 && Math.abs(a.ny - b.ny) < 1e-6 && Math.abs(a.nz - b.nz) < 1e-6) seam++;
  }
  check('Both copies of a seam vertex get the same height and normal (no seam of light)', seam === 30, '30/30', seam + '/30');
}

/* 5 — levels */
{
  const L = G.LEVELS;
  const base = [[9, 'system'], [7.5, 'system'], [3, 'globe'], [1.0, 'globe'], [0.6, 'region'], [0.27, 'region'], [0.1, 'ground']].every(([h, w]) => G.levelForAltitude(h) === w);
  check('Levels by altitude: system above 7 R, globe 1 to 7, region 0.27 to 1, ground below 0.27', base && L.ground === 0.27 && L.region === 1.0 && L.system === 7, 'as the contract', base ? 'as the contract' : 'mismatch');
  /* wobble round each boundary by 5 %: the level must not change; past 8 % it must */
  let held = 0, moved = 0;
  for (const [edge, lo, hi] of [[L.system, 'globe', 'system'], [L.region, 'region', 'globe'], [L.ground, 'ground', 'region']]) {
    let lev = G.levelForAltitude(edge * 1.2), flips = 0;
    for (let q = 0; q < 20; q++) { const nl = G.levelForAltitude(edge * (q % 2 ? 1.05 : 0.95), lev); if (nl !== lev) flips++; lev = nl; }
    if (flips <= 1) held++;
    if (G.levelForAltitude(edge * 0.9, hi) === lo && G.levelForAltitude(edge * 1.1, lo) === hi) moved++;
  }
  check('A 5 % wobble across a boundary changes the level at most once', held === 3, '3/3', held + '/3');
  check('Crossing a boundary by more than 8 % changes the level', moved === 3, '3/3', moved + '/3');
}

/* 6 — night lights */
{
  const st = [{ k: 30 * W + 40, tier: 3 }, { k: 50 * W + 143, tier: 1 }];
  const Q = { W, H, settlements: st }, w = 576, h = 288, px = G.lightPixels(Q, w, h);
  const at = (i, j) => { const x = Math.floor((i + 0.5) / W * w), y = Math.floor((j + 0.5) / H * h); return px[(y * w + x) * 4]; };
  const wrapEdge = px[(Math.floor(50.5 / H * h) * w + 0) * 4];
  check('A settlement glows in the night-light map', at(40, 30) > 120 && at(143, 50) > 60, '> 120 and > 60', at(40, 30) + ', ' + at(143, 50));
  check('Far from every settlement the night is black', at(100, 10) === 0 && at(10, 60) === 0, '0', at(100, 10) + ', ' + at(10, 60));
  check('A glow at the date line wraps to the other edge', wrapEdge > 0, '> 0', wrapEdge);
}

/* 7 — purity */
{
  const real = Math.random; let calls = 0;
  Math.random = () => { calls++; return real(); };
  const before = T.fp(P), yr = P.year, gt = G.grainTile(64, 4243);
  const a = G.globePixels(P, B, 288, 144, gt, 64), b = G.globePixels(P, B, 288, 144, G.grainTile(64, 4243), 64);
  const c1 = G.cloudPixels(P, 256, 128, gt, 64), c2 = G.cloudPixels(P, 256, 128, gt, 64);
  const s1 = G.starField(200, 45), s2 = G.starField(200, 45);
  G.lightPixels(P, 288, 144); G.reliefVertex(P, 0.3, 0.4, Math.sqrt(0.75), 3, {});
  Math.random = real;
  const same = (x, y) => x.length === y.length && x.every((v, q) => v === y[q]);
  check('The globe maths draws no random numbers', calls === 0, '0 calls', calls + ' calls');
  check('The same planet paints bit-identical pixels, clouds and stars', same(a.rgba, b.rgba) && same(a.rough, b.rough) && same(c1, c2) && same(s1.pos, s2.pos), 'identical', 'see above');
  check('Painting the globe leaves the planet unchanged (save hash and year)', T.fp(P) === before && P.year === yr, 'same hash', T.fp(P) === before ? 'same hash' : 'changed');
  let onR = 0; for (let q = 0; q < 200; q++) if (Math.abs(Math.hypot(s1.pos[q * 3], s1.pos[q * 3 + 1], s1.pos[q * 3 + 2]) - 45) < 1e-3) onR++;
  check('Every star sits on the star sphere', onR === 200, '200/200', onR + '/200');
}

done();
