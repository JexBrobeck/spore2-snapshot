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
import { sunThroughCloud } from './vis3d-weather.js';
import { tangentSun, skyTint, hazeRange, directFor, hemiFor } from './vis3d-sky.js';
import { familyPass } from './life/handoff.mjs';
import { createPlantsLayer } from './vis3d-plants-layer.js';
import { createCreatureLayer } from './life/creatures.mjs';
import { createRiversLayer } from './vis3d-rivers-layer.js';
import { createSettlementsLayer } from './vis3d-settlements-layer.js';
import { regionHomes } from './vis3d-region-homes.js';
import { createWater } from './vis3d-water.js';
import './vis3d-globe-core.js';
import './vis3d-world-core.js';
/* vis3d-core.js is a classic script, loaded before the game boots; it publishes itself here rather than as a module. */
const { orbitLayout, orbitPoint, moonAngle, moonOrbitRadius, moonMass, systemStructureKey, spherePointFromCell, cellFromSpherePoint, fitCanvas } = window.Vis3DMath || {};

const TAU = Math.PI * 2;

/* T43 (VIEW-CONTRACT.md): the globe's pixels, relief and stars come from vis3d-globe-core.js, a pure UMD file this
 * import runs once; it publishes window.Vis3DGlobe. */
const G = window.Vis3DGlobe;
/* T43 step 2: the one camera, the region band and the region ctx come from vis3d-world-core.js (window.Vis3DWorld). */
const WD = window.Vis3DWorld;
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
  const globeFill = new THREE.AmbientLight(0x8fa6c8, 0.06);
  const daylightColour = sun.color.clone(), daylightStrength = sun.intensity;
  const localSun = new THREE.Color();
  globeScene.add(globeFill); // low, so the night side is dark and the city lights read
  /* T84-F1: across the handoff band the region chunk takes on the close-up's own hemisphere floor (vis3d-sky.js hemiFor,
     the same sun, cell and biome), eased in with the handoff blend, so a night frame at h 0.27 is lit as the close-up it
     opens on. Always in the scene at intensity 0 elsewhere, so the light count never changes and no shader recompiles. */
  const handHemi = new THREE.HemisphereLight(0xffffff, 0xffffff, 0);
  const nightFog = new THREE.Fog(0, 0, 1);
  handHemi.name = 'Handoff floor';
  globeScene.add(handHemi);
  const localAir = new THREE.Color();
  const handStar = new THREE.Vector3(), handDir = new THREE.Vector3(), handHorizon = new THREE.Color(), handZenith = new THREE.Color();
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
  /* The globe's ground material. Night lights show only where the ground faces away from the sun. The region chunk
   * (T43 step 2) uses a second copy that also lifts its relief from the globe scale to the close-up scale with uLift. */
  const regionT = { value: 0 };
  const handT = { value: 0 }; // T43 step 3: 0 above h 0.36, 1 at the handoff, where the chunk takes the close-up tile's flat shape
  /* T120: the region cloud layer and the moving cloud shadow on the region ground share one drift and cover. */
  const regionCloud = { map: { value: null }, shift: { value: 0 }, cover: { value: 0 }, time: { value: 0 } };
  function groundMaterial(region) {
    const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0, emissive: 0x000000, emissiveIntensity: 1.3 });
    m.onBeforeCompile = sh => {
      sh.uniforms.uSunView = sunView;
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform vec3 uSunView;')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n\ttotalEmissiveRadiance *= smoothstep( 0.12, -0.22, dot( normal, uSunView ) );');
      if (!region) return;
      sh.uniforms.uLift = regionT; sh.uniforms.uHand = handT;
      sh.uniforms.uCloudMap = regionCloud.map; sh.uniforms.uCloudShift = regionCloud.shift;
      sh.uniforms.uCloudCover = regionCloud.cover; sh.uniforms.uCloudTime = regionCloud.time;
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nuniform float uLift;\nuniform float uHand;\nuniform float uCloudShift;\nattribute float aLift;\nattribute vec3 aNormalClose;\nattribute vec3 aFlat;\nattribute vec3 aNormalFlat;\nattribute float aFlatW;\nattribute vec3 aTileCol;\nattribute vec2 aFlatXZ;\nvarying vec3 vTileCol;\nvarying float vTileW;\nvarying vec2 vCloudUv;\nvarying vec2 vFlatXZ;')
        .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = normalize( mix( mix( normal, aNormalClose, uLift ), aNormalFlat, uHand * aFlatW ) );\n#ifdef USE_TANGENT\n\tvec3 objectTangent = vec3( tangent.xyz );\n#endif')
        .replace('#include <begin_vertex>', 'vec3 transformed = mix( position + normalize( position ) * aLift * uLift, aFlat, uHand * aFlatW );\nvTileCol = aTileCol;\nvTileW = uHand * aFlatW;\nvCloudUv = uv + vec2( uCloudShift, 0.0 );\nvFlatXZ = aFlatXZ;');
      /* T100: across the handoff band the chunk's colour eases from the globe texture to the close-up tile's own colours.
         T120: the recorded cloud cover casts a moving shadow on the ground; at the handoff it blends to T58 weather's
         own transmittance for the focus cell, so the close-up opens under the same cloud. */
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform sampler2D uCloudMap;\nuniform float uCloudCover;\nuniform float uCloudTime;\nuniform float uHand;\nvarying vec3 vTileCol;\nvarying float vTileW;\nvarying vec2 vCloudUv;\nvarying vec2 vFlatXZ;')
        .replace('#include <map_fragment>', '#include <map_fragment>\n\tdiffuseColor.rgb = mix( diffuseColor.rgb, vTileCol, vTileW );')
        .replace(/}\s*$/, `
          float cloudTex = texture2D( uCloudMap, vCloudUv ).g;
          float cloudRim = smoothstep( 14.0, 21.5, max( abs( vFlatXZ.x ), abs( vFlatXZ.y ) ) );
          float cloudT = uCloudTime * ( 1.0 - clamp( uHand, 0.0, 1.0 ) );
          vec2 cloudDrift = vFlatXZ - vec2( .83, .32 ) * cloudT;
          float cloudBank = sin( .45 * cloudDrift.x + sin( .51 * cloudDrift.y ) ) + cos( .38 * cloudDrift.y - .14 * cloudDrift.x );
          float cloudT58 = 1.0 - .34 * uCloudCover * smoothstep( -.8, 1.0, cloudBank ) * ( 1.0 - cloudRim );
          float cloudShadow = 1.0 - .34 * cloudTex * ( 1.0 - cloudRim );
          gl_FragColor.rgb *= mix( cloudShadow, cloudT58, clamp( uHand, 0.0, 1.0 ) );
        }`);
    };
    m.customProgramCacheKey = () => region ? 't43-region-ground-5' : 't43-globe-night';
    if (region) { m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -2; }
    return m;
  }
  const surfaceMat = groundMaterial(false);
  const regionMat = groundMaterial(true);
  const planetMesh = new THREE.Mesh(undefined, surfaceMat);
  spinGroup.add(planetMesh);

  /* Clouds are lit, so they are bright by day and dark by night; their cover is grey pixels in the alpha map. */
  const cloudMat = new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: true, depthWrite: false, alphaMap: null });
  const cloudMesh = new THREE.Mesh(makeSphere(1.016, 96, 48), cloudMat);
  cloudMesh.visible = false; cloudMesh.name = 'Globe clouds';
  spinGroup.add(cloudMesh);
  /* T120: the low cloud sheet over the region chunk. It samples the same recorded P.cloud texture as the globe clouds,
     follows the chunk's shape morph and drifts at the globe clouds' own rate. */
  let regionCloudTex = null;
  const regionCloudMat = new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: true, depthWrite: false, alphaMap: null });
  regionCloudMat.onBeforeCompile = sh => {
    sh.uniforms.uLift = regionT; sh.uniforms.uHand = handT;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uLift;\nuniform float uHand;\nattribute float aLift;\nattribute vec3 aFlat;\nattribute float aFlatW;\nattribute vec3 aNormalFlat;\nattribute float aFade;\nvarying float vCloudFade;')
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = normalize( mix( normal, aNormalFlat, uHand * aFlatW ) );\n#ifdef USE_TANGENT\n\tvec3 objectTangent = vec3( tangent.xyz );\n#endif')
      .replace('#include <begin_vertex>', 'vec3 transformed = mix( position + normalize( position ) * aLift * uLift, aFlat, uHand * aFlatW );\nvCloudFade = aFade;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vCloudFade;')
      .replace('#include <alphamap_fragment>', '#include <alphamap_fragment>\n\tdiffuseColor.a *= vCloudFade;');
  };
  regionCloudMat.customProgramCacheKey = () => 't120-region-cloud';
  const regionCloudMesh = new THREE.Mesh(new THREE.BufferGeometry(), regionCloudMat);
  regionCloudMesh.visible = false; regionCloudMesh.frustumCulled = false; regionCloudMesh.name = 'Region clouds';
  spinGroup.add(regionCloudMesh);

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
   * T43-F4 and T43-F5 (step 2): a town marker for each settlement, a few screen pixels whatever the globe's texture size,
   * lit only on the night side like the glow in the light texture, and drawn after the clouds so a town under cloud
   * still shows, dimmed by that cell's recorded cover. They fade out in the region band, where the ground's own glow is
   * large enough. Presentation only: positions and sizes come from the recorded settlements, read-only.
   */
  const townUniforms = { uSunView: sunView, uPx: { value: 1 }, uAlpha: { value: 1 } };
  const townMat = new THREE.ShaderMaterial({
    uniforms: townUniforms,
    vertexShader: 'uniform vec3 uSunView; uniform float uPx; attribute float aSize; attribute float aCloud; varying float vLit;' +
      'void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vec3 c = (modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;' +
      ' vec3 n = normalize(mv.xyz - c); vLit = smoothstep(0.12, -0.22, dot(n, uSunView)) * (1.0 - 0.6 * aCloud);' +
      ' gl_PointSize = aSize * uPx; gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform float uAlpha; varying float vLit; void main(){ vec2 q = gl_PointCoord * 2.0 - 1.0; float r = dot(q, q);' +
      ' if (r > 1.0) discard; float a = vLit * uAlpha * (1.0 - smoothstep(0.15, 1.0, r)); gl_FragColor = vec4(vec3(1.0, 0.8, 0.5) * a, a); }',
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
  });
  const towns = new THREE.Points(new THREE.BufferGeometry(), townMat);
  towns.renderOrder = 5; towns.frustumCulled = false; towns.visible = false;
  spinGroup.add(towns);
  let townsFor = null, townsYear = -1;
  function buildTowns(P) {
    const list = (P.settlements || []).filter(st => st && st.k >= 0 && st.k < P.W * P.H);
    const pos = new Float32Array(list.length * 3), size = new Float32Array(list.length), cloud = new Float32Array(list.length);
    list.forEach((st, n) => {
      const i = st.k % P.W, j = (st.k / P.W) | 0, d = WD.dirFromCell(i, j, P.W, P.H), r = G.reliefRadius(P.elev[st.k]) + 0.004;
      pos[n * 3] = d.x * r; pos[n * 3 + 1] = d.y * r; pos[n * 3 + 2] = d.z * r;
      size[n] = 2.5 + 0.9 * Math.max(1, Math.min(6, st.tier || 1));
      cloud[n] = P.cloud ? Math.max(0, Math.min(1, P.cloud[st.k] || 0)) : 0;
    });
    towns.geometry.dispose();
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
    g.setAttribute('aCloud', new THREE.BufferAttribute(cloud, 1));
    towns.geometry = g;
    townsFor = P; townsYear = P.year;
  }

  /*
   * T43 step 2: the region chunk (VIEW-CONTRACT section 3). One curved sheet of REGION_N x REGION_N quads covering the
   * cells within RADIUS_CELLS of an integer centre, painted from the globe's own textures (same UVs as the sphere), so the
   * colours, roughness and night lights are the globe's. Its base positions carry the globe relief; aLift and
   * aNormalClose carry the close-up relief, and uLift (the region blend) moves between them on the GPU, so zooming never
   * rebuilds it. The outer ring tucks under the sphere as a skirt. Heights are the bilinear recorded grid
   * (vis3d-surface-core heightAtCell): reconstructed for looks, never reported as data.
   */
  const REGION_N = 96;
  /* T120: region cloud sheet: 33 x 33 vertices, 2048 triangles, 1 draw; 1.8 close-up units above the ground. */
  const CLOUD_N = 32, CLOUD_ALT = 1.8;
  const regionMesh = new THREE.Mesh(new THREE.BufferGeometry(), regionMat);
  regionMesh.visible = false; regionMesh.frustumCulled = false; regionMesh.name = 'Region chunk';
  spinGroup.add(regionMesh);
  /* The focus-anchored group the region layers draw in: close-up units, +x east, +z south (VIEW-CONTRACT section 4). */
  const regionGroup = new THREE.Group();
  regionGroup.name = 'Region layers'; regionGroup.visible = false;
  spinGroup.add(regionGroup);
  // T111. One T57 sheet in the tile's tangent frame. Only submit in the handoff band.
  const sea = createWater(true), seaLight = { position: handStar, intensity: 0 };
  const seaSheet = new THREE.Mesh(new THREE.BufferGeometry(), sea.mat);
  seaSheet.name = 'Handoff sea';
  seaSheet.position.y = sea.datum;
  seaSheet.visible = false;
  regionGroup.add(seaSheet);
  let chunk = null; // { centre: {i, j}, k, P, year, tier, flatTarget }
  let surfTier = 'high'; // the close-up's tier name, as the surface scene reads it (snap.tier)
  function heightAtCell(P, i, j) {
    const SC = window.Vis3DSurface;
    if (SC && SC.heightAtCell) return SC.heightAtCell(P, i, j);
    return G.sample(P.elev, i, j, P.W, P.H);
  }
  function buildCloudGeometry(P, W, H, centre, fr, win) {
    const R = WD.ALT.RADIUS_CELLS, n = CLOUD_N + 1, U = WD.unitsPerR(W), SC = window.Vis3DSurface;
    const base = new Float32Array(n * n * 3), flat = new Float32Array(n * n * 3), norm = new Float32Array(n * n * 3), flatN = new Float32Array(n * n * 3);
    const lift = new Float32Array(n * n), flatW = new Float32Array(n * n), xz = new Float32Array(n * n * 2), uv = new Float32Array(n * n * 2), fade = new Float32Array(n * n);
    const d = {}, altR = CLOUD_ALT / U;
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
      const v = r * n + c, x = centre.i - R - 0.5 + (2 * R + 1) * c / CLOUD_N, y = Math.max(-0.49, Math.min(H - 0.51, centre.j - R - 0.5 + (2 * R + 1) * r / CLOUD_N));
      WD.dirFromCell(x, y, W, H, d);
      const edge = r === 0 || c === 0 || r === n - 1 || c === n - 1, m = heightAtCell(P, x, y);
      const rg = edge ? 0.996 : 1 + WD.liftAt(m, 0, W), rc = edge ? 0.996 : 1 + WD.liftAt(m, 1, W);
      base[v * 3] = d.x * (rg + altR); base[v * 3 + 1] = d.y * (rg + altR); base[v * 3 + 2] = d.z * (rg + altR);
      norm[v * 3] = d.x; norm[v * 3 + 1] = d.y; norm[v * 3 + 2] = d.z;
      lift[v] = rc - rg;
      const dx = WD.wrapDelta(x - centre.i, W) * WD.CELL, dz = (y - centre.j) * WD.CELL, w = edge ? 0 : WD.flatWeight(dx, dz);
      flatW[v] = w;
      const onTile = win && Math.abs(dx) <= WD.TILE_HALF && Math.abs(dz) <= WD.TILE_HALF;
      const raw = onTile ? SC.heightAtWorld(win, dx, dz) : (WD.liftAt(m, 1, W) * U), fy = Math.max(0, raw), r1 = 1 + (fy + CLOUD_ALT) / U;
      flat[v * 3] = fr.up.x * r1 + fr.east.x * dx / U + fr.south.x * dz / U;
      flat[v * 3 + 1] = fr.up.y * r1 + fr.east.y * dx / U + fr.south.y * dz / U;
      flat[v * 3 + 2] = fr.up.z * r1 + fr.east.z * dx / U + fr.south.z * dz / U;
      flatN[v * 3] = fr.up.x; flatN[v * 3 + 1] = fr.up.y; flatN[v * 3 + 2] = fr.up.z;
      xz[v * 2] = dx; xz[v * 2 + 1] = dz;
      uv[v * 2] = (x + 0.5) / W; uv[v * 2 + 1] = 1 - (y + 0.5) / H;
      const e = Math.min(r, c, n - 1 - r, n - 1 - c); fade[v] = e <= 0 ? 0 : (e >= 3 ? 1 : (e / 3) * (e / 3) * (3 - 2 * e / 3));
    }
    const index = [];
    for (let r = 0; r < CLOUD_N; r++) for (let c = 0; c < CLOUD_N; c++) {
      const a = r * n + c, b = a + 1, e = a + n, f = e + 1;
      index.push(a, e, b, b, e, f);
    }
    const g = new THREE.BufferGeometry();
    g.setIndex(index);
    g.setAttribute('position', new THREE.BufferAttribute(base, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(norm, 3));
    g.setAttribute('aLift', new THREE.BufferAttribute(lift, 1));
    g.setAttribute('aFlat', new THREE.BufferAttribute(flat, 3));
    g.setAttribute('aFlatW', new THREE.BufferAttribute(flatW, 1));
    g.setAttribute('aNormalFlat', new THREE.BufferAttribute(flatN, 3));
    g.setAttribute('aFlatXZ', new THREE.BufferAttribute(xz, 2));
    g.setAttribute('aFade', new THREE.BufferAttribute(fade, 1));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.computeBoundingSphere();
    return g;
  }
  function buildChunk(P, ci, cj, biomes) {
    const W = P.W, H = P.H, R = WD.ALT.RADIUS_CELLS, n = REGION_N + 1;
    const centre = { i: ((Math.round(ci) % W) + W) % W, j: Math.max(0, Math.min(H - 1, Math.round(cj))) };
    const base = new Float32Array(n * n * 3), close = new Float32Array(n * n * 3), uv = new Float32Array(n * n * 2), lift = new Float32Array(n * n);
    const flat = new Float32Array(n * n * 3), flatW = new Float32Array(n * n), tileCol = new Float32Array(n * n * 3), fx = new Float32Array(n * n * 3), fxXZ = new Float32Array(n * n * 2);
    /* T43 step 3: the close-up tile's own shape, in the same frame (x east, y up, z south, close-up units at the centre
       cell). On the tile it is the surface scene's heightAtWorld for the same tier and window; beyond it the plain
       recorded relief, fading back to the curved chunk by 40 units. The sea stays at 0, where the tile's water lies. */
    const SC = window.Vis3DSurface, U = WD.unitsPerR(W), fr = WD.frameAt(centre.i, centre.j, W, H);
    const win = SC && SC.terrainWindow ? SC.terrainWindow(P, centre.j * W + centre.i, SC.tierProfile(surfTier).grid) : null;
    const d = {};
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
      const v = r * n + c, x = centre.i - R - 0.5 + (2 * R + 1) * c / REGION_N, y = Math.max(-0.49, Math.min(H - 0.51, centre.j - R - 0.5 + (2 * R + 1) * r / REGION_N));
      WD.dirFromCell(x, y, W, H, d);
      const edge = r === 0 || c === 0 || r === n - 1 || c === n - 1, m = heightAtCell(P, x, y);
      const rg = edge ? 0.996 : 1 + WD.liftAt(m, 0, W), rc = edge ? 0.996 : 1 + WD.liftAt(m, 1, W);
      base[v * 3] = d.x * rg; base[v * 3 + 1] = d.y * rg; base[v * 3 + 2] = d.z * rg;
      close[v * 3] = d.x * rc; close[v * 3 + 1] = d.y * rc; close[v * 3 + 2] = d.z * rc;
      lift[v] = rc - rg;
      const dx = WD.wrapDelta(x - centre.i, W) * WD.CELL, dz = (y - centre.j) * WD.CELL, w = edge ? 0 : WD.flatWeight(dx, dz);
      flatW[v] = w;
      /* T100: every vertex keeps its tile-frame place, so the tile colour has no black neighbours to blend toward */
      fx[v * 3] = dx; fx[v * 3 + 1] = WD.liftAt(m, 1, W) * U; fx[v * 3 + 2] = dz;
      fxXZ[v * 2] = dx; fxXZ[v * 2 + 1] = dz;
      if (w > 0) {
        const onTile = win && Math.abs(dx) <= WD.TILE_HALF && Math.abs(dz) <= WD.TILE_HALF;
        const raw = onTile ? SC.heightAtWorld(win, dx, dz) : (WD.liftAt(m, 1, W) * U), fy = Math.max(0, raw), r1 = 1 + fy / U;
        fx[v * 3 + 1] = raw;
        flat[v * 3] = (fr.up.x * r1 + fr.east.x * dx / U + fr.south.x * dz / U);
        flat[v * 3 + 1] = (fr.up.y * r1 + fr.east.y * dx / U + fr.south.y * dz / U);
        flat[v * 3 + 2] = (fr.up.z * r1 + fr.east.z * dx / U + fr.south.z * dz / U);
      } else { flat[v * 3] = close[v * 3]; flat[v * 3 + 1] = close[v * 3 + 1]; flat[v * 3 + 2] = close[v * 3 + 2]; }
      uv[v * 2] = (x + 0.5) / W; uv[v * 2 + 1] = 1 - (y + 0.5) / H;
    }
    const index = [];
    for (let r = 0; r < REGION_N; r++) for (let c = 0; c < REGION_N; c++) {
      const a = r * n + c, b = a + 1, e = a + n, f = e + 1;
      index.push(a, e, b, b, e, f);
    }
    const g = new THREE.BufferGeometry();
    g.setIndex(index);
    g.setAttribute('position', new THREE.BufferAttribute(close, 3));
    g.computeVertexNormals();
    const closeN = g.attributes.normal.array.slice();
    g.setAttribute('position', new THREE.BufferAttribute(flat, 3));
    g.computeVertexNormals();
    const flatN = g.attributes.normal.array.slice();
    /* T100: the close-up's own colour rule (vis3d-surface.js updateTerrain) on the flat shape, for the same tile cell
       and biome; under the sea the same mix the close-up keeps below its water */
    const kc = centre.j * W + centre.i, bio = SC && SC.biomeProfile && P.biome ? SC.biomeProfile(P.biome[kc], biomes) : null;
    if (bio) for (let v = 0; v < n * n; v++) {
      const x = fx[v * 3], y = fx[v * 3 + 1], z = fx[v * 3 + 2];
      const up = flatN[v * 3] * fr.up.x + flatN[v * 3 + 1] * fr.up.y + flatN[v * 3 + 2] * fr.up.z, slope = 1 - Math.max(0, up);
      const tt = SC.hash((P.p && P.p.seed) | 0, (x * 17 + z * 31) | 0);
      let base;
      if (y < -0.02) base = SC.mix(bio.groundDark, bio.sea, 0.35);
      else if (y < 0.18 && !bio.cold) base = SC.mix(bio.ground, bio.sand, 0.55);
      else if (slope > 0.52) base = bio.rock;
      else base = tt > 0.82 ? bio.groundLight : tt < 0.18 ? bio.groundDark : bio.ground;
      if (bio.snow > 0 && y > bio.snow * 2.4) base = SC.mix(base, [238, 243, 247], 0.62);
      if (P.Tmean && P.Tmean[kc] !== undefined && P.Tmean[kc] < -2 && y > 0.2) base = SC.mix(base, [230, 238, 242], 0.35);
      if (y >= 0 && P.ice) base = SC.frost(base, SC.coverAt(P, P.ice, centre.i + x / WD.CELL, centre.j + z / WD.CELL));
      tileCol[v * 3] = base[0] / 255; tileCol[v * 3 + 1] = base[1] / 255; tileCol[v * 3 + 2] = base[2] / 255;
    }
    g.setAttribute('position', new THREE.BufferAttribute(base, 3));
    g.computeVertexNormals();
    g.setAttribute('aNormalClose', new THREE.BufferAttribute(closeN, 3));
    g.setAttribute('aLift', new THREE.BufferAttribute(lift, 1));
    g.setAttribute('aFlat', new THREE.BufferAttribute(flat, 3));
    g.setAttribute('aNormalFlat', new THREE.BufferAttribute(flatN, 3));
    g.setAttribute('aFlatW', new THREE.BufferAttribute(flatW, 1));
    g.setAttribute('aTileCol', new THREE.BufferAttribute(tileCol, 3));
    g.setAttribute('aFlatXZ', new THREE.BufferAttribute(fxXZ, 2));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.computeBoundingSphere();
    regionMesh.geometry.dispose();
    regionMesh.geometry = g;
    regionCloudMesh.geometry.dispose();
    regionCloudMesh.geometry = buildCloudGeometry(P, W, H, centre, fr, win);
    /* the layers' group sits at the centre cell, radius 1, in the tangent frame, scaled to close-up units */
    const f = fr; // the same tangent frame as the flat shape above
    const basis = new THREE.Matrix4().makeBasis(new THREE.Vector3(f.east.x, f.east.y, f.east.z), new THREE.Vector3(f.up.x, f.up.y, f.up.z), new THREE.Vector3(f.south.x, f.south.y, f.south.z));
    regionGroup.position.set(f.up.x, f.up.y, f.up.z);
    regionGroup.quaternion.setFromRotationMatrix(basis);
    regionGroup.scale.setScalar(1 / U);
    chunk = { centre, win, k: centre.j * W + centre.i, P, year: P.year, tier: surfTier, flatTarget: win ? (win.centre + WD.TARGET_UP) / U : null };
  }

  /*
   * The region layers (VIEW-CONTRACT section 4): their own instances, apart from the close-up's, since each layer object
   * belongs to one tangent frame. build(ctx) on entering the region band or when the chunk moves; frame(ctx, snap, dt)
   * every frame with a fresh projection; dispose() on leaving. A layer that throws is dropped for the session.
   */
  const regionLayers = (o.regionLayers || [createPlantsLayer(), createCreatureLayer(), createRiversLayer(), createSettlementsLayer(regionHomes())] /* T67: astra's roof clusters at region level */).filter(l => l && (l.levels || []).includes('region'));
  const regionDropped = new WeakSet();
  let regionBuilt = false, regionBuiltT = -1, regionBuiltAt = -1e9, regionCost = {};
  function layerTris(l, phone) {
    if (l.id === 'creatures') return phone ? 288 : 768;
    /* T83: pass the layer's own declared region triangle budget (rivers 4000, plants 12000), capped at the general 12000. */
    const declared = l.budget && l.budget.region && l.budget.region.tris;
    return Number.isFinite(declared) ? Math.min(12000, declared) : 12000;
  }
  function regionCtx(P, t, h, phone, tier) {
    const W = P.W, H = P.H, at = (i, j) => heightAtCell(P, i, j);
    return { THREE, P, level: 'region', focus: chunk.k, radius: WD.ALT.RADIUS_CELLS, h, fade: WD.regionFade(h), handoff: WD.handoffBlend(h),
      tier, phone, group: regionGroup, heightAt: at, cellToLocal: WD.makeCellToLocal(chunk.centre, W, H, at, t), revision: P.year };
  }
  function dropLayer(l, err) { regionDropped.add(l); console.warn('3D region layer ' + l.id + ' failed and is off for this session:', err); try { l.dispose(); } catch (e) { /* already broken */ } }
  function disposeRegionLayers() {
    for (const l of regionLayers) if (!regionDropped.has(l)) { try { l.dispose(); } catch (e) { regionDropped.add(l); } }
    regionBuilt = false; regionCost = {};
  }
  function regionFrame(snap, dt, t, h) {
    const P = snap.planet, phone = (api.cssW || 640) < 640 || snap.tier === 'low', tier = snap.tier === 'medium' ? 'mid' : (snap.tier || 'high');
    const base = regionCtx(P, t, h, phone, tier);
    const rebuild = !regionBuilt || (Math.abs(t - regionBuiltT) > 0.06 && clock - regionBuiltAt > 0.3);
    for (const l of regionLayers) {
      if (regionDropped.has(l)) continue;
      const ctx = Object.assign({}, base, { budget: (l.budget && l.budget.region) || l.budget, triBudget: layerTris(l, phone) });
      try {
        /* plants place their clusters once at build; a changed relief scale re-places them, a few times a zoom at most.
           T83: build() replaces a layer's own meshes; dispose() is for leaving the region. A layer with its own change
           key (rivers) keeps its mesh, geometry and material when the window and record are unchanged. */
        const rebuilding = !regionBuilt || (rebuild && l.id !== 'creatures');
        const built = rebuilding ? l.build(ctx) : null;
        const c = l.frame(ctx, snap, dt);
        // A quiet static frame retains its mesh. A rebuild replaces it,
        // including a rebuild that produces no draws.
        const cost = c || built || (!rebuilding && regionCost[l.id]) || { draws: 0, tris: 0 };
        /* T94 (T83-F4): every layer reports its declared region triangle budget, including creatures. */
        regionCost[l.id] = cost ? Object.assign({}, cost, { budgetTris: cost.budgetTris != null ? cost.budgetTris : layerTris(l, phone) }) : null;
      } catch (err) { dropLayer(l, err); }
    }
    if (rebuild) { regionBuiltT = t; regionBuiltAt = clock; }
    regionBuilt = true;
  }

  /*
   * The globe's paint job: colour, roughness, clouds, night lights and relief, rebuilt from the recorded grid. The first
   * build for a planet or tier is done at once; later ones (a new year) are spread over frames at a few ms a frame, and
   * the finished pixels replace the old ones in one step. Presentation only: the planet is read, never written.
   */
  let colourT = null, roughT = null, cloudT = null, lightT = null, job = null, paintedP = null, paintedYear = -1, lastJobAt = -1e9, clock = 0;
  const REPAINT_S = 2;
  function setTier(tier) {
    // T122. Keep the same backing globe through phone descent. Switching at
    // the region boundary would synchronously repaint every globe texture.
    const t = tier === 'high' && api.cssW < 640 ? 'medium' : SEGMENTS[tier] ? tier : 'medium';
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
    regionMat.map = colourT.tex; regionMat.roughnessMap = roughT.tex; regionMat.emissiveMap = lightT.tex;
    regionMat.emissive.setHex(0xffffff); regionMat.needsUpdate = true;
    cloudMat.alphaMap = cloudT.tex; cloudMat.needsUpdate = true;
    if (regionCloudTex) regionCloudTex.dispose();
    regionCloudTex = new THREE.CanvasTexture(cloudT.tex.image);
    regionCloudTex.wrapS = THREE.RepeatWrapping; regionCloudTex.wrapT = THREE.ClampToEdgeWrapping;
    regionCloudTex.needsUpdate = true;
    regionCloudMat.alphaMap = regionCloudTex; regionCloudMat.needsUpdate = true;
    regionCloud.map.value = cloudT.tex;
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
    g.traverse(n => { if (n.geometry && n.geometry.dispose) n.geometry.dispose(); if (n.material && n.material.dispose && n.material !== surfaceMat && n.material !== regionMat) n.material.dispose(); });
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
  /*
   * T43 step 2, the one camera below the globe level. Above h 1.08 the globe camera is today's world-fixed orbit (dist =
   * 1 + h from the centre, looking at it), so the globe page test and every existing gesture keep their meaning. Below
   * h 0.92 the camera rides the planet: region = { ci, cj, h, heading } in planet-local cells, posed by
   * Vis3DWorld.regionPose and carried round by the planet's spin. The 0.92 / 1.08 pair is the contract's 8 % hysteresis.
   */
  let level = 'globe', region = null, focusAnim = null, userZoomed = false, fitDist = 3.1;
  const v3a = new THREE.Vector3(), v3b = new THREE.Vector3(), v3c = new THREE.Vector3(), qTurn = new THREE.Quaternion();
  /** Where the globe camera looks from, as a cell and a heading, so the region band starts where the globe left off. */
  function enterRegion(h) {
    const P = snapshot && snapshot.planet;
    if (!P) return false;
    placeCamera(globeCam, camState.globe);
    spinGroup.updateMatrixWorld(true);
    const local = spinGroup.worldToLocal(v3a.copy(globeCam.position));
    const c = WD.cellFromDir(local, P.W, P.H);
    spinGroup.getWorldQuaternion(qTurn).invert();
    const upLocal = v3b.set(0, 1, 0).applyQuaternion(qTurn);
    region = WD.clampCell({ ci: c.ci, cj: c.cj, h: Math.max(WD.ALT.HANDOFF, h), heading: WD.headingOf(upLocal, c.ci, c.cj, P.W, P.H) }, P.W, P.H);
    level = 'region';
    return true;
  }
  /** Back to the world-fixed globe camera, looking at the planet from straight above the region focus. */
  function exitRegion(h) {
    const P = snapshot && snapshot.planet;
    if (region && P) {
      spinGroup.updateMatrixWorld(true);
      const d = WD.dirFromCell(region.ci, region.cj, P.W, P.H);
      const w = spinGroup.localToWorld(v3a.set(d.x, d.y, d.z));
      const s = camState.globe;
      s.yaw = Math.atan2(w.x, w.z); s.pitch = Math.max(-1.25, Math.min(1.25, Math.asin(Math.max(-1, Math.min(1, w.y / (w.length() || 1))))));
      s.dist = 1 + h;
    }
    level = 'globe'; region = null; focusAnim = null;
    regionMesh.visible = false; regionGroup.visible = false; regionCloudMesh.visible = false; regionT.value = 0; handT.value = 0; handHemi.intensity = 0; globeScene.background = null; globeScene.fog = null; setFov(WD.ALT.FOV);
    disposeRegionLayers();
  }
  /** Ease the region camera toward a cell (focusCell). Longitude takes the short way round. */
  function stepFocus(dt, P) {
    if (!focusAnim || !region) return;
    const a = focusAnim;
    a.t = Math.min(1, a.t + dt / a.dur);
    const e = a.t * a.t * (3 - 2 * a.t);
    region.ci = a.from.ci + WD.wrapDelta(a.to.ci - a.from.ci, P.W) * e;
    region.cj = a.from.cj + (a.to.cj - a.from.cj) * e;
    region.h = Math.exp(Math.log(a.from.h) + (Math.log(a.to.h) - Math.log(a.from.h)) * e);
    WD.clampCell(region, P.W, P.H);
    if (a.t >= 1) focusAnim = null;
  }
  /** Pose the globe camera for the region band and keep the chunk and its layers under it. */
  function placeRegion(snap, dt) {
    const P = snap.planet, W = P.W, H = P.H, h = region.h, t = WD.regionBlend(h), hb = WD.handoffBlend(h);
    surfTier = snap.tier || 'high';
    region.drawnH = h; /* T73-F1: the handoff is crossed only after a frame has been drawn at h 0.27 */
    /* near the handoff the chunk is centred on the focus cell itself, the cell the close-up will open on */
    const ri = ((Math.round(region.ci) % W) + W) % W, rj = Math.max(0, Math.min(H - 1, Math.round(region.cj)));
    const recentre = !!chunk && hb > 0 && (chunk.centre.i !== ri || chunk.centre.j !== rj);
    const changedCover = hb > 0 && chunk?.win && chunk.P === P && chunk.win.coverKey !== window.Vis3DSurface.coverKey(P,chunk.k);
    if (!chunk || chunk.P !== P || recentre || changedCover || chunk.tier !== surfTier || WD.needsRebuild(chunk.centre, region.ci, region.cj, W) || (chunk.year !== P.year && clock - (chunk.at || 0) > REPAINT_S)) {
      const moved = !chunk || chunk.P !== P || recentre || WD.needsRebuild(chunk.centre, region.ci, region.cj, W);
      buildChunk(P, region.ci, region.cj, snap.biomes);
      chunk.at = clock;
      if (moved) disposeRegionLayers(); // a new centre invalidates every layer's distribution (VIEW-CONTRACT section 4)
    }
    regionT.value = t; handT.value = hb;
    regionMesh.visible = true;
    /* T120: the region cloud sheet fades in as the globe clouds fade out, drifts with them, and fades out across the
       handoff band while its ground shadow hands over to T58 weather. */
    const cloudOp = WD.regionCloudAlpha(h), drift = -(cloudSpin - spin) / TAU;
    if (regionCloudTex) regionCloudTex.offset.x = drift;
    regionCloud.shift.value = drift;
    regionCloud.cover.value = THREE.MathUtils.clamp(P.cloud?.[rj * W + ri] || 0, 0, 1);
    regionCloud.time.value = clock;
    regionCloudMat.opacity = cloudOp;
    regionCloudMesh.visible = !!P.cloud && !!paintedP && cloudOp > 0.001;
    /* T43 step 3: toward the handoff the camera's target eases onto the centre cell, 0.9 units above the tile's flattened
       centre, and its field of view onto the close-up's, so at h 0.27 it is the close-up camera (WD.surfacePose). */
    const st = hb > 0 ? WD.handoffFocus(region, chunk.centre, W) : region;
    let lift = WD.liftAt(heightAtCell(P, st.ci, st.cj), t, W);
    if (chunk.flatTarget !== null) lift += (chunk.flatTarget - lift) * hb;
    const pose = WD.regionPose(st, W, H, lift);
    setFov(WD.fovFor(h));
    spinGroup.updateMatrixWorld(true);
    globeCam.position.copy(spinGroup.localToWorld(v3a.set(pose.pos.x, pose.pos.y, pose.pos.z)));
    globeCam.up.copy(v3b.set(pose.up.x, pose.up.y, pose.up.z).transformDirection(spinGroup.matrixWorld));
    globeCam.lookAt(spinGroup.localToWorld(v3c.set(pose.target.x, pose.target.y, pose.target.z)));
    regionGroup.visible = regionLayers.length > 0;
    if (regionLayers.length) regionFrame(snap, dt, t, h);
    lightHandoff(snap, P, hb);
  }
  /** T84-F1: the close-up's hemisphere floor over the chunk's centre cell, times the handoff blend. Reads the snapshot's
      sun and the recorded biome only. */
  function lightHandoff(snap, P, hb) {
    seaSheet.visible = false;
    const S = window.Vis3DSurface;
    if (!(hb > 0) || !snap.sun || !S || !S.biomeProfile || !P.biome) { handHemi.intensity = 0; globeScene.background = null; globeScene.fog = null; return; }
    spinGroup.getWorldQuaternion(globeTurn).invert();
    handDir.copy(sun.position).applyQuaternion(globeTurn).normalize(); // as the close-up is handed it (globeLight)
    tangentSun(handStar, handDir, P, chunk.k);
    const biome = S.biomeProfile(P.biome[chunk.k], snap.biomes);
    const { day, dusk } = skyTint(handStar, biome, handHorizon, handZenith);
    // T93. The top rays miss the globe here. They look below the
    // tangent sky's horizon, so use its horizon colour, fading up from
    // the renderer's black space clear. No geometry or lighting changes.
    const cover = THREE.MathUtils.clamp(P.cloud?.[chunk.k] || 0, 0, 1);
    // The close-up uses a hemisphere instead of the orbital ambient light.
    // Match the lit cell without changing the global sun vector or its clock.
    const direct = directFor(handStar.y, dusk, localSun) * sunThroughCloud(cover);
    if (chunk.win && biome.sea) {
      const narrow = (api.cssW || 640) < 640;
      seaSheet.geometry = sea.update(chunk.win, S.SIZE, S.heightAtWorld, surfTier, narrow);
      seaLight.intensity = direct;
      sea.frame(clock, biome.sea, localAir.copy(handHorizon).multiplyScalar(1 - .48 * cover), seaLight, false);
      sea.mat.uniforms.blend.value = hb;
      seaSheet.visible = regionGroup.visible = true;
    }
    sun.intensity = THREE.MathUtils.lerp(daylightStrength, direct, hb);
    sun.color.copy(daylightColour).lerp(localSun, hb);
    globeFill.intensity = .06 * (1 - hb);
    globeScene.background = localAir.copy(handHorizon).multiplyScalar(hb * (1 - .48 * cover));
    // T110. Carry the close-up night haze over distant silhouettes.
    // Three measures fog in camera depth, here in planet radii.
    const strength = hb * (1 - day);
    const units = WD.unitsPerR(P.W), { near, far } = hazeRange(region.h * units);
    nightFog.color.copy(handHorizon).multiplyScalar(1 - .48 * cover);
    nightFog.near = near / units;
    nightFog.far = (near + (far - near) / Math.max(.001, strength)) / units;
    globeScene.fog = strength > 0 ? nightFog : null;
    // T58 seam: the close-up's weather dims its hemisphere by 1 - .16 x cloud x day (vis3d-weather.js frame); the floor does too
    handHemi.intensity = hb * hemiFor(day, handHorizon, biome, handHemi.color, handHemi.groundColor) * (1 - .16 * cover * day);
    const f = WD.frameAt(chunk.centre.i, chunk.centre.j, P.W, P.H);
    handHemi.position.set(f.up.x, f.up.y, f.up.z).transformDirection(spinGroup.matrixWorld); // sky side up over the cell
  }
  function setFov(fov) { if (Math.abs(globeCam.fov - fov) > 1e-6) { globeCam.fov = fov; globeCam.updateProjectionMatrix(); } }

  /*
   * T43 step 3: between the region camera and the close-up the view changes scene; for 250 ms the last frame of the
   * old scene lies over the new one and fades out (VIEW-CONTRACT section 2 allows at most 250 ms). The camera is the
   * same on both sides, so what fades is only what differs: the ground beyond the tile, the sky, the layers' looks.
   */
  const drawFamilies = familyPass(THREE);
  const FADE_S = 0.25;
  let fadeRT = null, fade = null;
  const fadeScene = new THREE.Scene(), fadeCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const fadeMat = new THREE.MeshBasicMaterial({ transparent: true, depthTest: false, depthWrite: false, toneMapped: false });
  const fadeQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), fadeMat);
  fadeQuad.frustumCulled = false; fadeQuad.name = 'Handoff fade';
  fadeScene.add(fadeQuad);
  function snapFrame() {
    const b = api.buffer;
    if (!b || dead) return;
    if (!fadeRT || fadeRT.width !== b.w || fadeRT.height !== b.h) {
      if (fadeRT) fadeRT.dispose();
      fadeRT = new THREE.WebGLRenderTarget(b.w, b.h, { samples: o.tier === 'low' ? 0 : 4 });
    }
    renderer.setRenderTarget(fadeRT);
    if (mode === 'surface' && surface) surface.render(renderer, null);
    else drawFamilies(renderer, globeScene, globeCam, regionGroup, null);
    renderer.setRenderTarget(null);
    fadeMat.map = fadeRT.texture; fadeMat.needsUpdate = true;
    fade = { t: 0 };
  }
  function overlayFade(dt) {
    if (!fade) return;
    fade.t += Math.min(0.05, dt || 0);
    const a = 1 - fade.t / FADE_S;
    if (a <= 0) { fade = null; return; }
    fadeMat.opacity = a;
    const keep = renderer.autoClear;
    renderer.autoClear = false;
    renderer.render(fadeScene, fadeCam);
    renderer.autoClear = keep;
  }

  const layers = o.layers || [createPlantsLayer(), createCreatureLayer()];
  const droppedLayers = new WeakSet();
  function openSurface(sn, pose) {
    surface = createSurface({ tier: sn?.tier || o.tier || 'high', layers, droppedLayers });
    surface.resize(api.cssW || 640, api.cssH || 360);
    surface.enter(sn, pose || undefined);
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
      const back = mode === 'surface' && m === 'globe' && snapshot && snapshot.planet && snapshot.focus >= 0 ? snapshot.focus : -1;
      /* T43 step 3: zooming in past the handoff, the close-up opens with the region camera's own pose */
      const handIn = m === 'surface' && mode === 'globe' && level === 'region' && region && snapshot && snapshot.planet && region.h <= WD.ALT.HANDOFF * 1.0001;
      const pose = handIn ? WD.surfacePose(region, snapshot.planet.W) : null;
      if (handIn || back >= 0) snapFrame();
      const was = back >= 0 && surface && surface.pose ? surface.pose() : null;
      if (mode === 'surface' && surface) { surface.dispose(); surface = null; }
      if (back >= 0) { /* climbing out of the close-up: the region band at the same cell, just above the handoff, facing the same way */
        const P = snapshot.planet;
        region = was ? WD.regionFromSurface(was, back, P.W, P.H)
          : WD.clampCell({ ci: back % P.W, cj: (back / P.W) | 0, h: 0.3, heading: region ? region.heading : 0 }, P.W, P.H);
        level = 'region'; focusAnim = null;
      }
      mode = m; focused = null; focusTarget.set(0, 0, 0);
      if (m === 'surface') {
        openSurface(snapshot, pose);
      }
      api.resize(api.cssW, api.cssH, api.dpr);
    },
    resize(cssW, cssH, dpr) {
      api.cssW = cssW; api.cssH = cssH; api.dpr = dpr;
      const narrow = cssW < 640;
      const s = fitCanvas(cssW, cssH, dpr, narrow ? 360000 : 900000);
      // Rounding both dimensions to the nearest pixel can exceed the cap.
      if (narrow && s.w * s.h > 360000) s.h = Math.floor(360000 / s.w);
      renderer.setSize(s.w, s.h, false);
      api.buffer = { w: s.w, h: s.h };
      globeCam.aspect = s.w / Math.max(1, s.h); globeCam.updateProjectionMatrix();
      /* T43-F4: before the owner zooms, the globe starts far enough back to fit a tall phone screen whole */
      fitDist = WD.fitDistance(globeCam.aspect);
      if (!userZoomed && level === 'globe') camState.globe.dist = Math.max(3.1, fitDist);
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
        surface.frame(snap, dt, globeLight, clock);
        surface.render(renderer, fade ? () => overlayFade(dt) : undefined);
      } else if (mode === 'globe') {
        // Each globe frame starts at orbital light. No accumulation on a
        // held cell, and missing snapshots or ascent restore the default.
        sun.color.copy(daylightColour); sun.intensity = daylightStrength; globeFill.intensity = .06;
        if (paintedP === P && (townsFor !== P || townsYear !== P.year)) buildTowns(P);
        stepFocus(dt || 0, P);
        const h = level === 'region' ? region.h : camState.globe.dist - 1;
        cloudMat.opacity = WD.cloudAlpha(h);
        cloudMesh.visible = !!P.cloud && !!paintedP && cloudMat.opacity > 0.001; // gone below h 0.35, so not drawn at all
        townUniforms.uAlpha.value = WD.townAlpha(h);
        townUniforms.uPx.value = (api.buffer ? api.buffer.h : 360) / Math.max(1, api.cssH || 360);
        towns.visible = townsFor === P;
        if (level === 'region') placeRegion(snap, dt || 0);
        else { globeCam.up.set(0, 1, 0); setFov(WD.ALT.FOV); placeCamera(globeCam, camState.globe); }
        globeCam.updateMatrixWorld();
        sunView.value.copy(sun.position).normalize().transformDirection(globeCam.matrixWorldInverse);
        drawFamilies(renderer, globeScene, globeCam, regionGroup, fade ? () => overlayFade(dt) : undefined);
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
      if (mode === 'globe' && level === 'region' && snapshot && snapshot.planet) {
        focusAnim = null;
        WD.pan(region, dx, dy, snapshot.planet.W, snapshot.planet.H, api.cssH || 600);
        return;
      }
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
      if (mode === 'globe' && level === 'region') return { mode, level, h: +region.h.toFixed(4), dist: +(1 + region.h).toFixed(4) };
      const s = camState[mode]; return s ? (mode === 'globe' ? { mode, level, h: +(s.dist - 1).toFixed(4), dist: +s.dist.toFixed(4) } : { mode, dist: +s.dist.toFixed(4) }) : null;
    },
    /*
     * Zoom changes only the altitude (log scale). Globe: dist from the centre, down to the region band at h 0.92.
     * Region: h, back to the globe above 1.08, and 'in' at the handoff (h 0.27), where the loader opens the close-up on
     * focusIndex(), once a frame at h 0.27 has been drawn (T73-F1). Step 3 makes the cut a camera match (VIEW-CONTRACT 2).
     */
    zoom(f) {
      if (mode === 'surface' && surface) return surface.zoom(f);
      if (mode === 'globe') {
        userZoomed = true; focusAnim = null;
        if (level === 'region') {
          const h = region.h / f;
          if (h > WD.ALT.REGION_OUT) { exitRegion(h); return null; }
          if (h < WD.ALT.HANDOFF) {
            /* T73-F1 (abacus): a step that jumps past the handoff first stops at h 0.27, so one region frame is drawn
               there with handoff blend 1 and the close-up's 52 degrees; the next step in, once that frame is drawn,
               opens the close-up on the same camera. Before this the cut came from h 0.30 to 0.33. */
            const atHandoff = region.h <= WD.ALT.HANDOFF + 1e-9 && region.drawnH !== undefined && region.drawnH <= WD.ALT.HANDOFF + 1e-9;
            region.h = WD.ALT.HANDOFF;
            return f > 1 && atHandoff ? 'in' : null;
          }
          region.h = h;
          return null;
        }
        const s = camState.globe, hi = Math.max(8, fitDist * 1.3);
        s.dist = Math.min(hi, s.dist / f);
        if (s.dist - 1 < WD.ALT.REGION_IN && !enterRegion(s.dist - 1)) s.dist = 1 + WD.ALT.REGION_IN;
        return null;
      }
      const s = camState[mode];
      s.dist = Math.max(4.5, Math.min(60, s.dist / f));
      return null;
    },
    /**
     * VIEW-CONTRACT section 4: turn the one camera to cell k from any altitude, easing down to the region band (h at most
     * opts.h, default 0.6) so the cell sits under the screen centre. Returns false outside the globe view.
     */
    focusCell(k, opts) {
      const P = snapshot && snapshot.planet;
      if (mode !== 'globe' || !P || !(k >= 0 && k < P.W * P.H)) return false;
      const want = Math.max(WD.ALT.HANDOFF, Math.min(WD.ALT.REGION_IN - 0.02, (opts && opts.h) || 0.6));
      if (level !== 'region' && !enterRegion(Math.min(camState.globe.dist - 1, WD.ALT.REGION_IN - 0.02))) return false;
      const to = WD.clampCell({ ci: k % P.W, cj: (k / P.W) | 0 }, P.W, P.H);
      focusAnim = { t: 0, dur: (opts && opts.seconds) || 1.4, from: { ci: region.ci, cj: region.cj, h: region.h }, to: { ci: to.ci, cj: to.cj, h: Math.min(region.h, want) } };
      if (opts && opts.now) stepFocus(focusAnim.dur, P);
      return true;
    },
    /** The cell under the screen centre: the region focus, or where the globe camera's line of sight meets the planet. */
    focusIndex() {
      const P = snapshot && snapshot.planet;
      if (!P) return -1;
      if (level === 'region' && region) {
        const i = ((Math.round(region.ci) % P.W) + P.W) % P.W, j = Math.max(0, Math.min(P.H - 1, Math.round(region.cj)));
        return j * P.W + i;
      }
      placeCamera(globeCam, camState.globe);
      spinGroup.updateMatrixWorld(true);
      const local = spinGroup.worldToLocal(v3a.copy(globeCam.position));
      return cellFromSpherePoint({ x: local.x, y: local.y, z: local.z }, P.W, P.H, 1);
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
      /* In the region band the chunk is tried first. Its pick uses the globe-scale relief the geometry stores, not the
       * lifted relief the shader draws; the two differ by at most a few hundredths of a radius. */
      const hit = (regionMesh.visible && rc.intersectObject(regionMesh, false)[0]) || rc.intersectObject(planetMesh, false)[0];
      if (!hit) return null;
      const local = spinGroup.worldToLocal(hit.point.clone());
      const P = snapshot.planet;
      const cell = cellFromSpherePoint({ x: local.x, y: local.y, z: local.z }, P.W, P.H, 1);
      return cell >= 0 ? { cell } : null;
    },
    info() {
      return { calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures,
        surface: surface ? surface.surfaceInfo() : null,
        region: level === 'region' && region ? { level, h: +region.h.toFixed(4), heading: +(region.heading || 0).toFixed(6), focus: chunk ? chunk.k : -1, chunk: regionMesh.visible,
          vertices: regionMesh.geometry.attributes.position ? regionMesh.geometry.attributes.position.count : 0, blend: +regionT.value.toFixed(4), handoff: +handT.value.toFixed(4), floor: +handHemi.intensity.toFixed(4), direct: sun.intensity, fov: +globeCam.fov.toFixed(3), fade: fade ? +fade.t.toFixed(3) : null,
          clouds: { draws: regionCloudMesh.visible ? 1 : 0, tris: regionCloudMesh.visible && regionCloudMesh.geometry.index ? regionCloudMesh.geometry.index.count / 3 : 0, opacity: +regionCloudMat.opacity.toFixed(4), cover: +regionCloud.cover.value.toFixed(4), shadow: +regionCloud.cover.value.toFixed(4), drift: +regionCloud.shift.value.toFixed(6) },
          layers: Object.keys(regionCost).map(id => ({ id, draws: (regionCost[id] && regionCost[id].draws) || 0, tris: (regionCost[id] && (regionCost[id].tris ?? regionCost[id].triangles)) || 0, budgetTris: (regionCost[id] && regionCost[id].budgetTris) ?? null })) } : null,
        towns: towns.visible && towns.geometry.attributes.position ? towns.geometry.attributes.position.count : 0 };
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
      disposeRegionLayers();
      regionMesh.geometry.dispose(); regionCloudMesh.geometry.dispose(); towns.geometry.dispose();
      if (fadeRT) fadeRT.dispose(); fadeMat.dispose(); fadeQuad.geometry.dispose();
      sea.dispose();
      surfaceMat.dispose(); regionMat.dispose(); townMat.dispose(); cloudMat.dispose(); regionCloudMat.dispose(); if (regionCloudTex) regionCloudTex.dispose(); atmoMat.dispose(); starMat.dispose();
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
