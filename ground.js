/* Spore 2: standing on the ground (build 49).
 * The last stop of the zoom, as in Planetary Life: past the close-up the camera tilts from looking down to looking across.
 * Everything is drawn from the tile you stand on and the land ahead of it:
 *   the sky from the air (thin air darkens it, dust browns it), the time of day, the season and the clouds;
 *   the hills in three bands from the real heights of the next forty tiles to the east, hazier with distance;
 *   the ground from the biome (snow when it is frozen, sand in deserts, sea with waves on an ocean tile);
 *   the plants and fungi that live there (art.js draws them side on), and the animals, side on from their own body plans
 *   (size, legs, fins or wings, what the limbs end in, tail, arms or trunk, eyes, skin); a settlement's huts if there is one. */
(function (root) {
  'use strict';
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t)), css = c => `rgb(${c[0]},${c[1]},${c[2]})`;
  const BIOME_GROUND = { 0: [24, 70, 120], 1: [40, 100, 150], 2: [226, 236, 242], 3: [240, 244, 247], 4: [138, 140, 112], 5: [70, 96, 62], 6: [176, 164, 138], 7: [170, 168, 96], 8: [84, 130, 64], 9: [52, 104, 70], 10: [222, 196, 140], 11: [184, 168, 84], 12: [70, 138, 56], 13: [40, 104, 48], 14: [120, 84, 70], 15: [156, 140, 120] };
  const rnd = s => () => ((s = (s * 16807) % 2147483647) / 2147483647);

  /** A creature seen side on, facing right, feet at the origin. L: body plan; col: [r,g,b]; r: body height scale; t: seconds. */
  /* build 58: how one lineage's body differs from another's with the same parts. Fixed per lineage (seeded by its id), so a creature looks the same
     every time; without an id (a new design in the editor) every factor is 1 and the look is the plain one. */
  const VCACHE = new Map();
  function vary(id) {
    if (id === undefined || id === null) return { len: 1, h: 1, leg: 1, head: 1, neck: 0, tilt: 0, tailUp: 0, gait: 1, pat: 0 };
    let v = VCACHE.get(id); if (v) return v;
    const r = rnd(9973 * (id | 0) + 17);
    v = { len: 0.85 + 0.6 * r(), h: 0.82 + 0.4 * r(), leg: 0.7 + 0.8 * r(), head: 0.8 + 0.5 * r(), neck: r() * 0.7, tilt: (r() - 0.5) * 0.22, tailUp: (r() - 0.5) * 1.6, gait: 0.7 + 0.7 * r(), pat: Math.floor(r() * 4) /* plain, stripes, spots, two-tone */ };
    VCACHE.set(id, v); return v;
  }
  function sideCreature(g, L, col, r, t, o) {
    o = o || {}; L = L || {};
    const V = vary(o.vary);
    const limbs = L.limbs || 0, ends = L.ends || 0, tail = L.tail || 0, reach = L.reach || 0, eyes = L.eyes || 0, skin = L.skin || 0, sea = !!o.sea, ph = t * 7 * V.gait + (o.seed || 0);
    const bw = r * 1.25 * V.len, bh = r * (sea ? 0.55 : 0.62) * V.h, legH = limbs === 2 ? r * 0.75 * V.leg : 0, by = sea ? 0 : -legH - bh * 0.55;
    const body = css(col), dark = css(col.map(v => Math.round(v * 0.62))), light = css(col.map(v => Math.round(v + (255 - v) * 0.35)));
    g.save();
    const studio = o.studio && root.Art && root.Art.profile && (limbs === 1 || limbs === 2);
    if (limbs === 2) { // legs: four, stepping; what they end in
      g.strokeStyle = dark; g.lineWidth = Math.max(2, r * 0.16); g.lineCap = 'round';
      for (let n = 0; n < 4; n++) { const x = (n < 2 ? -0.55 : 0.5) * bw + (n % 2) * r * 0.12, sw = Math.sin(ph + n * Math.PI * 0.5) * r * 0.22 * (o.moving === 0 ? 0 : 1);
        if (studio) {
          const near = n%2, stride = Math.sin(ph+(n===0 || n===3 ? 0 : Math.PI));
          const lift = o.moving === 0 ? 0 : Math.max(0,Math.cos(ph+(n===0 || n===3 ? 0 : Math.PI)))*r*.17;
          const foot = x+(near ? .13 : -.13)*r+(o.moving===0?0:stride*r*.24);
          const knee = x+(n<2 ? .17 : -.17)*r;
          g.strokeStyle=near?body:dark;
          g.lineWidth=r*.24;g.beginPath();g.moveTo(x,by);g.lineTo(knee,-legH*.49-lift*.5);g.stroke();
          g.lineWidth=Math.max(1.5,r*.14);g.beginPath();g.moveTo(knee,-legH*.49-lift*.5);g.lineTo(foot,-lift-.07*r);g.stroke();
          if (ends===1) {g.strokeStyle=dark;g.lineWidth=.15*r;g.beginPath();g.moveTo(foot-.06*r,-lift-.07*r);g.lineTo(foot+.18*r,-lift-.07*r);g.stroke();}
          if (ends===2) {g.fillStyle='#2a2018';g.fillRect(foot-.11*r,-lift-.16*r,.22*r,.16*r);}
          if (ends===3) for (const d of [-1,0,1]) {g.lineWidth=.055*r;g.beginPath();g.moveTo(foot,-lift-.1*r);g.lineTo(foot+.1*r+d*.11*r,-lift);g.stroke();}
          continue;
        }
        g.beginPath(); g.moveTo(x, by + bh * 0.3); g.lineTo(x + sw, 0); g.stroke();
        if (ends === 2) { g.fillStyle = '#2a2018'; g.fillRect(x + sw - r * 0.09, -r * 0.08, r * 0.18, r * 0.08); } // hooves
        else if (ends === 3) { g.lineWidth = Math.max(1, r * 0.06); for (const d of [-1, 0, 1]) { g.beginPath(); g.moveTo(x + sw, 0); g.lineTo(x + sw + d * r * 0.08 + r * 0.06, -r * 0.03); g.stroke(); } g.lineWidth = Math.max(2, r * 0.16); } // hands
        else if (ends === 1) { g.beginPath(); g.moveTo(x + sw, 0); g.lineTo(x + sw + r * 0.14, 0); g.stroke(); } } // feet
    }
    if (tail) { g.strokeStyle = body; g.lineWidth = Math.max(2, r * (tail > 1 ? 0.2 : 0.12)); g.lineCap = 'round'; const w = Math.sin(ph * 0.6) * r * 0.25 * (studio && o.moving === 0 ? 0 : 1);
      g.beginPath(); g.moveTo(-bw * (studio ? .54 : .9), by); g.quadraticCurveTo(-bw * 1.4, by - r * 0.1 + w, -bw * (1.7 + 0.3 * tail), by + (sea ? w : -r * 0.35 * (1 + V.tailUp) + w)); g.stroke();
      if (sea) { g.fillStyle = body; g.beginPath(); g.moveTo(-bw * (1.7 + 0.3 * tail), by + w); g.lineTo(-bw * (2 + 0.3 * tail), by - r * 0.3 + w); g.lineTo(-bw * (2 + 0.3 * tail), by + r * 0.3 + w); g.fill(); } }
    if (studio && limbs===1 && !tail) {
      const bend=Math.sin(ph-.9)*r*.13*(o.moving===0?0:1);
      g.fillStyle='#e97a39';g.beginPath();g.moveTo(-bw*.56,by);
      g.lineTo(-bw*1.42,by-bh*1.25+bend);g.lineTo(-bw*1.21,by+bend);
      g.lineTo(-bw*1.42,by+bh*1.25+bend);g.closePath();g.fill();
    }
    // the body, with its skin (and its lineage's posture and coat)
    g.translate(0, by); g.rotate(V.tilt); g.translate(0, -by);
    g.fillStyle = body;
    if (studio) root.Art.profile(g,limbs,bw,bh,by,true);
    else { g.beginPath(); g.ellipse(0, by, bw, bh, 0, 0, 7); }
    g.fill();
    g.save(); if (studio) g.clip();
    if (V.pat === 1) { g.save(); g.beginPath(); g.ellipse(0, by, bw, bh, 0, 0, 7); g.clip(); g.fillStyle = dark; for (let i = -3; i <= 3; i++) g.fillRect(i * bw * 0.28 - bw * 0.05, by - bh, bw * 0.1, bh * 1.2); g.restore(); } /* stripes */
    else if (V.pat === 2) { g.fillStyle = dark; const sr = rnd(31 * (o.vary | 0) + 5); for (let i = 0; i < 7; i++) { g.beginPath(); g.arc((sr() - 0.5) * bw * 1.4, by - bh * 0.5 + sr() * bh * 0.6, r * 0.08, 0, 7); g.fill(); } } /* spots */
    else if (V.pat === 3) { g.save(); g.beginPath(); g.ellipse(0, by, bw, bh, 0, 0, 7); g.clip(); g.fillStyle = dark; g.fillRect(-bw, by - bh, bw * 2, bh * 0.7); g.restore(); } /* dark back, light belly */
    g.fillStyle = light; g.beginPath(); g.ellipse(bw * 0.1, by + bh * 0.35, bw * 0.75, bh * 0.4, 0, 0, 7); g.fill();
    g.restore();
    if (skin === 2) { g.strokeStyle = dark; g.lineWidth = 1; for (let i = -4; i <= 4; i++) { g.beginPath(); g.moveTo(i * bw * 0.2, by - bh * 0.95); g.lineTo(i * bw * 0.2 - r * 0.06, by - bh * 1.15); g.stroke(); } } // fur
    else if (skin === 1) { g.strokeStyle = dark; g.lineWidth = 1; for (let i = -3; i <= 3; i++) { g.beginPath(); g.arc(i * bw * 0.24, by - bh * 0.3, r * 0.1, Math.PI, 2 * Math.PI); g.stroke(); } } // scales
    if (limbs === 1) { g.fillStyle = studio ? '#ed8d3d' : dark; const f = Math.sin(ph) * 0.4 * (studio && o.moving === 0 ? 0 : 1); g.beginPath(); g.moveTo(0, by + bh * 0.4); g.lineTo(-r * 0.5, by + bh * (1.3 + f)); g.lineTo(r * 0.2, by + bh * 0.6); g.fill(); g.beginPath(); g.moveTo(-bw * 0.2, by - bh * (studio ? .61 : .9)); g.lineTo(-bw * 0.5, by - bh * 1.6); g.lineTo(bw * 0.1, by - bh * (studio ? .68 : .95)); g.fill(); } // fins
    if (limbs === 3) { g.fillStyle = dark; const f = Math.sin(ph * 1.6); g.beginPath(); g.moveTo(-bw * 0.3, by - bh * 0.5); g.lineTo(-bw * 0.9, by - bh * (2.4 * f)); g.lineTo(bw * 0.3, by - bh * 0.6); g.fill(); } // wings, beating
    // head, with its mouth or arms
    const hx = bw * (studio ? .82 : 1.05), hy = by - bh * (studio ? (limbs===2 ? .63 : 0) : .45 + V.neck), hr = r * (studio ? .34 : .42) * V.head;
    if (V.neck > 0.2 && !sea) { g.strokeStyle = body; g.lineWidth = hr * 0.9; g.lineCap = 'round'; g.beginPath(); g.moveTo(bw * 0.75, by - bh * 0.3); g.lineTo(hx, hy); g.stroke(); } /* a neck, for heads carried high */ g.fillStyle = body; g.beginPath(); g.arc(hx, hy, hr, 0, 7); g.fill();
    if (reach === 1) { g.fillStyle = '#d9a63a'; g.beginPath(); g.moveTo(hx + hr * 0.8, hy - hr * 0.2); g.lineTo(hx + hr * 1.9, hy + hr * 0.15); g.lineTo(hx + hr * 0.8, hy + hr * 0.4); g.fill(); } // beak
    else if (reach === 2) { g.strokeStyle = body; g.lineWidth = hr * 0.45; g.lineCap = 'round'; g.beginPath(); g.moveTo(hx + hr * 0.8, hy); g.quadraticCurveTo(hx + hr * 1.8, hy + hr * 0.6, hx + hr * 1.5, hy + hr * 1.8 + Math.sin(ph * 0.5) * hr * 0.3); g.stroke(); } // trunk
    else if (reach === 3) { g.strokeStyle = dark; g.lineWidth = Math.max(2, r * 0.12); g.lineCap = 'round'; g.beginPath(); g.moveTo(bw * 0.7, by); g.lineTo(bw * 1.25, by + bh * 0.9 + Math.sin(ph) * r * 0.1); g.stroke(); } // grasping arms
    if (o.carn) { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(hx + hr * 0.6, hy + hr * 0.3); g.lineTo(hx + hr * 0.75, hy + hr * 0.7); g.lineTo(hx + hr * 0.9, hy + hr * 0.3); g.fill(); }
    if (eyes) { g.fillStyle = '#fff'; g.beginPath(); g.arc(hx + hr * 0.35, hy - hr * 0.25, hr * (0.22 + 0.08 * eyes), 0, 7); g.fill(); g.fillStyle = '#111'; g.beginPath(); g.arc(hx + hr * 0.42, hy - hr * 0.25, hr * (0.11 + 0.04 * eyes), 0, 7); g.fill(); }
    g.restore();
  }

  const caches = {};
  function cache(name, W, H, key, paint) { /* a back canvas per layer, repainted only when its key changes */
    let c = caches[name];
    if (!c) { c = caches[name] = { cv: typeof document !== 'undefined' ? document.createElement('canvas') : null, key: null }; }
    if (!c.cv) return { width: 0 };
    if (c.key !== key || c.cv.width !== W || c.cv.height !== H) { c.cv.width = W; c.cv.height = H; const gc = c.cv.getContext('2d'); gc.clearRect(0, 0, W, H); paint(gc); c.key = key; caches.repaints = (caches.repaints || 0) + 1; }
    return c.cv;
  }
  /* build 57: each plant and fungus on screen is drawn once into its own small picture, then placed (and swayed by a skew) each frame; drawing
     branching plants afresh every frame cost about 70 ms a frame on a slow phone. The pictures are kept until you move to another tile. */
  const sprites = new Map(); let spriteTile = -1, newThisFrame = 0;
  function sprite(kind, sp, size, seed, k, paint) {
    if (typeof document === 'undefined') return null;
    if (k !== spriteTile) { sprites.clear(); spriteTile = k; }
    const key = kind + ':' + sp.id + ':' + seed + ':' + Math.round(size);
    let s = sprites.get(key);
    if (!s && newThisFrame >= 2) return null; /* at most two new pictures a frame: arriving at a tile, plants appear over a few frames rather than freezing one */
    if (!s) { newThisFrame++; const w = Math.ceil(size * 3 + 8), h = Math.ceil(size * 3.2 + 8), cv = document.createElement('canvas'); cv.width = w; cv.height = h; const gc = cv.getContext('2d'); gc.translate(w / 2, h - 4); paint(gc); s = { cv, ox: w / 2, oy: h - 4 }; sprites.set(key, s); }
    return s;
  }
  function draw(g, W, H, P, k, t) {
    newThisFrame = 0;
    if (!P || !(k >= 0)) { g.fillStyle = '#070b14'; g.fillRect(0, 0, W, H); return; }
    const Wt = P.W, i0 = k % Wt, j0 = (k / Wt) | 0, e0 = P.elev[k], sea = e0 <= 0, bio = P.biome[k], T = P.Tmean[k], p = P.p;
    const lat = P.lat ? P.lat[j0] : 0, horizon = H * 0.56;
    // time of day: one day each 50 seconds of watching; the sun climbs higher in summer and near the equator
    const day = ((t / 50) % 1 + 1) % 1, sunUp = Math.sin((day - 0.25) * 2 * Math.PI), decl = (P.decl || 0) * 57.3, noonAlt = clamp(90 - Math.abs(lat - decl), 0, 90) / 90;
    const light = clamp(sunUp * 1.4 + 0.25, 0, 1), dusk = clamp(1 - Math.abs(sunUp) * 4, 0, 1) * (sunUp > -0.3 ? 1 : 0);
    const thin = clamp(Math.log10((p.pressure || 1) * 10) / 1.3, 0.1, 1), dust = clamp(P.dust || 0, 0, 1);
    let top = mix([4, 6, 16], mix([40, 90, 190], [20, 30, 60], 1 - thin), light), low = mix([10, 14, 30], mix([150, 200, 240], [60, 80, 120], 1 - thin), light);
    if (dust > 0.05) { top = mix(top, [120, 90, 60], dust * 0.6); low = mix(low, [190, 150, 100], dust * 0.7); }
    if (dusk > 0) low = mix(low, [240, 140, 80], dusk * 0.7);
    /* build 57: the sky and stars, and the hills and ground, are drawn once into back canvases and redrawn only when the tile, the time-of-day band,
       the dust or the screen size changes; the sun, clouds, waves, rain and living things are drawn every frame */
    const band = Math.round(light * 12) + '/' + Math.round(dusk * 6) + '/' + Math.round(dust * 10) + '/' + Math.round(thin * 10);
    const keyA = [k, W, H, band].join(':');
    const cA = cache('A', W, H, keyA, gc => {
    const sky = gc.createLinearGradient(0, 0, 0, horizon); sky.addColorStop(0, css(top)); sky.addColorStop(1, css(low)); gc.fillStyle = sky; gc.fillRect(0, 0, W, horizon + 2);
    // stars at night, the sun by day
    if (light < 0.35) { const r = rnd(7 + k); gc.fillStyle = `rgba(255,255,255,${(0.35 - light) * 2.4})`; for (let n = 0; n < 90; n++) { gc.fillRect(r() * W, r() * horizon * 0.95, 1.5, 1.5); } }
    });
    g.drawImage(cA, 0, 0);
    if (sunUp > -0.15) { const sx = W * (0.05 + 0.9 * clamp((day - 0.25) * 2, 0, 1)), sy = horizon - (horizon * 0.85) * clamp(sunUp, 0, 1) * (0.35 + 0.65 * noonAlt); const sg = g.createRadialGradient(sx, sy, 2, sx, sy, 60); sg.addColorStop(0, 'rgba(255,250,220,1)'); sg.addColorStop(0.2, 'rgba(255,230,150,.9)'); sg.addColorStop(1, 'rgba(255,200,100,0)'); g.fillStyle = sg; g.beginPath(); g.arc(sx, sy, 60, 0, 7); g.fill(); }
    // clouds drift by, as many as the sky over this tile holds
    const cl = clamp(P.cloud ? P.cloud[k] : 0.5, 0, 1), cr = rnd(31 + k); g.fillStyle = `rgba(${light > 0.3 ? '255,255,255' : '90,96,110'},${0.5 + 0.35 * cl})`;
    for (let n = 0; n < Math.round(cl * 7); n++) { const y = horizon * (0.12 + 0.5 * cr()), w = 60 + 120 * cr(), x = ((cr() * W + t * (8 + 12 * cr())) % (W + 2 * w)) - w; g.beginPath(); g.ellipse(x, y, w * 0.5, w * 0.16, 0, 0, 7); g.ellipse(x + w * 0.2, y - w * 0.08, w * 0.3, w * 0.14, 0, 0, 7); g.ellipse(x - w * 0.22, y - w * 0.04, w * 0.25, w * 0.12, 0, 0, 7); g.fill(); }
    const frozen = T < -2 || bio === 2 || bio === 3, base = sea ? (frozen ? [214, 228, 236] : [26, 78, 130]) : frozen ? [236, 240, 244] : BIOME_GROUND[bio] || [120, 110, 90];
    const cB = cache('B', W, H, keyA + ':' + (P.year >> 3), gc => {
    // three bands of hills from the real land ahead (east), hazier with distance
    const bands = [[24, 40, 0.75, 0.18], [10, 24, 0.45, 0.3], [3, 10, 0.2, 0.42]];
    for (const [d0, d1, haze, amp] of bands) {
      gc.beginPath(); gc.moveTo(0, horizon); const N = 48;
      for (let n = 0; n <= N; n++) { const f = n / N, dj = Math.round((f - 0.5) * (d1 - d0) * 0.8), d = d0 + (d1 - d0) * ((n * 7) % N) / N, kk = clamp(j0 + dj, 0, P.H - 1) * Wt + ((i0 + Math.round(d)) % Wt + Wt) % Wt, e = Math.max(0, P.elev[kk]);
        gc.lineTo(f * W, horizon - Math.min(horizon * 0.7, (e / Math.max(800, p.relief || 6000)) * H * amp * 3 + (P.elev[kk] > 0 ? 6 : 0) + Math.sin(f * 17 + d0) * 4)); }
      gc.lineTo(W, horizon + 2); gc.lineTo(0, horizon + 2); gc.closePath();
      const far = BIOME_GROUND[P.biome[clamp(j0, 0, P.H - 1) * Wt + ((i0 + d0) % Wt)]] || [120, 120, 110]; gc.fillStyle = css(mix(far, low, haze)); gc.fill();
    }
    // the ground (or the sea) you stand on
    const gnd = gc.createLinearGradient(0, horizon, 0, H); gnd.addColorStop(0, css(mix(base, low, 0.35))); gnd.addColorStop(1, css(mix(base, [0, 0, 0], 0.25 * (1 - light) + 0.08))); gc.fillStyle = gnd; gc.fillRect(0, horizon, W, H - horizon);
    if (!(sea && !frozen)) { const r = rnd(97 + k); gc.fillStyle = css(mix(base, [0, 0, 0], 0.2)); for (let n = 0; n < 120; n++) { const y = horizon + (H - horizon) * Math.pow(r(), 0.7), s = 1 + (y - horizon) / (H - horizon) * 3; gc.fillRect(r() * W, y, s * 2, s * 0.8); } }
    });
    g.drawImage(cB, 0, 0);
    if (sea && !frozen) { g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 1.5; for (let n = 0; n < 14; n++) { const y = horizon + (H - horizon) * Math.pow(n / 14, 1.6) + 4, a = (t * 0.8 + n) % 6.28; g.beginPath(); for (let x = 0; x <= W; x += 18) g.lineTo(x, y + Math.sin(x * 0.03 + a) * (1 + n * 0.4)); g.stroke(); } }
    // rain or snow falling
    const wet = P.rain ? P.rain[k] : 500; if (cl > 0.55 && wet > 400) { const r = rnd(5 + k), snow = T < 0; g.strokeStyle = g.fillStyle = snow ? 'rgba(255,255,255,.8)' : 'rgba(200,220,255,.45)'; g.lineWidth = 1; for (let n = 0; n < 70; n++) { const x = (r() * W + t * (snow ? 20 : 60)) % W, y = (r() * H + t * (snow ? 40 : 400) * (0.5 + r())) % H; if (snow) g.fillRect(x, y, 2.4, 2.4); else { g.beginPath(); g.moveTo(x, y); g.lineTo(x - 3, y + 12); g.stroke(); } } }
    // who lives here: plants and fungi, then animals; nearer ones bigger and lower on the screen
    const Art = root.Art, here = [];
    if (!sea) { for (const sp of P.species || []) if (sp.cover[k] > 0.04) here.push(['plant', sp, sp.cover[k]]); for (const sp of P.fungi || []) if (sp.cover[k] > 0.04) here.push(['fungus', sp, sp.cover[k]]); }
    here.sort((a, b) => b[2] - a[2]);
    const r0 = rnd(13 + k), items = [], U = Math.min(W * 1.15, H * 0.62); /* one size unit that suits a tall phone and a wide screen alike */
    for (const [kind, sp, c] of here.slice(0, 5)) { const n = Math.min(kind === 'plant' ? 7 : 4, 1 + Math.round(c * 8)); for (let q = 0; q < n; q++) items.push({ kind, sp, x: r0() * W, d: 0.15 + 0.85 * r0() }); }
    const ar = rnd(41 + k); for (const a of P.animals || []) if (a.cover[k] > 0.02 && !!a.land === !sea) { const n = Math.min(3, 1 + Math.round(a.cover[k] * 4)); for (let q = 0; q < n; q++) items.push({ kind: 'animal', sp: a, x: ar() * W, d: 0.25 + 0.75 * ar(), v: (ar() - 0.5) * 30, seed: ar() * 9 }); }
    // a settlement's huts
    const st = (P.settlements || []).find(s => s.k === k); if (st && !sea) { const n = clamp(Math.round(Math.sqrt(st.size || 4)), 2, 9); const hr = rnd(77 + k); for (let q = 0; q < n; q++) items.push({ kind: 'hut', town: st.id, x: hr() * W, d: 0.3 + 0.6 * hr() }); }
    items.sort((a, b) => a.d - b.d);
    const hits = []; /* build 58: where each thing was drawn, and what it was drawn from, so a tap opens exactly that */
    for (const it of items) {
      const y = horizon + (H - horizon) * (0.04 + 0.92 * it.d) - (sea && it.kind === 'animal' ? (H - horizon) * 0.15 : 0), sc = 0.25 + it.d * 1.1;
      g.save();
      if (it.kind === 'plant' && Art) { g.translate(it.x, y); const sz = U * 0.3 * sc, spr = sprite('p', it.sp, sz, it.sp.id + it.x, k, gc => Art.plant(gc, it.sp.L, it.sp.leafType, it.sp.color, sz, 0, { seed: it.sp.id + it.x, wind: 0, studio: true })), sh = 0.05 * Math.sin(t * 1.3 + it.x * 0.013); /* UX01B-F1: the sway is recorded with the picture, so a tap is read at the transform the plant is drawn with */ if (spr) { g.transform(1, 0, sh, 1, 0, 0); g.drawImage(spr.cv, -spr.ox, -spr.oy); } hits.push({ kind: 'plant', id: it.sp.id, x: it.x, y: y - sz * 0.9, r: sz * 0.9, pic: spr ? { cv: spr.cv, ox: spr.ox, oy: spr.oy, x: it.x, y, k: sh } : null }); }
      else if (it.kind === 'fungus' && Art) { g.translate(it.x, y); const sz = U * 0.09 * sc, spr = sprite('f', it.sp, sz, it.sp.id, k, gc => Art.fungus(gc, it.sp.L, it.sp.mode, it.sp.color, sz, 0, { seed: it.sp.id, studio: true })); if (spr) g.drawImage(spr.cv, -spr.ox, -spr.oy); hits.push({ kind: 'fungus', id: it.sp.id, x: it.x, y: y - sz * 0.8, r: Math.max(14, sz * 1.2), pic: spr ? { cv: spr.cv, ox: spr.ox, oy: spr.oy, x: it.x, y, k: 0 } : null }); }
      else if (it.kind === 'hut') { g.translate(it.x, y); const s = U * 0.08 * sc; hits.push({ kind: 'town', id: it.town, x: it.x, y: y - s, r: s * 1.6 }); g.fillStyle = '#7a5a3a'; g.fillRect(-s, -s, 2 * s, s); g.fillStyle = '#a9864e'; g.beginPath(); g.moveTo(-s * 1.25, -s); g.lineTo(0, -s * 2); g.lineTo(s * 1.25, -s); g.fill(); g.fillStyle = '#3a2a1a'; g.fillRect(-s * 0.25, -s * 0.6, s * 0.5, s * 0.6); }
      else if (it.kind === 'animal') {
        const x = ((it.x + t * it.v) % (W + 200) + W + 200) % (W + 200) - 100;
        const r = U * .04 * sc * (1 + .35 * ((it.sp.L && it.sp.L.size) || 0));
        const pose = {x,y,r,t,flip:it.v<0,L:it.sp.L,color:it.sp.color || [150,120,90],
          options:{studio:true,sea,seed:it.seed,carn:it.sp.diet==='carn',moving:1,vary:it.sp.id}};
        g.translate(x,y); if (pose.flip) g.scale(-1,1);
        hits.push({kind:'animal',id:it.sp.id,x,y:y-r*1.2,r:Math.max(18,r*2.2),pose});
        sideCreature(g,pose.L,pose.color,r,t,pose.options);
      }
      g.restore();
    }
    lastHits = hits;
    if (sea && !frozen) { g.fillStyle = 'rgba(20,70,120,.35)'; g.fillRect(0, horizon, W, H - horizon); } // the sea over its swimmers
    // night darkens everything a little
    if (light < 0.6) { g.fillStyle = `rgba(4,8,20,${(0.6 - light) * 0.75})`; g.fillRect(0, 0, W, H); }
    // where you stand
    const name = (P.biomeName ? P.biomeName(k) : null) || ['Deep ocean', 'Shallow sea', 'Sea ice', 'Ice sheet', 'Tundra', 'Taiga', 'Cold desert', 'Steppe', 'Temperate forest', 'Temperate rainforest', 'Hot desert', 'Savanna', 'Tropical forest', 'Rainforest', 'Scorched rock', 'Barren ground'][bio];
    g.font = '600 15px system-ui, sans-serif'; g.textAlign = 'center'; g.lineWidth = 4; g.strokeStyle = 'rgba(0,0,0,.55)'; const lab = (typeof Units !== 'undefined' ? Units.text : x => x)(`${name} · ${Math.round(T)} °C · ${sea ? 'at sea' : Math.round(e0) + ' m up'}`); g.strokeText(lab, W / 2, H - 18); g.fillStyle = '#fff'; g.fillText(lab, W / 2, H - 18);
    return items.length;
  }
  let lastHits = [];
  /* UX01B-F1 (GPT-ASTRA-R29): a plant or fungus is picked by the frontmost painted shape at the point under the finger,
     read from the picture the frame already drew and at the sway it was drawn with. Reading one pixel costs one 1x1 read
     per candidate, and a transparent gap lets the plant behind it be hit. Animals replay their pose on demand for a direct hit. Huts retain their circle. A finger is wider than a leaf: if no painted pixel is under it, a ring of up to FINGER_PX is tried,
     and only a shape that is really there can be taken, so a visibly different target is never chosen. */
  const FINGER_PX = 6;
  /* UX01B-PICK-F1 (CLAUDE-R374): the walk goes front to back once, and a hit holds the point by its painted pixel when it has a
     picture and by its own circle when it has none, so an animal or a hut drawn in front of a plant is picked where the eye
     sees it. The ring is tried only after that walk misses, so it never takes a target that is plainly elsewhere. */
  /* A hit with a picture holds the point where its ink is. An animal or a hut is drawn as a shape, not a picture, so it holds the
     point inside its drawn shape's own circle. A plant or a fungus that carries no picture at this frame was not drawn this frame,
     so it holds nothing: the eye cannot see it there, and it must never take a point from a plant that is painted. */
  function holds(h, px, py) {
    if (h.pic && h.pic.cv) return inked(h.pic, px, py);
    if (h.kind === 'animal' || h.kind === 'town') return Math.hypot(px - h.x, py - h.y) <= h.r;
    return false;
  }
  function inked(pic, px, py) {
    const X = px - pic.x, Y = py - pic.y, k = pic.k || 0;
    const lx = Math.floor(X - k * Y + pic.ox), ly = Math.floor(Y + pic.oy);
    if (lx < 0 || ly < 0 || lx >= pic.cv.width || ly >= pic.cv.height) return false;
    try { return pic.cv.getContext('2d').getImageData(lx, ly, 1, 1).data[3] > 8; } catch (e) { return true; }
  }
  function painted(px, py, direct) {
    for (let i=lastHits.length-1;i>=0;i--) {
      const h=lastHits[i];
      if (direct && h.pose && root.Art?.bodyPixel && root.Art.bodyPixel(sideCreature,h.pose,px,py)) return h;
      if (h.pic && h.pic.cv && inked(h.pic,px,py)) return h;
    }
    return null;
  }
  /** What was drawn at a point (screen pixels of the canvas): the front-most thing whose drawn area holds it, or null. */
  function hit(px, py) {
    const direct = painted(px, py, true); if (direct) return direct;
    for (let rad = 2; rad <= FINGER_PX; rad += 2) for (let a = 0; a < 8; a++) { const q = painted(px + Math.cos(a * 0.7854) * rad, py + Math.sin(a * 0.7854) * rad); if (q) return q; }
    let best = null, bd = Infinity; for (let i = lastHits.length - 1; i >= 0; i--) { const h = lastHits[i]; if (h.kind === 'plant' || h.kind === 'fungus') continue; const d = Math.hypot(px - h.x, py - h.y); if (d <= h.r && d / h.r < bd) { bd = d / h.r; best = h; } } return best;
  }
  const api = { draw, sideCreature, vary, hit, hits: () => lastHits, repaints: () => caches.repaints || 0 };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Ground = api;
})(typeof window !== 'undefined' ? window : globalThis);
