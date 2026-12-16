// T43 step 2 (VIEW-CONTRACT.md sections 1 to 4): the region level and the one camera, checked without a browser.
//  1. Units and relief: 1 R is about 112 close-up units; the sea stays at 0 at every scale; the blend reaches the
//     close-up's 4.2 units for 5000 m at the handoff.
//  2. Cells and frames: the region maths names the same cell as vis3d-core, and every tangent frame is right-handed.
//  3. The region pose: h above the ground, straight down at h 1.0, 55 degrees at the handoff, where the camera is the
//     close-up's 30 units from its subject.
//  4. The region ctx's cellToLocal: +x east, +z south, a cell 44/9 units across at the equator, the ground falling away
//     with the planet's curvature.
//  5. Bands, panning and the phone fit (T43-F4).
//  6. The view itself, with a stand-in renderer (Three.js scenes, picking and geometry need no WebGL): one zoom from
//     orbit through the region band to the handoff and back, the spot under the centre kept, focusCell, town markers
//     (T43-F4, F5), the region chunk and layers, the return from the close-up, and looking changes nothing.
const path = require('path'), { pathToFileURL } = require('url'), Module = require('module');
const T = require('./lib.js'), { check, num, done, GAME } = T;
const M = require(path.join(GAME, 'vis3d-core.js'));
const G = require(path.join(GAME, 'vis3d-globe-core.js'));
const S = require(path.join(GAME, 'vis3d-surface-core.js'));
const WD = require(path.join(GAME, 'vis3d-world-core.js'));
const W = 144, H = 72, N = W * H;
const near = (a, b, e) => Math.abs(a - b) <= e;
const len = v => Math.hypot(v.x, v.y, v.z), dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;
const sub = (a, b) => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
const cross = (a, b) => ({ x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x });

/* 1 — units and relief */
{
  const U = WD.unitsPerR(W);
  check('One planet radius in close-up units (44 units over 9 cells)', near(U, 112.05, 0.01), '112.05', U.toFixed(3));
  check('The sea surface stays at 0 at globe scale, close-up scale and between', [0, 0.5, 1].every(t => WD.liftAt(-3000, t, W) === 0 && WD.liftAt(0, t, W) === 0), '0, 0, 0', [0, 0.5, 1].map(t => WD.liftAt(-3000, t, W)).join(', '));
  check('Globe scale: 9000 m is 2.2 % of the radius (vis3d-globe-core reliefRadius)', near(WD.liftAt(9000, 0, W), G.reliefRadius(9000) - 1, 1e-12), (G.reliefRadius(9000) - 1).toFixed(5), WD.liftAt(9000, 0, W).toFixed(5));
  check('Close-up scale: 5000 m is 4.2 units, as the surface scene draws it', near(WD.liftAt(5000, 1, W) * U, S.worldY(5000), 1e-9), S.worldY(5000), (WD.liftAt(5000, 1, W) * U).toFixed(4));
  let mono = true;
  for (let m = 0; m < 9000; m += 250) for (let t = 0; t < 1; t += 0.1) if (WD.liftAt(m, t + 0.1, W) < WD.liftAt(m, t, W) - 1e-15) mono = false;
  check('Land rises steadily from globe relief to close-up relief as the blend goes 0 to 1', mono, 'monotone', mono);
}

/* 2 — cells and frames */
{
  let same = 0, n = 0, worst = 0, hand = 0;
  for (let j = 0; j < H; j += 3) for (let i = 0; i < W; i += 5) {
    const d = WD.dirFromCell(i, j, W, H), p = M.spherePointFromCell(i, j, W, H);
    worst = Math.max(worst, len(sub(d, p)));
    if (M.cellFromSpherePoint(d, W, H) === j * W + i) same++;
    const c = WD.cellFromDir(d, W, H);
    worst = Math.max(worst, Math.abs(WD.wrapDelta(c.ci - i, W)), Math.abs(c.cj - j));
    const f = WD.frameAt(i, j, W, H), x = cross(f.east, f.up);
    if (len(sub(x, f.south)) < 1e-12 && near(dot(f.east, f.up), 0, 1e-12) && near(dot(f.south, f.up), 0, 1e-12) && near(len(f.east), 1, 1e-12)) hand++;
    n++;
  }
  check('Region cells are vis3d-core cells, both ways', same === n && worst < 1e-9, n + '/' + n + ', error < 1e-9', same + '/' + n + ', ' + worst.toExponential(2));
  check('Every tangent frame is orthonormal and right-handed (east x up = south)', hand === n, n + '/' + n, hand + '/' + n);
  const a = WD.dirFromCell(20, 30, W, H), b = WD.dirFromCell(21, 30, W, H), f = WD.frameAt(20, 30, W, H);
  check('East is the way i grows, south the way j grows', dot(sub(b, a), f.east) > 0 && dot(sub(WD.dirFromCell(20, 31, W, H), a), f.south) > 0, 'both positive', 'east ' + dot(sub(b, a), f.east).toFixed(4));
}

/* 3 — the region pose */
{
  let ok = 0, n = 0;
  for (const h of [0.27, 0.4, 0.6, 0.92, 1.0]) for (const heading of [0, 1.1, -2.5]) {
    const st = { ci: 40.3, cj: 22.6, h, heading }, p = WD.regionPose(st, W, H, 0.01);
    const view = sub(p.target, p.pos), up = WD.frameAt(st.ci, st.cj, W, H).up;
    const tilt = Math.acos(Math.max(-1, Math.min(1, -dot(view, up) / len(view))));
    if (near(len(view), h, 1e-9) && near(tilt, WD.tiltFor(h), 1e-6) && near(dot(p.up, view), 0, 1e-9) && near(len(p.up), 1, 1e-9)) ok++;
    n++;
  }
  check('The region camera sits h above the ground at the curve\'s tilt, its up square to its view', ok === n, n + '/' + n, ok + '/' + n);
  check('Straight down at h 1.0, 55 degrees at the handoff', near(WD.tiltFor(1.0), 0, 1e-12) && near(WD.tiltFor(0.27) * 180 / Math.PI, 55, 1e-9), '0 and 55', (WD.tiltFor(1) * 180 / Math.PI).toFixed(2) + ' and ' + (WD.tiltFor(0.27) * 180 / Math.PI).toFixed(2));
  const d = WD.ALT.HANDOFF * WD.unitsPerR(W);
  check('At the handoff the camera is the close-up\'s 30 units from its subject (VIEW-CONTRACT section 2)', near(d, 30, 0.5), '30 +/- 0.5', d.toFixed(2));
  const st = { ci: 70, cj: 36, h: 0.5, heading: 0 }, p = WD.regionPose(st, W, H, 0), f = WD.frameAt(70, 36, W, H);
  check('Heading 0 faces north: the screen\'s up leans north', dot(p.up, f.south) < 0, 'up . south < 0', dot(p.up, f.south).toFixed(3));
  check('headingOf reads a heading back', near(WD.headingOf({ x: -f.south.x * Math.cos(0.7) + f.east.x * Math.sin(0.7), y: -f.south.y * Math.cos(0.7) + f.east.y * Math.sin(0.7), z: -f.south.z * Math.cos(0.7) + f.east.z * Math.sin(0.7) }, 70, 36, W, H), 0.7, 1e-9), '0.7', 'ok');
}

/* 4 — cellToLocal */
{
  const flat = () => 0, ctl = WD.makeCellToLocal({ i: 70, j: 35 }, W, H, flat, 1), o = ctl(70, 35), e = ctl(71, 35), s = ctl(70, 36);
  const cell = S.SIZE / S.WINDOW_CELLS, lat = Math.PI / 2 - (35.5 / H) * Math.PI;
  check('The chunk centre is the region group\'s origin', len(o) < 1e-9, '0', len(o).toExponential(2));
  check('+x is east, one cell 44/9 units across times cos(latitude)', near(e.x, cell * Math.cos(lat), 0.02) && Math.abs(e.z) < 0.05, (cell * Math.cos(lat)).toFixed(3), e.x.toFixed(3));
  check('+z is south, one cell 44/9 units', near(s.z, cell, 0.02) && Math.abs(s.x) < 1e-6, cell.toFixed(3), s.z.toFixed(3));
  const far = ctl(70 + 12, 35);
  check('The ground falls away with the planet\'s curvature 12 cells out', far.y < -5 && far.y > -20, 'between -20 and -5 units', far.y.toFixed(2));
  const hill = WD.makeCellToLocal({ i: 70, j: 35 }, W, H, () => 2500, 1)(70, 35);
  check('y stands on the ground at the close-up\'s scale', near(hill.y, S.worldY(2500), 1e-9), S.worldY(2500), hill.y.toFixed(4));
  const wrapA = WD.makeCellToLocal({ i: 1, j: 35 }, W, H, flat, 0)(W - 1, 35);
  check('Longitude wraps: two cells west of cell 1 is cell 143', wrapA.x < 0 && near(wrapA.x, -2 * cell * Math.cos(lat), 0.05), (-2 * cell * Math.cos(lat)).toFixed(3), wrapA.x.toFixed(3));
  check('The chunk is rebuilt only past 4 cells, across the seam too', !WD.needsRebuild({ i: 1, j: 30 }, W - 2, 32, W) && WD.needsRebuild({ i: 1, j: 30 }, W - 4, 30, W) && WD.needsRebuild({ i: 1, j: 30 }, 1, 35, W), 'false, true, true', 'ok');
}

/* 5 — bands, panning, fit */
{
  const A = WD.ALT;
  check('Region relief blend: 0 at 0.92, 1 at 0.27', WD.regionBlend(A.REGION_IN) === 0 && WD.regionBlend(A.HANDOFF) === 1, '0 and 1', WD.regionBlend(0.92) + ' and ' + WD.regionBlend(0.27));
  check('Clouds fade out between 0.6 and 0.35 (VIEW-CONTRACT section 2)', WD.cloudAlpha(0.6) === 1 && WD.cloudAlpha(0.35) === 0 && WD.cloudAlpha(0.5) > 0 && WD.cloudAlpha(0.5) < 1, '1, between, 0', [WD.cloudAlpha(0.6), WD.cloudAlpha(0.5).toFixed(2), WD.cloudAlpha(0.35)].join(', '));
  check('Layers fade in from h 1.0 to 0.8; the handoff blend runs 0.36 to 0.27', WD.regionFade(1) === 0 && WD.regionFade(0.8) === 1 && WD.handoffBlend(0.36) === 0 && WD.handoffBlend(0.27) === 1, 'ok', 'ok');
  check('Hysteresis: in at 0.92, out at 1.08, 8 % either side of 1.0', near(A.REGION_IN, 0.92, 1e-12) && near(A.REGION_OUT, 1.08, 1e-12), '0.92 / 1.08', A.REGION_IN + ' / ' + A.REGION_OUT);
  const st = { ci: 70, cj: 36, h: 0.5, heading: 0 }, before = { ...st };
  WD.pan(st, 100, 0, W, H, 600);
  check('Dragging right moves the camera west, so the ground follows the finger', st.ci < before.ci && near(st.cj, before.cj, 1e-9), 'ci falls', (st.ci - before.ci).toFixed(3));
  const moved = -(st.ci - before.ci) * (2 * Math.PI / W) * Math.cos(Math.PI / 2 - (36.5 / H) * Math.PI), want = 100 * 2 * 0.5 * Math.tan(21 * Math.PI / 180) / 600;
  check('One drag pixel covers one pixel of ground at that altitude', near(moved, want, want * 0.01), want.toFixed(4) + ' R', moved.toFixed(4) + ' R');
  const st2 = { ci: 70, cj: 2, h: 0.9, heading: 0 }; WD.pan(st2, 0, 5000, W, H, 600);
  check('Panning stops short of the poles', st2.cj > 0.5, 'cj > 0.5', st2.cj.toFixed(2));
  const desk = WD.fitDistance(1400 / 850), phone = WD.fitDistance(400 / 850);
  check('T43-F4: the whole globe fits a desktop at the old 3.1 and a phone 400x850 from further back', desk <= 3.1 && phone > 5.5 && phone < 8, 'desktop <= 3.1, phone 5.5 to 8', desk.toFixed(2) + ', ' + phone.toFixed(2));
  const half = Math.atan(Math.tan(21 * Math.PI / 180) * 400 / 850), seen = Math.asin(1.055 / phone);
  check('At that distance the atmosphere\'s edge is inside the phone\'s narrow side', seen < half, (half * 180 / Math.PI).toFixed(2) + ' deg', (seen * 180 / Math.PI).toFixed(2) + ' deg');
}

/* 5b — step 3 maths: the handoff camera and the tile's flat shape */
{
  const U = WD.unitsPerR(W);
  check('Step 3: the field of view eases from the globe\'s 42 to the close-up\'s 52 degrees over the handoff band', WD.fovFor(1) === 42 && WD.fovFor(0.4) === 42 && WD.fovFor(0.27) === 52, '42, 42, 52', [1, 0.4, 0.27].map(WD.fovFor).join(', '));
  const sp = WD.surfacePose({ h: 0.27, heading: 0.8 }, W);
  check('Step 3: the close-up pose at the handoff: yaw is minus the heading, pitch 35 degrees, distance h in close-up units', near(sp.yaw, -0.8, 1e-12) && near(sp.pitch, 35 * Math.PI / 180, 1e-12) && near(sp.dist, 0.27 * U, 1e-9), '-0.8, 0.6109, ' + (0.27 * U).toFixed(3), sp.yaw + ', ' + sp.pitch.toFixed(4) + ', ' + sp.dist.toFixed(3));
  const back = WD.regionFromSurface(sp, 30 * W + 70, W, H);
  check('Step 3: handing back keeps the cell and the heading, 8 % past the handoff', back.ci === 70 && back.cj === 30 && near(back.heading, 0.8, 1e-12) && near(back.h, 0.27 * 1.08, 1e-12), '70, 30, 0.8, 0.2916', [back.ci, back.cj, back.heading, back.h].join(', '));
  check('Step 3: the flat shape covers the whole tile and fades out by 40 units', WD.flatWeight(22, -22) === 1 && WD.flatWeight(0, 0) === 1 && WD.flatWeight(40, 0) === 0 && WD.flatWeight(31, 5) > 0 && WD.flatWeight(31, 5) < 1, '1, 1, 0, between', [WD.flatWeight(22, -22), WD.flatWeight(0, 0), WD.flatWeight(40, 0), WD.flatWeight(31, 5).toFixed(3)].join(', '));
  const hf = WD.handoffFocus({ ci: 70.4, cj: 30.3, h: 0.27, heading: 0 }, { i: 70, j: 30 }, W), hf2 = WD.handoffFocus({ ci: 70.4, cj: 30.3, h: 0.5, heading: 0 }, { i: 70, j: 30 }, W);
  check('Step 3: the camera target settles on the centre cell at the handoff and is left alone above h 0.36', near(hf.ci, 70, 1e-12) && near(hf.cj, 30, 1e-12) && hf2.ci === 70.4 && hf2.cj === 30.3, '70, 30 then 70.4, 30.3', [hf.ci, hf.cj, hf2.ci, hf2.cj].join(', '));
}

/* 6 — the view with a stand-in renderer */
const shim = 'data:text/javascript,' + encodeURIComponent(
  `export * from ${JSON.stringify(pathToFileURL(path.join(GAME, 'vendor/three/three.module.min.js')).href)};
export class WebGLRenderer {
  constructor(o) { this.domElement = o && o.canvas; this.info = { render: { calls: 0, triangles: 0 }, memory: { geometries: 0, textures: 0 } }; this.outputColorSpace = ''; globalThis.__t43renderer = this; }
  setPixelRatio() {} setSize(w, h) { this.size = [w, h]; } dispose() { this.disposed = true; }
  setRenderTarget(t) { this.target = t || null; }
  render(scene, cam) {
    if (this.target) { this.rtRenders = (this.rtRenders || 0) + 1; return; }
    if (scene.getObjectByName && scene.getObjectByName('Handoff fade')) { this.fades = (this.fades || 0) + 1; this.fadeOpacity = scene.getObjectByName('Handoff fade').material.opacity; return; }
    let calls = 0, tris = 0; const geos = new Set();
    scene.traverseVisible(o => { if ((o.isMesh || o.isPoints) && o.geometry) { calls++; geos.add(o.geometry); const g = o.geometry; tris += o.isMesh ? (g.index ? g.index.count : (g.attributes.position ? g.attributes.position.count : 0)) / 3 * (o.count || 1) : 0; } });
    this.info.render.calls = calls; this.info.render.triangles = tris | 0; this.info.memory.geometries = geos.size;
    this.last = { scene, cam };
  }
}`);
Module.registerHooks({
  resolve(spec, ctx, next) {
    if (spec === './vendor/three/three.module.min.js' && ctx.parentURL && ctx.parentURL.endsWith('/vis3d.js')) return { url: shim, shortCircuit: true };
    return next(spec, ctx);
  }
});

function planet() {
  const elev = new Float32Array(N), biome = new Uint8Array(N), cloud = new Float32Array(N), ice = new Float32Array(N), flow = new Float32Array(N);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const k = j * W + i, lon = i / W * Math.PI * 2, lat = (0.5 - (j + 0.5) / H) * Math.PI;
    elev[k] = 2200 * Math.sin(lon * 3) * Math.cos(lat * 2) + 900 * Math.cos(lon * 7 + lat * 5) - 300;
    biome[k] = elev[k] > 0 ? 3 : 0;
    cloud[k] = 0.5 + 0.5 * Math.sin(lon * 5 + lat * 3);
  }
  const towns = [];
  for (let k = 0; k < N; k += 97) if (elev[k] > 200) towns.push({ k, tier: 1 + (k % 5) });
  return { W, H, N, year: 120, p: { seed: 7, tilt: 20 }, elev, biome, cloud, ice, flow, settlements: towns, species: [], fungi: [], animals: [] };
}

(async () => {
  let view = null;
  try {
    const canvas2d = () => ({ getContext: () => ({ createImageData: (w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }), putImageData() {} }), width: 0, height: 0 });
    global.document = { createElement: () => canvas2d() };
    global.window = globalThis;
    Object.assign(globalThis, { Vis3DMath: M, Vis3DGlobe: G, Vis3DSurface: S, Vis3DWorld: WD, Vis3DPlant: require(path.join(GAME, 'vis3d-plant-growth.js')) });
    const listeners = {};
    const canvas = { clientWidth: 1400, clientHeight: 850, addEventListener: (n, f) => { listeners[n] = f; }, getBoundingClientRect: () => ({ left: 0, top: 0, width: canvas.clientWidth, height: canvas.clientHeight }) };
    const mod = await import(pathToFileURL(path.join(GAME, 'vis3d.js')).href);
    const P = planet();
    let rands = 0; P.rand = () => { rands++; return 0.5; }; /* the planet's own RNG: looking must never draw from it */
    const before = Buffer.from(P.elev.buffer).toString('base64').length + ':' + P.elev.reduce((a, v, i) => (a + v * (i % 13 + 1)) % 1e9, 0) + ':' + P.cloud.reduce((a, v) => a + v, 0);
    const snap = { planet: P, biomes: null, system: { t: 0 }, bodies: [], sun: { x: 0.8, y: 0.1, z: 0.6 }, tier: 'low', focus: -1, view: 'globe' };
    view = mod.create(canvas, { tier: 'low', regionLayers: [] });
    const R0 = globalThis.__t43renderer; /* the desktop view's renderer; the phone view below makes its own */
    const run = (n, dt) => { for (let q = 0; q < n; q++) view.frame(snap, dt === undefined ? 0.016 : dt); };
    run(2);
    let z = view.zoomState();
    check('The view starts at the globe level, today\'s 3.1 from the centre on a desktop', z.level === 'globe' && near(z.dist, 3.1, 1e-9), 'globe, 3.1', z.level + ', ' + z.dist);
    const info0 = view.info();
    check('T43-F4/F5: one town marker for each recorded settlement, drawn over the clouds', info0.towns === P.settlements.length && info0.towns > 0, P.settlements.length, info0.towns);
    const phoneCanvas = { ...canvas, clientWidth: 400, clientHeight: 850 };
    const phone = mod.create(phoneCanvas, { tier: 'low', regionLayers: [] });
    phone.frame(snap, 0.016);
    const pz = phone.zoomState();
    check('T43-F4: a phone 400x850 starts far enough back to see the whole globe', pz.dist > 5.5, '> 5.5', pz.dist);
    phone.resize(400,850,2);
    const pixels = phone.buffer.w * phone.buffer.h;
    check('T122 narrow canvas fits the pixel ceiling', pixels > 350000 && pixels <= 360000, '350k..360k', pixels);
    phone.frame({...snap,tier:'high'},.016);
    const sphereWidth = () => {
      let n=0;
      globalThis.__t43renderer.last.scene.traverse(o=>{n=Math.max(n,o.geometry?.parameters?.widthSegments||0);});
      return n;
    };
    check('T122 phone high uses medium backing globe',sphereWidth()===192,192,sphereWidth());
    phone.resize(1400,850,2);
    phone.frame({...snap,tier:'high'},.016);
    check('T122 desktop high restored after resize',sphereWidth()===256 && phone.buffer.w*phone.buffer.h>890000,256,sphereWidth());
    phone.dispose();

    /* one zoom, orbit to handoff */
    const k0 = view.focusIndex();
    let steps = 0, entered = -1, r = null, hs = [];
    while (steps < 60) {
      r = view.zoom(1.25); run(1); steps++;
      z = view.zoomState(); hs.push(z.h);
      if (z.level === 'region' && entered < 0) entered = steps;
      if (r === 'in') break;
    }
    check('Zooming in crosses from the globe level into the region band below h 0.92', entered > 0, 'entered', 'step ' + entered + ', h ' + hs[entered - 1]);
    const kIn = view.focusIndex();
    const dk = (a, b) => { const ai = a % W, aj = (a / W) | 0, bi = b % W, bj = (b / W) | 0; return Math.max(Math.abs(WD.wrapDelta(ai - bi, W)), Math.abs(aj - bj)); };
    num('t43_handoff_steps', steps);
    check('The zoom reaches the handoff and asks for the close-up there, not before', r === 'in' && near(view.zoomState().h, 0.27, 1e-9) && hs.every(h => h >= 0.27 - 1e-9), "'in' at h 0.27", r + ' at h ' + view.zoomState().h);
    P.ice.fill(.75);P.plank=new Float32Array(N).fill(.5);run(1);
    const reg = view.info().region;
    check('The region chunk is drawn: 97 x 97 vertices round the focus', reg && reg.chunk && reg.vertices === 97 * 97, 97 * 97, reg && reg.vertices);
    check('At the handoff the chunk\'s relief is the close-up\'s', reg && reg.blend === 1, '1', reg && reg.blend);
    check('The spot under the screen centre is kept while zooming (globe to handoff)', dk(k0, kIn) <= 1, 'within 1 cell', dk(k0, kIn) + ' cells');

    /* T43 step 3: at the handoff the region camera is the close-up camera, over the close-up tile's own shape */
    check('Step 3: at h 0.27 the handoff blend is 1 and the field of view is the close-up\'s 52 degrees', reg.handoff === 1 && near(reg.fov, 52, 1e-9), '1, 52', reg.handoff + ', ' + reg.fov);
    check('Step 3: the chunk is centred on the cell the close-up opens on', reg.focus === kIn, kIn, reg.focus);
    {
      const R3 = R0;
      let cm = null; R3.last.scene.traverse(o => { if (o.name === "Region chunk") cm = o; });
      const g = cm.geometry, fl = g.attributes.aFlat, fw = g.attributes.aFlatW, U3 = WD.unitsPerR(W);
      const ci = kIn % W, cj = (kIn / W) | 0, fr = WD.frameAt(ci, cj, W, H), win = S.terrainWindow(P, kIn, S.tierProfile('low').grid);
      const dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;
      let onTile = 0, worst = 0, beyond = 0, wBad = 0;
      for (let v = 0; v < fl.count; v++) {
        const p = { x: fl.getX(v) - fr.up.x, y: fl.getY(v) - fr.up.y, z: fl.getZ(v) - fr.up.z };
        const x = dot(p, fr.east) * U3, y = dot(p, fr.up) * U3, z = dot(p, fr.south) * U3, w = fw.getX(v);
        if (w === 1 && Math.abs(x) <= 22 && Math.abs(z) <= 22) {
          onTile++;
          worst = Math.max(worst, Math.abs(y - Math.max(0, S.heightAtWorld(win, x, z))));
        }
        if (Math.max(Math.abs(x), Math.abs(z)) > 40.5 && w > 0) beyond++;
        if (Math.max(Math.abs(x), Math.abs(z)) <= 22 && w !== 1) wBad++;
      }
      check('Step 3: on the tile the chunk\'s flat shape is the close-up\'s heightAtWorld, the sea at 0', onTile > 1000 && worst < 1e-4 && wBad === 0, '> 1000 vertices, within 1e-4 units', onTile + ' vertices, ' + worst.toExponential(2) + ', ' + wBad + ' off');
      check('Step 3: beyond 40 units the chunk keeps its curved shape, so it still meets the globe', beyond === 0, '0', beyond);
      /* the camera, in the chunk's tangent frame, against the close-up camera's own formula */
      const pose = WD.surfacePose({ h: 0.27, heading: reg.heading }, W);
      const local = cm.parent.worldToLocal(R3.last.cam.position.clone());
      const q = { x: local.x - fr.up.x, y: local.y - fr.up.y, z: local.z - fr.up.z };
      const cx = dot(q, fr.east) * U3, cy = dot(q, fr.up) * U3, cz = dot(q, fr.south) * U3;
      const ty = win.centre + 0.9, ox = cx, oy = cy - ty, oz = cz;
      const dist = Math.hypot(ox, oy, oz), pitch = Math.asin(oy / dist), yaw = Math.atan2(ox, oz);
      check('Step 3: the region camera sits where the close-up camera will: 30.25 units out, 35 degrees up, facing the same way, over the target 0.9 above the tile centre', near(dist, pose.dist, 1e-3) && near(pitch, pose.pitch, 1e-4) && near(yaw, -reg.heading, 1e-4), pose.dist.toFixed(3) + ', ' + pose.pitch.toFixed(4), dist.toFixed(3) + ', ' + pitch.toFixed(4) + ', yaw ' + yaw.toFixed(4) + ' vs ' + (-reg.heading).toFixed(4));
      /* T84-F1: the chunk is lit by the close-up's own hemisphere floor at the handoff, sky side up over the cell */
      let fl0 = null; R3.last.scene.traverse(o => { if (o.name === 'Handoff floor') fl0 = o; });
      const upW = cm.parent.localToWorld(new (R3.last.cam.position.constructor)(fr.up.x, fr.up.y, fr.up.z)).sub(cm.parent.localToWorld(new (R3.last.cam.position.constructor)(0, 0, 0))).normalize();
      const fdir = fl0 ? fl0.position.clone().normalize() : null;
      check('T84-F1: at h 0.27 the chunk has the close-up\'s hemisphere floor, at least its night 0.65, sky side up over the cell', !!fl0 && reg.floor >= 0.65 - 1e-9 && near(fl0.intensity, reg.floor, 1e-4) && fdir.dot(upW) > 0.9999, 'floor >= 0.65, up', fl0 ? reg.floor + ', ' + fdir.dot(upW).toFixed(6) : 'no light');
      /* T100: the chunk carries the close-up's own tile colours for the handoff band to ease into */
      const tc = g.attributes.aTileCol; let tcN = 0, tcBlack = 0; const tcSum = [0, 0, 0];
      if (tc) for (let v = 0; v < tc.count; v++) {
        const p = { x: fl.getX(v) - fr.up.x, y: fl.getY(v) - fr.up.y, z: fl.getZ(v) - fr.up.z };
        const x = dot(p, fr.east) * U3, z = dot(p, fr.south) * U3;
        if (tc.getX(v) + tc.getY(v) + tc.getZ(v) === 0) tcBlack++;
        if (fw.getX(v) === 1 && Math.abs(x) <= 12.5 && Math.abs(z) <= 12.5) { tcN++; tcSum[0] += tc.getX(v); tcSum[1] += tc.getY(v); tcSum[2] += tc.getZ(v); }
      }
      check('T100: every chunk vertex has a tile colour, none left black', !!tc && tcBlack === 0, '0 black', tc ? tcBlack + ' of ' + tc.count : 'no attribute');
      R3.hand = { yaw, cm, direct: reg.direct, floor: fl0 ? { i: fl0.intensity, c: fl0.color.getHex(), g: fl0.groundColor.getHex() } : null, tile: tcN ? tcSum.map(s => s / tcN) : null };
      { /* the same frame with the sun on the far side: the floor drops to the close-up's night 0.65, not to black */
        const day = snap.sun; snap.sun = { x: -day.x, y: -day.y, z: -day.z }; run(1);
        const air = R3.last.scene.background?.clone();
        const night = view.info().region.floor;
        const fog = R3.last.scene.fog;
        check('T110 night haze meets the horizon', fog?.far > fog?.near && fog.color.equals(air), 'horizon', fog?.color);
        check('T105 night has no direct sun at handoff', near(view.info().region.direct,0,1e-5),'0',view.info().region.direct);
        snap.sun = day; run(1);
        const noon = R3.last.scene.background;
        check('T93 local sky behind the globe is cool at night and brighter by day',
          air && noon && air.b>air.r && air.r>0 && noon.r>air.r,
          'night blue below day', [air?.getHexString(),noon?.getHexString()].join('/'));
        check('T84-F1: on the night side the handoff floor is the close-up\'s night floor, 0.65, not dark', near(night, 0.65, 1e-4), '0.65', night);
      }
    }

    /* into the close-up and back, the way the loader does it */
    {
      const R3 = R0, rt0 = R3.rtRenders || 0, fades0 = R3.fades || 0, yawIn = R3.hand.yaw;
      snap.focus = kIn;
      const sheet = R3.last.scene.getObjectByName('Handoff sea');
      let orbitSun;
      R3.last.scene.traverse(o=>{if(o.isDirectionalLight)orbitSun=o;});
      check('T118 globe blend preserves the supplied star vector',
        orbitSun.position.distanceTo(orbitSun.position.clone().copy(snap.sun).multiplyScalar(8))<1e-8,
        '8 x star',orbitSun.position);
      const sea = sheet?.material.uniforms;
      check('T111 handoff has the full T57 sheet', sheet?.visible && sea.blend.value === 1 && sheet.geometry.attributes.depthBelow, 'full', sea?.blend.value);
      view.setMode('surface'); view.frame({ ...snap, view: 'close' }, 0.016);
      let localSea;
      R3.last.scene.traverse(o => { if (o.geometry?.attributes.depthBelow) localSea = o.material.uniforms; });
      check('T111 recorded sea tint matches the close-up', !!sea && localSea?.tint.value.equals(sea.tint.value), 'same', localSea?.tint.value);
      let localKey;
      R3.last.scene.traverse(o=>{if(o.isDirectionalLight)localKey=o;});
      const offset=localKey.position.clone().sub(localKey.target.position);
      check('T118 local shadows centre on the window, glint follows the star',
        near(localKey.target.position.y,view.surfaceDebug().win.centre,1e-6)&&near(offset.length(),40,1e-6)&&
        localSea.sunward.value.distanceTo(offset.normalize())<1e-6,'target + 40 x star',localKey.target.position);
      check('T111 the waves advance by one frame across the cut', !!sea && !!localSea && near(localSea.clock.value-sea.clock.value,.016,1e-6), '.016', localSea?.clock.value);
      check('T111 the seabed agrees', !!sea && !!localSea && sea.bottom.value.image.data.every((v,i)=>v===localSea.bottom.value.image.data[i]), 'same depth field', localSea?.grid.value);
      check('T123 nonzero ice arrives on both sheets',
        [sea,localSea].every(s=>s.bottom.value.image.data[2]===191),'75% ice',sea.bottom.value.image.data[2]);
      check('T124 nonzero plankton arrives on both sheets',
        [sea,localSea].every(s=>s.bottom.value.image.data[3]===128),'50% plankton',sea.bottom.value.image.data[3]);
      P.ice.fill(0);delete P.plank;
      const zs = view.zoomState();
      {
        let hemi = null; R3.last.scene.traverse(o => { if (o.type === 'HemisphereLight') hemi = o; });
        const fl = R3.hand.floor;
        let keyLight=null;
        R3.last.scene.traverse(o=>{if(o.isDirectionalLight)keyLight=o;});
        check('T105 direct sun matches through cloud on both sides',keyLight&&near(keyLight.intensity,R3.hand.direct,.01),
          R3.hand.direct,keyLight?.intensity);
        /* T100: the close-up's own terrain colours over the same 25x25 tile, against the chunk's tile colours */
        let ter = null; R3.last.scene.traverse(o => { if (o.isMesh && o.material && o.material.vertexColors && o.geometry.attributes.color && (!ter || o.geometry.attributes.color.count > ter.geometry.attributes.color.count)) ter = o; });
        const tm = [0, 0, 0];
        if (ter) { const c = ter.geometry.attributes.color, p = ter.geometry.attributes.position; let m = 0;
          for (let v = 0; v < c.count; v++) { if (Math.abs(p.getX(v)) > 12.5 || Math.abs(p.getZ(v)) > 12.5) continue; m++; tm[0] += c.getX(v); tm[1] += c.getY(v); tm[2] += c.getZ(v); }
          for (let a = 0; a < 3; a++) tm[a] /= m; }
        const tl = R3.hand.tile, dc = tl ? Math.max(...tm.map((v, a) => Math.abs(v - tl[a]))) : 1;
        check('T100: at the handoff the chunk\'s tile colours average to the close-up terrain\'s own, within 0.03 a channel', !!ter && !!tl && dc <= 0.03, '<= 0.03', tm.map(v => v.toFixed(3)).join(',') + ' vs ' + (tl ? tl.map(v => v.toFixed(3)).join(',') : 'none') + ', ' + dc.toFixed(4));
        check('T84-F1: the handoff floor is the close-up\'s own hemisphere light, same strength and colours', !!hemi && !!fl && near(hemi.intensity, fl.i, 0.01) && hemi.color.getHex() === fl.c && hemi.groundColor.getHex() === fl.g, hemi ? hemi.intensity.toFixed(4) + ' ' + hemi.color.getHexString() + ' ' + hemi.groundColor.getHexString() : 'none', fl ? fl.i.toFixed(4) + ' ' + fl.c.toString(16) + ' ' + fl.g.toString(16) : 'none');
      }
      check('Step 3: the close-up opens in the region camera\'s pose, with no fly-in', zs.mode === 'surface' && near(zs.dist, 0.27 * WD.unitsPerR(W), 1e-3), (0.27 * WD.unitsPerR(W)).toFixed(3), zs.dist);
      check('Step 3: the last region frame is kept and laid over the close-up', (R3.rtRenders || 0) === rt0 + 1 && (R3.fades || 0) === fades0 + 1 && R3.fadeOpacity > 0.9, 'one kept frame, faded over', (R3.rtRenders - rt0) + ' kept, ' + (R3.fades - fades0) + ' faded at ' + (R3.fadeOpacity || 0).toFixed(3));
      for (let q = 0; q < 30; q++) view.frame({ ...snap, view: 'close' }, 0.016);
      const fadesAt = R3.fades;
      view.frame({ ...snap, view: 'close' }, 0.016);
      check('Step 3: the fade is over within 250 ms', R3.fades === fadesAt && R3.fades - fades0 === 15, '15 overlay frames at 16 ms', (R3.fades - fades0) + ' frames');
      let back = view.zoom(1.25); back = view.zoom(1 / 1.25); back = view.zoom(1 / 1.25);
      let tries = 0; while (back !== 'out' && tries < 20) { back = view.zoom(1 / 1.25); tries++; }
      check('Step 3: zooming out in the close-up hands back at its far limit', back === 'out' && tries < 3, "'out'", back + ' after ' + (tries + 3) + ' steps');
      view.setMode('globe'); run(1);
      z = view.zoomState();
      check('Step 3: back in the region band over the same cell, just past the handoff, facing the same way', z.level === 'region' && near(z.h, 0.27 * 1.08, 1e-9) && view.focusIndex() === kIn, 'region, h 0.2916, cell ' + kIn, z.level + ', h ' + z.h + ', cell ' + view.focusIndex());
      snap.focus = -1;
    }

    /* back out */
    let out = 0;
    while (view.zoomState().level === 'region' && out < 40) { view.zoom(1 / 1.25); run(1); out++; }
    z = view.zoomState();
    check('Zooming out leaves the region band above h 1.08 and the globe looks from where the region did', z.level === 'globe' && z.h > 1.08 && dk(view.focusIndex(), kIn) <= 1, 'globe, same cell', z.level + ', h ' + z.h + ', ' + dk(view.focusIndex(), kIn) + ' cells');
    check('Leaving the band hides the chunk', view.info().region === null, 'null', JSON.stringify(view.info().region));
    {
      let strength;
      R0.last.scene.traverse(o=>{if(o.isDirectionalLight)strength=o.intensity;});
      check('T105 ascent restores the globe sun',strength===2.6,2.6,strength);
    }
    check('T93 space returns above the region', R0.last.scene.background===null,'no background',R0.last.scene.background);
    check('T110 no night haze in orbit', R0.last.scene.fog == null, 'clear', R0.last.scene.fog);
    { let fl = null; R0.last.scene.traverse(o => { if (o.name === 'Handoff floor') fl = o; }); check('T84-F1: above the region band the handoff floor is off', !!fl && fl.intensity === 0, '0', fl && fl.intensity); }

    /* hysteresis */
    view.zoom(z.dist / (1 + 0.95)); run(1);
    check('Inside the hysteresis band the level holds (globe at h 0.95)', view.zoomState().level === 'globe', 'globe', view.zoomState().level);

    /* focusCell */
    const target = 30 * W + 100;
    check('focusCell accepts a cell from orbit', view.focusCell(target, { h: 0.5 }) === true, 'true', 'true');
    run(120, 0.02);
    z = view.zoomState();
    check('focusCell brings the cell under the screen centre at the asked height', view.focusIndex() === target && near(z.h, 0.5, 1e-6), target + ' at h 0.5', view.focusIndex() + ' at h ' + z.h);
    const hit = view.pick(700, 425);
    check('A tap at the screen centre picks that same cell (or its neighbour)', hit && dk(hit.cell, target) <= 1, target, hit && hit.cell);
    const sea = (() => { for (let k = 20 * W; k < 50 * W; k++) if (P.elev[k] < -1500) return k; return -1; })();
    view.focusCell(sea, { h: 0.5, now: true }); run(1);
    check('focusCell with now lands at once', view.focusIndex() === sea, sea, view.focusIndex());

    /* pan in the region */
    const kp = view.focusIndex();
    view.orbit(-200, 0); run(1);
    check('A drag in the region band pans along the ground instead of turning the globe', view.zoomState().level === 'region' && view.focusIndex() !== kp && ((view.focusIndex() % W) - (kp % W) + W) % W < W / 2, 'focus moves east', (kp % W) + ' -> ' + (view.focusIndex() % W));

    /* the region layers get the contract ctx */
    const seen = [];
    const probe = { id: 'probe', levels: ['region'], budget: { draws: 1, tris: 10, region: { draws: 1, tris: 4000 } }, build(ctx) { seen.push(['build', ctx]); return { draws: 1, tris: 4 }; }, frame(ctx) { seen.push(['frame', ctx]); return { draws: 1, tris: 4 }; }, dispose() { seen.push(['dispose']); } };
    const bad = { id: 'bad', levels: ['region'], build() { throw new Error('broken on purpose'); }, frame() {}, dispose() {} };
    const warn = console.warn; let warned = 0; console.warn = () => { warned++; };
    const registry=['plants','creatures','rivers','settlements'];
    const calls=[];
    const observers=registry.map(id=>({id,levels:['region'],
      build(ctx){calls.push([id,'build',ctx.radius,ctx.handoff]);return null;},
      frame(ctx){calls.push([id,'frame',ctx.radius,ctx.handoff]);return null;},dispose(){}}));
    let firstBuild=true;
    const transient={id:'transient',levels:['region'],build(){
      if(!firstBuild)return null;
      firstBuild=false;return {draws:1,tris:30};
    },frame(){return null;},dispose(){}};
    const v2 = mod.create(canvas, { tier: 'low', regionLayers: [probe, bad, transient, ...observers] });
    v2.frame(snap, 0.016); v2.focusCell(target, { h: 0.4, now: true }); v2.frame(snap, 0.016); v2.frame(snap, 0.016);
    console.warn = warn;
    const c = (seen.find(s => s[0] === 'frame') || [])[1] || {};
    const keys = ['THREE', 'P', 'level', 'focus', 'radius', 'h', 'fade', 'handoff', 'tier', 'phone', 'group', 'heightAt', 'cellToLocal', 'budget', 'triBudget'];
    check('A region layer is built and framed with every contract ctx field', keys.every(k => k in c) && c.level === 'region' && c.radius === 12 && c.focus === target, keys.length + ' fields, focus ' + target, keys.filter(k => k in c).length + ' fields, focus ' + c.focus);
    check('T83: region ctx triBudget comes from the layer’s declared region budget, not the general 12000', c.triBudget === 4000, '4000', String(c.triBudget));
    const p0 = c.cellToLocal ? c.cellToLocal(target % W, (target / W) | 0) : null;
    check('ctx.cellToLocal puts the focus cell at the group origin, on its ground', p0 && Math.abs(p0.x) < 1e-6 && Math.abs(p0.z) < 1e-6 && near(p0.y, WD.liftAt(P.elev[target], WD.regionBlend(0.4), W) * WD.unitsPerR(W), 1e-6), 'x 0, z 0', p0 && [p0.x.toFixed(4), p0.z.toFixed(4)].join(', '));
    check('ctx.heightAt is the recorded height in metres', c.heightAt && near(c.heightAt(target % W, (target / W) | 0), P.elev[target], 1e-6), P.elev[target].toFixed(1), c.heightAt && c.heightAt(target % W, (target / W) | 0).toFixed(1));
    check('A layer that throws is dropped with one note and the view keeps drawing', warned === 1 && v2.info().region.layers.some(l => l.id === 'probe'), '1 note, probe still drawn', warned + ' note(s)');
    v2.focusCell(target,{h:.27,now:true});v2.frame(snap,.016);
    const cut=seen.filter(s=>s[0]==='frame').at(-1)[1];
    check('T118 all registrations receive radius and the current handoff',
      registry.every(id=>calls.some(([k,fn,r,b])=>k===id&&fn==='build'&&r===12&&b===0)&&
        calls.some(([k,fn,r,b])=>k===id&&fn==='frame'&&r===12&&b===1)),'all',calls);
    v2.focusCell(target+1,{h:.27,now:true});v2.frame(snap,.016);
    const empty=v2.info().region.layers.find(l=>l.id==='transient');
    check('T118 null rebuild clears prior counts and keeps allowance',
      empty?.draws===0&&empty.tris===0&&empty.budgetTris===12000,'0/0/12000',empty);
    check('T104 real region caller delivers full opacity and gather at the cut',
      cut.fade===1&&cut.handoff===1&&cut.radius===12,'1/1/12',[cut.fade,cut.handoff,cut.radius].join('/'));
    while (v2.zoomState().level === 'region') { v2.zoom(1 / 1.5); v2.frame(snap, 0.016); }
    check('Leaving the band disposes the region layers', seen[seen.length - 1][0] === 'dispose', 'dispose last', seen[seen.length - 1][0]);
    v2.dispose();

    /* the real plants and creature layers at region level */
    {
      const cover = new Float32Array(N); for (let k = 0; k < N; k++) if (P.elev[k] > 0) cover[k] = 0.3;
      P.species = [{ id: 3, plant: true, color: [70, 140, 60], cover }];
      const notes = []; console.warn = (...a) => notes.push(a.map(String).join(' '));
      const v3 = mod.create(canvas, { tier: 'low' });
      v3.frame(snap, 0.016); v3.focusCell(target, { h: 0.35, now: true });
      for (let q = 0; q < 5; q++) v3.frame(snap, 0.016);
      console.warn = warn;
      const ls = v3.info().region.layers, pl = ls.find(l => l.id === 'plants');
      check('The plants layer draws its region clusters inside 5 draws and 12000 triangles', pl && pl.draws >= 1 && pl.draws <= 5 && pl.tris > 0 && pl.tris <= 12000, '1-5 draws, <= 12000 tris', pl ? pl.draws + ' draws, ' + pl.tris + ' tris' : 'none');
      const rv = ls.find(l => l.id === 'rivers'), rvBudget = rv && rv.budgetTris;
      check('The rivers layer is in the region list, inside 2 draws and its declared 4000-triangle budget', !!rv && rv.draws <= 2 && rvBudget === 4000 && rv.tris >= 0 && rv.tris <= rvBudget, 'rivers, <= 2 draws, tris <= declared 4000', rv ? rv.draws + ' draws, ' + rv.tris + ' tris, budget ' + rvBudget : 'none');
      const cr = ls.find(l => l.id === 'creatures');
      check('T83-F4: the creature layer reports its declared region budget (288 on the low tier) like plants and rivers',
        !!cr && cr.budgetTris === 288 && pl && pl.budgetTris === 12000 && rv && rv.budgetTris === 4000,
        'creatures 288, plants 12000, rivers 4000', cr ? 'creatures ' + cr.budgetTris + ', plants ' + (pl && pl.budgetTris) + ', rivers ' + (rv && rv.budgetTris) : 'none');
      check('No region layer is dropped on a plain planet', notes.length === 0, 'no notes', notes.join(' | ').slice(0, 200) || 'none');
      v3.dispose(); P.species = [];
    }

    /* the region material lifts the relief on the GPU */
    const THREE = await import(pathToFileURL(path.join(GAME, 'vendor/three/three.module.min.js')).href);
    /* T120: region cloud layer and moving ground shadow */
    {
      const cA = WD.cloudAlpha, rA = WD.regionCloudAlpha;
      const vals = [0.6, 0.5, 0.45, 0.4, 0.36].map(h => rA(h) + cA(h));
      check('T120: region clouds fade in as globe clouds fade out, so their opacities sum to 1 from h 0.6 to 0.36', vals.every(v => near(v, 1, 1e-12)) && rA(0.6) === 0 && rA(0.27) === 0, '1 and 0 at 0.6/0.27', vals.map(v => v.toFixed(4)).join(', '));
      let cloudy = -1, clear = -1;
      for (let j = 20; j < 50 && (cloudy < 0 || clear < 0); j++) for (let i = 0; i < W; i++) { const k = j * W + i; if (cloudy < 0 && P.cloud[k] > 0.9) cloudy = k; if (clear < 0 && P.cloud[k] < 0.05) clear = k; }
      check('T120: the test planet has a cloudy and a clear cell', cloudy >= 0 && clear >= 0, 'both', P.cloud[cloudy]?.toFixed(3) + ' / ' + P.cloud[clear]?.toFixed(3));
      const v4 = mod.create(canvas, { tier: 'low', regionLayers: [] });
      const R4 = globalThis.__t43renderer;
      v4.frame(snap, 0.016);
      v4.focusCell(cloudy, { h: 0.6, now: true }); v4.frame(snap, 0.016);
      {
        let gc0 = null; R4.last.scene.traverse(o => { if (o.name === 'Globe clouds') gc0 = o; });
        const c60 = v4.info().region.clouds;
        check('T120: at h 0.6 the region sheet is off and the globe clouds are whole', c60 && c60.opacity === 0 && c60.draws === 0 && near(gc0.material.opacity, 1, 1e-3), 'region 0 / globe 1', c60 ? c60.opacity + ' / ' + gc0.material.opacity.toFixed(3) : 'none');
      }
      v4.focusCell(cloudy, { h: 0.45, now: true }); v4.frame(snap, 0.016); v4.frame(snap, 0.016);
      let rcMesh = null, gcMesh = null, chunkM = null;
      R4.last.scene.traverse(o => { if (o.name === 'Region clouds') rcMesh = o; if (o.name === 'Globe clouds') gcMesh = o; if (o.name === 'Region chunk') chunkM = o; });
      const cl = v4.info().region.clouds;
      {
        let rcF = null; R4.last.scene.traverse(o => { if (o.name === 'Region clouds') rcF = o; });
        const fa = rcF && rcF.geometry.attributes.aFade;
        let fmin = 9, fmax = -9; if (fa) for (let q = 0; q < fa.array.length; q++) { fmin = Math.min(fmin, fa.array[q]); fmax = Math.max(fmax, fa.array[q]); }
        const cs = rcF && rcF.material; let fd = '';
        if (cs && cs.onBeforeCompile) { const sh = { uniforms: {}, vertexShader: '', fragmentShader: '#include <common>\n#include <alphamap_fragment>' }; cs.onBeforeCompile(sh); fd = sh.fragmentShader; }
        check('T120: the cloud sheet fades to zero at its chunk edges and the alpha shader applies that fade', !!fa && fmin === 0 && fmax === 1 && fd.includes('vCloudFade') && fd.includes('diffuseColor.a *= vCloudFade'), 'edge 0, interior 1, alpha fade', fa ? fmin + ' / ' + fmax : 'none');
      }
      check('T120: at h 0.45 a cloudy region draws one low cloud sheet (2048 triangles) over the chunk', rcMesh && rcMesh.visible && rcMesh.geometry.index.count / 3 === 2048 && cl && cl.draws === 1 && cl.tris === 2048 && near(cl.opacity, rA(0.45), 1e-3) && near(cl.cover, P.cloud[cloudy], 1e-3),
        '1 draw, 2048 tris, opacity ' + rA(0.45).toFixed(3) + ', cover ' + P.cloud[cloudy].toFixed(3), cl ? cl.draws + ' draw, ' + cl.tris + ' tris, ' + cl.opacity + ', ' + cl.cover : 'none');
      check('T120: globe clouds and region clouds crossfade at h 0.45, opacities summing to 1', gcMesh && gcMesh.visible && near(gcMesh.material.opacity + cl.opacity, 1, 1e-3), '1', gcMesh ? (gcMesh.material.opacity + cl.opacity).toFixed(4) : 'none');
      const sh = { uniforms: {}, vertexShader: THREE.ShaderLib.standard.vertexShader, fragmentShader: THREE.ShaderLib.standard.fragmentShader };
      chunkM.material.onBeforeCompile(sh);
      check('T120: the region ground carries the recorded cover and moving cloud shadow', sh.uniforms.uCloudMap && sh.uniforms.uCloudCover && near(sh.uniforms.uCloudCover.value, P.cloud[cloudy], 1e-6) && sh.fragmentShader.includes('cloudShadow') && sh.vertexShader.includes('vCloudUv'), 'cover ' + P.cloud[cloudy].toFixed(3) + ' and shadow shader', 'present');
      const d0 = cl.drift, t0 = sh.uniforms.uCloudTime.value, off0 = rcMesh.material.alphaMap ? rcMesh.material.alphaMap.offset.x : 0;
      for (let q = 0; q < 5; q++) v4.frame(snap, 0.2);
      const cl2 = v4.info().region.clouds;
      check('T120: the cloud sheet and its ground shadow drift with presentation time', cl2.drift !== d0 && rcMesh.material.alphaMap && near(rcMesh.material.alphaMap.offset.x, cl2.drift, 1e-5) && off0 !== rcMesh.material.alphaMap.offset.x && sh.uniforms.uCloudTime.value > t0, 'drift moves and shadow time advances', d0 + ' -> ' + cl2.drift + ', offset ' + (rcMesh.material.alphaMap ? rcMesh.material.alphaMap.offset.x.toFixed(5) : 'none'));
      check('T120: the region cloud texture is the same recorded P.cloud canvas as the globe clouds', rcMesh.material.alphaMap && gcMesh.material.alphaMap && rcMesh.material.alphaMap.image === gcMesh.material.alphaMap.image, 'same canvas', rcMesh.material.alphaMap && gcMesh.material.alphaMap ? 'same' : 'different');
      v4.focusCell(clear, { h: 0.45, now: true }); v4.frame(snap, 0.016); v4.frame(snap, 0.016);
      const cc = v4.info().region.clouds;
      check('T120: at h 0.45 a clear cell reports near-zero recorded cover on the cloud layer and ground shadow', cc && cc.cover < 0.1 && cc.shadow < 0.1 && cc.draws === 1 && sh.uniforms.uCloudCover.value < 0.1, 'cover < 0.1', cc ? cc.cover + ' / ' + cc.shadow : 'none');
      v4.focusCell(cloudy, { h: 0.35, now: true }); v4.frame(snap, 0.016);
      const c35 = v4.info().region.clouds;
      check('T120: at h 0.35 the region cloud sheet is on and the globe clouds are off', c35 && c35.draws === 1 && c35.opacity > 0.9 && near(gcMesh.material.opacity, 0, 1e-3), 'region on, globe 0', c35 ? c35.opacity + ' / ' + gcMesh.material.opacity.toFixed(3) : 'none');
      v4.focusCell(cloudy, { h: 0.27, now: true }); v4.frame(snap, 0.016);
      const c27 = v4.info().region.clouds;
      check('T120: at the handoff the cloud sheet fades out and the ground shadow keeps the focus cell cover for T58 weather', c27 && c27.opacity === 0 && c27.draws === 0 && !rcMesh.visible && near(sh.uniforms.uCloudCover.value, P.cloud[cloudy], 1e-6) && near(sh.uniforms.uHand.value, 1, 1e-6), 'sheet 0, shadow cover ' + P.cloud[cloudy].toFixed(3), c27 ? c27.opacity + ', ' + sh.uniforms.uCloudCover.value.toFixed(3) + ', hand ' + sh.uniforms.uHand.value : 'none');
      const v5 = mod.create(phoneCanvas, { tier: 'low', regionLayers: [] });
      v5.frame(snap, 0.016); v5.focusCell(cloudy, { h: 0.45, now: true }); v5.frame(snap, 0.016); v5.frame(snap, 0.016);
      const pcl = v5.info().region.clouds;
      check('T120: the phone view draws the same one-draw 2048-triangle region cloud sheet', pcl && pcl.draws === 1 && pcl.tris === 2048 && near(pcl.opacity, rA(0.45), 1e-3), '1 draw, 2048 tris', pcl ? pcl.draws + ' draw, ' + pcl.tris + ' tris' : 'none');
      v4.dispose(); v5.dispose();
    }

    {
      const {regionHomes}=await import(pathToFileURL(path.join(GAME,'vis3d-region-homes.js')).href);
      const l=regionHomes(),group=new THREE.Group();
      const ctx={THREE,group,level:'region',P:{W:24,H:8,settlements:[{k:24,size:300}],ruins:[{k:47,n:2}]},
        focus:24,triBudget:24,cellToLocal:(i,j)=>({x:i===23?-2:0,y:.2,z:0})};
      const a=l.build(ctx),m=group.children[0],p=new THREE.Matrix4();
      m.getMatrixAt(0,p);const initial=p.getMaxScaleOnAxis();
      ctx.handoff=1;l.frame(ctx);m.getMatrixAt(0,p);
      check('T67 wrapped roofs and grey ruins shrink to the tile',a.triangles===24&&a.ruins===1&&
        a.towns===1&&p.getMaxScaleOnAxis()<initial&&near(m.instanceMatrix.array[28],-44/9,1e-5),'24',a.triangles);
      ctx.triBudget=12;const b=l.frame(ctx);ctx.fade=0;const hidden=l.frame(ctx);
      check('T67 tight cap and reversible hiding',b.towns===1&&!b.ruins&&!hidden.draws&&!m.visible,'1/0',b.towns);
      l.dispose();check('T67 level exit releases the batch',!group.children.length,'0',group.children.length);
    }
    let chunkMesh = null;
    R0.last.scene.traverse(o => { if (o.name === 'Region chunk') chunkMesh = o; });
    const sh = { uniforms: {}, vertexShader: THREE.ShaderLib.standard.vertexShader, fragmentShader: THREE.ShaderLib.standard.fragmentShader };
    chunkMesh.material.onBeforeCompile(sh);
    check('The region shader replaces the begin and normal chunks with the lifted relief', sh.vertexShader.includes('aLift * uLift') && !sh.vertexShader.includes('#include <begin_vertex>') && !sh.vertexShader.includes('#include <beginnormal_vertex>') && sh.uniforms.uLift && sh.uniforms.uSunView, 'replaced', 'ok');
    check('The night-light mask is still applied on the chunk', /totalEmissiveRadiance \*= smoothstep/.test(sh.fragmentShader), 'present', 'ok');

    /* back from the close-up */
    snap.focus = 20 * W + 60;
    view.setMode('surface'); view.frame({ ...snap, view: 'close' }, 0.016);
    view.setMode('globe'); run(1);
    z = view.zoomState();
    check('Climbing out of the close-up lands in the region band over the same cell, just above the handoff', z.level === 'region' && near(z.h, 0.27 * 1.08, 1e-9) && view.focusIndex() === snap.focus, 'region, h 0.2916, cell ' + snap.focus, z.level + ', h ' + z.h + ', cell ' + view.focusIndex());

    /* looking changes nothing */
    const after = Buffer.from(P.elev.buffer).toString('base64').length + ':' + P.elev.reduce((a, v, i) => (a + v * (i % 13 + 1)) % 1e9, 0) + ':' + P.cloud.reduce((a, v) => a + v, 0);
    check('Looking changes nothing: the planet\'s arrays are as they were', after === before, 'same', after === before ? 'same' : 'changed');
    check('The view never draws from the planet\'s RNG', rands === 0, '0', rands);
    view.dispose(); view = null;
    check('dispose releases the renderer', globalThis.__t43renderer.disposed === true, 'true', String(globalThis.__t43renderer.disposed));
  } catch (err) {
    check('The view runs headless without throwing', false, 'no exception', err && err.stack ? err.stack.split('\n').slice(0, 4).join(' | ') : String(err));
  }
  done();
})();
