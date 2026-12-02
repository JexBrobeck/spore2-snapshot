/* vis3d.js — VISUAL-001: the Three.js layer. An ES module, loaded lazily by vis3d-loader.js; it never runs in a page
 * that has no WebGL.
 *
 * Contract — Owns: the WebGL scene, its two modes (globe, system), the textures built from the planet's grid, and picking.
 * Reads: a snapshot the loader passes in: plain data and read-only references to the planet's arrays. Writes: nothing but
 * its own GPU state. Assumptions: called with a canvas whose context is not yet created; every draw uses presentation
 * time; the simulation is never stepped or read with rand() from here.
 */
import * as THREE from './vendor/three/three.module.min.js';
import { createSurface, createSurfaceGeometryCache } from './vis3d-surface.js';
/* vis3d-core.js is a classic script, loaded before the game boots; it publishes itself here rather than as a module. */
const { orbitLayout, orbitPoint, moonAngle, moonOrbitRadius, moonMass, systemStructureKey, spherePointFromCell, cellFromSpherePoint, fitCanvas } = window.Vis3DMath || {};

const TAU = Math.PI * 2;

/** One colour for a grid cell, following the same rules as the 2D surface layer (closeview.js drawView). */
function cellColour(P, biomes, k, out) {
  const b = biomes && biomes[P.biome[k]];
  let c = b && b.color ? b.color : [120, 120, 120];
  let r = c[0], g = c[1], bl = c[2];
  const land = P.elev[k] > 0;
  if (!land) {
    const dep = Math.min(1, Math.max(0, -P.elev[k] / 5000));
    r *= 1.12 - 0.3 * dep; g *= 1.12 - 0.28 * dep; bl *= 1.08 - 0.2 * dep;
    if (P.plank) { const v = P.plank[k] || 0; r = 14 + 30 * v; g = 40 + 130 * v; bl = 84 + 40 * v; }
  } else if (P.flow && P.flow[k] > 6000) {
    const a = Math.min(0.9, 0.35 + 0.55 * Math.log10(P.flow[k] / 6000));
    r += (52 - r) * a; g += (120 - g) * a; bl += (190 - bl) * a;
  }
  const ice = (P.ice ? P.ice[k] : 0) * (land ? 0.85 : 0.9);
  r += (238 - r) * ice; g += (243 - g) * ice; bl += (247 - bl) * ice;
  out[0] = r; out[1] = g; out[2] = bl;
}

function surfaceTexture(P, biomes, size) {
  const w = size, h = size / 2, cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const g = cv.getContext('2d'), im = g.createImageData(w, h), d = im.data, col = [0, 0, 0];
  for (let y = 0; y < h; y++) {
    const j = Math.min(P.H - 1, Math.floor((y + 0.5) / h * P.H));
    for (let x = 0; x < w; x++) {
      const i = Math.min(P.W - 1, Math.floor((x + 0.5) / w * P.W)), k = j * P.W + i;
      cellColour(P, biomes, k, col);
      const o = (y * w + x) * 4;
      d[o] = col[0]; d[o + 1] = col[1]; d[o + 2] = col[2]; d[o + 3] = 255;
    }
  }
  g.putImageData(im, 0, 0);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  return tex;
}

function cloudTexture(P) {
  if (!P.cloud) return null;
  const w = 1024, h = 512, cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const g = cv.getContext('2d'), im = g.createImageData(w, h), d = im.data;
  for (let y = 0; y < h; y++) {
    const j = Math.min(P.H - 1, Math.floor((y + 0.5) / h * P.H));
    for (let x = 0; x < w; x++) {
      const i = Math.min(P.W - 1, Math.floor((x + 0.5) / w * P.W)), v = Math.max(0, Math.min(1, P.cloud[j * P.W + i] || 0));
      const o = (y * w + x) * 4;
      d[o] = 255; d[o + 1] = 255; d[o + 2] = 255; d[o + 3] = Math.round(255 * Math.pow(v, 0.8));
    }
  }
  g.putImageData(im, 0, 0);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  return tex;
}

export function create(canvas, opts) {
  const geometryCache = createSurfaceGeometryCache();
  const o = opts || {};
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: o.tier !== 'low', alpha: false, powerPreference: 'high-performance' });
  let disposed = false;
  let dead = false; // set by context loss; nothing is drawn or picked through a lost context
  renderer.setPixelRatio(1); // the buffer is sized explicitly below, under the same 900k-pixel cap as the 2D canvas
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  /* ---------- planet ---------- */
  const globeScene = new THREE.Scene();
  const globeCam = new THREE.PerspectiveCamera(42, 1, 0.05, 60);
  const tiltGroup = new THREE.Group();
  const spinGroup = new THREE.Group();
  tiltGroup.add(spinGroup);
  globeScene.add(tiltGroup);
  const sun = new THREE.DirectionalLight(0xfff4e0, 2.6);
  sun.position.set(4, 1.2, 2);
  globeScene.add(sun);
  globeScene.add(new THREE.AmbientLight(0x8fa6c8, 0.22));

  const sphereGeo = new THREE.SphereGeometry(1, o.tier === 'low' ? 64 : 128, o.tier === 'low' ? 32 : 64);
  const surfaceMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, metalness: 0 });
  const planetMesh = new THREE.Mesh(sphereGeo, surfaceMat);
  spinGroup.add(planetMesh);

  const cloudMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, depthWrite: false, alphaMap: null });
  const cloudMesh = new THREE.Mesh(new THREE.SphereGeometry(1.012, 96, 48), cloudMat);
  spinGroup.add(cloudMesh);

  const atmoMat = new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(0x4f8bff) } },
    vertexShader: 'varying vec3 vN; varying vec3 vP; void main(){ vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); vP = mv.xyz; gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform vec3 uColor; varying vec3 vN; varying vec3 vP; void main(){ float f = pow(1.0 - abs(dot(normalize(vN), normalize(-vP))), 2.6); gl_FragColor = vec4(uColor, f * 0.85); }',
    blending: THREE.AdditiveBlending,
    side: THREE.BackSide,
    transparent: true,
    depthWrite: false
  });
  const atmo = new THREE.Mesh(new THREE.SphereGeometry(1.055, 64, 32), atmoMat);
  tiltGroup.add(atmo);

  let lights = null, lightsKey = '';
  function buildLights(P) {
    if (lights) { spinGroup.remove(lights); lights.geometry.dispose(); lights = null; }
    if (!P.settlements || !P.settlements.length) return;
    const pos = new Float32Array(P.settlements.length * 3);
    P.settlements.forEach((st, n) => {
      const i = st.k % P.W, j = (st.k / P.W) | 0, p = spherePointFromCell(i, j, P.W, P.H);
      pos[n * 3] = p.x * 1.004; pos[n * 3 + 1] = p.y * 1.004; pos[n * 3 + 2] = p.z * 1.004;
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    lights = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffd9a0, size: 0.012, sizeAttenuation: true, transparent: true, opacity: 0.9, depthWrite: false }));
    spinGroup.add(lights);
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
  let mode = 'globe', surface = null, lastShaderState = null;
  function placeCamera(cam, s, target) {
    const cp = Math.cos(s.pitch);
    cam.position.set(s.dist * cp * Math.sin(s.yaw), s.dist * Math.sin(s.pitch), s.dist * cp * Math.cos(s.yaw));
    cam.lookAt(target || 0, target ? target.y : 0, target ? target.z : 0);
  }

  let lastYear = -1, lastTier = '', spin = 0, cloudSpin = 0, surfaceTex = null, cloudTex = null, snapshot = null, focused = null;
  const tmp = [0, 0, 0];

  function refreshTextures(P, biomes, size) {
    if (surfaceTex) surfaceTex.dispose();
    surfaceTex = surfaceTexture(P, biomes, size);
    surfaceMat.map = surfaceTex;
    surfaceMat.needsUpdate = true;
    if (cloudTex) cloudTex.dispose();
    cloudTex = cloudTexture(P);
    cloudMat.alphaMap = cloudTex;
    cloudMat.needsUpdate = true;
    lastYear = P.year;
  }

  function disposeSurface(retainGeometry, reason) {
    if (!surface) return;
    surface.dispose(retainGeometry, reason);
    lastShaderState = surface.shaderInfo();
    surface = null;
  }

  const api = {
    /** Which view the module is drawing: 'globe' or 'system'. */
    setMode(m) {
      if (m === mode) return;
      if (mode === 'surface') disposeSurface(true, 'view-changed');
      mode = m; focused = null; focusTarget.set(0, 0, 0);
      if (m === 'surface') {
        lastShaderState = null;
        surface = createSurface({ tier: (snapshot && snapshot.tier) || o.tier || 'high', geometryCache, stagedEntry: true, boundedConstruction: true });
        surface.enter(snapshot);
        surface.resize(api.cssW || 640, api.cssH || 360);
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
      geometryCache.invalidate(P, snap.system || P, snap.tier || 'high');
      if (!surfaceTex || P.year !== lastYear || snap.tier !== lastTier) { lastTier = snap.tier; refreshTextures(P, snap.biomes, snap.tier === 'low' ? 512 : snap.tier === 'high' ? 2048 : 1024); }
      const lk = (P.settlements ? P.settlements.length : 0) + ':' + P.W + 'x' + P.H + ':' + (P.year | 0);
      if (lk !== lightsKey) { lightsKey = lk; buildLights(P); }

      spin += dt * (TAU / 60); // one turn a minute, independent of simulation speed
      cloudSpin += dt * (TAU / 95);
      tiltGroup.rotation.z = -(P.p && P.p.tilt ? P.p.tilt : 0) * Math.PI / 180;
      spinGroup.rotation.y = spin;
      cloudMesh.rotation.y = cloudSpin - spin;
      if (snap.sun) sun.position.set(snap.sun.x * 8, snap.sun.y * 8, snap.sun.z * 8);

      if (mode === 'surface') {
        if (!surface) { surface = createSurface({ tier: snap.tier, geometryCache, stagedEntry: true, boundedConstruction: true }); surface.enter(snap); }
        if (surface.frame(snap, dt, renderer)) surface.render(renderer);
      } else if (mode === 'globe') {
        placeCamera(globeCam, camState.globe);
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
        surface: api.surfaceInfo(), preparation: surface?.preparationInfo() ?? null,
        shaderReadiness: surface ? surface.shaderInfo() : lastShaderState };
    },
    /** The live surface: counts, real agents and the pose the renderer used (page-test evidence). */
    surfaceInfo() { return surface?.isSubmitted() ? surface.surfaceInfo() : null; },
    surfaceDebug() { return surface?.isSubmitted() ? surface.debug() : null; },
    surfaceExit(retainGeometry = true, reason = 'surface-exit') {
      disposeSurface(retainGeometry, reason);
      if (!retainGeometry) geometryCache.clear();
      if (mode === 'surface') mode = 'globe';
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      dead = true;
      canvas.removeEventListener('webglcontextlost', contextLost);
      canvas.removeEventListener('webglcontextrestored', contextRestored);
      disposeSurface(false, 'renderer-disposed');
      geometryCache.clear();
      if (surfaceTex) surfaceTex.dispose();
      if (cloudTex) cloudTex.dispose();
      disposeGroup(sysGroup);
      sphereGeo.dispose(); surfaceMat.dispose(); cloudMat.dispose(); atmoMat.dispose();
      renderer.dispose();
    }
  };
  /* The module owns the context it created: loss must stop drawing and tell the loader, which restores the flat map. */
  function contextLost(event) {
    event.preventDefault();
    dead = true;
    api.surfaceExit(false, 'context-lost');
    o.onLost?.();
  }
  function contextRestored() { o.onRestored?.(); }
  canvas.addEventListener('webglcontextlost', contextLost);
  canvas.addEventListener('webglcontextrestored', contextRestored);

  api.cssW = canvas.clientWidth || 640; api.cssH = canvas.clientHeight || 360; api.dpr = o.dpr || 1;
  api.resize(api.cssW, api.cssH, api.dpr);
  return api;
}
