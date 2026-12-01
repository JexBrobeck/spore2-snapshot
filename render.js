/* render.js — build 60: part of the game page, moved out of index.html.
   Drawing the planet: colour ramps, the camera, the flat map and the globe.
   Contract — Owns: the colour ramps, cam and its moves (camFly, camFit, camGo, zoomStep), the globe drawing.
   Reads: game.js state (planet, view, layer). Never advances time. Runs: every frame while drawing.
   The parts share one scope: they are classic scripts loaded in order by the page (see index.html, BOOT), so a name declared here is visible to the parts after it.
   The order is load-bearing: game, render, closeview, places, ui, input, powers, view, loop. */
'use strict';
  // ---- colour ramps -------------------------------------------------------
  const RAMPS = {
    temp: { unit: '°C', min: -50, max: 50, stops: [[-50, [60, 20, 110]], [-30, [50, 70, 170]], [-10, [110, 170, 220]], [0, [225, 238, 240]], [12, [150, 200, 130]], [22, [240, 215, 100]], [32, [225, 120, 50]], [50, [140, 20, 30]]] },
    rain: { unit: 'mm per year', min: 0, max: 3200, sqrt: true, stops: [[0, [222, 196, 150]], [250, [210, 205, 140]], [600, [140, 190, 110]], [1200, [50, 150, 110]], [2000, [30, 110, 160]], [3200, [30, 50, 130]]] },
    cloud: { unit: 'cloud cover', min: 0, max: 1, pct: true, stops: [[0, [20, 40, 70]], [0.5, [120, 140, 165]], [1, [250, 250, 250]]] },
    albedo: { unit: 'sunlight reflected', min: 0, max: 0.8, pct: true, stops: [[0, [15, 18, 25]], [0.3, [95, 100, 120]], [0.8, [255, 250, 235]]] },
    cur: { unit: '°C vs. the average sea at that latitude', min: -8, max: 8, stops: [[-8, [30, 60, 170]], [-3, [90, 150, 225]], [0, [228, 232, 236]], [3, [240, 150, 90]], [8, [185, 35, 35]]] },
    tide: { unit: 'm between low and high tide', min: 0, max: 8, stops: [[0, [40, 70, 110]], [1.5, [70, 170, 190]], [4, [240, 215, 110]], [8, [225, 80, 60]]] },
    elev: { unit: 'm', min: -7000, max: 6000, stops: [[-7000, [10, 25, 70]], [-200, [50, 110, 170]], [0, [70, 130, 180]], [1, [90, 140, 80]], [800, [170, 175, 110]], [2500, [150, 115, 85]], [6000, [245, 245, 245]]] }
  };
  function ramp(r, v) {
    const s = r.stops; if (v <= s[0][0]) return s[0][1]; if (v >= s[s.length - 1][0]) return s[s.length - 1][1];
    let i = 1; while (v > s[i][0]) i++;
    const a = s[i - 1], b = s[i]; let t = (v - a[0]) / (b[0] - a[0]);
    return [a[1][0] + (b[1][0] - a[1][0]) * t, a[1][1] + (b[1][1] - a[1][1]) * t, a[1][2] + (b[1][2] - a[1][2]) * t];
  }
  const LAYERS = [['biome', 'Biomes'], ['temp', 'Temperature'], ['rain', 'Rainfall'], ['cloud', 'Clouds'], ['albedo', 'Albedo'], ['elev', 'Elevation'], ['wind', 'Winds'], ['plates', 'Plates'], ['ground', 'Ground'], ['cur', 'Currents'], ['tide', 'Tides'], ['plants', 'Plants'], ['fungi', 'Fungi'], ['animals', 'Animals'], ['peoples', 'Peoples'], ['realms', 'Realms'], ['disease', 'Sickness']];

  function bodyColor(b) {
    const P = b.planet; if (!P || !P.stats || P.stats.meanT === undefined) return b.flux > 2500 ? [150, 95, 70] : b.flux < 400 ? [140, 150, 165] : [150, 130, 110];
    const s = P.stats, t = Math.max(0, Math.min(1, (s.meanT + 40) / 100)); let c = [120 + 60 * t, 120 - 10 * t, 120 - 40 * t];
    const mix = (to, f) => { c = [c[0] + (to[0] - c[0]) * f, c[1] + (to[1] - c[1]) * f, c[2] + (to[2] - c[2]) * f]; };
    mix([70, 150, 80], Math.min(0.8, s.plantCover * (1 - s.ocean))); mix([40, 95, 170], Math.min(0.9, s.ocean)); mix([235, 240, 245], Math.min(0.9, s.ice)); return c;
  }
  /* VISUAL-003: the drew time and the 3D layer's must agree, so both read the same presentation clock (presentation.js).
     The recorded system time is never written; the offset is a disclosed display acceleration. */
  const sysT = () => (window.Presentation ? window.Presentation.systemDisplayT(system.t) : system.t);
  function sysPos(b) { // where a body sits on the canvas
    const B = system.bodies, d0 = Math.log(B[0].dist), d1 = Math.log(B[B.length - 1].dist), f = d1 > d0 ? (Math.log(b.dist) - d0) / (d1 - d0) : 0;
    const rx = cv.width * (0.11 + 0.36 * f), a = b.angle + 6.283 * sysT() / b.period; return { rx, ry: rx * 0.42, x: cv.width / 2 + rx * Math.cos(a), y: cv.height / 2 + rx * 0.42 * Math.sin(a), r: 9 + 9 * b.size };
  }
  function drawSystem() {
    ctx.fillStyle = '#070b14'; ctx.fillRect(0, 0, cv.width, cv.height);
    const cx = cv.width / 2, cy = cv.height / 2, g = ctx.createRadialGradient(cx, cy, 2, cx, cy, 46);
    g.addColorStop(0, '#fff7d6'); g.addColorStop(0.35, system.lum > 1.15 ? '#fff1c0' : system.lum < 0.85 ? '#ffb070' : '#ffd97a'); g.addColorStop(1, 'rgba(255,200,90,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, 46, 0, 7); ctx.fill();
    ctx.textAlign = 'center'; ctx.textBaseline = 'top'; ctx.font = '600 20px sans-serif';
    system.bodies.forEach((b, i) => {
      const p = sysPos(b); ctx.strokeStyle = 'rgba(160,180,210,.28)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(cx, cy, p.rx, p.ry, 0, 0, 7); ctx.stroke();
    });
    system.bodies.forEach((b, i) => {
      const p = sysPos(b), c = bodyColor(b); ctx.fillStyle = `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
      b.moons.forEach((m, n) => { const a = sysT() * 12 / Math.pow(m.dist, 1.5) + n * 2.1; ctx.fillStyle = '#c9ced6'; ctx.beginPath(); ctx.arc(p.x + (p.r + 9 + 7 * n) * Math.cos(a), p.y + (p.r + 9 + 7 * n) * 0.6 * Math.sin(a), 3.2, 0, 7); ctx.fill(); });
      if (b.claimed) { ctx.strokeStyle = '#f0a93f'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(p.x, p.y, p.r + 4, 0, 7); ctx.stroke(); }
      { const sh = ctx.createRadialGradient(p.x + (cx - p.x) * p.r / Math.max(1, Math.hypot(cx - p.x, cy - p.y)) * 0.5, p.y + (cy - p.y) * p.r / Math.max(1, Math.hypot(cx - p.x, cy - p.y)) * 0.5, p.r * 0.1, p.x, p.y, p.r * 1.05); sh.addColorStop(0, 'rgba(255,255,255,.28)'); sh.addColorStop(0.55, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,.55)'); ctx.fillStyle = sh; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill(); } /* lit from the sun's side */
      if (i === sel) { const e = p.r + 10, L = Math.max(6, p.r * 0.5); ctx.strokeStyle = '#f5d02a'; ctx.lineWidth = 2.5; ctx.beginPath(); for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { ctx.moveTo(p.x + sx * e, p.y + sy * (e - L)); ctx.lineTo(p.x + sx * e, p.y + sy * e); ctx.lineTo(p.x + sx * (e - L), p.y + sy * e); } ctx.stroke(); } /* four yellow corner brackets, as Planetary Life marks the picked planet */
      ctx.fillStyle = i === sel ? '#fff' : 'rgba(220,228,240,.75)'; ctx.fillText(b.name, p.x, p.y + p.r + 12);
    });
  }
  let sysMsg = ''; // stays on the card until another planet is selected
  function sysCard(infoOnly) {
    const b = system.bodies[sel], P = b.planet || null, s = P ? P.stats : null, p = P ? P.p : null, ord = ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th'][sel];
    /* QA-007: looking at a planet must not build it. This line used to read `P = ensurePlanet(b)`, which generated a
     * whole world — about 1,461 ms on a cold planet — while the player was still tapping, and that is what broke the
     * cold double tap. Building is now something only entering does (input.js enterPlanet); an unsurveyed world's card
     * shows what the body itself records and says so. It also keeps a look from advancing a world by its first year. */
    const built = !!P;
    const o2 = p ? p.o2 : 0, co2 = p ? p.co2 / 1e4 : 0, ch4 = p ? p.ch4 / 1e4 : 0, rest = Math.max(0, 100 - o2 - co2 - ch4);
    const pct = v => v >= 10 ? v.toFixed(0) : v >= 0.1 ? v.toFixed(1) : v.toFixed(3);
    const row = (l, v) => `<div class="sc-r"><span>${l}</span><b>${v}</b></div>`, n2 = Math.max(0, rest);
    const owned = b.claimed, plantsCover = s ? Math.round((s.plantCover || 0) * 100) : 0, fungiCover = s ? Math.round((s.fungiCover || 0) * 100) : 0;
    /* laid out as Planetary Life's planet card: name, owned or not, an Unbalanced box, the planet's numbers, then life by kingdom.
     * The rows that need a built world are absent — not zero — until the world exists, so the card never states a fact it has not got. */
    const info = `<div class="sc-name">${b.name} <small>${ord} planet${b.home ? ' · home world' : ''}</small></div>` +
      `<div class="sc-own ${owned ? 'yes' : 'no'}">${owned ? 'Owned' : 'Not owned'}</div>` + (built && !s.balanced ? `<div class="sc-unbal">Unbalanced</div>` : '') +
      row('Size', b.size < 0.8 ? 'Small' : b.size < 1.3 ? 'Medium' : 'Big') +
      (built ? row('Axial tilt', p.tilt.toFixed(1) + '°') + row('Temperature', n1(s.meanT) + ' °C') + row('Coverage of water', Math.round(s.ocean * 100) + '%') : '') +
      (built ? row('Nitrogen', pct(n2) + '%') + row('Oxygen', pct(o2) + '%') + row('Carbon dioxide', pct(co2) + '%') + row('Methane', pct(ch4) + '%') : '') +
      row('Sunlight', Math.round(b.flux / 13.61) + '% of Earth') + row('Moons', b.moons.length) +
      (built ? `<div class="sc-k cre">Creatures</div>` + row('Population', s.animalPop.toLocaleString()) + row('Current total species', s.nAnimals) : '') +
      (built ? `<div class="sc-k pla">Plants</div>` + row('Cover', plantsCover + '% of land') + row('Current total species', s.nSpecies) : '') +
      (built ? `<div class="sc-k fun">Fungi</div>` + row('Cover', fungiCover + '% of land') + row('Current total species', s.nFungi) : '') +
      (built && s.nCultures ? `<div class="sc-k">Peoples</div>` + row('With skills', s.nCultures) + row('Settlements', s.nSettlements) : '') +
      (built ? '' : `<div class="sc-msg">Its land and its life are made when you enter. Looking at it does not build it.</div>`) +
      /* VISUAL-003 V-07: the display's own speed, said plainly and kept apart from the simulation's clock. */
      (() => { const d = window.Presentation ? window.Presentation.disclosure() : null;
        return d ? `<div class="sc-disc">Orbits are shown at one year a minute; a ${d.turnSecondsAt24h}-second turn is a 24-hour day.<small>Presentation speed only — the world's clock and its steps are separate.</small></div>` : ''; })() +
      (sysMsg ? `<div class="sc-msg">${sysMsg}</div>` : '');
    if (infoOnly) return info;
    return `<div class="sys"><div id="sysinfo">${info}</div><div class="sc-bar"><button data-sys="prev" aria-label="Previous planet">←</button>` +
      (owned ? `<button data-sys="go" class="sc-main">${b.name}: go to surface</button>` : `<button data-sys="claim" class="sc-main claim">Claim this planet<small>${creativeMode ? 'free in Unlimited' : CLAIM_COST.toLocaleString() + ' energy'}</small></button>`) +
      `<button data-sys="next" aria-label="Next planet">→</button></div>` + (owned ? '' : `<button data-sys="go" class="sc-look">Look at its surface</button>`) + `</div>`;
  }
  // ---- the camera: one way to move through the world. The wheel (or a pinch) zooms, a drag pans, a double tap flies in. Past the ends of the map the view dives:
  //      out to the globe and the solar system, in to the town, the ground or the water ----
  const ZMAX = 12, GZMAX = 2.25, GZMIN = 0.62;
  const cam = { cx: 72, cy: 36, z: 1, tcx: 72, tcy: 36, tz: 1, gz: 1, tgz: 1 };
  const MS = () => Math.max(cv.width / planet.W, cv.height / planet.H); /* the flat map keeps its shape: one scale both ways, filling the screen (a tall phone shows a slice of the world and scrolls round it) */
  let camRaf = 0, camLock = 0, trans = null;
  const clampv = (v, a, b) => Math.max(a, Math.min(b, v));
  const wrapX = x => { const W = planet.W; return ((x % W) + W) % W; };
  function camFit() { for (const [a, d] of [['z', 1], ['tz', 1], ['cx', planet.W / 2], ['tcx', planet.W / 2], ['cy', planet.H / 2], ['tcy', planet.H / 2]]) if (!Number.isFinite(cam[a])) cam[a] = d; /* a camera that lost its numbers comes back to the whole world, never a black screen */
    const H = planet.H, vh = cv.height / MS(), hv = vh / (2 * cam.tz), hz = vh / (2 * cam.z); cam.tcy = clampv(cam.tcy, hv, H - hv); cam.cy = clampv(cam.cy, hz, H - hz); cam.tcx = wrapX(cam.tcx); cam.cx = wrapX(cam.cx); }
  const farX = d => view !== 'globe' && d > cv.width * cam.z / 2; /* a line that crosses the seam of the map is not drawn across it */
  const camMoving = () => Math.abs(cam.tz - cam.z) > 0.002 || Math.abs(cam.tgz - cam.gz) > 0.002 || Math.abs(cam.tcy - cam.cy) > 0.01 || Math.abs((((cam.tcx - cam.cx) % planet.W) + planet.W * 1.5) % planet.W - planet.W / 2) > 0.01;
  function camStep() { /* ease the camera towards where it was told to go */
    const W = planet.W, k = 0.24, dx = (((cam.tcx - cam.cx) % W) + W * 1.5) % W - W / 2;
    cam.z += (cam.tz - cam.z) * k; cam.cx = wrapX(cam.cx + dx * k); cam.cy += (cam.tcy - cam.cy) * k; cam.gz += (cam.tgz - cam.gz) * k;
    if (Math.abs(cam.tz - cam.z) < 0.002) cam.z = cam.tz; if (Math.abs(cam.tgz - cam.gz) < 0.002) cam.gz = cam.tgz; if (Math.abs(dx) < 0.01) cam.cx = cam.tcx; if (Math.abs(cam.tcy - cam.cy) < 0.01) cam.cy = cam.tcy; camFit(); touchMode(); }
  function camGo() { if (camRaf) return; const f = () => { camRaf = 0; camStep(); if (view === 'globe') gdirty = true; draw(); if (camMoving() || trans) camRaf = requestAnimationFrame(f); }; camRaf = requestAnimationFrame(f); }
  /** Zoom the map by a factor about a point on the canvas (px, py in canvas pixels). */
  function camZoomAt(px, py, f, instant) {
    const W = planet.W, H = planet.H, sx = MS(), sy = sx, z0 = cam.tz, z1 = clampv(z0 * f, 1, ZMAX);
    const wi = cam.tcx + (px - cv.width / 2) / (sx * z0), wj = cam.tcy + (py - cv.height / 2) / (sy * z0);
    cam.tz = z1; cam.tcx = wi - (px - cv.width / 2) / (sx * z1); cam.tcy = wj - (py - cv.height / 2) / (sy * z1);
    if (instant) { cam.z = cam.tz; cam.cx = cam.tcx; cam.cy = cam.tcy; } camFit(); if (instant) draw(); else camGo(); }
  /** Fly the camera to a tile: centre it there at a zoom. */
  function camFly(k, z, instant) { const W = planet.W; if (!Number.isFinite(z)) z = Number.isFinite(cam.tz) ? Math.max(cam.tz, 1) : 1; /* a missing zoom keeps the current one (it was NaN: the minimap tapped from the globe gave a black map) */ cam.tcx = (k % W) + 0.5; cam.tcy = ((k / W) | 0) + 0.5; cam.tz = clampv(z, 1, ZMAX); if (instant) { cam.z = cam.tz; cam.cx = cam.tcx; cam.cy = cam.tcy; } camFit(); if (instant) draw(); else camGo(); }
  /** The old picture fades and swells (diving in) or shrinks (climbing out) over the new view: the move between scales is one motion. */
  function startDive(dir, fx, fy) { const sn = document.createElement('canvas'); sn.width = cv.width; sn.height = cv.height; sn.getContext('2d').drawImage(cv, 0, 0); trans = { snap: sn, t0: performance.now(), dir, ms: 520, fx: fx === undefined ? cv.width / 2 : fx, fy: fy === undefined ? cv.height / 2 : fy }; camLock = performance.now() + 650; camGo(); }
  function drawTrans() { if (!trans) return; const e = (performance.now() - trans.t0) / trans.ms; if (e >= 1) { trans = null; return; } const k = 1 - Math.pow(1 - e, 2), sc = trans.dir > 0 ? 1 + 1.6 * k : 1 - 0.5 * k;
    ctx.save(); ctx.globalAlpha = Math.max(0, 1 - k * 1.15); ctx.translate(trans.fx, trans.fy); ctx.scale(sc, sc); ctx.translate(-trans.fx, -trans.fy); ctx.drawImage(trans.snap, 0, 0); ctx.restore(); }
  const scaleName = () => view === 'system' ? 'Solar system' : view === 'globe' ? 'Planet' : view === 'surface' ? (cam.tz < 1.5 ? 'World' : cam.tz < 4 ? 'Region' : cam.tz < 8 ? 'Land' : 'Ground') : view === 'town' ? 'Town' : view === 'close' ? 'Ground' : view === 'ground' ? 'Standing here' : view === 'cells' ? 'Water' : view === 'battle' ? 'Battle' : '';
  // ----- globe: the same map wrapped on a sphere you can turn -----
  let glon = 0, glat = 0.35, gdirty = true;
  const G = 300, gcv = document.createElement('canvas'); gcv.width = gcv.height = G;
  const gctx = gcv.getContext('2d'), gimg = gctx.createImageData(G, G), glut = new Int32Array(G * G), gsh = new Float32Array(G * G);
  const gR = () => Math.min(cv.width, cv.height) * 0.47 * cam.gz;
  function globeLUT() { // which map cell each pixel of the globe shows, for the current rotation
    const W = planet.W, H = planet.H, s0 = Math.sin(glat), c0 = Math.cos(glat);
    for (let py = 0; py < G; py++) for (let px = 0; px < G; px++) {
      const x = (px + 0.5) / G * 2 - 1, y = 1 - (py + 0.5) / G * 2, r2 = x * x + y * y, p = py * G + px;
      if (r2 > 1) { glut[p] = -1; continue; }
      const z = Math.sqrt(1 - r2), lat = Math.asin(y * c0 + z * s0), lon = glon + Math.atan2(x, z * c0 - y * s0);
      const i = Math.floor((((lon + Math.PI) / (2 * Math.PI)) % 1 + 1) % 1 * W) % W, j = Math.min(H - 1, Math.max(0, Math.floor((Math.PI / 2 - lat) / Math.PI * H)));
      glut[p] = j * W + i; gsh[p] = 0.45 + 0.55 * Math.pow(z, 0.55);
    }
    gdirty = false;
  }
  function drawGlobe() {
    if (gdirty) globeLUT();
    const src = img.data, dst = gimg.data;
    for (let p = 0, o = 0; p < G * G; p++, o += 4) { const k = glut[p]; if (k < 0) { dst[o + 3] = 0; continue; } const s = gsh[p], q = k * 4; dst[o] = src[q] * s; dst[o + 1] = src[q + 1] * s; dst[o + 2] = src[q + 2] * s; dst[o + 3] = 255; }
    gctx.putImageData(gimg, 0, 0);
    const cx = cv.width / 2, cy = cv.height / 2, R = gR();
    ctx.fillStyle = '#070b14'; ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'medium'; ctx.drawImage(gcv, cx - R, cy - R, 2 * R, 2 * R);
    ctx.strokeStyle = 'rgba(140,190,255,.35)'; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(cx, cy, R + 2, 0, 7); ctx.stroke();
  }
  /** Where a map cell (fractional column i, row j) lands on the canvas in the current view. */
  function pos(i, j) {
    const W = planet.W, H = planet.H;
    if (view !== 'globe') { let dx = i + 0.5 - cam.cx; dx -= W * Math.round(dx / W); return { x: cv.width / 2 + dx * MS() * cam.z, y: cv.height / 2 + (j + 0.5 - cam.cy) * MS() * cam.z, vis: true }; }
    const lat = (90 - (j + 0.5) * 180 / H) * Math.PI / 180, dl = ((i + 0.5) / W * 2 - 1) * Math.PI - glon, s0 = Math.sin(glat), c0 = Math.cos(glat), cl = Math.cos(lat), sl = Math.sin(lat), R = gR();
    const x = cl * Math.sin(dl), y = c0 * sl - s0 * cl * Math.cos(dl), z = s0 * sl + c0 * cl * Math.cos(dl);
    return { x: cv.width / 2 + R * x, y: cv.height / 2 - R * y, vis: z > 0.1 };
  }
  /** The map cell under a pointer event, or -1. */
  function cellAt(ev) {
    const r = cv.getBoundingClientRect(), W = planet.W, H = planet.H, fx = (ev.clientX - r.left) / r.width, fy = (ev.clientY - r.top) / r.height;
    if (view !== 'globe') { const i = cam.cx + (fx * cv.width - cv.width / 2) / (MS() * cam.z), j = cam.cy + (fy * cv.height - cv.height / 2) / (MS() * cam.z); return Math.max(0, Math.min(H - 1, Math.floor(j))) * W + (((Math.floor(i) % W) + W) % W); }
    const R = gR(), x = (fx * cv.width - cv.width / 2) / R, y = (cv.height / 2 - fy * cv.height) / R, r2 = x * x + y * y; if (r2 > 1) return -1;
    const z = Math.sqrt(1 - r2), s0 = Math.sin(glat), c0 = Math.cos(glat), lat = Math.asin(y * c0 + z * s0), lon = glon + Math.atan2(x, z * c0 - y * s0);
    return Math.min(H - 1, Math.max(0, Math.floor((Math.PI / 2 - lat) / Math.PI * H))) * W + Math.floor((((lon + Math.PI) / (2 * Math.PI)) % 1 + 1) % 1 * W) % W;
  }
  /** An arrow centred on a cell, pointing de cells east and dn cells north. */
  function arrow(i, j, de, dn, len, styles, head) {
    const p0 = pos(i, j); if (!p0.vis) return; const p1 = pos(i + de * 0.4, j - dn * 0.4), m = Math.hypot(p1.x - p0.x, p1.y - p0.y) || 1, ux = (p1.x - p0.x) / m, uy = (p1.y - p0.y) / m;
    const x0 = p0.x - ux * len / 2, y0 = p0.y - uy * len / 2, x1 = x0 + ux * len, y1 = y0 + uy * len, h = head || 6;
    for (const [col, lw] of styles) { ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.moveTo(x1 - ux * h - uy * h * 0.66, y1 - uy * h + ux * h * 0.66); ctx.lineTo(x1, y1); ctx.lineTo(x1 - ux * h + uy * h * 0.66, y1 - uy * h - ux * h * 0.66); ctx.stroke(); }
  }
