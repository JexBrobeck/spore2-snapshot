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
/* VISUAL-006 M5.1: the continuous surface field and its shading, kept in a pure module so a node test can measure what
 * the texture builder draws. */
import * as GEO from './vis3d-geo.js';
/* vis3d-core.js is a classic script, loaded before the game boots; it publishes itself here rather than as a module. */
const { orbitLayout, orbitPoint, moonAngle, moonOrbitRadius, moonMass, systemStructureKey, spherePointFromCell, cellFromSpherePoint, fitCanvas } = window.Vis3DMath || {};

const TAU = Math.PI * 2;
/* VISUAL-003: presentation time and its rules live in presentation.js (a classic script loaded before this module, so
 * it is available by the time the lazy import runs). Without it the layer still draws, with the old fixed spin. */
const PRES = (typeof window !== 'undefined' && window.Presentation) || null;
const tiltRad = b => { const p = b && b.planet && b.planet.p; const t = p && Number.isFinite(p.tilt) ? p.tilt : b && Number.isFinite(b.tilt) ? b.tilt : 0; return Math.max(-85, Math.min(85, t)) * Math.PI / 180; };

/** A deterministic starfield: the same sky every load, so a screenshot can be compared with the next one. */
function starfield(count, radius, seed) {
  let s = (seed || 12345) >>> 0;
  const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  const pos = new Float32Array(count * 3), col = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const u = rnd() * 2 - 1, a = rnd() * TAU, r = radius * (0.85 + rnd() * 0.3), q = Math.sqrt(1 - u * u);
    pos[i * 3] = r * q * Math.cos(a); pos[i * 3 + 1] = r * u; pos[i * 3 + 2] = r * q * Math.sin(a);
    const w = 0.55 + rnd() * 0.45, warm = rnd() < 0.25;
    col[i * 3] = w; col[i * 3 + 1] = w * (warm ? 0.93 : 0.97); col[i * 3 + 2] = w * (warm ? 0.82 : 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return new THREE.Points(g, new THREE.PointsMaterial({ size: radius * 0.006, sizeAttenuation: true, vertexColors: true, transparent: true, opacity: 0.9, depthWrite: false }));
}

/** A soft star glow: a radial gradient on one sprite, instead of a sphere whose edge shows as a disc. */
function glowSprite(size, opacity) {
  const s = 128, cv = document.createElement('canvas');
  cv.width = cv.height = s;
  const g = cv.getContext('2d'), grd = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  grd.addColorStop(0, 'rgba(255,250,232,1)'); grd.addColorStop(0.18, 'rgba(255,236,186,0.62)'); grd.addColorStop(0.45, 'rgba(255,206,120,0.2)'); grd.addColorStop(1, 'rgba(255,190,80,0)');
  g.fillStyle = grd; g.fillRect(0, 0, s, s);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: opacity === undefined ? 0.85 : opacity }));
  sp.scale.setScalar(size);
  return sp;
}

/** VISUAL-005 M4: a body's own halo, so a planet reads as a world with air beside a star that is a point of light. */
function haloSprite(colour, size, opacity) {
  const s = 64, cv = document.createElement('canvas');
  cv.width = cv.height = s;
  const g = cv.getContext('2d'), grd = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2), c = colour || [150, 160, 200];
  const rgb = `${c[0] | 0},${c[1] | 0},${c[2] | 0}`;
  grd.addColorStop(0, `rgba(${rgb},0.6)`); grd.addColorStop(0.4, `rgba(${rgb},0.16)`); grd.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = grd; g.fillRect(0, 0, s, s);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: opacity === undefined ? 0.5 : opacity }));
  sp.scale.setScalar(size);
  return sp;
}

/** A planet's surface detail in greys, so the body's recorded colour still tints it: latitude bands, a few broad
 * patches and a polar cap, all from the body's seed. Small (128 x 64) on purpose: it reads at system distance. */
function bodySurface(seed) {
  let s = ((seed || 1) * 2654435761) >>> 0;
  const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  const w = 256, h = 128, cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const g = cv.getContext('2d'), im = g.createImageData(w, h), d = im.data;
  const bands = 3 + Math.floor(rnd() * 4), phase = rnd() * TAU, roughness = 0.18 + rnd() * 0.26;
  const amp = []; for (let i = 0; i < bands; i++) amp.push(0.6 + rnd() * 0.4);
  for (let y = 0; y < h; y++) {
    const lat = (y + 0.5) / h * Math.PI - Math.PI / 2; // -pi/2 .. pi/2
    const cap = Math.max(0, Math.abs(lat) - 1.15) * 1.6;
    for (let x = 0; x < w; x++) {
      const lon = (x + 0.5) / w * TAU;
      let v = 0.82;
      for (let i = 0; i < bands; i++) v += roughness * amp[i] * Math.sin(lat * (2 + i) + phase + i * 1.7);
      v += 0.10 * Math.sin(lon * 3 + phase) * Math.cos(lat * 2.2);
      v = v * (1 - Math.min(1, cap)) + 0.95 * Math.min(1, cap);
      const q = Math.max(0, Math.min(1, v)) * 255, o = (y * w + x) * 4;
      d[o] = d[o + 1] = d[o + 2] = q; d[o + 3] = 255;
    }
  }
  g.putImageData(im, 0, 0);
  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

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

/**
 * VISUAL-006 M5.1: a world's surface texture, drawn from the continuous field instead of one flat pixel per cell.
 *
 * Before this, the texture was the 144x72 grid scaled up with smoothing: every coastline was a line between two coarse
 * samples and every slope was a flat tint, which is what made a desktop globe look like a low-resolution map pasted on a
 * ball. The recorded geography is unchanged — the same land cells are land — but the boundary between them is
 * interpolated, the ground is shaded from its own relief, the sea deepens with its recorded depth, rivers follow the
 * recorded flow and a seeded grain breaks up the interpolation without moving anything. The field is built once per
 * planet (refreshTextures is keyed), never while the camera moves.
 */
function geoTexture(P, biomes, w, h, maxAniso) {
  const built = GEO.buildPixels(P, biomes, w, h, { detail: true });
  const cv = document.createElement('canvas');
  cv.width = built.width; cv.height = built.height;
  const g = cv.getContext('2d');
  g.putImageData(new ImageData(built.pixels, built.width, built.height), 0, 0);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  /* The sphere is drawn at a grazing angle at the limb, where an unfiltered texture aliases into a visible seam of
   * blocks. Mipmaps plus the device's widest anisotropy is what keeps a coastline a coastline at that angle. */
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  if (maxAniso) tex.anisotropy = maxAniso;
  return { texture: tex, summary: built.summary };
}

function cloudTexture(P) {
  if (!P.cloud) return null;
  const w = 1024, h = 512;
  const small = document.createElement('canvas'); small.width = Math.max(1, P.W); small.height = Math.max(1, P.H);
  const sg = small.getContext('2d'), sim = sg.createImageData(small.width, small.height), sd = sim.data;
  for (let j = 0; j < P.H; j++) for (let i = 0; i < P.W; i++) {
    /* VISUAL-003 V-04: an alpha map is sampled from the GREEN channel, so the coverage goes in the colour and the alpha
     * stays opaque. Encoded the other way round, every cloud had the same opacity and the recorded field did nothing. */
    const o = (j * P.W + i) * 4, px = PRES ? PRES.coveragePixel(P.cloud[j * P.W + i] || 0) : [255, 255, 255, 255];
    sd[o] = px[0]; sd[o + 1] = px[1]; sd[o + 2] = px[2]; sd[o + 3] = px[3];
  }
  sg.putImageData(sim, 0, 0);
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const g = cv.getContext('2d');
  /* M5.4: a recorded coverage field is close to binary, so bilinear upscaling leaves a hard-edged patch of weather on a
   * world that has no hard edges. A small blur at build time is a drawing decision on a coarse field; the coverage the
   * record reports is untouched, and the texture is still built once per key. A browser without canvas filters draws it
   * exactly as before. */
  if ('filter' in g) { g.filter = 'blur(6px)'; }
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  g.drawImage(small, 0, 0, w, h);
  if ('filter' in g) g.filter = 'none';
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  return tex;
}

/**
 * VISUAL-005 M4: a roughness map built from the elevation grid. Black means smooth, so only the recorded sea catches the
 * star's glint; land stays matte. It is a texture, not a draw call, and it is rebuilt with the planet's surface texture.
 */
function oceanRoughnessTexture(P) {
  const w = Math.max(1, P.W), h = Math.max(1, P.H);
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const g = cv.getContext('2d'), im = g.createImageData(w, h), d = im.data;
  for (let k = 0; k < w * h; k++) {
    const v = P.elev[k] > 0 ? 255 : 38; // roughnessMap multiplies the material's roughness
    d[k * 4] = d[k * 4 + 1] = d[k * 4 + 2] = v; d[k * 4 + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = THREE.RepeatWrapping;
  tex.colorSpace = THREE.NoColorSpace;
  return tex;
}

export function create(canvas, opts) {
  const o = opts || {};
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: o.tier !== 'low', alpha: false, powerPreference: 'high-performance' });
  let dead = false; // set by context loss; nothing is drawn or picked through a lost context
  renderer.setPixelRatio(1); // the buffer is sized explicitly below, under the same 900k-pixel cap as the 2D canvas
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  /* VISUAL-003: a lit planet clips to white without a film curve — the continents disappear exactly where the sun is
   * strongest. ACES rolls the highlights off instead, so a bright limb keeps its colour and its coastlines. */
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  /* M5.1: the widest anisotropy the device offers (bounded), so the limb does not alias into blocks. */
  const maxAniso = renderer.capabilities && renderer.capabilities.getMaxAnisotropy ? Math.min(8, renderer.capabilities.getMaxAnisotropy() || 1) : 4;

  /* ---------- planet ---------- */
  const globeScene = new THREE.Scene();
  globeScene.add(starfield(700, 42, 7717));
  const globeCam = new THREE.PerspectiveCamera(42, 1, 0.05, 60);
  const tiltGroup = new THREE.Group();
  const spinGroup = new THREE.Group();
  tiltGroup.add(spinGroup);
  globeScene.add(tiltGroup);
  const sun = new THREE.DirectionalLight(0xfff4e0, 2.9);
  sun.position.set(4, 1.2, 2);
  globeScene.add(sun);
  globeScene.add(new THREE.AmbientLight(0x8fa6c8, 0.07)); // a night side that reads as night, not as a dim day
  const fill = new THREE.DirectionalLight(0x5f7dab, 0.1); // starlight on the dark hemisphere: enough shape to see, no daylight
  fill.position.set(-4, -1.5, -3);
  globeScene.add(fill);

  const sphereGeo = new THREE.SphereGeometry(1, o.tier === 'low' ? 64 : 128, o.tier === 'low' ? 32 : 64);
  /* M4: the roughness map lets the recorded sea glint while land stays matte; both come from the elevation grid. */
  const surfaceMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, metalness: 0, roughnessMap: null });
  const planetMesh = new THREE.Mesh(sphereGeo, surfaceMat);
  spinGroup.add(planetMesh);

  /* VISUAL-005 M4: two cloud decks instead of one shell, and a lit material instead of an unlit one. An unlit cloud
   * glowed on the night side; these receive the sun, so the terminator runs through the weather as it should. The decks
   * drift at their own rates, which gives the cloud field depth without a second texture. */
  const cloudMats = [], cloudMeshes = [];
  for (const deck of [{ alt: 1.014, w: 96, h: 48 }, { alt: 1.021, w: 72, h: 36 }]) {
    const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.28, depthWrite: false, alphaMap: null, roughness: 1, metalness: 0 });
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(deck.alt, deck.w, deck.h), mat);
    cloudMats.push(mat); cloudMeshes.push(mesh); spinGroup.add(mesh);
  }

  /* One atmosphere shell (R3 / R2 §6): a bright limb where the star grazes the horizon. The colour is the recorded
   * atmosphere's (presentation.js atmosphere()), and the glow follows the star, so the night limb is dim rather than evenly
   * blue — the terminator stays readable where the player inspects geography. It is drawn on its front faces only: a wider
   * back-face shell put its ring outside the limb and read as a dark gap around the planet rather than as air. */
  const atmoMat = new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(0x4f8bff) }, uNight: { value: new THREE.Color(0x18304f) }, uSun: { value: new THREE.Vector3(1, 0, 0) }, uSunrise: { value: new THREE.Color(0xd08040) }, uGlow: { value: 0.85 }, uSunriseStrength: { value: 0.5 } },
    vertexShader: 'varying vec3 vN; varying vec3 vW; varying vec3 vP; void main(){ vN = normalize(normalMatrix * normal); vW = normalize(mat3(modelMatrix) * normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); vP = mv.xyz; gl_Position = projectionMatrix * mv; }',
    /* Front faces, so the shell only ever draws the ring at the limb and never an annulus behind the planet.
     * M4 adds a sunrise band: a warm term where the star grazes the horizon, strongest through thick, warm air. It is an
     * approximation of forward scattering, not a radiative transfer model, and it is driven by the recorded atmosphere. */
    fragmentShader: 'uniform vec3 uColor; uniform vec3 uNight; uniform vec3 uSun; uniform vec3 uSunrise; uniform float uGlow; uniform float uSunriseStrength; varying vec3 vN; varying vec3 vW; varying vec3 vP; void main(){ float rim = pow(1.0 - abs(dot(normalize(vN), normalize(-vP))), 2.3); float sunDot = dot(normalize(vW), normalize(uSun)); float lit = clamp(sunDot * 0.5 + 0.5, 0.0, 1.0); float day = smoothstep(0.18, 0.72, lit); float band = exp(-pow(sunDot / 0.26, 2.0)); vec3 c = mix(uNight, uColor, day) + uSunrise * band * uSunriseStrength; float a = rim * uGlow * (0.18 + 0.82 * day) + rim * band * 0.16 * uSunriseStrength; gl_FragColor = vec4(c, a); }',
    blending: THREE.AdditiveBlending,
    side: THREE.FrontSide,
    transparent: true,
    depthWrite: false
  });
    const atmo = new THREE.Mesh(new THREE.SphereGeometry(1.028, 64, 32), atmoMat);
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
  sysScene.add(starfield(1200, 180, 424242));
  const sysCam = new THREE.PerspectiveCamera(45, 1, 0.1, 400);
  const star = new THREE.Mesh(new THREE.SphereGeometry(0.62, 32, 16), new THREE.MeshBasicMaterial({ color: 0xfff1c2 }));
  sysScene.add(star);
  sysScene.add(glowSprite(6.2, 0.8));
  const starLight = new THREE.PointLight(0xfff0d0, 3.0, 0, 0);
  sysScene.add(starLight);
  sysScene.add(new THREE.AmbientLight(0x5570a0, 0.2)); // dark enough that a body's night side is night
  sysScene.add(new THREE.HemisphereLight(0x6f8fd0, 0x080c14, 0.3)); // a silhouette still reads when its face is turned away
  let sysGroup = null, sysKey = '', bodies = [], layouts = [], bodyMeshes = [], moonMeshes = [];
  const selRing = new THREE.Mesh(new THREE.TorusGeometry(1, 0.02, 8, 48), new THREE.MeshBasicMaterial({ color: 0xf5d02a }));
  selRing.rotation.x = Math.PI / 2; selRing.visible = false; sysScene.add(selRing);
  /* VISUAL-003 V-07: the selected body's name over the body itself, so "which one am I looking at" needs no card. */
  const label = (() => {
    const cv = document.createElement('canvas'); cv.width = 320; cv.height = 72;
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 0.95 }));
    sp.scale.set(2.6, 0.585, 1); sp.visible = false;
    sysScene.add(sp);
    return { sp, cv, tex, text: '' };
  })();
  function setLabel(text) {
    if (!text || text === label.text) return;
    label.text = text;
    const g = label.cv.getContext('2d');
    g.clearRect(0, 0, label.cv.width, label.cv.height);
    g.font = '600 30px system-ui, -apple-system, Segoe UI, sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    const w = Math.min(label.cv.width - 8, g.measureText(text).width + 28);
    g.fillStyle = 'rgba(6,10,18,0.52)';
    g.beginPath();
    if (g.roundRect) g.roundRect((label.cv.width - w) / 2, 10, w, 52, 12); else g.rect((label.cv.width - w) / 2, 10, w, 52);
    g.fill();
    g.fillStyle = '#f2f6ff'; g.fillText(text, label.cv.width / 2, 37);
    label.tex.needsUpdate = true;
  }
  const focusTarget = new THREE.Vector3();

  function disposeGroup(g) {
    if (!g) return;
    /* VISUAL-003 V-03: traverse first. Removing the children first left them outside the group, so traverse() never
     * reached them and their geometry, materials and textures were never disposed. Each resource is disposed once, and
     * nothing shared with the surfaces still in use (surfaceMat and anything it holds) is touched. */
    const seen = new Set();
    g.traverse(n => {
      if (n.geometry && n.geometry.dispose && !seen.has(n.geometry)) { seen.add(n.geometry); n.geometry.dispose(); }
      const m = n.material;
      if (!m || m === surfaceMat || seen.has(m)) return;
      seen.add(m);
      for (const t of [m.map, m.alphaMap]) if (t && t !== surfaceTex && t !== cloudTex && !seen.has(t)) { seen.add(t); t.dispose(); }
      if (m.dispose) m.dispose();
    });
    for (const m of g.children.slice()) g.remove(m);
    sysScene.remove(g);
  }
  /* VISUAL-003 V-01: a body's orientation comes from presentation.js's own matrix, so the meridian that is drawn and the
   * meridian the light calculation assumes are produced by one piece of code and cannot drift apart. */
  const rotM = new THREE.Matrix4();
  function orient(mesh, angle, tilt, locked) {
    if (!PRES) { mesh.rotation.set(0, angle, -tilt); return; }
    rotM.fromArray(PRES.rotationMatrix(angle, tilt, locked));
    mesh.quaternion.setFromRotationMatrix(rotM);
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
      const orbitR = 2.8 + (r - 0.11) / 0.36 * (maxR - 2.8); // outside the star's glow, so the inner world reads
      layouts[n].sceneR = orbitR;
      /* VISUAL-005 M4: each body orbits in its own slightly tilted plane, and its path is drawn in that plane. A flat
       * system read as a diagram; this gives depth. The angle is a disclosed presentation value (presentation.js
       * orbitInclination), never a claim that the simulation models inclination. */
      const inc = PRES ? PRES.orbitInclination(b, n) : 0;
      layouts[n].inc = inc;
      const ringPts = [];
      for (let q = 0; q <= 180; q++) {
        const a = q / 180 * TAU, x = orbitR * Math.cos(a), z = orbitR * Math.sin(a);
        ringPts.push(new THREE.Vector3(x, -z * Math.sin(inc), z * Math.cos(inc)));
      }
      const ring = new THREE.Line(new THREE.BufferGeometry().setFromPoints(ringPts), new THREE.LineBasicMaterial({ color: 0x9fb2d6, transparent: true, opacity: n === snap.sel ? 0.75 : 0.3 }));
      sysGroup.add(ring);
      const rad = 0.22 + 0.3 * Math.min(2, b.size);
      const col = snap.bodyColours[n] || [150, 130, 110];
      /* VISUAL-003 V-02: a claimed world shows its own geography in orbit, built from its recorded grid; a world with no
       * loaded planet keeps generated banding, and that is marked representative rather than passed off as its surface. */
      /* M5.1: a claimed world in orbit shows the same interpolated field, at the resolution a body a few pixels wide can
       * use — small on purpose: the system view is not where geography is read, and a body texture is per-body GPU memory. */
      const real = b.planet && b.planet.biome && b.planet.W ? geoTexture(b.planet, snap.biomes, snap.tier === 'low' ? 256 : 384, snap.tier === 'low' ? 128 : 192, maxAniso).texture : null;
      const mat = new THREE.MeshStandardMaterial({ color: new THREE.Color(`rgb(${col[0] | 0},${col[1] | 0},${col[2] | 0})`), roughness: 0.85, metalness: 0, emissive: new THREE.Color(0x0a0a0c), map: real || bodySurface(b.seed || (n + 1) * 977) });
      const mesh = new THREE.Mesh(new THREE.SphereGeometry(rad, 48, 28), mat);
      mesh.userData.body = n;
      sysGroup.add(mesh); bodyMeshes.push(mesh);
      /* A soft halo around every world, so a planet is a disc with air beside a star that is a point. */
      const halo = haloSprite(col, rad * 4.8, n === snap.sel ? 0.62 : 0.36);
      mesh.add(halo);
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
      mesh.userData.appearance = real ? 'recorded' : 'representative';
    });
  }

  /* ---------- camera state, per mode ---------- */
  const camState = { globe: { yaw: 0.5, pitch: 0.25, dist: 4.3 }, system: { yaw: 0.55, pitch: 0.42, dist: 15 } };
  let mode = 'globe', surface = null;
  /* Orbit the camera around the point it is watching. VISUAL-003 fixes this: the position ignored the target entirely and
   * lookAt was handed a Vector3 as its x, so a focused planet was never actually framed. With no target (the globe) the
   * result is exactly what it was. */
  function placeCamera(cam, s, target) {
    const tx = target ? target.x : 0, ty = target ? target.y : 0, tz = target ? target.z : 0, cp = Math.cos(s.pitch);
    cam.position.set(tx + s.dist * cp * Math.sin(s.yaw), ty + s.dist * Math.sin(s.pitch), tz + s.dist * cp * Math.cos(s.yaw));
    cam.lookAt(tx, ty, tz);
  }

  let lastYear = -1, lastTier = '', lastTexKey = '', spin = 0, surfaceTex = null, cloudTex = null, oceanTex = null, snapshot = null, focused = null;
  let lastGeo = null; // M5.1: the summary of the last built surface field (drawn pixels, land share, apparent gain)
  let lastBuildAt = 0; // M5.1: wall-clock time of the last texture build (rate limit, never a simulation clock)
  let lastIdKey = ''; // M5.1: which world the current texture belongs to (seed, grid, body, tier)
  /* QA-008 / Codex finding: a world is also its planet object and its save generation. A replacement that shares seed
   * and grid is still a different world, and must not be served the previous one's geography. Runtime identities only:
   * they decide when to rebuild, and are never part of a saved or content key. */
  let lastPlanetRef = null, lastStIdRef = 0;
  /* Codex asked for the two kinds of lag to be tellable apart in the evidence, not just in the code: an ordinary
   * same-world refresh that is a few seconds behind (allowed) and geography left over from a different world (never
   * allowed). `world` is the world the installed field belongs to, `live` is the world being drawn now, and the counters
   * say which decision each change took. */
  const jobCount = { world: 0, refresh: 0, none: 0 };
  let lastJob = 'none', worldNow = '', liveFieldKey = '', replacedCount = 0;
  /* M5 R2 (B1): the field is built off the main thread when the page can. A reply is a refinement of the planet already
   * on screen, never a different planet's geography, so it is installed only under the key it was asked for. */
  let geoWorker = null, geoWorkerOff = false, geoSeq = 0, geoPending = null, geoError = '';
  let geoBuilt = { mode: 'none', ms: 0, pixels: 0, builds: 0, workerMs: 0 };
  let lastFit = 0; // M5.2: the framing distance the last frame asked for (evidence, never a control)
  let globeArrive = null; // M5.2: a time-based arrival at a world, so coming back from the system is a move, not a cut
  let entry = { yaw: 0.62, pitch: 0.34 }; // M5.2: the heading the ground camera inherits from the globe
  let travel = null; // a camera move toward a selected body, interruptible by the player
  let globeZoomed = false; // the player has zoomed the globe: automatic fitting must stop overriding it
  let systemZoomed = false; // the same for the system view
  let globeOrbited = false; // the player has turned the globe themselves: leave the sun-chasing alone
  const tmp = [0, 0, 0];

  const nowClock = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());

  /* M5 R2 (B1): one place installs a field, whoever built it. `mode` is evidence, not decoration: 'sync' means this
   * thread blocked for `ms`, 'worker' means it did not. */
  /* ---- QA-008: textures belong to a world identity, not to the act of switching to it ----
   * The switch path used to dispose the surface, cloud and ocean textures and immediately build replacements: three
   * deletions and three allocations per identity, and the whole cost paid again on a warm return. Two bounded caches
   * fix that without changing what is drawn — the surface keyed by the field identity (which already carries the data
   * fingerprint, so a save loaded over a world cannot be served the old geography), and the weather keyed the same way.
   * Sizes are small on purpose: three worlds of surface is about 3.5 MB of pixels, and eviction is explicit. */
  const texCache = window.Vis3DCache ? Vis3DCache.createCache({ max: 3, dispose: f => { if (f && f.surface) f.surface.dispose(); } }) : null;
  /* QA-008 / Codex finding: there used to be a `fieldFor` map here, remembering "the field we last drew for this world"
   * keyed by seed + grid + view target + tier. A world replaced by another of the same seed shares that key, so the map
   * handed the *previous* incarnation's picture to the new one — the same defect as the world test itself, one layer
   * deeper. The cache already answers the question it was trying to answer, keyed by the data: a warm return with
   * unchanged geography has the same field key and is served from `texCache` at zero cost. Nothing else is remembered. */
  const wxCache = window.Vis3DCache ? Vis3DCache.createCache({ max: 3, dispose: w => { if (!w) return; if (w.cloud) w.cloud.dispose(); if (w.ocean) w.ocean.dispose(); } }) : null;
  function weatherFor(P, key) {
    const hit = wxCache && wxCache.get(key);
    if (hit) return hit;
    const w = { cloud: cloudTexture(P), ocean: oceanRoughnessTexture(P) };
    if (wxCache) wxCache.set(key, w);
    return w;
  }

  /** Put a field (and, when the weather changed with it, its clouds and sea) on screen. Nothing is disposed here: the
   * caches own the textures, and a texture this module is still drawing must never be disposed underneath the frame. */
  function installField(field, weather, key, ms, mode) {
    if (!texCache) { /* no cache: keep the old contract, dispose exactly what is being replaced */
      const old = [surfaceTex, weather ? cloudTex : null, weather ? oceanTex : null];
      surfaceTex = field.surface;
      if (weather) { cloudTex = weather.cloud; oceanTex = weather.ocean; }
      surfaceMat.map = surfaceTex;
      if (weather) surfaceMat.roughnessMap = oceanTex;
      for (const m of cloudMats) if (weather) { m.alphaMap = cloudTex; m.needsUpdate = true; }
      surfaceMat.needsUpdate = true;
      for (const t of old) if (t && t !== surfaceTex && t !== cloudTex && t !== oceanTex) t.dispose();
    } else {
      surfaceTex = field.surface;
      surfaceMat.map = surfaceTex;
      if (weather) {
        cloudTex = weather.cloud; oceanTex = weather.ocean;
        for (const m of cloudMats) { m.alphaMap = cloudTex; m.needsUpdate = true; }
        surfaceMat.roughnessMap = oceanTex;
      }
      surfaceMat.needsUpdate = true;
    }
    lastGeo = field.summary; // the field summary lives in create()'s scope, where the evidence reader can see it
    lastTexKey = key;
    lastBuildAt = nowClock();
    geoBuilt = { mode, ms, pixels: field.summary.width, builds: geoBuilt.builds + 1,
      workerMs: mode === 'worker' ? ms : geoBuilt.workerMs,
      cache: texCache ? Object.assign(texCache.stats(), { weather: wxCache ? wxCache.stats() : null }) : null };
  }

  function textureFromPixels(px, w, h) {
    const cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    cv.getContext('2d').putImageData(new ImageData(px, w, h), 0, 0);
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.generateMipmaps = true;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    if (maxAniso) tex.anisotropy = maxAniso;
    return tex;
  }

  function refreshTextures(P, biomes, size, key) {
    /* The cache key carries the resolution as well as the world: the fast first field and the full field are different
     * pictures of the same identity, and a warm return must not be handed the fast one as though it were the full one. */
    const ck = key + '|' + size;
    const hit = texCache && texCache.get(ck); /* a warm return to a world: the same textures, no work */
    if (hit) { installField(hit, weatherFor(P, key), key, 0, 'cache'); lastYear = P.year; return; }
    const t0 = nowClock();
    const built = GEO.buildPixels(P, biomes, size, Math.max(4, Math.round(size / 2)), { detail: true });
    const ms = +(nowClock() - t0).toFixed(1);
    const field = { surface: textureFromPixels(built.pixels, built.width, built.height), summary: built.summary };
    if (texCache) texCache.set(ck, field);
    installField(field, weatherFor(P, key), key, ms, 'sync');
    lastYear = P.year;
  }

  /** The drawn size for a tier: 768x384 on a wide screen, 512x256 on a low-memory device. */
  const fullGeo = tier => (tier === 'low' ? 512 : tier === 'high' ? 768 : 640);
  /** The first field after a switch, drawn where it is needed when no worker exists: 96 ms measured, against 217 ms. */
  const fastGeo = tier => (tier === 'low' ? 384 : 512);

  /**
   * Stop the field worker and abandon anything it owes. Used by `dispose()` and by context loss: a lost context leaves
   * nothing that could ever show the result, and a running worker would hold this module alive through its handler.
   * Bumping the sequence makes a reply already in flight stale, so it cannot arrive as news for a later request.
   */
  function geoWorkerStop() {
    if (geoWorker) { try { geoWorker.terminate(); } catch (e) { /* already gone */ } }
    geoWorker = null; geoPending = null; geoSeq++;
  }

  function geoWorkerFor() {
    if (geoWorkerOff || typeof Worker !== 'function' || typeof URL !== 'function') return null;
    if (geoWorker) return geoWorker;
    try {
      geoWorker = new Worker(new URL('./vis3d-geo-worker.js', import.meta.url), { type: 'module' });
      geoWorker.onmessage = onGeoResult;
      geoWorker.onerror = ev => { geoWorkerOff = true; geoPending = null; geoError = 'worker error: ' + String((ev && ev.message) || 'load failed'); try { geoWorker.terminate(); } catch (e) {} geoWorker = null; };
    } catch (e) { geoWorkerOff = true; geoWorker = null; }
    return geoWorker;
  }

  function onGeoResult(ev) {
    const m = ev.data || {};
    /* Codex's M5 R2 verification: an unsuccessful reply was handled before its request identity was checked, so a build
     * for a world the player had already left could switch the worker off and report an error for a request nobody was
     * waiting for. Identity first (Vis3DCache.geoReply), then the outcome. */
    const verdict = window.Vis3DCache && window.Vis3DCache.geoReply
      ? window.Vis3DCache.geoReply(m, geoSeq, geoPending)
      : (m.id !== geoSeq || m.key !== geoPending ? 'stale' : m.ok ? 'accept' : 'failed');
    if (verdict === 'stale') return; // this request is not the one that answered
    if (verdict === 'failed') { geoPending = null; geoWorkerOff = true; geoError = 'worker build: ' + String(m.error || 'failed'); try { geoWorker.terminate(); } catch (e) {} geoWorker = null; return; }
    geoPending = null;
    if (dead || !snapshot || !snapshot.planet) return;
    const fresh = textureFromPixels(new Uint8ClampedArray(m.pixels), m.width, m.height);
    const ck = m.key + '|' + m.width; /* the same resolution-scoped key the first field was stored under */
    /* Once the full field exists, the fast one that stood in for it has no further use: keep one entry per world, so a
     * second world does not evict the first and a warm return is a hit rather than a rebuild. */
    if (texCache) for (const k of texCache.keys()) if (k !== ck && k.indexOf(m.key + '|') === 0) texCache.delete(k);
    const prev = texCache ? texCache.get(ck) : null;
    if (prev) { /* upgrade the field in place; the weather has not changed under it */
      const old = prev.surface;
      prev.surface = fresh; prev.summary = m.summary;
      installField(prev, null, m.key, m.ms, 'worker');
      if (old && old !== fresh) old.dispose();
    } else {
      const field = { surface: fresh, summary: m.summary };
      if (texCache) texCache.set(ck, field);
      installField(field, null, m.key, m.ms, 'worker');
    }
  }

  /**
   * Exactly the data the builder reads, and nothing else: the five recorded fields, the grid size and the seed.
   *
   * The first version of this posted the whole planet snapshot, which failed to clone (a snapshot carries objects that
   * are not structured-cloneable), and the failure path switched the worker off for the session — so the field was built
   * on the main thread as before, and nothing said so. A payload that is *by construction* a set of typed arrays cannot
   * fail to clone, and the biome table is reduced to the one property the drawing uses (`color`), so the worker's output
   * is identical to the main thread's rather than merely similar.
   */
  function geoPayload(P, biomes) {
    const copy = (a, T) => (a ? new T(a) : null);
    const planet = {
      W: P.W | 0, H: P.H | 0,
      elev: copy(P.elev, Float32Array), ice: copy(P.ice, Float32Array),
      flow: copy(P.flow, Float32Array), plank: copy(P.plank, Float32Array),
      biome: copy(P.biome, Uint8Array),
      p: { seed: (P.p && P.p.seed) | 0 }
    };
    const palette = biomes ? biomes.map(b => (b && b.color ? { color: [b.color[0], b.color[1], b.color[2]] } : null)) : null;
    return { P: planet, biomes: palette };
  }

  /** Ask for a field off the main thread. False means "there is no worker here": the caller builds it itself. */
  function requestGeo(P, biomes, size, key) {
    const w = geoWorkerFor();
    if (!w) return false;
    const id = ++geoSeq;
    try {
      const payload = geoPayload(P, biomes);
      w.postMessage({ id, key, width: size, height: Math.max(4, Math.round(size / 2)), P: payload.P, biomes: payload.biomes });
      geoPending = key;
      return true;
    } catch (e) { geoWorkerOff = true; geoPending = null; geoError = String((e && e.name) + ': ' + (e && e.message)); return false; }
  }

  const api = {
    /** Which view the module is drawing: 'globe' or 'system'. */
    setMode(m) {
      if (m === mode) return;
      if (mode === 'surface' && surface) { surface.dispose(); surface = null; }
      mode = m; focused = null; focusTarget.set(0, 0, 0);
      /* VISUAL-003: arriving at a planet, stand on its day side. The star is where the light comes from, so the camera
       * starts between it and the world instead of over the night hemisphere; the player can then orbit freely. */
      if (m === 'globe' && snapshot && snapshot.sun) {
        camState.globe.yaw = Math.atan2(snapshot.sun.x, snapshot.sun.z);
        camState.globe.pitch = 0.22;
        globeZoomed = false; // arriving is not zooming: the fit applies again
        globeOrbited = false; // and neither is arriving a choice of viewing angle
        /* M5.2: start the arrival from well outside the frame and settle into it; the old distance is kept as the
         * starting radius when it is already further out (coming back from a closer view reads as a pull-back). */
        globeArrive = { t0: performance.now(), dur: 620, from: Math.max(camState.globe.dist, 7.5) };
      }
      /* M5.2: descending keeps the heading the player is looking along. The ground camera starts at the globe camera's
       * own bearing, so the horizon ahead is the horizon they were flying toward. */
      if (m === 'surface') entry = PRES ? PRES.descentPose({ yaw: camState.globe.yaw, pitch: camState.globe.pitch }) : { yaw: camState.globe.yaw, pitch: 0.34 };
      if (m === 'system') systemZoomed = false; // arriving is not zooming: the screen's fit applies again
      if (m !== 'system') travel = null; // a camera move belongs to the system view it started in
      if (m === 'surface') {
        surface = createSurface({ tier: (snapshot && snapshot.tier) || o.tier || 'high' });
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
      const nowMs = (typeof performance !== 'undefined' ? performance.now() : 0);
      /* Which world this texture belongs to: a change here is never deferred, because showing another planet's geography
       * would be wrong, not merely late. A change of year — a new ice cover, a shifted biome — is a refresh, and a refresh
       * waits at least 20 s of wall clock, so at x64 the clock cannot rebuild a 768x384 field every second.
       *
       * VISUAL-003 V-02 named the planet by seed, grid and *year*. QA-008 found the cost of that: the drawn field is a pure
       * function of the recorded arrays, so a year that changes nothing in them rebuilt and disposed an identical texture —
       * once per year of clock, for ever, and again on every return to that world. The field's identity is now the data it
       * was drawn from (M5 R2's fingerprint, which already catches a save loaded over a world or an edited biome table); the
       * year is still part of the presentation key, and a world whose arrays really change still refreshes under the 20 s
       * floor. Nothing that must not be stale is shared: two worlds differ in seed, grid, tier or fingerprint. */
      const worldKey = [(P.p && P.p.seed), P.W, P.H, snap.cur, snap.tier].join(':');
      const fieldKey = worldKey + ':' + GEO.fingerprint(P);
      /* QA-008 / Codex M5 R2 finding: a same-seed replacement is a different world. The decision is one pure function
       * (Vis3DCache.fieldJob) so the tests can pin it without a browser; see its comment for the defect it fixes. */
      const job = window.Vis3DCache
        ? window.Vis3DCache.fieldJob({
          hasTexture: !!surfaceTex, fieldKey: fieldKey, lastFieldKey: lastTexKey, tier: snap.tier, lastTier: lastTier,
          worldKey: worldKey, lastWorldKey: lastIdKey, planet: P, lastPlanet: lastPlanetRef,
          stId: P._stId, lastStId: lastStIdRef, nowMs: nowMs, lastBuildAt: lastBuildAt
        })
        /* No cache module: never risk showing one world's geography for another, so every change rebuilds at once. */
        : (!surfaceTex || fieldKey !== lastTexKey || snap.tier !== lastTier ? 'world' : 'none');
      lastJob = job; worldNow = worldKey; liveFieldKey = fieldKey;
      jobCount[job] = (jobCount[job] || 0) + 1;
      /* Two different jobs wear the word "stale". A different world cannot be shown late — the texture on screen would
       * be another planet's geography — so it is drawn here at once: at the fast size when a worker can refine it a
       * moment later, at full size when it cannot. A newer year of the same world can wait: the picture stays correct and
       * only ages, so it is built off the main thread and swapped in when it arrives. Either way the 20 s floor stands,
       * so a fast clock cannot turn refreshes into a steady stutter. */
      /* QA-008: "a different world" means a different world — seed, grid, view target, tier. It does not mean a different
       * year. The immediate branch used to key on the data fingerprint too, so at x16 a world whose arrays move every year
       * rebuilt and disposed a 768x384 field every few frames: 23 rebuilds in 4.4 s were measured on a warm return. A change
       * of *data* on the same world is the refresh job, and it is what the 20 s floor is for. Showing another world late
       * would be another planet's geography, which is never allowed; showing this world's own field twenty seconds older is
       * bounded, disclosed, and correct. */
      if (job === 'world') {
        /* Counted only when the *incarnation* changed — another planet object, or a save loaded over the live world. A
         * first texture is not a replacement, and a same-world refresh is not one either. This is the number that tells
         * "the geometry is a few seconds old" apart from "a different world's geometry is on screen". */
        const incarnationChanged = !!surfaceTex && (P !== lastPlanetRef || (P._stId | 0) !== (lastStIdRef | 0));
        if (incarnationChanged) replacedCount++;
        lastIdKey = worldKey;
        lastTier = snap.tier;
        lastPlanetRef = P;
        lastStIdRef = P._stId;
        /* QA-008: a reply still in flight for the world we just left must be abandoned here. Key matching alone is not
         * enough when the new world is served from the cache, because then nothing replaces the pending request and a
         * late reply for the old world would install another planet's geography. Bumping the sequence makes it stale.
         * It is also not enough when the two incarnations' first fields are identical (two same-seed worlds at year 0),
         * so a replacement bumps it even when the key matches: identity, not the key, says whose data a reply carries. */
        if (geoPending && (geoPending !== fieldKey || incarnationChanged)) { geoSeq++; geoPending = null; }
        /* QA-008: a warm return to a world we still hold at full size needs nothing — no fast build, no worker request,
         * no texture allocated or disposed. Only a world we do not have is built. */
        const full = fullGeo(snap.tier);
        /* Only this world's *own current data* may be served from the cache. A warm return to a world whose geography has
         * not changed is exactly that (same field key, zero builds); a replacement that happens to share seed and grid is
         * not, and now rebuilds. */
        const pick = texCache && texCache.has(fieldKey + '|' + full) ? fieldKey : null;
        if (pick) refreshTextures(P, snap.biomes, full, pick);
        else if (requestGeo(P, snap.biomes, full, fieldKey)) refreshTextures(P, snap.biomes, fastGeo(snap.tier), fieldKey);
        else refreshTextures(P, snap.biomes, full, fieldKey);
      } else if (job === 'refresh') {
        lastTier = snap.tier;
        if (!requestGeo(P, snap.biomes, fullGeo(snap.tier), fieldKey)) refreshTextures(P, snap.biomes, fullGeo(snap.tier), fieldKey);
      }
      const lk = (P.settlements ? P.settlements.length : 0) + ':' + P.W + 'x' + P.H + ':' + (P.year | 0) + ':' + (P.p && P.p.seed) + ':' + snap.cur;
      if (lk !== lightsKey) { lightsKey = lk; buildLights(P); }

      /* VISUAL-003: presentation time, never the simulation's. Rotation is derived from the recorded day length, or from
       * the orbit for a locked world (presentation.js §3.6); clouds drift over the ground. */
      const secs = PRES ? PRES.advance(dt) : (spin += dt);
      const self = snap.bodies && snap.bodies[snap.cur];
      const orbNow = PRES && snap.system ? PRES.orbitAngle(self, PRES.systemDisplayT(snap.system.t)) : 0;
      const rot = PRES ? PRES.bodyRotation(self, secs, orbNow) : { angle: secs * (TAU / 60) };
      /* VISUAL-003 V-01: the same composition as presentation.rotationMatrix. A free world leans about a fixed axis (so it
       * has seasons); a locked world's axis follows its orbit (the Cassini state), so the drawn meridian keeps facing the
       * star the loader lights it from. */
      const lockedNow = PRES ? PRES.lockedOf(self) : false;
      if (lockedNow) {
        tiltGroup.rotation.set(0, rot.angle, 0);
        spinGroup.rotation.set(0, 0, -tiltRad(self));
      } else {
        tiltGroup.rotation.set(0, 0, -tiltRad(self));
        spinGroup.rotation.set(0, rot.angle, 0);
      }
      /* The cloud shell is a child of the spin group, so it already carries the surface's turn: only the drift it has
       * relative to the ground is set here (it used to be turned twice). */
      /* VISUAL-005 M4: each deck drifts at its own rate, relative to the ground, so the cloud field has depth. */
      const look = PRES ? PRES.planetLook(P.p, P.stats) : null;
      cloudMeshes.forEach((m, i) => {
        const deck = look && look.clouds[i];
        m.rotation.y = secs * (deck ? deck.speed : (i ? TAU / 520 : TAU / 320));
      });
      if (snap.sun) {
        sun.position.set(snap.sun.x * 8, snap.sun.y * 8, snap.sun.z * 8);
        atmoMat.uniforms.uSun.value.set(snap.sun.x, snap.sun.y, snap.sun.z);
      }
      /* The sky is the recorded atmosphere's, not a constant: thicker air glows wider, a warm sea world hazes paler. */
      if (look) {
        atmoMat.uniforms.uColor.value.setRGB(look.rim[0] / 255, look.rim[1] / 255, look.rim[2] / 255);
        atmoMat.uniforms.uNight.value.setRGB(look.night[0] / 255, look.night[1] / 255, look.night[2] / 255);
        atmoMat.uniforms.uGlow.value = look.glow;
        atmoMat.uniforms.uSunrise.value.setRGB(look.sunrise[0] / 255, look.sunrise[1] / 255, look.sunrise[2] / 255);
        atmoMat.uniforms.uSunriseStrength.value = look.sunriseStrength;
        cloudMats.forEach((m, i) => { m.opacity = look.clouds[i] ? look.clouds[i].opacity : 0.24; });
      }

      /* M5.2/M5.4: the star's direction in this world's own frame, from the same transform the globe is drawn with. The
       * ground reads it, so orbit and surface share one light instead of each keeping its own clock. */
      const sunLocal = PRES && snap.sun && self ? PRES.localFromWorld(snap.sun, rot.angle, tiltRad(self), lockedNow) : null;
      if (sunLocal) snap.sunLocal = sunLocal;

      if (mode === 'surface') {
        if (!surface) { surface = createSurface({ tier: snap.tier }); surface.enter(snap, entry); }
        surface.frame(snap, dt);
        surface.render(renderer);
      } else if (mode === 'globe') {
        /* VISUAL-003 V-05: the fit is the *initial* framing, not a floor. Enforced every frame it fought the player's own
         * zoom, so the descent threshold could never be reached by zooming in. Once the player has zoomed, their distance
         * stands. */
        const gv = (globeCam.fov * Math.PI / 180) / 2, gh = Math.atan(Math.tan(gv) * Math.max(0.2, globeCam.aspect));
        const gFit = 1.1 / Math.sin(Math.min(gv, gh));
        lastFit = gFit;
        if (!globeZoomed) {
          /* M5.2: a time-based arrival curve rather than a per-frame lerp, so the move lasts the same wall-clock time at
           * 30 and 120 fps, decelerates into the frame instead of stopping dead, and can be interrupted at any point. */
          if (globeArrive) {
            const k = Math.min(1, Math.max(0, (performance.now() - globeArrive.t0) / globeArrive.dur));
            const e = PRES ? PRES.arrivalEase(k) : k;
            camState.globe.dist = globeArrive.from + (gFit - globeArrive.from) * e;
            if (k >= 1) globeArrive = null;
          } else if (Math.abs(gFit - camState.globe.dist) > 0.02) {
            camState.globe.dist += (gFit - camState.globe.dist) * Math.min(1, Math.max(0.02, dt * 6));
          }
        }
        /* VISUAL-003 V-01: the sun now moves with the display clock, so a camera fixed at the moment of entry is back-lit
         * and the world reads as a dark ball. Until the player turns the globe themselves, keep the lit face toward them. */
        if (!globeOrbited && snapshot.sun) {
          const want = Math.atan2(snapshot.sun.x, snapshot.sun.z);
          const d = ((want - camState.globe.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
          camState.globe.yaw += d * 0.08;
        }
        placeCamera(globeCam, camState.globe);
        renderer.render(globeScene, globeCam);
      } else {
        buildSystem(snap);
        label.sp.visible = false; // shown again below, on the selected body
        /* VISUAL-003 §4.6: frame the system for the screen it is on. A phone is narrow, and at a fixed distance the outer
         * orbits fall outside it; the wide view keeps every orbit inside the frame, while a focused body still gets its
         * own close vantage. */
        const maxR = layouts.reduce((m, l) => Math.max(m, l.sceneR || 0), 0) || 10;
        const vHalf = (sysCam.fov * Math.PI / 180) / 2, hHalf = Math.atan(Math.tan(vHalf) * Math.max(0.2, sysCam.aspect));
        const fitDist = maxR * 1.14 / Math.tan(Math.min(vHalf, hHalf));
        /* VISUAL-003 V-05: the fit follows the screen, but only until the player zooms. It used to be a floor, so a narrow
         * first frame (a phone) left the system tiny on a later wide window and the player's zoom could never tighten it. */
        if (!focused && !travel && !systemZoomed) {
          const d = camState.system.dist;
          camState.system.dist = Math.abs(fitDist - d) < 0.01 ? fitDist : d + (fitDist - d) * 0.35;
        }
        const t = PRES ? PRES.systemDisplayT(snap.system.t) : snap.system.t; // orbits turn while the clock is paused
        bodies.forEach((b, n) => {
          const p = orbitPoint(b, t, layouts[n]), R = layouts[n].sceneR, inc = layouts[n].inc || 0;
          const mesh = bodyMeshes[n];
          /* The body sits in the same tilted plane its orbit line was drawn in. */
          const bx = p.x / layouts[n].rx * R, bz = p.z / layouts[n].rx * R;
          mesh.position.set(bx, -bz * Math.sin(inc), bz * Math.cos(inc));
          const rot = PRES ? PRES.bodyRotation(b, secs, p.a) : { angle: secs * (TAU / 60) };
          orient(mesh, rot.angle, tiltRad(b), PRES ? PRES.lockedOf(b) : false);
          const col = snap.bodyColours[n];
          if (col) mesh.material.color.setRGB(col[0] / 255, col[1] / 255, col[2] / 255, THREE.SRGBColorSpace);
          if (n === snap.sel) {
            selRing.visible = true; selRing.position.copy(mesh.position); selRing.scale.setScalar(mesh.userData.rad * (1.85 + 0.12 * Math.sin(secs * 2.6)));
            setLabel(b.name || 'planet');
            label.sp.visible = true;
            label.sp.position.set(mesh.position.x, mesh.position.y + mesh.userData.rad * 1.6 + 0.16, mesh.position.z);
            /* A fixed world size would be illegible in the wide view and huge in the close one: hold it at a steady share
             * of the screen height instead. */
            const lh = 2 * camState.system.dist * Math.tan((sysCam.fov * Math.PI / 180) / 2) * 0.052;
            label.sp.scale.set(lh * 4.44, lh, 1);
          }
          if (mesh === focused && !travel) focusTarget.copy(mesh.position);
          (mesh.userData.moons || []).forEach((mm, q) => {
            /* A small, deterministic inclination per moon: a flat plane of moons read as a diagram, a tilted one as depth. */
            const m = b.moons[q], a = moonAngle(m, t, q), md = moonOrbitRadius(m.dist, mesh.userData.rad), inc = 0.05 + 0.05 * ((q + n) % 3);
            mm.position.set(mesh.position.x + md * Math.cos(inc) * Math.cos(a), mesh.position.y + md * Math.sin(inc) * Math.sin(a), mesh.position.z + md * Math.cos(inc) * Math.sin(a));
          });
        });
        /* The camera's own move: a smooth approach to the body the player picked, eased and interruptible (a drag or a
         * wheel cancels it in orbit()/zoom()). Never a modal state: the player keeps control throughout. */
        if (travel) {
          const nowMs = (typeof performance !== 'undefined' ? performance.now() : 0);
          const k = travel.dur > 0 ? Math.min(1, Math.max(0, (nowMs - travel.t0) / travel.dur)) : 1;
          const e = k * k * (3 - 2 * k), s = camState.system;
          s.yaw = travel.from.yaw + (travel.to.yaw - travel.from.yaw) * e;
          s.pitch = travel.from.pitch + (travel.to.pitch - travel.from.pitch) * e;
          s.dist = travel.from.dist + (travel.to.dist - travel.from.dist) * e;
          if (focused && travel.fromTarget) focusTarget.lerpVectors(travel.fromTarget, focused.position, e);
          if (k >= 1) travel = null;
        }
        placeCamera(sysCam, camState.system, focusTarget);
        renderer.render(sysScene, sysCam);
      }
    },
    orbit(dx, dy) {
      if (mode === 'surface' && surface) return surface.orbit(dx, dy);
      const s = camState[mode];
      travel = null; // the player's hand wins over any camera move in progress
      if (mode === 'system') { focused = null; focusTarget.set(0, 0, 0); }
      if (mode === 'globe') globeOrbited = true; // the player has chosen a viewing angle: stop holding the lit face to us
      s.yaw -= dx * 0.006; s.pitch = Math.max(-1.25, Math.min(1.25, s.pitch + dy * 0.006));
    },
    /** Camera focus on a planet: an eased, interruptible move to a closer vantage aimed at it. */
    focus(i) {
      if (mode !== 'system' || !bodyMeshes[i]) return;
      focused = bodyMeshes[i];
      focusTarget.copy(focused.position);
      const s = camState.system;
      const yaw = Math.atan2(focused.position.x, focused.position.z) + Math.PI; // between star and planet: the lit face is the one we see
      travel = {
        t0: (typeof performance !== 'undefined' ? performance.now() : 0), dur: 900,
        from: { yaw: s.yaw, pitch: s.pitch, dist: s.dist },
        to: { yaw, pitch: 0.24, dist: 5.6 },
        fromTarget: focusTarget.clone() // ease the aim as well as the camera, so arrival is not a jump
      };
    },
    /** Stop a camera move in progress: any deliberate drag, wheel or key press cancels it. */
    cancelTravel() { travel = null; },
    /** Is a camera move in progress? (The acceptance check for "interruptible", without guessing from pixels.) */
    travelActive() { return !!travel; },
    /**
     * VISUAL-003 rev 3 acceptance: the orientation and the light exactly as applied to a body this frame, so a check can
     * ask "which point of this world faces the star" of the renderer itself rather than of the algebra beside it.
     * Returns the model-space direction of the star (its longitude and latitude on that world) and the body's world
     * pole. `i` selects a body in the system view; the globe answers for the world on screen.
     */
    orientation(i) {
      if (dead || !snapshot || !snapshot.sun) return null;
      const q = new THREE.Quaternion();
      let idx = null, locked = false, tilt = 0;
      if (mode === 'globe') {
        planetMesh.getWorldQuaternion(q);
        idx = snapshot.cur;
      } else if (mode === 'system') {
        idx = Number.isFinite(i) ? i : (Number.isFinite(snapshot.sel) ? snapshot.sel : snapshot.cur);
        const m = bodyMeshes[idx];
        if (!m) return null;
        m.getWorldQuaternion(q);
      } else return null;
      const b = snapshot.bodies && snapshot.bodies[idx];
      if (PRES) { locked = !!PRES.lockedOf(b); tilt = PRES.tiltOf(b); }
      const sun = new THREE.Vector3(snapshot.sun.x, snapshot.sun.y, snapshot.sun.z).normalize();
      const local = sun.clone().applyQuaternion(q.clone().invert());
      const pole = new THREE.Vector3(0, 1, 0).applyQuaternion(q);
      return {
        i: idx, mode, locked, tilt,
        quaternion: q.toArray(), sun: [sun.x, sun.y, sun.z],
        subStellarLocal: [local.x, local.y, local.z],
        longitude: Math.atan2(local.x, local.z),
        latitude: Math.asin(Math.max(-1, Math.min(1, local.y))),
        pole: [pole.x, pole.y, pole.z],
        poleObliquity: Math.acos(Math.max(-1, Math.min(1, Math.abs(pole.y)))),
      };
    },
    /** The globe cell under the middle of the view: where a zoom-in should land when nothing has been picked. */
    centerCell() {
      if (mode !== 'globe' || !snapshot) return -1;
      const r = canvas.getBoundingClientRect();
      return (api.pick(r.left + r.width / 2, r.top + r.height / 2) || {}).cell;
    },
    zoom(f) {
      if (mode === 'surface' && surface) return surface.zoom(f);
      travel = null;
      if (mode === 'globe') globeZoomed = true; // the player's distance wins from here on
      else if (mode === 'system') systemZoomed = true;
      const s = camState[mode];
      const lo = mode === 'globe' ? 1.35 : 3.0, hi = mode === 'globe' ? 8 : 60;
      s.dist = Math.max(lo, Math.min(hi, s.dist / f));
      if (mode === 'globe' && f > 1 && s.dist <= 1.36) { s.dist = 2.6; return 'in'; }
      return null;
    },
    /** Picking: { body } in the system, { cell } on the globe, or null. */
    pick(clientX, clientY) {
      const r = canvas.getBoundingClientRect();
      const nx = ((clientX - r.left) / Math.max(1, r.width)) * 2 - 1, ny = -(((clientY - r.top) / Math.max(1, r.height)) * 2 - 1);
      /* VISUAL-004 M3: on the ground, a tap names an organism instead of a cell. */
      if (mode === 'surface') {
        if (!surface || !surface.pick) return null;
        const org = surface.pick(nx, ny);
        return org ? { organism: org } : null;
      }
      if (!snapshot || dead) return null;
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
      const calls = renderer.info.render.calls, triangles = renderer.info.render.triangles;
      /* VISUAL-003 V-06: configuration, measurement and enforcement are three different things and are reported as such. */
      const cfg = PRES ? PRES.budgetFor(o.tier) : null;
      const budget = cfg ? { tier: cfg.tier, configured: cfg.ceilings, measured: { tris: triangles, calls }, within: PRES.within(o.tier, triangles, calls), enforced: false } : null;
      return { calls, triangles, geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures, budget,
        geo: lastGeo, surface: surface ? surface.surfaceInfo() : null };
    },
    /** VISUAL-006 M5.1: the last built surface field — drawn pixels, land share, the authoritative grid it came from.
     * M5 R2 adds how it was built: on this thread or a worker, and how long the build took. */
    geo() {
      const build = Object.assign({ mode: 'none', ms: 0, pixels: 0, builds: 0, workerMs: 0 }, geoBuilt);
      return lastGeo ? Object.assign({ texture: lastTexKey }, lastGeo,
        { build, worker: !!geoWorker && !geoWorkerOff, pending: !!geoPending, error: geoError || null,
          /* the two lags, made tellable apart: same world + older data is a refresh; a different world on screen is
           * stale geography and must never persist. */
          job: lastJob, jobs: Object.assign({}, jobCount), world: lastIdKey, live: worldNow,
          /* the two lags, directly comparable: `texture` is the field on screen, `liveField` the field this world's data
           * would draw now, `replaced` how many times the world itself was replaced this session. Same world + older
           * field = refresh lag (bounded by the floor). `replaced` rising is a replacement, and after it the two keys
           * must converge. */
          liveField: liveFieldKey, replaced: replacedCount }) : null;
    },
    /** VISUAL-006 M5.2: the heading the ground camera inherits, whether an arrival is in flight, and where the camera
     * actually stands — so framing can be reported as a number instead of judged from a picture. */
    transition() {
      const c = camState[mode] || camState.globe;
      return { mode, entry: { yaw: entry.yaw, pitch: entry.pitch }, arriving: !!globeArrive,
        camera: { yaw: c.yaw, pitch: c.pitch, dist: c.dist, fov: (mode === 'system' ? sysCam : globeCam).fov, aspect: (mode === 'system' ? sysCam : globeCam).aspect, fit: lastFit } };
    },
    /** Presentation state, for tests and the frame recorder: time, the display clock and what the rotation is based on. */
    presentation() {
      const snap = snapshot, self = snap && snap.bodies && snap.bodies[snap.cur];
      return {
        available: !!PRES, seconds: PRES ? PRES.seconds() : null,
        displayT: PRES && snap && snap.system ? PRES.systemDisplayT(snap.system.t) : null,
        rotation: PRES && self ? PRES.bodyRotation(self, PRES.seconds(), PRES.orbitAngle(self, PRES.systemDisplayT(snap.system ? snap.system.t : 0))) : null,
        disclosure: PRES ? PRES.disclosure() : null, activity: PRES ? PRES.activityFor(snap ? snap.view : 'surface') : null
      };
    },
    /** The live surface: counts, real agents and the pose the renderer used (page-test evidence). */
    surfaceInfo() { return surface ? surface.surfaceInfo() : null; },
    /** VISUAL-004 M3 R2: the organism the player picked, or null (never a stale selection from a closed surface). */
    selection() { return surface && surface.selection ? surface.selection() : null; },
    clearSelection() { if (surface && surface.clearSelection) surface.clearSelection(); },
    surfaceDebug() { return surface ? surface.debug() : null; },
    surfaceExit() { if (surface) { surface.dispose(); surface = null; } if (mode === 'surface') mode = 'globe'; },
    dispose() {
      geoWorkerStop();
      if (surface) { surface.dispose(); surface = null; }
      /* QA-008: the caches own the textures, so clearing them disposes every one exactly once — including any that a
       * cache eviction would otherwise have orphaned. With no cache, the module still owns what it drew. */
      if (texCache) texCache.clear(); else { if (surfaceTex) surfaceTex.dispose(); if (cloudTex) cloudTex.dispose(); if (oceanTex) oceanTex.dispose(); }
      if (wxCache && !texCache) wxCache.clear();
      surfaceTex = cloudTex = oceanTex = null;
      for (const m of cloudMats) m.dispose();
      disposeGroup(sysGroup);
      sphereGeo.dispose(); surfaceMat.dispose(); atmoMat.dispose();
      for (const m of cloudMeshes) m.geometry.dispose();
      renderer.dispose();
    }
  };
  /* The module owns the context it created: loss must stop drawing and tell the loader, which restores the flat map. */
  canvas.addEventListener('webglcontextlost', e => {
    e.preventDefault(); dead = true;
    geoWorkerStop(); // nothing can be shown through a lost context, so the build must not keep running
    if (o.onLost) o.onLost();
  });
  canvas.addEventListener('webglcontextrestored', () => {
    /* QA-008: textures held across a context loss must be re-uploaded, not reused as if the GPU still had them. */
    if (texCache) texCache.each(f => { if (f && f.surface) f.surface.needsUpdate = true; });
    if (wxCache) wxCache.each(w => { if (w) for (const k of ['cloud', 'ocean']) if (w[k]) w[k].needsUpdate = true; });
    if (o.onRestored) o.onRestored();
  });

  api.cssW = canvas.clientWidth || 640; api.cssH = canvas.clientHeight || 360; api.dpr = o.dpr || 1;
  api.resize(api.cssW, api.cssH, api.dpr);
  return api;
}
