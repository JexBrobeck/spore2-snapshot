/* vis3d.js — VISUAL-001: the Three.js layer. An ES module, loaded lazily by vis3d-loader.js; it never runs in a page
 * that has no WebGL.
 *
 * Contract — Owns: the WebGL scene, its two modes (globe, system), the textures built from the planet's grid, and picking.
 * Reads: a snapshot the loader passes in: plain data and read-only references to the planet's arrays. Writes: nothing but
 * its own GPU state. Assumptions: called with a canvas whose context is not yet created; every draw uses presentation
 * time; the simulation is never stepped or read with rand() from here.
 */
import * as THREE from './vendor/three/three.module.min.js';
import { createSurface } from './vis3d-surface.js';
import { createPlantsLayer } from './vis3d-plants-layer.js';
import { createCreatureLayer } from './life/creatures.mjs';
import './vis3d-globe-core.js';
/* vis3d-core.js is a classic script, loaded before the game boots; it publishes itself here rather than as a module. */
const { orbitLayout, orbitPoint, moonAngle, moonOrbitRadius, moonMass, systemStructureKey, spherePointFromCell, cellFromSpherePoint, fitCanvas } = window.Vis3DMath || {};

const TAU = Math.PI * 2;

/* T43 (VIEW-CONTRACT.md): the globe's pixels, relief and stars come from vis3d-globe-core.js, a pure UMD file this
 * import runs once; it publishes window.Vis3DGlobe. */
const G = window.Vis3DGlobe;
const GRAIN_N = 256;
let grain = null; // one tileable grain for every planet, built on first use

/** A canvas, its pixels and a texture reading it. Rows are painted into im.data off screen; put() shows them at once. */
function paintTarget(w, h, srgb) {
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const g = cv.getContext('2d'), im = g.createImageData(w, h), tex = new THREE.CanvasTexture(cv);
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  return { w, h, im, tex, put() { g.putImageData(im, 0, 0); tex.needsUpdate = true; }, dispose() { tex.dispose(); } };
}

/** Sphere segments per tier (VIEW-CONTRACT.md section 3). */
const SEGMENTS = { low: [128, 64], medium: [192, 96], high: [256, 128] };
const TEX_W = { low: 512, medium: 1024, high: 2048 };

export function create(canvas, opts) {
  const o = opts || {};
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: o.tier !== 'low', alpha: false, powerPreference: 'high-performance' });
  let dead = false; // set by context loss; nothing is drawn or picked through a lost context
  renderer.setPixelRatio(1); // the buffer is sized explicitly below, under the same 900k-pixel cap as the 2D canvas
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  /* ---------- planet ---------- */
  const globeScene = new THREE.Scene();
  const globeCam = new THREE.PerspectiveCamera(42, 1, 0.05, 60);
  const tiltGroup = new THREE.Group();
  const spinGroup = new THREE.Group();
  const globeLight = new THREE.Vector3(), globeTurn = new THREE.Quaternion();
  tiltGroup.add(spinGroup);
  globeScene.add(tiltGroup);
  const sun = new THREE.DirectionalLight(0xfff4e0, 2.6);
  sun.position.set(4, 1.2, 2);
  globeScene.add(sun);
  globeScene.add(new THREE.AmbientLight(0x8fa6c8, 0.06)); // low, so the night side is dark and the city lights read
  /* The sun's direction in view space, shared by the night-light mask and the atmosphere; set every globe frame. */
  const sunView = { value: new THREE.Vector3(0, 0, 1) };

  /* T43-F1: three.js's sphere puts u = 0 a quarter turn from spherePointFromCell's longitude origin. Turning the
   * geometry by -pi/2 about y makes the texture, picking, lights and layers agree on every cell (tests/t_vis3d_globe.js). */
  function makeSphere(radius, ws, hs) {
    const g = new THREE.SphereGeometry(radius, ws, hs);
    g.rotateY(-Math.PI / 2);
    return g;
  }
  let globeTier = '', sphereGeo = null;
  const surfaceMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0, emissive: 0x000000, emissiveIntensity: 1.3 });
  /* Night lights show only where the ground faces away from the sun. */
  surfaceMat.onBeforeCompile = sh => {
    sh.uniforms.uSunView = sunView;
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uSunView;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n\ttotalEmissiveRadiance *= smoothstep( 0.12, -0.22, dot( normal, uSunView ) );');
  };
  surfaceMat.customProgramCacheKey = () => 't43-globe-night';
  const planetMesh = new THREE.Mesh(undefined, surfaceMat);
  spinGroup.add(planetMesh);

  /* Clouds are lit, so they are bright by day and dark by night; their cover is grey pixels in the alpha map. */
  const cloudMat = new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: true, depthWrite: false, alphaMap: null });
  const cloudMesh = new THREE.Mesh(makeSphere(1.016, 96, 48), cloudMat);
  cloudMesh.visible = false;
  spinGroup.add(cloudMesh);

  const atmoMat = new THREE.ShaderMaterial({
    uniforms: { uSunView: sunView },
    vertexShader: 'varying vec3 vN; varying vec3 vP; void main(){ vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); vP = mv.xyz; gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform vec3 uSunView; varying vec3 vN; varying vec3 vP; void main(){ vec3 n = normalize(vN); float rim = pow(1.0 - abs(dot(n, normalize(-vP))), 2.4); float d = dot(n, uSunView); float day = smoothstep(-0.3, 0.35, d); vec3 c = mix(vec3(1.0, 0.45, 0.18), vec3(0.32, 0.58, 1.0), smoothstep(-0.05, 0.45, d)); gl_FragColor = vec4(c * day, rim * day * 0.95); }',
    blending: THREE.AdditiveBlending,
    side: THREE.BackSide,
    transparent: true,
    depthWrite: false
  });
  const atmo = new THREE.Mesh(new THREE.SphereGeometry(1.055, 64, 32), atmoMat);
  tiltGroup.add(atmo);

  /* A fixed star field, the same every visit. */
  const sf = G.starField(1800, 45), starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(sf.pos, 3));
  starGeo.setAttribute('color', new THREE.BufferAttribute(sf.col, 3));
  const starMat = new THREE.PointsMaterial({ size: 1.6, sizeAttenuation: false, vertexColors: true, depthWrite: false });
  globeScene.add(new THREE.Points(starGeo, starMat));

  /*
   * The globe's paint job: colour, roughness, clouds, night lights and relief, rebuilt from the recorded grid. The first
   * build for a planet or tier is done at once; later ones (a new year) are spread over frames at a few ms a frame, and
   * the finished pixels replace the old ones in one step. Presentation only: the planet is read, never written.
   */
  let colourT = null, roughT = null, cloudT = null, lightT = null, job = null, paintedP = null, paintedYear = -1, lastJobAt = -1e9, clock = 0;
  const REPAINT_S = 2;
  function setTier(tier) {
    const t = SEGMENTS[tier] ? tier : 'medium';
    if (t === globeTier) return;
    globeTier = t;
    if (sphereGeo) sphereGeo.dispose();
    sphereGeo = makeSphere(1, SEGMENTS[t][0], SEGMENTS[t][1]);
    sphereGeo.userData.base = Float32Array.from(sphereGeo.attributes.position.array);
    sphereGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1 + G.RELIEF + 0.005);
    planetMesh.geometry = sphereGeo;
    for (const t2 of [colourT, roughT, cloudT, lightT]) if (t2) t2.dispose();
    const w = TEX_W[t], cw = Math.min(1024, w), lw = Math.min(1024, w);
    colourT = paintTarget(w, w / 2, true); roughT = paintTarget(w, w / 2, false);
    cloudT = paintTarget(cw, cw / 2, false); lightT = paintTarget(lw, lw / 2, true);
    surfaceMat.map = colourT.tex; surfaceMat.roughnessMap = roughT.tex; surfaceMat.emissiveMap = lightT.tex;
    surfaceMat.emissive.setHex(0xffffff); surfaceMat.needsUpdate = true;
    cloudMat.alphaMap = cloudT.tex; cloudMat.needsUpdate = true;
    paintedP = null; job = null;
  }
  function startJob(P, biomes) {
    job = { P, cc: G.cellColours(P, biomes), year: P.year, y: 0, cy: 0, v: 0 };
    lastJobAt = clock;
  }
  /** Advance the paint job for at most ms milliseconds (Infinity: finish now). */
  function runJob(ms) {
    if (!job) return;
    if (!grain) grain = G.grainTile(GRAIN_N, 4243);
    const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now()), t0 = now();
    const P = job.P, pos = sphereGeo.attributes.position, nor = sphereGeo.attributes.normal, base = sphereGeo.userData.base, rv = {};
    const left = () => now() - t0 < ms;
    if (!job.pos) { job.pos = new Float32Array(pos.count * 3); job.nor = new Float32Array(pos.count * 3); }
    while (job.y < colourT.h && left()) {
      const y1 = Math.min(colourT.h, job.y + 8);
      G.globeRows(P, job.cc, colourT.w, colourT.h, grain, GRAIN_N, job.y, y1, colourT.im.data, roughT.im.data);
      job.y = y1;
    }
    while (job.y >= colourT.h && job.cy < cloudT.h && left()) {
      const y1 = Math.min(cloudT.h, job.cy + 16);
      G.cloudRows(P, cloudT.w, cloudT.h, grain, GRAIN_N, job.cy, y1, cloudT.im.data);
      job.cy = y1;
    }
    while (job.cy >= cloudT.h && job.v < pos.count && left()) {
      const v1 = Math.min(pos.count, job.v + 2048);
      for (let v = job.v; v < v1; v++) {
        const x = base[v * 3], y = base[v * 3 + 1], z = base[v * 3 + 2];
        G.reliefVertex(P, x, y, z, 3, rv);
        job.pos[v * 3] = x * rv.r; job.pos[v * 3 + 1] = y * rv.r; job.pos[v * 3 + 2] = z * rv.r;
        job.nor[v * 3] = rv.nx; job.nor[v * 3 + 1] = rv.ny; job.nor[v * 3 + 2] = rv.nz;
      }
      job.v = v1;
    }
    if (job.v < pos.count) return;
    /* finished: show everything in the same frame */
    const lp = G.lightPixels(P, lightT.w, lightT.h);
    lightT.im.data.set(lp);
    colourT.put(); roughT.put(); cloudT.put(); lightT.put();
    pos.array.set(job.pos); nor.array.set(job.nor);
    pos.needsUpdate = true; nor.needsUpdate = true;
    cloudMesh.visible = !!P.cloud;
    paintedP = P; paintedYear = job.year; job = null;
  }

  /* ---------- system ---------- */
  const sysScene = new THREE.Scene();
  const sysCam = new THREE.PerspectiveCamera(45, 1, 0.1, 400);
  const star = new THREE.Mesh(new THREE.SphereGeometry(0.9, 32, 16), new THREE.MeshBasicMaterial({ color: 0xfff1c2 }));
  sysScene.add(star);
  const glow = new THREE.Mesh(new THREE.SphereGeometry(1.35, 32, 16), new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0.16, depthWrite: false }));
  sysScene.add(glow);
  const starLight = new THREE.PointLight(0xfff0d0, 2.4, 0, 0);
  sysScene.add(starLight);
  sysScene.add(new THREE.AmbientLight(0x5570a0, 0.35));
  let sysGroup = null, sysKey = '', bodies = [], layouts = [], bodyMeshes = [], moonMeshes = [];
  const selRing = new THREE.Mesh(new THREE.TorusGeometry(1, 0.02, 8, 48), new THREE.MeshBasicMaterial({ color: 0xf5d02a }));
  selRing.rotation.x = Math.PI / 2; selRing.visible = false; sysScene.add(selRing);
  const focusTarget = new THREE.Vector3();

  function disposeGroup(g) {
    if (!g) return;
    for (const m of g.children.slice()) g.remove(m);
    sysScene.remove(g);
    g.traverse(n => { if (n.geometry && n.geometry.dispose) n.geometry.dispose(); if (n.material && n.material.dispose && n.material !== surfaceMat) n.material.dispose(); });
  }
  function buildSystem(snap) {
    /* Structural state only (see vis3d-core.systemStructureKey): claim, size and each moon's mass must rebuild; colour
     * and a moon's distance are applied per frame, so ordinary animation or a changing climate never reconstructs. */
    const key = systemStructureKey(snap.system, snap.bodies);
    if (key === sysKey) return;
    sysKey = key;
    disposeGroup(sysGroup);
    sysGroup = new THREE.Group(); sysScene.add(sysGroup);
    bodies = snap.bodies; bodyMeshes = []; moonMeshes = [];
    layouts = orbitLayout(bodies);
    const maxR = 10;
    bodies.forEach((b, n) => {
      const r = 0.11 + 0.36 * layouts[n].f; // the same fraction sysPos uses, scaled into scene units below
      const orbitR = 2.2 + (r - 0.11) / 0.36 * (maxR - 2.2);
      layouts[n].sceneR = orbitR;
      const ringPts = [];
      for (let q = 0; q <= 180; q++) { const a = q / 180 * TAU; ringPts.push(new THREE.Vector3(orbitR * Math.cos(a), 0, orbitR * Math.sin(a))); }
      const ring = new THREE.Line(new THREE.BufferGeometry().setFromPoints(ringPts), new THREE.LineBasicMaterial({ color: 0x9fb2d6, transparent: true, opacity: n === snap.sel ? 0.75 : 0.3 }));
      sysGroup.add(ring);
      const rad = 0.16 + 0.2 * Math.min(2, b.size);
      const col = snap.bodyColours[n] || [150, 130, 110];
      const mat = new THREE.MeshStandardMaterial({ color: new THREE.Color(`rgb(${col[0] | 0},${col[1] | 0},${col[2] | 0})`), roughness: 0.9, metalness: 0, emissive: new THREE.Color(0x111111) });
      const mesh = new THREE.Mesh(new THREE.SphereGeometry(rad, 24, 16), mat);
      mesh.userData.body = n;
      sysGroup.add(mesh); bodyMeshes.push(mesh);
      const moonList = [];
      (b.moons || []).forEach((m, q) => {
        const mm = new THREE.Mesh(new THREE.SphereGeometry(0.05 + 0.03 * moonMass(m), 12, 8), new THREE.MeshStandardMaterial({ color: 0xc9ced6, roughness: 1 }));
        mm.userData.moonOf = n;
        sysGroup.add(mm); moonList.push(mm); moonMeshes.push(mm);
      });
      if (b.claimed) { // ownership: the same amber ring the 2D system view draws
        const ring = new THREE.Mesh(new THREE.TorusGeometry(rad * 1.55, 0.022, 8, 30), new THREE.MeshBasicMaterial({ color: 0xf0a93f }));
        ring.rotation.x = Math.PI / 2;
        mesh.add(ring);
      }
      mesh.userData.moons = moonList;
      mesh.userData.orbitR = orbitR;
      mesh.userData.rad = rad;
      mesh.userData.size = b.size;
    });
  }

  /* ---------- camera state, per mode ---------- */
  const camState = { globe: { yaw: 0.5, pitch: 0.25, dist: 3.1 }, system: { yaw: 0.55, pitch: 0.42, dist: 15 } };
  let mode = 'globe', surface = null;
  const layers = o.layers || [createPlantsLayer(), createCreatureLayer()];
  const droppedLayers = new WeakSet();
  function openSurface(sn) {
    surface = createSurface({ tier: sn?.tier || o.tier || 'high', layers, droppedLayers });
    surface.resize(api.cssW || 640, api.cssH || 360);
    surface.enter(sn);
  }
  function placeCamera(cam, s, target) {
    const cp = Math.cos(s.pitch);
    cam.position.set(s.dist * cp * Math.sin(s.yaw), s.dist * Math.sin(s.pitch), s.dist * cp * Math.cos(s.yaw));
    cam.lookAt(target || 0, target ? target.y : 0, target ? target.z : 0);
  }

  let spin = 0, cloudSpin = 0, snapshot = null, focused = null;

  const api = {
    /** Which view the module is drawing: 'globe' or 'system'. */
    setMode(m) {
      if (m === mode) return;
      if (mode === 'surface' && surface) { surface.dispose(); surface = null; }
      mode = m; focused = null; focusTarget.set(0, 0, 0);
      if (m === 'surface') {
        openSurface(snapshot);
      }
      api.resize(api.cssW, api.cssH, api.dpr);
    },
    resize(cssW, cssH, dpr) {
      api.cssW = cssW; api.cssH = cssH; api.dpr = dpr;
      const s = fitCanvas(cssW, cssH, dpr, 900000);
      renderer.setSize(s.w, s.h, false);
      api.buffer = { w: s.w, h: s.h };
      globeCam.aspect = s.w / Math.max(1, s.h); globeCam.updateProjectionMatrix();
      sysCam.aspect = globeCam.aspect; sysCam.updateProjectionMatrix();
      if (surface) surface.resize(s.w, s.h);
    },
    /** One presented frame. snap: read-only planet/system data; dt seconds of presentation time. */
    frame(snap, dt) {
      if (dead) return;
      snapshot = snap;
      if (!snap || !snap.planet) return;
      const P = snap.planet;
      clock += Math.min(0.25, dt || 0);
      if (mode === 'globe') { // the globe is painted only while it is on screen
        setTier(snap.tier);
        if (P !== paintedP && !(job && job.P === P)) { startJob(P, snap.biomes); runJob(Infinity); }
        else if (!job && P.year !== paintedYear && clock - lastJobAt >= REPAINT_S) startJob(P, snap.biomes);
        if (job) runJob(3);
      }

      spin += dt * (TAU / 60); // one turn a minute, independent of simulation speed
      cloudSpin += dt * (TAU / 95);
      tiltGroup.rotation.z = -(P.p && P.p.tilt ? P.p.tilt : 0) * Math.PI / 180;
      spinGroup.rotation.y = spin;
      cloudMesh.rotation.y = cloudSpin - spin;
      if (snap.sun) sun.position.set(snap.sun.x * 8, snap.sun.y * 8, snap.sun.z * 8);

      if (mode === 'surface') {
        if (!surface) openSurface(snap);
        // Use the displayed globe's hour even when its scene is off screen.
        spinGroup.getWorldQuaternion(globeTurn).invert();
        globeLight.copy(sun.position).applyQuaternion(globeTurn).normalize();
        surface.frame(snap, dt, globeLight);
        surface.render(renderer);
      } else if (mode === 'globe') {
        placeCamera(globeCam, camState.globe);
        globeCam.updateMatrixWorld();
        sunView.value.copy(sun.position).normalize().transformDirection(globeCam.matrixWorldInverse);
        renderer.render(globeScene, globeCam);
      } else {
        buildSystem(snap);
        const t = snap.system.t;
        bodies.forEach((b, n) => {
          const p = orbitPoint(b, t, layouts[n]), R = layouts[n].sceneR;
          const mesh = bodyMeshes[n];
          mesh.position.set(p.x / layouts[n].rx * R, 0, p.z / layouts[n].rx * R);
          const col = snap.bodyColours[n];
          if (col) mesh.material.color.setRGB(col[0] / 255, col[1] / 255, col[2] / 255, THREE.SRGBColorSpace);
          if (n === snap.sel) { selRing.visible = true; selRing.position.copy(mesh.position); selRing.scale.setScalar(mesh.userData.rad * 1.9); }
          if (mesh === focused) focusTarget.copy(mesh.position);
          (mesh.userData.moons || []).forEach((mm, q) => {
            const m = b.moons[q], a = moonAngle(m, t, q), md = moonOrbitRadius(m.dist, mesh.userData.rad);
            mm.position.set(mesh.position.x + md * Math.cos(a), 0, mesh.position.z + md * Math.sin(a));
          });
        });
        placeCamera(sysCam, camState.system, focusTarget);
        renderer.render(sysScene, sysCam);
      }
    },
    orbit(dx, dy) {
      if (mode === 'surface' && surface) return surface.orbit(dx, dy);
      const s = camState[mode];
      if (mode === 'system') { focused = null; focusTarget.set(0, 0, 0); }
      s.yaw -= dx * 0.006; s.pitch = Math.max(-1.25, Math.min(1.25, s.pitch + dy * 0.006));
    },
    /** Camera focus on a planet: a closer vantage aimed at it, as the 2D view marks the picked planet. */
    focus(i) {
      if (mode !== 'system' || !bodyMeshes[i]) return;
      focused = bodyMeshes[i];
      focusTarget.copy(focused.position);
      const s = camState.system; s.dist = 8; s.pitch = 0.32;
      s.yaw = Math.atan2(focused.position.x, focused.position.z);
    },
    /** Read-only: how far the 3D camera is from its subject, so a test can prove a wheel really zoomed. */
    zoomState() {
      if (mode === 'surface' && surface) return (surface.zoomState ? surface.zoomState() : null);
      const s = camState[mode]; return s ? { mode, dist: +s.dist.toFixed(4) } : null;
    },
    zoom(f) {
      if (mode === 'surface' && surface) return surface.zoom(f);
      const s = camState[mode];
      const lo = mode === 'globe' ? 1.35 : 4.5, hi = mode === 'globe' ? 8 : 60;
      s.dist = Math.max(lo, Math.min(hi, s.dist / f));
      if (mode === 'globe' && f > 1 && s.dist <= 1.36) { s.dist = 2.6; return 'in'; }
      return null;
    },
    /** Picking: { body } in the system, { cell } on the globe, or null. */
    pick(clientX, clientY) {
      if (mode === 'surface') return null;
      if (!snapshot || dead) return null;
      const r = canvas.getBoundingClientRect();
      const nx = ((clientX - r.left) / Math.max(1, r.width)) * 2 - 1, ny = -(((clientY - r.top) / Math.max(1, r.height)) * 2 - 1);
      const rc = new THREE.Raycaster(); rc.params.Line = { threshold: 0.02 };
      rc.setFromCamera(new THREE.Vector2(nx, ny), mode === 'globe' ? globeCam : sysCam);
      if (mode === 'system') {
        const hit = rc.intersectObjects(bodyMeshes, false)[0];
        return hit ? { body: hit.object.userData.body } : null;
      }
      const hit = rc.intersectObject(planetMesh, false)[0];
      if (!hit) return null;
      const local = planetMesh.worldToLocal(hit.point.clone());
      const P = snapshot.planet;
      const cell = cellFromSpherePoint({ x: local.x, y: local.y, z: local.z }, P.W, P.H, 1);
      return cell >= 0 ? { cell } : null;
    },
    info() {
      return { calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures,
        surface: surface ? surface.surfaceInfo() : null };
    },
    /** The live surface: counts, real agents and the pose the renderer used (page-test evidence). */
    surfaceInfo() { return surface ? surface.surfaceInfo() : null; },
    surfaceDebug() { return surface ? surface.debug() : null; },
    surfaceExit() { if (surface) { surface.dispose(); surface = null; } if (mode === 'surface') mode = 'globe'; },
    dispose() {
      if (surface) { surface.dispose(); surface = null; }
      for (const t of [colourT, roughT, cloudT, lightT]) if (t) t.dispose();
      disposeGroup(sysGroup);
      if (sphereGeo) sphereGeo.dispose();
      cloudMesh.geometry.dispose(); atmo.geometry.dispose(); starGeo.dispose();
      surfaceMat.dispose(); cloudMat.dispose(); atmoMat.dispose(); starMat.dispose();
      renderer.dispose();
    }
  };
  /* The module owns the context it created: loss must stop drawing and tell the loader, which restores the flat map. */
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); dead = true; if (o.onLost) o.onLost(); });
  canvas.addEventListener('webglcontextrestored', () => { if (o.onRestored) o.onRestored(); });

  api.cssW = canvas.clientWidth || 640; api.cssH = canvas.clientHeight || 360; api.dpr = o.dpr || 1;
  api.resize(api.cssW, api.cssH, api.dpr);
  return api;
}
