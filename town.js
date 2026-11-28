/* Spore 2 — town view: one settlement drawn from its own history.
 * The simulation keeps only the list of what was built, when, why, and how big the place was then (society.js). This file turns that
 * list into a picture: houses added in the order the place grew, so a wall encloses exactly the houses that stood when it was built,
 * and a later outer wall encloses the suburbs that grew after. Its layout (streets, wobble of the walls) is made up from a seed; only the
 * parts and their order are simulated. Engine-agnostic: draw(ctx, w, h, town) and hit(town, x, y) work on any 2D canvas.
 */
(function (root) {
  'use strict';
  function rng(seed) {
    let s = seed >>> 0 || 1;
    return () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }
  const PEOPLE_PER_HOUSE = 40;
  /** Work out a town's layout from a settlement on a planet. Deterministic: the same settlement always looks the same. */
  const clampT = (v, a, b) => (v < a ? a : v > b ? b : v);
  function layout(P, st, w, h) {
    const R = rng((st.id || 1) * 7919 + (P.p.seed || 1) * 31),
      W = P.W,
      H = P.H,
      k = st.k,
      i0 = k % W,
      j0 = (k / W) | 0;
    const seaAt = (di, dj) => {
      const j = j0 + dj;
      if (j < 0 || j >= H) return false;
      return P.elev[j * W + ((i0 + di + W) % W)] <= 0;
    };
    const sea =
      st && P.elev[k] > 0
        ? [
            [1, 0],
            [-1, 0],
            [0, -1],
            [0, 1]
          ]
            .filter(([a, b]) => seaAt(a, b))
            .map(([a, b]) => Math.atan2(b, a))
        : [];
    const land = P.elev[k] > 0,
      river = land && P.flow && P.flow[k] > 1000,
      hill = P.elev[k] > 600,
      size = Math.max(40, st.size || 40);
    const parts = (st.parts || []).slice(),
      n =
        st.homes && st.homes.length
          ? st.homes.length
          : Math.round(Math.min(380, Math.max(6, size / PEOPLE_PER_HOUSE))); /* the houses the town really has (buildings.js), lived in or not */
    const cx = w * 0.5,
      cy = h * 0.5,
      maxR = h * 0.44 * Math.min(1, Math.max(0.3, Math.sqrt(n / 380))),
      r0 = maxR / Math.sqrt(n + 4),
      /* a hamlet is a few houses in the middle; a city fills the view */ nRoads = 3 + Math.min(4, st.routeN || 0);
    const roads = [];
    for (let r = 0; r < nRoads; r++) roads.push((r / nRoads) * 6.2832 + R() * 0.5);
    const out = {
      P,
      k0: k,
      st, /* build 78: the town itself, for its trade and districts */
      sp: P.animals.find(a => a.id === st.sp) || null,
      homes: st.homes || null,
      cx,
      cy,
      w,
      h,
      land,
      river,
      hill,
      sea,
      houses: [],
      walls: [],
      feats: [],
      roads,
      maxR,
      fields: !!(P.animals.find(a => a.id === st.sp) || {}).skills && !!P.animals.find(a => a.id === st.sp).skills.farming,
      name: st.name,
      shelter: (() => {
        const sp = P.animals.find(a => a.id === st.sp);
        return sp && sp.ways && sp.ways.shelter ? sp.ways.shelter.id : '';
      })()
    };
    /* Houses on a loose grid inside the town's oval, nearest the middle and the roads first, never on top of each other, kept off the water
       and clear of the square and the big buildings. Each lattice point holds one house. */
    const riverPts = [];
    if (river) for (let t = 0; t <= 40; t++) { const u = t / 40, a1 = 1 - u; riverPts.push([a1 * a1 * a1 * 0 + 3 * a1 * a1 * u * w * 0.3 + 3 * a1 * u * u * w * 0.6 + u * u * u * w, a1 * a1 * a1 * (cy + h * 0.18) + 3 * a1 * a1 * u * (cy - h * 0.25) + 3 * a1 * u * u * (cy + h * 0.35) + u * u * u * (cy - h * 0.1)]); }
    out.riverPts = riverPts;
    const wet = (x, y) => {
      for (const sA of sea) { const ex = cx + Math.cos(sA) * w * 0.62, ey = cy + Math.sin(sA) * h * 0.75; if (((x - ex) / (w * 0.42)) ** 2 + ((y - ey) / (h * 0.48)) ** 2 < 1.08) return true; }
      for (const [rx, ry] of riverPts) if ((x - rx) ** 2 + (y - ry) ** 2 < 15 * 15) return true;
      return false;
    };
    const plaza = Math.max(14, r0 * 1.3);
    /* the big buildings first: hall, palace and temple around the square, the market in it, stores and harbour further out */
    let slot = 0;
    for (const p of parts) {
      const kind = p.kind;
      if (kind === 'palisade' || kind === 'bank' || kind === 'wall' || kind === 'ring') continue;
      const ang = kind === 'harbour' && sea.length ? sea[0] : (slot++ * 2.4 + R() * 0.4) % 6.2832,
        dist = kind === 'harbour' ? maxR * 0.95 : kind === 'palace' || kind === 'hall' || kind === 'temple' ? plaza * 0.62 + 4 : kind === 'market' ? 0 : maxR * (0.45 + R() * 0.3);
      out.feats.push({ kind, x: cx + Math.cos(ang) * dist * 2, y: cy + Math.sin(ang) * dist, part: p });
    }
    /* the wonders of this town, standing, being raised, or in ruins, out toward the edge of the town where there is room */
    ((P.wonders || []).filter(w => w.seat === st.id)).forEach((w, i) => { const ang = (i * 2.1 + 0.9 + R() * 0.3) % 6.2832, dist = maxR * 1.05; out.feats.push({ kind: 'wonder', x: cx + Math.cos(ang) * dist * 2, y: cy + Math.sin(ang) * dist, wonder: w, part: { kind: 'wonder', label: '' } }); });
    /* build 70: the town's rite place (tellings.js), at the edge where the town meets the land */
    if (st.rite) out.feats.push({ kind: 'rite', x: cx + Math.cos(4.2) * maxR * 1.6, y: cy + Math.sin(4.2) * maxR * 0.95, rite: st.rite, part: { kind: 'rite', label: '' } });
    const nearFeat = (x, y) => out.feats.some(F => F.kind !== 'market' && Math.abs(F.x - x) < 30 && Math.abs(F.y - y) < 22);
    const roadD = (x, y) => { let best = 1e9; const dx = x - cx, dy = y - cy; for (const a of roads) { const ux = Math.cos(a) * 2, uy = Math.sin(a), L = Math.hypot(ux, uy), t = (dx * ux + dy * uy) / L; if (t < 0) continue; best = Math.min(best, Math.abs(dx * uy - dy * ux) / L); } return best; };
    let cell = Math.sqrt((Math.PI * 2 * maxR * maxR * 0.62) / Math.max(1, n)),
      pts = [];
    for (let tries = 0; tries < 6; tries++) {
      pts = [];
      const nx = Math.ceil((maxR * 2.3) / cell), ny = Math.ceil((maxR * 1.15) / cell);
      for (let gy = -ny; gy <= ny; gy++)
        for (let gx = -nx; gx <= nx; gx++) {
          const x = cx + (gx + (R() - 0.5) * 0.35) * cell + (gy % 2 ? cell * 0.5 : 0), y = cy + (gy + (R() - 0.5) * 0.35) * cell * 0.92;
          const rho = Math.hypot((x - cx) / 2, y - cy) / maxR;
          if (rho > 1.12 || x < 6 || x > w - 6 || y < 6 || y > h - 6) continue;
          if (Math.hypot((x - cx) / 2, y - cy) < plaza * 0.9 || wet(x, y) || nearFeat(x, y)) continue;
          const rd = roadD(x, y);
          if (rd < cell * 0.38) continue; /* the road itself */
          pts.push({ x, y, rho, score: rho - (rd < cell * 1.2 ? 0.18 : 0) + R() * 0.07 });
        }
      if (pts.length >= n) break;
      cell *= 0.88;
    }
    pts.sort((a, b) => a.score - b.score);
    const take = pts.slice(0, n);
    out.cell = cell;
    out.rhos = take.map(p => p.rho).sort((a, b) => a - b);
    take.forEach((p, i) => { const hw = Math.max(6, Math.min(26, cell * (0.62 + R() * 0.1))); out.houses.push({ x: p.x, y: p.y, w: hw, h: hw * (0.68 + R() * 0.22), i, T: out }); });
    out.houses.sort((a, b) => a.y - b.y); /* drawn back to front */
    const rAt = sz => maxR * (out.rhos[Math.max(0, Math.min(out.rhos.length - 1, Math.round(Math.min(n, sz / PEOPLE_PER_HOUSE)) - 1))] || 0.3) + cell * 0.8; // the radius that enclosed the town when it was this big
    /* after a great dying: graves outside the town, in rows (disease.js); a pest house beyond the walls, and later a hospital (works.js) */
    out.graves = [];
    /* a dry spot at the town's edge, between the roads, cleared of the houses that stood there (they emptied in the dying) */
    const edgeSpot = (rr, hw, hh, a0) => {
      for (let t = 0; t < 16; t++) {
        const a = a0 + t * 0.39 * (t % 2 ? 1 : -1) * Math.ceil(t / 2),
          x = clampT(cx + Math.cos(a) * rr * 2, hw + 6, w - hw - 6),
          y = clampT(cy + Math.sin(a) * rr, hh + 6, h - hh - 6);
        if (wet(x, y) || wet(x - hw, y) || wet(x + hw, y) || wet(x, y - hh) || wet(x, y + hh) || roadD(x, y) < hh + 4 || nearFeat(x, y)) continue;
        out.houses = out.houses.filter(Hs => Math.abs(Hs.x - x) > hw + Hs.w / 2 + 2 || Math.abs(Hs.y - y) > hh + Hs.h / 2 + 2);
        return { x, y };
      }
      return null;
    };
    const last = st.dzLast && P.year - st.dzLast.year < 80 ? st.dzLast : null;
    if (last && last.f > 0.01) {
      const ng = Math.min(48, Math.round(6 + last.f * 240)),
        rows = Math.ceil(ng / 8),
        at = edgeSpot(maxR * 0.85, 30, rows * 3.5, roads[0] + Math.PI / roads.length);
      if (at) for (let i = 0; i < ng; i++) out.graves.push({ x: at.x + ((i % 8) - 3.5) * 7, y: at.y + (((i / 8) | 0) - (rows - 1) / 2) * 7 });
    }
    const hl = (st.works && st.works.health) || 0;
    if (hl >= 1) {
      const at = edgeSpot(maxR * 0.95, 26, 14, roads[roads.length - 1] + Math.PI / roads.length);
      if (at) out.feats.push({ kind: 'pesthouse', x: at.x, y: at.y, part: { kind: 'pesthouse' } });
    }
    if (hl >= 3) {
      const at = edgeSpot(maxR * 0.4, 26, 18, roads[1 % roads.length] + Math.PI / roads.length);
      if (at) out.feats.push({ kind: 'hospital', x: at.x, y: at.y, part: { kind: 'hospital' } });
    }
    out.aqueduct = hl >= 2 ? (sea.length ? sea[0] + Math.PI + 0.55 : -0.8) : null; /* it comes in from the hills, away from the sea */
    let ring = 0;
    for (const p of parts) {
      const kind = p.kind;
      if (kind === 'palisade' || kind === 'bank' || kind === 'wall' || kind === 'ring') {
        const r = Math.min(maxR + 6, rAt(p.size || size) + (kind === 'ring' ? 6 : 0));
        out.walls.push({ kind, r, towers: p.towers || 0, mat: p.mat, part: p, wob: [R(), R(), R()] });
        ring++;
      }
    }
    return out;
  }
  const COL = { pits: '#8a6b3c', granary: '#d9b45a', temple: '#e9e4d6', market: '#e2a03f', hall: '#b27845', palace: '#f0d27a', harbour: '#5aa0d0', pesthouse: '#cfd6bf', hospital: '#e8ecef' };
  const LABEL = { pits: 'Storage pits', granary: 'Granary', temple: 'Temple', market: 'Market', hall: 'Hall', palace: 'Palace', harbour: 'Harbour', pesthouse: 'Pest house, where the sick are kept apart', hospital: 'Hospital' };
  function wallPath(g, T, wl, steps) {
    g.beginPath();
    for (let s = 0; s <= steps; s++) {
      const a = (s / steps) * 6.2832,
        r = wl.r * (1 + 0.05 * Math.sin(3 * a + wl.wob[0] * 6) + 0.03 * Math.sin(5 * a + wl.wob[1] * 6));
      const x = T.cx + Math.cos(a) * r * 2,
        y = T.cy + Math.sin(a) * r;
      s ? g.lineTo(x, y) : g.moveTo(x, y);
    }
    g.closePath();
  }
  // what each material looks like from above: roofs over most of the house, a strip of wall along the front
  const WALLC = { hide: '#b89a6e', wattle: '#d2bb90', turf: '#7d8a58', mud: '#c9a172', timber: '#a0703f', brick: '#a5523a', stone: '#bdb8ab', kelpwall: '#4f7a3e', ventmud: '#7a6a5a', coral: '#e08a7a' };
  const ROOFC = { brush: '#6b5a3a', thatch: '#cfa94c', flat: '#c2a27a', shingle: '#6e4a2c', tile: '#b5482f', slate: '#525b66', kelpmat: '#3f6a34', shellvault: '#d8cdb8', coralroof: '#e9a090' };
  function drawHouse(g, T, H, home, B, picked) {
    const sp = T.sp,
      s = B.houseStyle ? B.houseStyle(sp, home) : home.v === -1 ? null : B.styleOf(sp, home.v),
      rooms = s ? B.optOf('rooms', s.rooms).rooms : 1,
      storeys = s ? B.optOf('storeys', s.storeys).storeys : 1;
    const w = H.w * (0.8 + 0.18 * rooms) * (home.c === 0 ? 0.82 : home.c === 2 ? 1.2 : 1) /* the poor in smaller houses, the rich in bigger */,
      hh = H.h * (0.85 + 0.12 * storeys),
      x0 = H.x - w / 2,
      y0 = H.y - hh / 2,
      wallH = hh * (0.22 + 0.1 * storeys);
    if (home.s === 3 || !s) {
      g.strokeStyle = 'rgba(60,50,35,.45)';
      g.lineWidth = 1;
      g.setLineDash([2, 3]);
      g.strokeRect(x0, y0, w, hh);
      g.setLineDash([]);
      return;
    } // only footings left
    const wc = WALLC[s.wall] || '#cbb',
      rc = ROOFC[s.roof] || '#875';
    if (home.s !== 2) { g.fillStyle = 'rgba(20,16,10,.22)'; g.fillRect(x0 + 2.5, y0 + 3, w, hh); } /* a shadow to the south-east */
    if (home.s === 2) {
      g.strokeStyle = wc;
      g.lineWidth = 2.2;
      g.beginPath();
      g.moveTo(x0, y0 + hh * 0.3);
      g.lineTo(x0, y0 + hh);
      g.lineTo(x0 + w * 0.7, y0 + hh);
      g.moveTo(x0 + w, y0 + hh * 0.6);
      g.lineTo(x0 + w, y0 + hh * 0.2);
      g.stroke();
      g.fillStyle = 'rgba(90,80,60,.5)';
      for (let r = 0; r < 4; r++) g.fillRect(x0 + w * (0.2 + 0.18 * r), y0 + hh * (0.4 + 0.1 * (r % 2)), 2, 2);
      return;
    } // a ruin: broken walls, no roof
    if (s.form === 'lean' || s.form === 'hollow') {
      g.fillStyle = wc;
      g.fillRect(x0, y0 + hh - wallH, w * 0.12, wallH);
      g.fillRect(x0 + w * 0.88, y0 + hh - wallH, w * 0.12, wallH);
      g.fillStyle = '#2a2018';
      g.fillRect(x0 + w * 0.12, y0 + hh - wallH, w * 0.76, wallH); /* open on one side: three walls and a roof */
      if (home.s === 0) {
        g.fillStyle = '#e8892e';
        g.beginPath();
        g.arc(x0 + w / 2, y0 + hh + 2.5, 1.8, 0, 7);
        g.fill();
      } /* the fire in front of the open side */
    } else {
      g.fillStyle = wc;
      g.fillRect(x0, y0 + hh - wallH, w, wallH);
      g.fillStyle = s.form === 'framed' ? '#5b3a1e' : '#3b2a1c';
      g.fillRect(x0 + w * 0.08, y0 + hh - wallH * 0.75, Math.max(2, w * 0.1), wallH * 0.75);
      if (s.form === 'framed') {
        g.strokeStyle = '#2a1a0e';
        g.lineWidth = 0.8;
        g.strokeRect(x0 + w * 0.08, y0 + hh - wallH * 0.75, Math.max(2, w * 0.1), wallH * 0.75);
      }
    } /* a door: hide on a hut, barred boards on a framed house */
    const rh = hh - wallH; /* the roof seen from above and the south: a lit slope, a shaded slope and a ridge */
    g.fillStyle = shadeC(rc, 0.16);
    g.fillRect(x0, y0, w, rh / 2);
    g.fillStyle = shadeC(rc, -0.12);
    g.fillRect(x0, y0 + rh / 2, w, rh / 2);
    g.strokeStyle = 'rgba(0,0,0,.3)';
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(x0 + 1, y0 + rh / 2);
    g.lineTo(x0 + w - 1, y0 + rh / 2);
    g.stroke(); // ridge
    if (storeys > 1) {
      g.strokeStyle = 'rgba(0,0,0,.3)';
      g.beginPath();
      g.moveTo(x0, y0 + hh - wallH / 2);
      g.lineTo(x0 + w, y0 + hh - wallH / 2);
      g.stroke();
    }
    if (s.window !== 'none') {
      g.fillStyle = s.window === 'glass' ? '#bfe3f5' : '#5a3d22';
      const nwin = Math.min(4, rooms);
      for (let i = 0; i < nwin; i++) g.fillRect(x0 + (w * (i + 0.5)) / nwin - 1.2, y0 + hh - wallH * 0.7, 2.4, Math.max(2, wallH * 0.35));
    }
    if (s.gutter === 'gutter') {
      g.strokeStyle = '#2e2a26';
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(x0, y0 + hh - wallH);
      g.lineTo(x0 + w, y0 + hh - wallH);
      g.stroke();
    }
    if (s.hearth === 'chimney' || s.hearth === 'hole') {
      const cxh = x0 + w * 0.72,
        cyh = y0 + (hh - wallH) * 0.3;
      g.fillStyle = s.hearth === 'chimney' ? '#4a3a32' : '#2a221c';
      g.fillRect(cxh - 1.6, cyh - 1.6, 3.2, 3.2);
      if (home.s === 0) {
        g.fillStyle = 'rgba(235,235,235,.55)';
        g.beginPath();
        g.arc(cxh + 2, cyh - 4, 2.4, 0, 7);
        g.fill();
      }
    } // smoke rises only where someone lives
    if (home.s === 1) {
      g.fillStyle = 'rgba(70,70,70,.35)';
      g.fillRect(x0, y0, w, hh);
      if (home.d > 0.3) {
        g.fillStyle = 'rgba(30,25,20,.7)';
        const holes = Math.min(4, Math.ceil(home.d * 5));
        for (let i = 0; i < holes; i++)
          g.fillRect(x0 + w * (0.15 + 0.2 * i), y0 + (hh - wallH) * (0.25 + 0.2 * (i % 2)), w * 0.14, (hh - wallH) * 0.25);
      }
    } // empty: grey, and the roof falling in
    g.strokeStyle = picked ? '#fff' : '#3a2e20';
    g.lineWidth = picked ? 2.5 : 1;
    g.strokeRect(x0, y0, w, hh);
  }
  /** The big buildings, each with its own shape: a temple with columns, a palace round a court, a long hall, round granaries, pits, a market
   *  of stalls, a harbour with a pier and a boat. */
  function featDraw(g, F, picked) {
    const { x, y } = F, ol = picked ? '#fff' : '#2a2016';
    g.save();
    g.lineWidth = picked ? 3 : 1.5;
    g.strokeStyle = ol;
    const shadow = (w, h) => { g.fillStyle = 'rgba(20,16,10,.25)'; g.fillRect(x - w / 2 + 3, y - h / 2 + 4, w, h); };
    switch (F.kind) {
      case 'rite': {
        const kd = F.rite.kind;
        if (kd === 'river' || kd === 'sea') { g.fillStyle = kd === 'river' ? 'rgba(60,130,190,.8)' : 'rgba(40,110,160,.8)'; g.beginPath(); g.ellipse(x, y + 7, 16, 5, 0, 0, 7); g.fill(); } /* build 76: water at the rite place */
        if (kd === 'mountain') { g.fillStyle = '#b8ad94'; g.strokeStyle = '#3a3226'; g.lineWidth = 1; for (let i = 0; i < 3; i++) { g.fillRect(x - 14 + 4 * i, y - 2 - 5 * i, 28 - 8 * i, 5); g.strokeRect(x - 14 + 4 * i, y - 2 - 5 * i, 28 - 8 * i, 5); } break; }
        if (kd === 'land' || kd === 'sky') { g.fillStyle = '#9a9384'; g.strokeStyle = '#3a3226'; g.lineWidth = 1; for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.2832; g.fillRect(x + Math.cos(a) * 14 - 2, y + Math.sin(a) * 7 - 7, 4, 8); g.strokeRect(x + Math.cos(a) * 14 - 2, y + Math.sin(a) * 7 - 7, 4, 8); } if (kd === 'sky') { g.fillRect(x - 2, y - 16, 4, 14); g.strokeRect(x - 2, y - 16, 4, 14); } }
        else { shadow(18, 12); g.fillStyle = '#d9cfb4'; g.fillRect(x - 9, y - 4, 18, 8); g.strokeRect(x - 9, y - 4, 18, 8); g.fillRect(x - 5, y - 9, 10, 5); g.strokeRect(x - 5, y - 9, 10, 5); g.fillStyle = 'rgba(220,220,220,.6)'; g.beginPath(); g.arc(x + 1, y - 14, 3, 0, 7); g.arc(x + 3, y - 20, 2.4, 0, 7); g.fill(); }
        if (picked) { g.strokeStyle = '#fff'; g.lineWidth = 2; g.strokeRect(x - 18, y - 24, 36, 34); }
        break;
      }
      case 'wonder': {
        if (typeof Art !== 'undefined' && Art.wonder) { const w = F.wonder; g.translate(x, y + 8); const sz = 70 + 30 * Math.min(1.5, w.scale); wonderBase(g, w, sz); Art.wonder(g, w.form, sz, { progress: w.state === 'standing' ? 1 : w.progress, cond: w.cond, ruin: w.state === 'ruin', t: Date.now() / 1000 }); wonderCrown(g, w, sz); if (picked) { g.strokeStyle = '#fff'; g.lineWidth = 2; g.strokeRect(-60, -70, 120, 84); } }
        break;
      }
      case 'temple': {
        shadow(40, 30);
        g.fillStyle = '#efe9d8'; g.fillRect(x - 20, y - 6, 40, 20); g.strokeRect(x - 20, y - 6, 40, 20);
        g.fillStyle = '#d9cfb6'; for (let c = 0; c < 6; c++) g.fillRect(x - 18 + c * 7, y - 4, 3, 16);
        g.fillStyle = '#c9b48a'; g.beginPath(); g.moveTo(x - 23, y - 6); g.lineTo(x, y - 18); g.lineTo(x + 23, y - 6); g.closePath(); g.fill(); g.stroke();
        break;
      }
      case 'palace': {
        shadow(52, 38);
        g.fillStyle = '#f0d27a'; g.fillRect(x - 26, y - 19, 52, 38); g.strokeRect(x - 26, y - 19, 52, 38);
        g.fillStyle = '#c99a3c'; g.fillRect(x - 26, y - 19, 52, 9); g.fillRect(x - 26, y - 19, 10, 38); g.fillRect(x + 16, y - 19, 10, 38);
        g.fillStyle = '#b9c79a'; g.fillRect(x - 13, y - 7, 26, 22); /* the court */
        g.strokeRect(x - 13, y - 7, 26, 22);
        break;
      }
      case 'hall': {
        shadow(40, 18);
        g.fillStyle = '#b27845'; g.fillRect(x - 20, y - 9, 40, 18); g.strokeRect(x - 20, y - 9, 40, 18);
        g.fillStyle = '#8a5a30'; g.fillRect(x - 20, y - 9, 40, 9);
        break;
      }
      case 'granary': {
        for (const dx of [-9, 9]) { g.fillStyle = 'rgba(20,16,10,.25)'; g.beginPath(); g.arc(x + dx + 3, y + 4, 9, 0, 7); g.fill(); g.fillStyle = '#d9b45a'; g.beginPath(); g.arc(x + dx, y, 9, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#b8913a'; g.beginPath(); g.arc(x + dx, y, 3.5, 0, 7); g.fill(); }
        break;
      }
      case 'pits': {
        g.fillStyle = '#6b5434'; for (const [dx, dy] of [[-8, -3], [6, -5], [-2, 6], [10, 5]]) { g.beginPath(); g.ellipse(x + dx, y + dy, 5, 3.5, 0, 0, 7); g.fill(); g.stroke(); }
        break;
      }
      case 'market': {
        const cols = ['#e2a03f', '#d9604a', '#5b8fc9', '#7fb35a', '#e8d26a'];
        for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.2832 + 0.3, sx = x + Math.cos(a) * 20, sy = y + Math.sin(a) * 9; g.fillStyle = 'rgba(20,16,10,.2)'; g.fillRect(sx - 6 + 2, sy - 4 + 3, 12, 8); g.fillStyle = cols[i % cols.length]; g.fillRect(sx - 6, sy - 4, 12, 8); g.strokeRect(sx - 6, sy - 4, 12, 8); g.fillStyle = 'rgba(255,255,255,.35)'; for (let st = 0; st < 3; st++) g.fillRect(sx - 6 + st * 4, sy - 4, 2, 8); }
        g.fillStyle = '#9a8a6a'; g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill(); g.stroke(); /* a well in the middle */
        break;
      }
      case 'pesthouse': {
        shadow(34, 14);
        g.fillStyle = '#cfd6bf'; g.fillRect(x - 17, y - 7, 34, 14); g.strokeRect(x - 17, y - 7, 34, 14);
        g.fillStyle = '#9aa58a'; g.fillRect(x - 17, y - 7, 34, 5);
        g.strokeStyle = '#6b5434'; g.setLineDash([2, 2]); g.strokeRect(x - 24, y - 12, 48, 24); g.setLineDash([]); /* its own fence */
        break;
      }
      case 'hospital': {
        shadow(44, 30);
        g.fillStyle = '#e8ecef'; g.fillRect(x - 22, y - 15, 44, 30); g.strokeRect(x - 22, y - 15, 44, 30);
        g.fillStyle = '#9fb7c9'; g.fillRect(x - 22, y - 15, 44, 7);
        g.fillStyle = '#b9c79a'; g.fillRect(x - 9, y - 4, 18, 14); g.strokeRect(x - 9, y - 4, 18, 14); /* a garden court */
        break;
      }
      case 'harbour': {
        g.fillStyle = '#8a6a44'; g.fillRect(x - 4, y - 18, 8, 36); g.strokeRect(x - 4, y - 18, 8, 36);
        g.fillStyle = '#6e4a2c'; g.beginPath(); g.ellipse(x + 14, y + 4, 9, 3.5, 0, 0, 7); g.fill(); g.stroke();
        g.strokeStyle = '#3a2a1a'; g.beginPath(); g.moveTo(x + 14, y + 1); g.lineTo(x + 14, y - 11); g.stroke(); g.fillStyle = '#f2ead8'; g.beginPath(); g.moveTo(x + 14, y - 11); g.lineTo(x + 21, y - 2); g.lineTo(x + 14, y - 2); g.closePath(); g.fill();
        break;
      }
      default: {
        shadow(22, 16);
        g.fillStyle = COL[F.kind] || '#ccc'; g.fillRect(x - 11, y - 8, 22, 16); g.strokeRect(x - 11, y - 8, 22, 16);
      }
    }
    g.restore();
  }
  function wallPt(T, wl, a) {
    const r = wl.r * (1 + 0.05 * Math.sin(3 * a + wl.wob[0] * 6) + 0.03 * Math.sin(5 * a + wl.wob[1] * 6));
    return [T.cx + Math.cos(a) * r * 2, T.cy + Math.sin(a) * r];
  }
  const shadeC = (hex, f) => {
    const n = parseInt(hex.slice(1), 16), r = (n >> 16) & 255, gg = (n >> 8) & 255, b = n & 255, m = v => Math.max(0, Math.min(255, Math.round(f > 0 ? v + (255 - v) * f : v * (1 + f))));
    return `rgb(${m(r)},${m(gg)},${m(b)})`;
  };
  function draw(g, T, sel) {
    const { w, h, cx, cy } = T,
      R = rng(T.houses.length * 31 + T.name.length * 7 + 3),
      P = T.P,
      bio = P && P.biome ? P.biome[T.k0] : -1,
      forest = [5, 8, 9, 12, 13].includes(bio),
      dry = [6, 7, 10, 11, 14, 15].includes(bio);
    const grass = T.land ? (dry ? '#b7ad7c' : forest ? '#7f9a5e' : '#93a86c') : '#2c5a7a';
    g.fillStyle = grass;
    g.fillRect(0, 0, w, h);
    if (T.land) {
      for (let i = 0; i < 260; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.05)'; g.beginPath(); g.ellipse(R() * w, R() * h, 6 + R() * 22, 3 + R() * 8, R() * 3, 0, 7); g.fill(); } /* a little texture in the ground */
    }
    if (T.hill) {
      g.strokeStyle = 'rgba(60,50,30,.18)';
      g.lineWidth = 2;
      for (let r = 1; r <= 5; r++) { g.beginPath(); g.ellipse(cx, cy, T.maxR * 0.45 * r, T.maxR * 0.22 * r, 0, 0, 7); g.stroke(); }
    }
    for (const sA of T.sea) {
      const ex = cx + Math.cos(sA) * w * 0.62, ey = cy + Math.sin(sA) * h * 0.75;
      g.fillStyle = '#d8c99a';
      g.beginPath(); g.ellipse(ex, ey, w * 0.42 + 7, h * 0.48 + 7, 0, 0, 7); g.fill(); /* a beach */
      g.fillStyle = '#3d6f93';
      g.beginPath(); g.ellipse(ex, ey, w * 0.42, h * 0.48, 0, 0, 7); g.fill();
      g.strokeStyle = 'rgba(255,255,255,.25)'; g.lineWidth = 2; g.beginPath(); g.ellipse(ex, ey, w * 0.42 - 8, h * 0.48 - 8, 0, 0, 7); g.stroke();
    }
    if (T.river && T.riverPts && T.riverPts.length) {
      const path = () => { g.beginPath(); T.riverPts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); };
      g.lineCap = 'round'; g.lineJoin = 'round';
      path(); g.strokeStyle = '#c9bd8e'; g.lineWidth = 20; g.stroke();
      path(); g.strokeStyle = '#4f86ad'; g.lineWidth = 14; g.stroke();
      path(); g.strokeStyle = 'rgba(255,255,255,.18)'; g.lineWidth = 3; g.stroke();
      g.lineCap = 'butt';
    }
    const wet = (x, y) => { for (const sA of T.sea) { const ex = cx + Math.cos(sA) * w * 0.62, ey = cy + Math.sin(sA) * h * 0.75; if (((x - ex) / (w * 0.42)) ** 2 + ((y - ey) / (h * 0.48)) ** 2 < 1.1) return true; } return false; };
    if (T.fields) {
      /* fields in strips around the town, between its roads, ploughed in rows */
      const cols = ['#d4bd62', '#a9bb5c', '#c2a456', '#8fae58', '#d9c77e'], r1 = T.maxR * 1.06 + 6;
      for (let band = 0; band < 4; band++)
        for (let sct = 0; sct < 26; sct++) {
          const a0 = (sct / 26) * 6.2832 + band * 0.11, a1 = a0 + (6.2832 / 26) * 0.86, rr0 = r1 + band * 26, rr1 = rr0 + 22;
          if (T.roads.some(a => Math.abs(((a - (a0 + a1) / 2 + 9.42) % 6.2832) - 3.1416) < 0.13)) continue;
          const pt = (a, r) => [cx + Math.cos(a) * r * 2, cy + Math.sin(a) * r], q = [pt(a0, rr0), pt(a1, rr0), pt(a1, rr1), pt(a0, rr1)];
          const mx = (q[0][0] + q[2][0]) / 2, my = (q[0][1] + q[2][1]) / 2;
          if (mx < -20 || mx > w + 20 || my < -20 || my > h + 20 || wet(mx, my) || R() < 0.12) continue;
          const c = cols[(sct * 7 + band * 3) % cols.length];
          g.fillStyle = c; g.beginPath(); q.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill();
          g.strokeStyle = 'rgba(80,60,30,.22)'; g.lineWidth = 1; g.stroke();
          g.strokeStyle = 'rgba(80,60,30,.12)'; for (let r = 0.25; r < 1; r += 0.25) { const p0 = pt(a0, rr0 + (rr1 - rr0) * r), p1 = pt(a1, rr0 + (rr1 - rr0) * r); g.beginPath(); g.moveTo(p0[0], p0[1]); g.lineTo(p1[0], p1[1]); g.stroke(); }
        }
    }
    if (T.land && (forest || !T.fields)) {
      /* trees beyond the town and its fields */
      for (let i = 0; i < (forest ? 90 : 30); i++) {
        const a = R() * 6.2832, d = T.maxR * (T.fields ? 2.25 : 1.25) + R() * T.maxR * 1.2, x = cx + Math.cos(a) * d * 2, y = cy + Math.sin(a) * d;
        if (x < 0 || x > w || y < 0 || y > h || wet(x, y)) continue;
        const r = 5 + R() * 5;
        g.fillStyle = 'rgba(0,0,0,.15)'; g.beginPath(); g.ellipse(x + 2, y + 3, r, r * 0.6, 0, 0, 7); g.fill();
        g.fillStyle = forest ? '#4d7140' : '#5f7d47'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
        g.fillStyle = 'rgba(255,255,255,.12)'; g.beginPath(); g.arc(x - r * 0.3, y - r * 0.3, r * 0.5, 0, 7); g.fill();
      }
    }
    /* roads: a worn edge and a lighter middle, out from a square in the middle */
    g.lineCap = 'round';
    for (const [col, lw] of [['#a8936a', 10], ['#d8c79e', 6]]) {
      g.strokeStyle = col; g.lineWidth = lw;
      for (const a of T.roads) { let t = 0.04; while (t < 1 && !wet(cx + Math.cos(a) * w * t, cy + Math.sin(a) * h * t)) t += 0.02; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * w * t, cy + Math.sin(a) * h * t); g.stroke(); } /* roads stop at the water */
    }
    g.lineCap = 'butt';
    if (T.houses.length > 3) {
      const pr = Math.max(14, (T.cell || 14) * 1.2);
      g.fillStyle = '#d8c89e'; g.strokeStyle = '#a8936a'; g.lineWidth = 2;
      g.beginPath(); g.ellipse(cx, cy, pr * 2.1, pr * 1.05, 0, 0, 7); g.fill(); g.stroke();
    }
    const HC = {
      snow: ['#f4f7fa', '#c9d4de'],
      stilt: ['#b08a5a', '#6e4e2a'],
      reed: ['#d9c27a', '#a8903e'],
      stonehut: ['#a9a59c', '#6f6b63'],
      longhouse: ['#a87b4c', '#5e3d1d'],
      pit: ['#9a7d58', '#6b5434'],
      kelp: ['#5d8a62', '#3a5c3e']
    }[T.shelter] || ['#d8c8a8', '#9a4a32']; /* houses built the people's own way */
    const B = typeof Buildings !== 'undefined' ? Buildings : null;
    for (const H of T.houses) {
      const home = T.homes && T.homes[H.i];
      if (B && home) {
        drawHouse(g, T, H, home, B, sel === H);
        continue;
      }
      g.fillStyle = HC[0];
      g.strokeStyle = '#3a2e20';
      g.lineWidth = 1;
      if (T.shelter === 'snow' || T.shelter === 'pit') {
        g.beginPath();
        g.ellipse(H.x, H.y, H.w / 2, H.h / 2, 0, 0, 7);
        g.fill();
        g.stroke();
        continue;
      }
      g.fillRect(H.x - H.w / 2, H.y - H.h / 2, H.w, H.h);
      g.strokeRect(H.x - H.w / 2, H.y - H.h / 2, H.w, H.h);
      g.fillStyle = HC[1];
      g.fillRect(H.x - H.w / 2, H.y - H.h / 2, H.w, H.h * (T.shelter === 'longhouse' ? 0.5 : 0.35));
    }
    if (T.aqueduct !== null && T.aqueduct !== undefined) {
      /* an aqueduct bringing clean water in from the hills, on arches */
      const a = T.aqueduct, x0 = T.cx + Math.cos(a) * T.w, y0 = T.cy + Math.sin(a) * T.h, x1 = T.cx + Math.cos(a) * 20, y1 = T.cy + Math.sin(a) * 10;
      g.save(); g.strokeStyle = 'rgba(30,24,16,.35)'; g.lineWidth = 6; g.beginPath(); g.moveTo(x0 + 2, y0 + 3); g.lineTo(x1 + 2, y1 + 3); g.stroke(); g.strokeStyle = '#b3a68c'; g.lineWidth = 4; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
      g.strokeStyle = '#6f6552'; g.lineWidth = 1; for (let u = 0.04; u < 0.98; u += 0.04) { const ax = x0 + (x1 - x0) * u, ay = y0 + (y1 - y0) * u; g.beginPath(); g.arc(ax, ay + 2, 2, 0, Math.PI); g.stroke(); } g.restore();
    }
    for (const gr of T.graves || []) {
      g.fillStyle = 'rgba(78,62,40,.8)'; g.beginPath(); g.ellipse(gr.x, gr.y + 1, 3.2, 1.8, 0, 0, 7); g.fill(); /* the turned earth */
      g.fillStyle = '#e4ddcc'; g.strokeStyle = 'rgba(30,24,16,.7)'; g.lineWidth = 0.6; g.fillRect(gr.x - 1, gr.y - 4.5, 2, 4.5); g.strokeRect(gr.x - 1, gr.y - 4.5, 2, 4.5); /* a grave marker */
    }
    for (const F of T.feats) featDraw(g, F, sel === F);
    for (const wl of T.walls) {
      const stone = wl.mat === 'stone',
        sel2 = sel === wl,
        ruin = !!(wl.part && wl.part.ruin); /* build 67: a wall no one paid to keep stands broken, its towers fallen, no gates */
      wallPath(g, T, wl, 72);
      g.strokeStyle = sel2 ? '#fff' : ruin ? '#8d877c' : stone ? '#6e6a62' : wl.kind === 'bank' ? '#6b5434' : '#7a5328';
      g.lineWidth = stone ? 7 : 5;
      if (ruin) g.setLineDash([14, 12]);
      else if (wl.kind === 'bank') g.setLineDash([10, 6]);
      g.stroke();
      g.setLineDash([]);
      if (stone && !ruin) {
        g.strokeStyle = sel2 ? '#fff' : '#a9a49a';
        g.lineWidth = 2.5;
        g.stroke();
      }
      if (wl.kind === 'palisade') {
        g.fillStyle = ruin ? '#6e6252' : '#5c3d1c';
        for (let s = 0; s < 90; s++) {
          if (ruin && s % 3) continue;
          const [x, y] = wallPt(T, wl, (s / 90) * 6.2832);
          g.fillRect(x - 1.5, y - 4, 3, 5);
        }
      }
      for (let t = 0; t < wl.towers; t++) {
        if (ruin && t % 3) continue;
        const [x, y] = wallPt(T, wl, (t / wl.towers) * 6.2832 + 0.13);
        g.fillStyle = '#8b867c';
        g.strokeStyle = '#3e3a34';
        g.lineWidth = 1.5;
        g.beginPath();
        g.arc(x, y, 6.5, 0, 7);
        g.fill();
        g.stroke();
        if (ruin) continue; /* a fallen tower: a stump, no roof */
        g.fillStyle = '#5b3a2e';
        g.beginPath();
        g.moveTo(x - 7, y - 3);
        g.lineTo(x, y - 12);
        g.lineTo(x + 7, y - 3);
        g.closePath();
        g.fill();
      }
      for (const a of ruin ? [] : T.roads) {
        const [x, y] = wallPt(T, wl, a);
        g.fillStyle = '#c8b48a';
        g.fillRect(x - 6, y - 6, 12, 12);
        g.strokeStyle = '#3e3a34';
        g.lineWidth = 2;
        g.strokeRect(x - 6, y - 6, 12, 12);
      }
    } // gates where the roads go out
    g.font = '600 26px system-ui, sans-serif';
    g.fillStyle = 'rgba(16,20,26,.62)';
    if (g.roundRect) { g.beginPath(); g.roundRect(10, 10, g.measureText(T.name).width + 28, 40, 8); g.fill(); } else g.fillRect(10, 10, g.measureText(T.name).width + 28, 40);
    g.fillStyle = '#fff';
    g.textAlign = 'left';
    g.textBaseline = 'middle';
    g.fillText(T.name, 24, 30);
    /* build 78: a city of 3,000 or more has quarters, named for what stands in them; carts and boats come and go on its roads as it trades */
    const st = T.st;
    if (st && (st.size || 0) >= 3000) {
      const has = k => (st.parts || []).some(p => p.kind === k && !p.ruin), Q = [['Market quarter', has('market')], ['Temple quarter', has('temple') || !!st.rite], ['Palace quarter', has('palace') || has('hall')], ['Craft quarter', true], ['Harbour quarter', has('harbour')]].filter(q => q[1]);
      g.font = '600 15px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      Q.forEach(([nm], i) => { const a = (i / Q.length) * 6.2832 + 0.6, x = T.cx + Math.cos(a) * T.maxR * 0.6 * 2, y = T.cy + Math.sin(a) * T.maxR * 0.6; const tw = g.measureText(nm).width + 14;
        g.fillStyle = 'rgba(16,20,26,.5)'; g.fillRect(x - tw / 2, y - 11, tw, 22); g.fillStyle = '#f3ead2'; g.fillText(nm, x, y); });
      g.textAlign = 'left';
    }
    if (st && T.roads && T.roads.length && (st.tradedNow || 0) > 0) {
      const n = Math.min(8, 1 + Math.round(st.tradedNow)), t = (typeof performance !== 'undefined' ? performance.now() : Date.now()) / 6000;
      for (let i = 0; i < n; i++) { const a = T.roads[i % T.roads.length], f = (t + i * 0.37) % 1, out = i % 2 === 0, d = T.maxR * (0.35 + 1.1 * (out ? f : 1 - f)), x = T.cx + Math.cos(a) * d * 2, y = T.cy + Math.sin(a) * d;
        g.fillStyle = '#6b4a2b'; g.fillRect(x - 5, y - 3, 10, 6); g.fillStyle = '#d9c39a'; g.fillRect(x - 4, y - 6, 8, 3); }
    }
    /* build 77: how good this people is at its crafts, as bars: quality grows with use (build 64) and with what neighbours teach (build 68) */
    const sp = T.sp, sk = sp && sp.skills ? Object.entries(sp.skills).filter(([, v]) => v && typeof v.q === 'number').sort((a, b) => b[1].q - a[1].q).slice(0, 5) : [];
    if (sk.length && typeof Culture !== 'undefined') {
      const bw = 90, x0 = w - 240, y0 = h - (16 + 22 * sk.length) - 12; /* bottom right, clear of the controls over the top left */
      g.fillStyle = 'rgba(16,20,26,.62)'; g.fillRect(x0, y0, 230, 16 + 22 * sk.length);
      g.font = '600 17px system-ui, sans-serif'; g.textBaseline = 'middle';
      sk.forEach(([id, v], i) => { const y = y0 + 19 + 22 * i, nm = (Culture.SKILLS.find(k => k.id === id) || { name: id }).name, cap = v.cap || 1;
        g.fillStyle = '#fff'; g.fillText(nm.length > 14 ? nm.slice(0, 13) + '…' : nm, x0 + 8, y);
        g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(x0 + 130, y - 6, bw, 12);
        g.fillStyle = v.q >= 0.75 * cap ? '#8fd18a' : v.q >= 0.45 * cap ? '#e9c46a' : '#e07a5f'; g.fillRect(x0 + 130, y - 6, bw * Math.min(1, v.q), 12); });
    }
  }
  /** Build 67: what a great work stands on (wonders.js parts), drawn under it. */
  function wonderBase(g, w, s) {
    const b = w.parts && w.parts.base; if (!b || b === 'ground') return;
    g.save(); g.strokeStyle = '#3a3226'; g.lineWidth = 1;
    if (b === 'terrace') { g.fillStyle = '#b9ab88'; g.fillRect(-s * 0.62, -2, s * 1.24, 9); g.strokeRect(-s * 0.62, -2, s * 1.24, 9); }
    else if (b === 'platform') { g.fillStyle = '#cfc6ae'; g.fillRect(-s * 0.66, 1, s * 1.32, 7); g.strokeRect(-s * 0.66, 1, s * 1.32, 7); g.fillRect(-s * 0.58, -5, s * 1.16, 6); g.strokeRect(-s * 0.58, -5, s * 1.16, 6); }
    else if (b === 'lake') { g.fillStyle = 'rgba(50,120,170,.75)'; g.beginPath(); g.ellipse(0, 4, s * 0.8, s * 0.22, 0, 0, 7); g.fill(); g.fillStyle = '#7d9a5a'; g.beginPath(); g.ellipse(0, 3, s * 0.58, s * 0.14, 0, 0, 7); g.fill(); }
    else if (b === 'shoal') { g.fillStyle = '#d9c88f'; g.beginPath(); g.ellipse(0, 4, s * 0.66, s * 0.15, 0, 0, 7); g.fill(); }
    else if (b === 'coral') { g.fillStyle = '#d97b6a'; for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.2832; g.beginPath(); g.arc(Math.cos(a) * s * 0.66, 4 + Math.sin(a) * s * 0.16, 4, 0, 7); g.fill(); } }
    g.restore();
  }
  /** Build 67: what crowns a finished great work, drawn on its top. */
  function wonderCrown(g, w, s) {
    const c = w.parts && w.parts.crown; if (!c || c === 'none' || w.state !== 'standing') return;
    const y = -s * 0.75 - 2; g.save(); g.strokeStyle = '#3a3226'; g.lineWidth = 1;
    if (c === 'flame') { g.fillStyle = '#f39a2b'; g.beginPath(); g.moveTo(-5, y + 2); g.quadraticCurveTo(0, y - 16, 5, y + 2); g.closePath(); g.fill(); g.fillStyle = '#ffe07a'; g.beginPath(); g.arc(0, y - 1, 2.2, 0, 7); g.fill(); }
    else if (c === 'statue') { g.fillStyle = '#8a8274'; g.fillRect(-2.5, y - 12, 5, 12); g.beginPath(); g.arc(0, y - 15, 3.2, 0, 7); g.fill(); g.stroke(); }
    else if (c === 'gold') { g.fillStyle = '#e8c04a'; g.beginPath(); g.moveTo(-7, y + 4); g.lineTo(0, y - 6); g.lineTo(7, y + 4); g.closePath(); g.fill(); g.stroke(); }
    else if (c === 'tomb') { g.fillStyle = 'rgba(30,24,16,.8)'; g.fillRect(-4, -12, 8, 12); }
    else if (c === 'pearl') { g.fillStyle = '#f4f1ea'; g.beginPath(); g.arc(0, y - 4, 5, 0, 7); g.fill(); g.stroke(); }
    g.restore();
  }
  /** What is at canvas point (x, y): a building, a wall, or nothing. */
  function hit(T, x, y) {
    let best = null,
      bd = 30;
    for (const F of T.feats) {
      const d = Math.hypot(F.x - x, F.y - y);
      if (d < bd) {
        bd = d;
        best = F;
      }
    }
    if (best) return best;
    for (const wl of T.walls) {
      const a = Math.atan2(y - T.cy, (x - T.cx) / 2),
        [wx, wy] = wallPt(T, wl, a);
      if (Math.hypot(wx - x, wy - y) < 14) return wl;
    }
    if (T.homes) {
      let hb = null,
        hd = 14;
      for (const H of T.houses) {
        const d = Math.hypot(H.x - x, H.y - y);
        if (d < hd) {
          hd = d;
          hb = H;
        }
      }
      if (hb) return hb;
    }
    return null;
  }
  function label(o) {
    if (!o) return '';
    if (o.T && o.T.homes && typeof Buildings !== 'undefined') {
      const home = o.T.homes[o.i];
      return home ? Buildings.describeHouse(o.T.sp, home, o.T.P) : '';
    }
    if (o.rite) { const r = o.rite, P = window.__planet, st = P && P.settlements.find(x => x.rite === r), pr = st && window.Tellings && Tellings.priestOf ? Tellings.priestOf(P, st) : ''; return r.name[0].toUpperCase() + r.name.slice(1) + `, raised in year ${r.year}${r.from ? ', a rite taken from the ' + r.from : ''}: they believe ${(window.Tellings && Tellings.BELIEFS[r.kind] || {}).name || 'it'}${pr ? `. Its keeper now is ${pr}` : ''}${r.offered ? `; it has taken ${r.offered.toFixed(1)} years of a household's food in offerings` : ''}`; }
    if (o.wonder) { const w = o.wonder, W = typeof Wonders !== 'undefined' ? Wonders : null, t = W ? W.title(w) : w.form; return (t[0].toUpperCase() + t.slice(1)) + ': ' + (w.state === 'standing' ? `finished in year ${w.end}, ${Math.round((1 - w.cond) * 100)}% worn` : w.state === 'building' ? `being raised, ${Math.round(w.progress * 100)}% done, begun in year ${w.start}, judged ${w.planned} years of work` : `in ruins (${w.progress >= 1 ? 'it was finished once' : Math.round(w.progress * 100) + '% built when work stopped'})`) + `. ${w.ruler ? w.ruler + ' began it' : ''}`; }
    if (o.part) {
      const p = o.part,
        nm = p.label
          ? p.label.replace(/^an? /, '')
          : LABEL[p.kind] || { palisade: 'Palisade', bank: 'Earth bank and ditch', wall: 'Stone wall', ring: 'Outer wall' }[p.kind] || p.kind;
      const nm2 = p.towers ? nm.replace(/\d+ towers/, p.towers + ' towers') : nm; /* towers added since (works.js, build 67) */
      return nm2[0].toUpperCase() + nm2.slice(1) + (p.why ? ': built ' + p.why : '') + (p.ruin ? `; fell into ruin in year ${p.ruin}` : '') + (p.rebuilt ? `; rebuilt in year ${p.rebuilt}` : '');
    }
    return '';
  }
  /** One house of a people, drawn the way they build now (for the close-up and cards). */
  function house(g, sp, x, y, w, c) {
    const B = typeof Buildings !== 'undefined' ? Buildings : null;
    if (!B || !sp || !sp.arch) return false;
    drawHouse(g, { sp }, { x, y, w, h: w * 0.8 }, { s: 0, c: c === undefined ? 1 : c, v: sp.arch.v, d: 0 }, B, false);
    return true;
  }
  const api = { layout, draw, hit, label, house, PEOPLE_PER_HOUSE };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Town = api;
})(typeof window !== 'undefined' ? window : globalThis);
