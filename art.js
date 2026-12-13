/* Spore 2 — art: drawing living things from what they are made of. No DOM: it draws on any 2D canvas context.
 * A creature is drawn from its body plan (sim.js ALINES): size, limbs (none, fins, legs, wings), what its limbs end in (plain, feet, hooves,
 * hands), tail, mouth or arms (plain, beak, trunk, grasping arms), eyes, skin (thin, scales, fur) and diet. Its colour is its lineage's.
 * The drawing is seen from above, as the close-up is, and moves: legs step, fins and tails sway, wings beat, with a phase of its own.
 */
(function (root) {
  'use strict';
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const rgb = (c, f) => {
    const m = v => clamp(Math.round(f >= 0 ? v + (255 - v) * f : v * (1 + f)), 0, 255);
    return `rgb(${m(c[0])},${m(c[1])},${m(c[2])})`;
  };
  // DESIGN-001. Studio torso stations in local space [x, elevation, height radius, width radius].
  // Two orthographic outlines share the same volume. Leave evolved appendages and coat independent.
  const torso = {
    2: [[-.76,.78,.12,.12],[-.56,.73,.33,.31],[-.19,.71,.4,.38],[.31,.72,.37,.32],[.53,.8,.245,.21],[.65,.99,.24,.23],[.84,1,.22,.2],[.98,.97,.11,.14]],
    1: [[-1.12,.62,0,0],[-.95,.62,.095,.06],[-.64,.61,.15,.1],[-.12,.64,.37,.23],[.35,.62,.4,.26],[.77,.6,.29,.21],[1.05,.56,.11,.13],[1.12,.55,0,0]]
  };
  function profile(g,limbs,len,wid,cy,side) {
    const rings = torso[limbs], walk = limbs === 2;
    const sx = len / (walk ? .98 : 1.12), sy = wid / (side ? .4 : walk ? .38 : .26);
    g.beginPath();
    for (let n=0;n<rings.length*2;n++) {
      const upper = n < rings.length;
      const p = rings[upper ? n : 2*rings.length-1-n];
      const center = side ? (walk ? .72 : .62)-p[1] : 0;
      const x=p[0]*sx, y=cy+sy*(center+(upper?-1:1)*p[side?2:3]);
      if (!n) g.moveTo(x,y); else g.lineTo(x,y);
    }
    g.closePath();
  }
  /** Draw one creature at the origin facing +x. L: body plan; col: [r,g,b]; r: body radius in pixels; t: time (seconds) for motion;
   *  o: { carn, moving (0..1), fear (0..1), person (bool), sick (bool: drawn pale, drawn in, with spots) }. */
  function creature(g, L, col, r, t, o) {
    o = o || {};
    L = L || {};
    if (o.sick) {
      col = [0, 1, 2].map(i => Math.round(0.45 * (col[i] || 0) + 0.55 * [196, 190, 168][i])); /* the sick go pale */
      r *= 0.9; /* and draw in on themselves */
    }
    const limbs = L.limbs || 0,
      ends = L.ends || 0,
      tail = L.tail || 0,
      reach = L.reach || 0,
      eyes = L.eyes || 0,
      skin = L.skin || 0,
      carn = !!o.carn,
      mv = o.moving === undefined ? 1 : o.moving,
      ph = t * (6 + 4 * mv) + (o.seed || 0),
      len = r * (carn ? 1.45 : 1.25),
      wid = r * (carn ? 0.78 : 0.92),
      ink = 'rgba(14,16,20,.9)',
      dark = rgb(col, -0.35),
      light = rgb(col, 0.28);
    g.save();
    g.lineJoin = 'round';
    g.lineCap = 'round';
    /* shadow */
    if (!o.hitOnly) {
      g.fillStyle = 'rgba(0,0,0,.18)';
      g.beginPath();
      g.ellipse(r * 0.18, r * 0.28, len * 1.05, wid * 1.05, 0, 0, 7);
      g.fill();
    }
    /* tail */
    if (tail) {
      const sway = Math.sin(ph * 0.8) * 0.5 * mv;
      g.strokeStyle = dark;
      g.lineWidth = Math.max(1.5, r * (tail === 2 ? 0.28 : 0.22));
      g.beginPath();
      g.moveTo(-len * (o.studio && limbs===2 ? .6 : .85), 0);
      const tx = -len * 1.9,
        ty = Math.sin(sway) * r * 0.9;
      if (tail === 2) g.bezierCurveTo(-len * 1.3, ty * 0.5, tx, ty, tx + r * 0.25, ty + r * 0.45); /* a grasping tail curls at the tip */
      else g.quadraticCurveTo(-len * 1.35, ty * 0.6, tx, ty);
      g.stroke();
    }
    /* limbs under the body */
    g.strokeStyle = dark;
    g.fillStyle = dark;
    if (o.studio && limbs === 1) {
      const sweep = Math.sin(ph-.9)*mv;
      g.fillStyle = '#ef993e';
      for (const side of [-1,1]) {
        g.beginPath();
        g.moveTo(.39*len,side*.62*wid);
        g.lineTo(.1*len,side*1.24*wid);
        g.lineTo((-.32+sweep*.12)*len,side*1.68*wid);
        g.lineTo(-.1*len,side*.62*wid);
        g.closePath();g.fill();g.stroke();
      }
      if (!tail) {
        const bend = Math.sin(ph-1.6)*mv*wid*.36;
        g.beginPath();g.moveTo(-len*.76,-wid*.2);
        g.lineTo(-len*1.46,bend-wid*.86);g.lineTo(-len*1.26,bend);
        g.lineTo(-len*1.46,bend+wid*.86);g.lineTo(-len*.76,wid*.2);
        g.closePath();g.fill();g.stroke();
      }
    } else if (limbs === 1) {
      /* fins: a pair at the sides and a tail fin */
      const fl = Math.sin(ph) * 0.35 * mv;
      for (const sd of [-1, 1]) {
        g.beginPath();
        g.moveTo(len * 0.1, sd * wid * 0.7);
        g.lineTo(-len * 0.35, sd * (wid * 1.55 + fl * r * sd));
        g.lineTo(-len * 0.45, sd * wid * 0.6);
        g.closePath();
        g.fill();
      }
      if (!tail) {
        const tf = Math.sin(ph * 0.9) * 0.4 * mv;
        g.beginPath();
        g.moveTo(-len * 0.85, 0);
        g.lineTo(-len * 1.45, -wid * 0.75 + tf * r);
        g.lineTo(-len * 1.3, tf * r * 0.5);
        g.lineTo(-len * 1.45, wid * 0.75 + tf * r);
        g.closePath();
        g.fill();
      }
    } else if (limbs === 2) {
      /* legs: two pairs that step in turn */
      g.lineWidth = Math.max(1.4, r * (ends === 2 ? 0.2 : 0.17));
      for (const [ax, phase] of [
        [0.45, 0],
        [-0.45, Math.PI]
      ])
        for (const sd of [-1, 1]) {
          const st = Math.sin(ph + phase + (sd > 0 ? Math.PI : 0)) * 0.45 * mv,
            hx = len * ax,
            hy = sd * wid * 0.55,
            fx = hx + st * r * 0.8,
            fy = sd * (wid + r * 0.75);
          g.beginPath();
          g.moveTo(hx, hy);
          if (o.studio) {
            g.lineTo(hx-Math.sign(ax)*r*.18,sd*(wid+.24*r));
            g.lineTo(fx,fy);
          } else g.quadraticCurveTo(hx + st * r * 0.3, sd * (wid + r * 0.2), fx, fy);
          g.stroke();
          /* what the leg ends in */
          if (ends === 3 && ax > 0) {
            g.fillStyle = light;
            g.beginPath();
            g.arc(fx, fy, r * 0.2, 0, 7);
            g.fill();
            g.strokeStyle = ink;
            g.lineWidth = 0.8;
            for (let f = -1; f <= 1; f++) {
              g.beginPath();
              g.moveTo(fx, fy);
              g.lineTo(fx + r * 0.28, fy + sd * r * 0.12 * f);
              g.stroke();
            }
            g.strokeStyle = dark;
            g.lineWidth = Math.max(1.4, r * 0.17);
          } else if (ends === 2) {
            g.fillStyle = '#2a2420';
            g.fillRect(fx - r * 0.1, fy - r * 0.1, r * 0.2, r * 0.2);
          } else if (ends === 1) {
            g.fillStyle = dark;
            g.beginPath();
            g.ellipse(fx + r * 0.06, fy, r * 0.15, r * 0.1, 0, 0, 7);
            g.fill();
          }
        }
    } else if (limbs === 3) {
      /* wings: beat, seen from above */
      const b = 0.55 + 0.45 * Math.sin(ph * 1.4),
        span = r * (1.6 + 0.8 * b);
      for (const sd of [-1, 1]) {
        g.fillStyle = rgb(col, 0.12);
        g.strokeStyle = ink;
        g.lineWidth = 1;
        g.beginPath();
        g.moveTo(len * 0.25, sd * wid * 0.4);
        g.quadraticCurveTo(len * 0.1, sd * span * 1.1, -len * 0.55, sd * span);
        g.quadraticCurveTo(-len * 0.35, sd * wid, -len * 0.2, sd * wid * 0.4);
        g.closePath();
        g.fill();
        g.stroke();
      }
    }
    /* the body */
    g.fillStyle = rgb(col, 0);
    g.strokeStyle = ink;
    g.lineWidth = Math.max(1, r * 0.11);
    g.beginPath();
    if (o.studio && torso[limbs]) profile(g,limbs,len,wid,0,false);
    else if (carn) {
      g.moveTo(len, 0);
      g.bezierCurveTo(len * 0.6, -wid * 1.1, -len * 0.7, -wid * 1.05, -len * 0.95, 0);
      g.bezierCurveTo(-len * 0.7, wid * 1.05, len * 0.6, wid * 1.1, len, 0);
    } else g.ellipse(0, 0, len, wid, 0, 0, 7);
    g.fill();
    g.stroke();
    /* skin: scales as a mesh of arcs, fur as a fringe, thin skin plain with a sheen */
    g.save();
    g.clip();
    if (skin === 1) {
      g.strokeStyle = rgb(col, -0.22);
      g.lineWidth = Math.max(0.6, r * 0.05);
      const sz = Math.max(2.4, r * 0.32);
      for (let yy = -wid; yy < wid; yy += sz * 0.7)
        for (let xx = -len; xx < len; xx += sz) {
          g.beginPath();
          g.arc(xx + ((yy / sz) % 2 ? sz / 2 : 0), yy, sz * 0.5, 0, Math.PI);
          g.stroke();
        }
    } else if (skin === 2) {
      g.strokeStyle = rgb(col, -0.18);
      g.lineWidth = Math.max(0.7, r * 0.06);
      for (let i = 0; i < 18; i++) {
        const a = (i / 18) * 6.283;
        g.beginPath();
        g.moveTo(Math.cos(a) * len * 0.55, Math.sin(a) * wid * 0.55);
        g.lineTo(Math.cos(a) * len * 0.92, Math.sin(a) * wid * 0.92);
        g.stroke();
      }
    }
    /* a stripe of lighter colour down the back and a darker belly edge */
    g.fillStyle = light;
    g.globalAlpha = 0.45;
    g.beginPath();
    g.ellipse(-len * 0.05, -wid * 0.25, len * 0.65, wid * 0.32, 0, 0, 7);
    g.fill();
    g.globalAlpha = 1;
    g.restore();
    if (skin === 2) {
      /* fur shows at the outline */
      g.strokeStyle = rgb(col, -0.25);
      g.lineWidth = Math.max(0.6, r * 0.05);
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * 6.283,
          ex = Math.cos(a) * len,
          ey = Math.sin(a) * wid;
        g.beginPath();
        g.moveTo(ex, ey);
        g.lineTo(ex * 1.12, ey * 1.18);
        g.stroke();
      }
    }
    /* the head end: mouth, beak, trunk or arms */
    const hx = len * (carn ? 0.98 : 0.95);
    if (reach === 1) {
      g.fillStyle = '#e3b04b';
      g.strokeStyle = ink;
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(hx - r * 0.05, -r * 0.22);
      g.lineTo(hx + r * 0.55, 0);
      g.lineTo(hx - r * 0.05, r * 0.22);
      g.closePath();
      g.fill();
      g.stroke();
    } else if (reach === 2) {
      const sw = Math.sin(ph * 0.7) * 0.4;
      g.strokeStyle = dark;
      g.lineWidth = Math.max(1.6, r * 0.22);
      g.beginPath();
      g.moveTo(hx - r * 0.1, 0);
      g.quadraticCurveTo(hx + r * 0.5, sw * r * 0.6, hx + r * 0.85, sw * r);
      g.stroke();
    } else if (reach === 3) {
      g.strokeStyle = dark;
      g.lineWidth = Math.max(1.1, r * 0.13);
      for (let i = 0; i < 4; i++) {
        const sd = i < 2 ? -1 : 1,
          k = i % 2,
          w2 = Math.sin(ph * 0.9 + i) * 0.5;
        g.beginPath();
        g.moveTo(hx - r * 0.15, sd * r * (0.18 + 0.14 * k));
        g.bezierCurveTo(hx + r * 0.35, sd * r * (0.4 + 0.3 * k), hx + r * 0.7, sd * r * (0.2 + w2 * 0.6), hx + r * (0.95 + 0.15 * k), sd * r * (0.45 + w2 * 0.5));
        g.stroke();
      }
    } else if (carn) {
      g.strokeStyle = ink;
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(hx - r * 0.35, -r * 0.12);
      g.lineTo(hx - r * 0.05, 0);
      g.lineTo(hx - r * 0.35, r * 0.12);
      g.stroke(); /* jaws */
    }
    /* eyes */
    if (eyes > 0) {
      const er = Math.max(1.2, r * (eyes === 2 ? 0.2 : 0.13)),
        ex = len * (carn ? 0.58 : 0.55),
        ey = wid * 0.42;
      for (const sd of [-1, 1]) {
        g.fillStyle = '#fff';
        g.beginPath();
        g.arc(ex, sd * ey, er, 0, 7);
        g.fill();
        g.strokeStyle = ink;
        g.lineWidth = 0.7;
        g.stroke();
        if (eyes === 2 || (o.studio && (limbs===1 || limbs===2))) {
          g.fillStyle = '#111';
          g.beginPath();
          g.arc(ex + er * 0.3, sd * ey, er * 0.55, 0, 7);
          g.fill();
        }
      }
    }
    if (o.sick) {
      g.fillStyle = 'rgba(150,40,50,.75)';
      for (const [fx, fy] of [[0.25, -0.3], [-0.2, 0.25], [0.05, 0.4], [-0.45, -0.15]]) {
        g.beginPath();
        g.arc(fx * len, fy * wid, Math.max(0.8, r * 0.09), 0, 7);
        g.fill();
      }
    }
    /* a person of note wears a band of their people's craft: a small gold mark on the back */
    if (o.person) {
      g.fillStyle = '#ffd34d';
      g.strokeStyle = ink;
      g.lineWidth = 1;
      g.beginPath();
      g.arc(-len * 0.15, 0, Math.max(2, r * 0.22), 0, 7);
      g.fill();
      g.stroke();
    }
    g.restore();
  }
  /* ---- plants and fungi, drawn from their parts (build 36) ---- */
  const rng = seed => { let a = (Math.floor(seed * 1e3) + 1) >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const STEM_H = [0.03, 0.15, 0.4, 0.75]; /* sim.js LINES stem heights */
  /** Where in the year it is, 0..1 from early spring: what a seasonal plant wears. */
  const season = ph => (ph === undefined ? { leaf: 1, flower: 1, fruit: 1, tint: 0 } : { leaf: ph > 0.78 ? 0 : 1, flower: ph > 0.08 && ph < 0.42 ? 1 : 0, fruit: ph > 0.45 && ph < 0.85 ? 1 : 0, tint: ph > 0.6 && ph <= 0.78 ? 1 : 0 });
  /** One leaf, of the shape its type gives it, at (x, y) pointing along angle a, size r. */
  function leaf(g, type, x, y, a, r, col, sh) {
    g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = rgb(col, sh || 0); g.strokeStyle = rgb(col, -0.35); g.lineWidth = Math.max(0.6, r * 0.08); g.beginPath();
    if (type === 'needle') { g.lineWidth = Math.max(0.7, r * 0.12); g.moveTo(0, 0); g.lineTo(r * 1.5, 0); g.stroke(); }
    else if (type === 'blade') { g.moveTo(0, 0); g.quadraticCurveTo(r * 0.8, -r * 0.18, r * 2, 0); g.quadraticCurveTo(r * 0.8, r * 0.1, 0, 0); g.fill(); }
    else if (type === 'succulent') { g.ellipse(r * 0.55, 0, r * 0.7, r * 0.42, 0, 0, 7); g.fill(); g.stroke(); }
    else if (type === 'drip') { g.moveTo(0, 0); g.quadraticCurveTo(r * 0.9, -r * 0.7, r * 2.1, 0); g.quadraticCurveTo(r * 0.9, r * 0.7, 0, 0); g.fill(); g.stroke(); g.beginPath(); g.moveTo(0, 0); g.lineTo(r * 1.9, 0); g.stroke(); }
    else { g.ellipse(r * 0.55, 0, r * 0.75, r * 0.45, 0, 0, 7); g.fill(); g.stroke(); }
    g.restore();
  }
  /** Flowers, fruit, seed pods or spore dots at a branch tip, whichever this plant's reproduction gives it. */
  function bearing(g, repro, x, y, r, col, rnd, S) {
    if (repro === 0) { g.fillStyle = 'rgba(70,50,30,.55)'; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(x + (rnd() - 0.5) * r, y + (rnd() - 0.2) * r * 0.6, Math.max(0.6, r * 0.09), 0, 7); g.fill(); } }
    else if (repro === 1 && S.fruit + S.flower > 0) { g.fillStyle = 'rgb(150,110,60)'; g.strokeStyle = 'rgb(80,55,30)'; g.lineWidth = 0.6; g.beginPath(); g.ellipse(x, y + r * 0.2, r * 0.16, r * 0.26, 0.3, 0, 7); g.fill(); g.stroke(); }
    else if (repro === 2 && S.flower) { const pc = [(col[0] * 0.3 + 255 * 0.7) | 0, (col[1] * 0.35 + 140 * 0.65) | 0, (col[2] * 0.4 + 130 * 0.6) | 0]; g.fillStyle = rgb(pc, 0.05); for (let i = 0; i < 5; i++) { const a = i * 1.2566; g.beginPath(); g.arc(x + Math.cos(a) * r * 0.2, y + Math.sin(a) * r * 0.2, r * 0.16, 0, 7); g.fill(); } g.fillStyle = 'rgb(250,210,70)'; g.beginPath(); g.arc(x, y, r * 0.1, 0, 7); g.fill(); }
    else if (repro === 3) { if (S.fruit) { g.fillStyle = 'rgb(206,62,52)'; g.strokeStyle = 'rgb(110,28,24)'; g.lineWidth = 0.6; g.beginPath(); g.arc(x, y + r * 0.2, r * 0.2, 0, 7); g.fill(); g.stroke(); } else if (S.flower) bearing(g, 2, x, y, r, col, rnd, S); }
  }
  /**
   * Draw one plant from its parts, at the origin (ground level, centre). L: roots, stem, branches, leaves, repro levels (sim.js LINES);
   * type: leaf type; col: lineage colour; s: pixels for the tallest a plant can be; o: { view: 'side' (default, with roots) or 'top' (seen from above),
   *   phase: 0..1 through the year (flowers, fruit, autumn and bare winter), seed, wind: 0..1, roots: false to hide them, age: 0..1 (a seedling is small) }.
   */
  function plant(g, L, type, col, s, t, o) {
    o = o || {}; L = Object.assign({ roots: 0, stem: 0, branches: 0, leaves: 0, repro: 0 }, L || {});
    const rnd = rng(o.seed || 1), S = season(o.phase), dec = type === 'deciduous' && L.leaves >= 2, bare = dec && !S.leaf, top = o.view === 'top';
    const grow = o.age === undefined ? 1 : clamp(0.25 + 0.75 * o.age, 0.25, 1), sw = Math.sin(t * 1.3 + (o.seed || 0)) * (o.wind === undefined ? 0.5 : o.wind);
    const lc = dec && S.tint ? [208, 128, 44] : col, lt = L.leaves >= 2 ? (type === 'blade' && L.stem > 1 ? 'broad' : type) : 'broad';
    const H = s * grow * (0.08 + 0.72 * STEM_H[L.stem] / 0.75), tw = Math.max(1, s * grow * (0.012 + 0.03 * L.stem)), nb = L.branches;
    const lr = s * grow * (L.leaves === 0 ? 0 : L.leaves === 1 ? 0.04 : 0.095) * (lt === 'drip' ? 1.3 : lt === 'needle' ? 0.8 : 1);
    const wood = L.stem >= 2 ? [112, 80, 52] : L.stem === 1 ? [92, 130, 70] : col, skin = L.leaves === 0 ? col : wood;
    const tips = [];
    g.save(); g.lineCap = 'round';
    if (top) {
      const R = s * grow * (0.12 + 0.26 * (STEM_H[L.stem] / 0.75) + 0.05 * nb), n = nb === 0 ? 1 : nb + 1;
      g.fillStyle = 'rgba(0,0,0,.2)'; g.beginPath(); g.ellipse(R * 0.18, R * 0.22, R * 1.05, R * 0.9, 0, 0, 7); g.fill();
      for (let b = 0; b < n; b++) { const a = (b / n) * 6.283 + rnd() * 0.4, d = nb === 0 ? 0 : R * 0.62, bx = Math.cos(a) * d, by = Math.sin(a) * d, cr = nb === 0 ? R : R * (0.62 - 0.03 * nb);
        if (nb) { g.strokeStyle = rgb(wood, -0.1); g.lineWidth = tw; g.beginPath(); g.moveTo(0, 0); g.lineTo(bx, by); g.stroke(); }
        if (bare) { g.strokeStyle = rgb(wood, 0); g.lineWidth = Math.max(1, tw * 0.5); for (let i = 0; i < 6; i++) { const aa = a + (i - 2.5) * 0.5; g.beginPath(); g.moveTo(bx, by); g.lineTo(bx + Math.cos(aa) * cr, by + Math.sin(aa) * cr); g.stroke(); } continue; }
        if (L.leaves === 0) { g.fillStyle = rgb(col, 0.05); g.beginPath(); g.arc(bx, by, cr * 0.7, 0, 7); g.fill(); continue; }
        const nl = L.leaves === 1 ? 14 : 9; for (let i = 0; i < nl; i++) { const aa = a + i * 2.4 + rnd(), rr = cr * (0.25 + 0.7 * rnd()); leaf(g, lt, bx + Math.cos(aa) * rr * 0.7, by + Math.sin(aa) * rr * 0.7, aa, lr * (0.8 + 0.5 * rnd()) * 1.4, lc, (rnd() - 0.5) * 0.25); }
        tips.push([bx, by]); }
      if (!bare) for (const [x, y] of tips.length ? tips : [[0, 0]]) bearing(g, L.repro, x + (rnd() - 0.5) * R * 0.3, y + (rnd() - 0.5) * R * 0.3, lr * 2, col, rnd, S);
      g.fillStyle = rgb(wood, -0.2); g.beginPath(); g.arc(0, 0, Math.max(1.5, tw * 0.9), 0, 7); g.fill();
      g.restore(); return;
    }
    /* side view: ground, roots, stem, branches, leaves, then what it bears */
    g.strokeStyle = 'rgba(90,70,50,.55)'; g.lineWidth = 1; g.beginPath(); g.moveTo(-s * 0.5, 0); g.lineTo(s * 0.5, 0); g.stroke();
    if (o.roots !== false) {
      g.strokeStyle = 'rgba(120,88,58,.85)'; const rd = [0.04, 0.1, 0.18, 0.3, 0.5][L.roots] * s;
      const root = (x, y, a, len, w, dep) => { const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke(); if (dep > 0) { root(x2, y2, a + 0.5, len * 0.62, w * 0.7, dep - 1); root(x2, y2, a - 0.5, len * 0.62, w * 0.7, dep - 1); } };
      if (L.roots === 0) { g.lineWidth = 1; for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(i * tw * 0.4, 0); g.lineTo(i * tw * 0.6, rd); g.stroke(); } }
      else if (L.roots === 1) for (let i = -3; i <= 3; i++) root(i * tw * 0.3, 0, 1.57 + i * 0.28, rd * 1.4, 0.8, 0);
      else if (L.roots <= 3) for (let i = -1; i <= 1; i++) root(i * tw * 0.4, 0, 1.57 + i * 0.5, rd, Math.max(1, tw * 0.5), L.roots - 1);
      else { root(0, 0, 1.57, rd, Math.max(1.4, tw * 0.7), 1); for (const sg of [-1, 1]) root(0, rd * 0.25, 1.57 + sg * 1.1, rd * 0.4, 1, 1); }
    }
    const sx = sw * H * 0.05, hx = x => x + sx * 0.0; /* sway: the tip moves, the base does not */
    g.strokeStyle = rgb(skin, -0.15); g.lineWidth = tw;
    if (L.stem === 0) { /* hugs the ground: a mat of leaves or a green crust */
      if (L.leaves === 0) { g.fillStyle = rgb(col, 0.1); g.beginPath(); g.ellipse(0, -H * 0.4, s * 0.16 * grow, H * 0.5 + 1, 0, 0, 7); g.fill(); }
      else for (let i = 0; i < 9; i++) { const a = -1.57 + (i - 4) * 0.34 + sw * 0.05; const x = (i - 4) * lr * 0.5, ang = lt === 'blade' ? a * 0.55 - 1.57 * 0.45 : a; if (!bare) leaf(g, lt, x, 0, ang, lr * (lt === 'blade' ? 1.5 : 1.1), lc, (i % 3 - 1) * 0.1); tips.push([x + Math.cos(ang) * lr * 1.2, Math.sin(ang) * lr * 1.2]); }
    } else {
      const tx = sx * 6, ty = -H; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(tx * 0.2, ty * 0.5, tx, ty); g.stroke();
      const lim = (x, y, a, len, w, dep) => { const x2 = x + Math.cos(a) * len + sx, y2 = y + Math.sin(a) * len; g.strokeStyle = rgb(skin, -0.1); g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke();
        if (dep > 0) { lim(x2, y2, a - 0.55, len * 0.7, w * 0.7, dep - 1); lim(x2, y2, a + 0.55, len * 0.7, w * 0.7, dep - 1); } else tips.push([x2, y2]); };
      if (nb === 0) tips.push([tx, ty]);
      else for (let b = 0; b < nb; b++) { const side = b % 2 ? 1 : -1, fy = ty * (0.5 + 0.1 * Math.floor(b / 2) + 0.12 * (b === 0 ? 0 : 1)), spread = 0.35 + 0.28 * Math.floor(b / 2) * 0.5; lim(tx * (fy / ty) , fy, -1.57 + side * (0.7 + 0.1 * b), H * (0.28 + 0.06 * (4 - b)), Math.max(0.8, tw * 0.55), nb >= 4 ? 1 : 0); }
      if (nb >= 4) tips.push([tx, ty]);
    }
    // Ground sprite only. Folded blades fan from each recorded branch tip.
    const folded = o.studio && !bare && type === 'broad' && L.leaves >= 2 && L.stem >= 2;
    if (folded) for (const [x,y] of tips) {
      for (let i=0; i<9; i++) {
        const a = (i-4)*.54 + (rnd()-.5)*.22, r = lr*(1.45+rnd()*.86);
        g.save(); g.translate(x,y); g.rotate(a);
        const light = .1 - Math.abs(a)*.1 + (i%2)*.1;
        for (const side of [-1,1]) {
          g.fillStyle = rgb(lc,light-side*.14);
          g.beginPath(); g.moveTo(0,0);
          g.quadraticCurveTo(side*r*.53,-r*.48,0,-r);
          g.lineTo(0,0); g.fill();
        }
        g.restore();
      }
    }
    if (!folded && !bare && L.leaves > 0 && L.stem > 1) { g.fillStyle = rgb(lc, -0.25); g.globalAlpha = 0.4; for (const [x, y] of tips) { g.beginPath(); g.arc(x, y - lr * 0.8, lr * 2.2, 0, 7); g.fill(); } g.globalAlpha = 1; }
    if (!folded && !bare && L.leaves > 0) for (const [x, y] of tips) { const n = L.leaves === 1 ? 7 : lt === 'needle' ? 11 : 7; for (let i = 0; i < n; i++) { const a = -1.57 + (i - (n - 1) / 2) * (lt === 'needle' ? 0.35 : 0.7) + (rnd() - 0.5) * 0.4 + sw * 0.08; leaf(g, lt, x, y, a, lr * (0.85 + 0.4 * rnd()), lc, (rnd() - 0.5) * 0.3); } }
    if (!bare) for (const [x, y] of tips) bearing(g, L.repro, x, y - lr * 0.6, lr * 2, col, rnd, S);
    g.restore();
  }
  /**
   * Draw one fungus from its parts at the origin (ground level, centre): threads in the soil (L.roots), a stalk, a cap, and under a gilled cap its gills.
   * mode: 'rot' (brown), 'myco' (violet, joined to roots), 'para' (red-spotted). o: { view: 'side'|'top', seed, age }.
   */
  function fungus(g, L, mode, col, s, t, o) {
    o = o || {}; L = Object.assign({ roots: 0, stalk: 0, cap: 0, digest: 0 }, L || {});
    const rnd = rng(o.seed || 1), top = o.view === 'top', grow = o.age === undefined ? 1 : clamp(0.3 + 0.7 * o.age, 0.3, 1);
    const sh = [0, 0.12, 0.28][L.stalk] || 0, SH = [0.02, 0.28, 0.5][L.stalk] * s * grow, CW = [0.06, 0.12, 0.24, 0.3][L.cap] * s * grow, CH = [0, 0.07, 0.11, 0.1][L.cap] * s * grow;
    const tone = mode === 'para' ? [col[0] * 0.5 + 110, col[1] * 0.6 + 20, col[2] * 0.6 + 20] : mode === 'myco' ? [col[0] * 0.6 + 70, col[1] * 0.5 + 40, col[2] * 0.6 + 90] : [col[0] * 0.7 + 50, col[1] * 0.6 + 40, col[2] * 0.5 + 25];
    g.save(); g.lineCap = 'round';
    if (top) {
      const R = Math.max(2, CW * 0.55 + s * 0.03);
      g.fillStyle = 'rgba(0,0,0,.2)'; g.beginPath(); g.ellipse(R * 0.2, R * 0.25, R * 1.05, R * 0.9, 0, 0, 7); g.fill();
      if (L.cap === 0) { g.strokeStyle = rgb(tone, 0.15); g.lineWidth = 1.2; for (let i = 0; i < 9; i++) { const a = i * 0.7 + rnd(), r = R * (0.5 + rnd()); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(Math.cos(a + 0.4) * r * 0.6, Math.sin(a + 0.4) * r * 0.6, Math.cos(a) * r, Math.sin(a) * r); g.stroke(); } }
      else { g.fillStyle = rgb(tone, 0); g.strokeStyle = rgb(tone, -0.4); g.lineWidth = 1; g.beginPath(); g.arc(0, 0, R, 0, 7); g.fill(); g.stroke(); g.fillStyle = rgb(tone, 0.25); g.beginPath(); g.arc(-R * 0.2, -R * 0.2, R * 0.45, 0, 7); g.fill();
        if (mode === 'para') { g.fillStyle = 'rgba(255,245,230,.9)'; for (let i = 0; i < 6; i++) { const a = i * 1.1, r = R * 0.6 * rnd(); g.beginPath(); g.arc(Math.cos(a) * r, Math.sin(a) * r, R * 0.1, 0, 7); g.fill(); } } }
      g.restore(); return; }
    g.strokeStyle = 'rgba(90,70,50,.55)'; g.lineWidth = 1; g.beginPath(); g.moveTo(-s * 0.5, 0); g.lineTo(s * 0.5, 0); g.stroke();
    if (o.roots !== false) { g.strokeStyle = 'rgba(235,225,205,.8)'; g.lineWidth = 0.9; const n = 4 + 3 * L.roots, rd = [0.05, 0.1, 0.18, 0.3][L.roots] * s;
      const th = (x, y, a, len, dep) => { const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len; g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke(); if (dep > 0) { th(x2, y2, a + 0.6, len * 0.6, dep - 1); th(x2, y2, a - 0.5, len * 0.6, dep - 1); } };
      for (let i = 0; i < n; i++) th((rnd() - 0.5) * CW * 0.3, 0, 1.2 + (i / n) * 0.8 + (i % 2 ? 0.3 : -0.3) * (rnd() - 0.2), rd * (0.5 + 0.6 * rnd()), L.roots > 1 ? 1 : 0);
      if (mode === 'myco') { g.strokeStyle = 'rgba(190,140,220,.9)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(0, rd * 0.4); g.lineTo(s * 0.34, rd * 0.7); g.stroke(); } }
    if (L.cap === 0) { g.fillStyle = rgb(tone, 0.1); g.beginPath(); g.ellipse(0, -s * 0.015, s * 0.07 + CW, s * 0.025, 0, 0, 7); g.fill(); if (L.stalk) { g.strokeStyle = rgb(tone, 0.4); g.lineWidth = Math.max(1, s * 0.015); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -SH); g.stroke(); g.fillStyle = rgb(tone, 0.5); g.beginPath(); g.arc(0, -SH, Math.max(1.5, s * 0.02), 0, 7); g.fill(); } g.restore(); return; }
    const sw = Math.max(1.5, s * (0.02 + 0.015 * L.stalk)); if (L.stalk) { g.fillStyle = rgb(tone, 0.5); g.strokeStyle = rgb(tone, -0.1); g.lineWidth = 0.7; g.beginPath(); g.moveTo(-sw, 0); g.lineTo(-sw * 0.7, -SH); g.lineTo(sw * 0.7, -SH); g.lineTo(sw, 0); g.closePath(); g.fill(); g.stroke(); }
    const cy = -SH; g.fillStyle = rgb(tone, 0); g.strokeStyle = rgb(tone, -0.4); g.lineWidth = 0.9;
    if (o.studio && L.cap === 3) {
      // A foreshortened underside, with radial gills converging at the stalk.
      g.fillStyle = rgb(tone,-.45);
      g.beginPath(); g.ellipse(0,cy,CW,CH*.92,0,0,Math.PI*2); g.fill();
      g.strokeStyle = '#ffe1ad'; g.lineWidth = Math.max(.55,CW*.045);
      for (let i=1;i<14;i++) {
        const a = Math.PI*i/14;
        g.beginPath(); g.moveTo(Math.cos(a)*sw*.6,cy);
        g.lineTo(Math.cos(a)*CW*.96,cy+Math.sin(a)*CH*.88); g.stroke();
      }
      const sheen = g.createLinearGradient(-CW,cy-CH,CW,cy);
      sheen.addColorStop(0,rgb(tone,.36)); sheen.addColorStop(.44,rgb(tone,.07)); sheen.addColorStop(1,rgb(tone,-.3));
      g.fillStyle = sheen; g.strokeStyle = rgb(tone,-.35); g.lineWidth = .65;
    } else if (L.cap === 3) { g.strokeStyle = 'rgba(245,235,215,.8)'; g.lineWidth = 0.7; for (let i = -4; i <= 4; i++) { g.beginPath(); g.moveTo(i * CW * 0.2, cy); g.lineTo(i * CW * 0.12, cy + CH * 0.7); g.stroke(); } g.strokeStyle = rgb(tone, -0.4); g.lineWidth = 0.9; }
    g.beginPath(); g.moveTo(-CW, cy); g.quadraticCurveTo(-CW * 0.8, cy - CH * 2.2, 0, cy - CH * 2); g.quadraticCurveTo(CW * 0.8, cy - CH * 2.2, CW, cy); g.quadraticCurveTo(0, cy + CH * 0.5, -CW, cy); g.fill(); g.stroke();
    if (mode === 'para') { g.fillStyle = 'rgba(255,245,230,.9)'; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc((rnd() - 0.5) * CW * 1.1, cy - CH * (0.5 + rnd()), Math.max(0.8, CW * 0.07), 0, 7); g.fill(); } }
    g.restore();
  }
  /** A small portrait of a lineage, for cards: the creature on a soft disc, facing right. */
  function portrait(canvas, L, col, carn) {
    const g = canvas.getContext('2d'),
      w = canvas.width,
      h = canvas.height;
    g.clearRect(0, 0, w, h);
    const grd = g.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2);
    grd.addColorStop(0, 'rgba(255,255,255,.9)');
    grd.addColorStop(1, 'rgba(220,226,232,.6)');
    g.fillStyle = grd;
    g.beginPath();
    g.arc(w / 2, h / 2, w / 2 - 1, 0, 7);
    g.fill();
    g.save();
    g.translate(w * 0.55, h / 2);
    creature(g, L, col, w * 0.16 * (1 + 0.12 * ((L && L.size) || 0)), 0.3, { carn, moving: 0.4 });
    g.restore();
  }
  /* ---- wonders (build 40): great works, drawn at the stage they have reached ---- */
  /**
   * Draw a wonder at the origin (ground level, centre). id: its form (wonders.js); s: width in pixels; o: { progress 0..1 (scaffold and a part-built shape),
   * cond 0..1 (cracks and missing stones as it wears), ruin: true (broken and grey), t: time for the little motion of workers and lamps }.
   */
  function wonder(g, id, s, o) {
    o = o || {};
    const prog = o.progress === undefined ? 1 : clamp(o.progress, 0, 1), cond = o.cond === undefined ? 1 : o.cond, ruin = !!o.ruin, t = o.t || 0;
    const H = s * 0.75, sea = ['shellmound', 'spire', 'reefwall', 'lanes'].includes(id);
    const stone = ruin ? '#a49d8f' : cond < 0.5 ? '#c4bba6' : '#d8cfb8', shade = ruin ? '#7d776b' : '#b3a98f', line = '#3a3226';
    g.save(); g.lineJoin = 'round';
    if (sea) { g.fillStyle = 'rgba(40,110,150,.55)'; g.beginPath(); g.ellipse(0, 4, s * 0.62, s * 0.16, 0, 0, 7); g.fill(); }
    else { g.fillStyle = 'rgba(20,16,10,.22)'; g.beginPath(); g.ellipse(s * 0.05, 3, s * 0.55, s * 0.13, 0, 0, 7); g.fill(); }
    /* part-built or broken: everything is drawn clipped to a height, with a ragged top when it is a ruin */
    const top = ruin ? H * (0.22 + 0.12 * (1 - cond)) : H * (0.08 + 0.92 * prog);
    g.save(); g.beginPath();
    if (ruin) { g.moveTo(-s, 6); g.lineTo(-s, -top); for (let i = 0; i <= 10; i++) g.lineTo(-s + (i / 10) * 2 * s, -top * (0.6 + 0.5 * Math.abs(Math.sin(i * 2.7 + s)))); g.lineTo(s, 6); g.closePath(); } else g.rect(-s, -top, 2 * s, top + 8);
    g.clip();
    g.strokeStyle = line; g.lineWidth = Math.max(1, s * 0.012); g.fillStyle = stone;
    if (id === 'mound' || id === 'shellmound') { g.fillStyle = id === 'mound' ? (ruin ? '#8f9a78' : '#7f9a5e') : '#e9e2d3'; g.beginPath(); g.ellipse(0, 0, s * 0.5, H * 0.55, 0, Math.PI, 0); g.fill(); g.stroke(); g.fillStyle = '#2b241a'; g.fillRect(-s * 0.06, -H * 0.2, s * 0.12, H * 0.2); if (id === 'shellmound') { g.fillStyle = '#f4a6a0'; for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(-s * 0.3 + (i * 0.073 * s) % (s * 0.6), -H * (0.08 + 0.4 * ((i * 37) % 10) / 10 * 0.6), s * 0.02, 0, 7); g.fill(); } } }
    else if (id === 'stones') { const n = 7; for (let i = 0; i < n; i++) { const a = (i / n) * 6.283, x = Math.cos(a) * s * 0.4, y = Math.sin(a) * s * 0.1, h = H * (0.5 + 0.1 * ((i * 5) % 3)); g.fillStyle = i % 2 ? shade : stone; g.fillRect(x - s * 0.035, y - h, s * 0.07, h); g.strokeRect(x - s * 0.035, y - h, s * 0.07, h); } g.fillStyle = shade; g.fillRect(-s * 0.4 - s * 0.05, -H * 0.62, s * 0.18, s * 0.04); }
    else if (id === 'pyramid') { const T = 6; for (let i = 0; i < T; i++) { const w = s * 0.5 * (1 - i / T), y0 = -i * H / T, y1 = -(i + 1) * H / T; g.fillStyle = i % 2 ? shade : stone; g.beginPath(); g.moveTo(-w, y0); g.lineTo(-w + s * 0.5 / T * 0.9, y1); g.lineTo(w - s * 0.5 / T * 0.9, y1); g.lineTo(w, y0); g.closePath(); g.fill(); g.stroke(); } g.fillStyle = '#2b241a'; g.fillRect(-s * 0.03, -H * 0.1, s * 0.06, H * 0.1); }
    else if (id === 'wall' || id === 'reefwall') { const c = id === 'reefwall'; for (const sx of [-0.4, 0.4]) { g.fillStyle = c ? '#e58f82' : stone; g.fillRect(s * sx - s * 0.07, -H * 0.8, s * 0.14, H * 0.8); g.strokeRect(s * sx - s * 0.07, -H * 0.8, s * 0.14, H * 0.8); } g.fillStyle = c ? '#f0a396' : shade; g.fillRect(-s * 0.4, -H * 0.5, s * 0.8, H * 0.5); g.strokeRect(-s * 0.4, -H * 0.5, s * 0.8, H * 0.5); if (!c) { g.fillStyle = stone; for (let i = 0; i < 9; i++) g.fillRect(-s * 0.4 + i * s * 0.1, -H * 0.58, s * 0.06, H * 0.08); g.fillStyle = '#2b241a'; g.fillRect(-s * 0.06, -H * 0.3, s * 0.12, H * 0.3); } else { g.fillStyle = '#f7c1b6'; for (let i = 0; i < 8; i++) { g.beginPath(); g.arc(-s * 0.35 + i * s * 0.1, -H * 0.5, s * 0.04, Math.PI, 0); g.fill(); } } }
    else if (id === 'canal') { g.fillStyle = '#9fb97a'; g.fillRect(-s * 0.55, -H * 0.1, s * 1.1, H * 0.1); g.fillStyle = '#4a89b8'; g.beginPath(); g.moveTo(-s * 0.5, -H * 0.02); g.lineTo(s * 0.5, -H * 0.2); g.lineTo(s * 0.5, -H * 0.1); g.lineTo(-s * 0.5, 4); g.closePath(); g.fill(); g.stroke(); g.fillStyle = stone; g.fillRect(-s * 0.08, -H * 0.3, s * 0.16, H * 0.12); g.strokeRect(-s * 0.08, -H * 0.3, s * 0.16, H * 0.12); }
    else if (id === 'lighthouse') { g.fillStyle = stone; g.beginPath(); g.moveTo(-s * 0.14, 0); g.lineTo(-s * 0.07, -H); g.lineTo(s * 0.07, -H); g.lineTo(s * 0.14, 0); g.closePath(); g.fill(); g.stroke(); g.fillStyle = shade; g.fillRect(-s * 0.1, -H * 0.55, s * 0.2, H * 0.08); g.fillStyle = '#e04b3d'; g.fillRect(-s * 0.1, -H * 0.3, s * 0.2, H * 0.08); if (prog >= 1 && !ruin) { const f = 0.6 + 0.4 * Math.sin(t * 3); g.fillStyle = `rgba(255,224,110,${0.55 * f})`; g.beginPath(); g.arc(0, -H * 1.04, s * 0.18, 0, 7); g.fill(); g.fillStyle = '#ffe38a'; g.beginPath(); g.arc(0, -H * 1.04, s * 0.05, 0, 7); g.fill(); } }
    else if (id === 'colossus') { g.fillStyle = shade; g.fillRect(-s * 0.18, -H * 0.2, s * 0.36, H * 0.2); g.strokeRect(-s * 0.18, -H * 0.2, s * 0.36, H * 0.2); g.fillStyle = stone; g.beginPath(); g.moveTo(-s * 0.1, -H * 0.2); g.lineTo(-s * 0.13, -H * 0.62); g.lineTo(-s * 0.2, -H * 0.8); g.lineTo(-s * 0.08, -H * 0.76); g.lineTo(-s * 0.06, -H * 0.9); g.arc(0, -H * 0.93, s * 0.07, Math.PI, 0); g.lineTo(s * 0.06, -H * 0.76); g.lineTo(s * 0.2, -H * 0.82); g.lineTo(s * 0.13, -H * 0.62); g.lineTo(s * 0.1, -H * 0.2); g.closePath(); g.fill(); g.stroke(); }
    else if (id === 'spire') { g.fillStyle = ruin ? '#9b8d86' : '#e58f82'; const arm = (x, y, a, l, w, d) => { const x2 = x + Math.cos(a) * l, y2 = y + Math.sin(a) * l; g.lineWidth = w; g.strokeStyle = ruin ? '#8b7e78' : '#d9776a'; g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke(); if (d) { arm(x2, y2, a - 0.45, l * 0.66, w * 0.7, d - 1); arm(x2, y2, a + 0.45, l * 0.66, w * 0.7, d - 1); } }; arm(0, 0, -1.57, H * 0.45, s * 0.07, 3); arm(-s * 0.15, 0, -1.9, H * 0.3, s * 0.05, 2); arm(s * 0.15, 0, -1.25, H * 0.3, s * 0.05, 2); }
    else if (id === 'lanes') { g.fillStyle = 'rgba(70,140,190,.8)'; g.fillRect(-s * 0.55, -H * 0.05, s * 1.1, H * 0.08); for (let i = -2; i <= 2; i++) { g.strokeStyle = '#6b5030'; g.lineWidth = Math.max(1, s * 0.015); g.beginPath(); g.moveTo(i * s * 0.22, 0); g.lineTo(i * s * 0.22, -H * 0.55); g.stroke(); if (prog >= 1 && !ruin) { g.fillStyle = `rgba(255,220,110,${0.6 + 0.3 * Math.sin(t * 3 + i)})`; g.beginPath(); g.arc(i * s * 0.22, -H * 0.58, s * 0.04, 0, 7); g.fill(); } } }
    g.restore();
    if (!ruin && prog < 1) { /* scaffold of poles, and workers carrying */
      g.strokeStyle = '#7a5a32'; g.lineWidth = Math.max(1, s * 0.012); const sx = s * 0.5; for (const x of [-sx, -sx * 0.4, sx * 0.4, sx]) { g.beginPath(); g.moveTo(x, 4); g.lineTo(x, -top - H * 0.12); g.stroke(); }
      for (let y = 0.25; y < 1; y += 0.3) { g.beginPath(); g.moveTo(-sx, -top * y - 4); g.lineTo(sx, -top * y - 4); g.stroke(); }
      g.fillStyle = '#3a2f22'; for (let i = 0; i < 6; i++) { const f = (t * 0.2 + i / 6) % 1; g.beginPath(); g.arc(-s * 0.7 + f * s * 1.4, 4 + (i % 2) * 5, Math.max(1.4, s * 0.016), 0, 7); g.fill(); } }
    if (!ruin && cond < 0.55) { g.strokeStyle = 'rgba(40,32,22,.7)'; g.lineWidth = 1; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(-s * 0.2 + i * s * 0.13, -H * 0.2); g.lineTo(-s * 0.17 + i * s * 0.13, -H * 0.35); g.lineTo(-s * 0.22 + i * s * 0.13, -H * 0.5); g.stroke(); } }
    g.restore();
  }
  /** A portrait of any lineage: an animal, a plant or a fungus, from its parts. sp: the lineage as the planet keeps it. */
  function portraitOf(canvas, sp) {
    if (!sp) return;
    if (sp.animal) return portrait(canvas, sp.L, sp.color, sp.diet === 'carn');
    const g = canvas.getContext('2d'), w = canvas.width, h = canvas.height;
    g.clearRect(0, 0, w, h); const grd = g.createLinearGradient(0, 0, 0, h); grd.addColorStop(0, 'rgba(226,238,250,.95)'); grd.addColorStop(0.72, 'rgba(236,244,236,.9)'); grd.addColorStop(0.72, 'rgba(176,150,120,.55)'); grd.addColorStop(1, 'rgba(150,126,100,.6)');
    g.fillStyle = grd; g.beginPath(); (g.roundRect ? g.roundRect(1, 1, w - 2, h - 2, w * 0.14) : g.rect(1, 1, w - 2, h - 2)); g.fill();
    g.save(); g.translate(w / 2, h * 0.72); const s = h * 0.62;
    if (sp.fungus) fungus(g, sp.L, sp.mode, sp.color, s, 0.3, { seed: sp.id }); else plant(g, sp.L, sp.leafType, sp.color, s, 0.3, { seed: sp.id, wind: 0 });
    g.restore();
  }
  // Replay the visible pose only on a tap. One reusable pixel, no full-screen hit canvas.
  let sample;
  function bodyPixel(draw, pose, x, y) {
    if (Math.abs(x-pose.x)>pose.r*6+4 || Math.abs(y-pose.y)>pose.r*6+4) return false;
    if (!sample) {
      const c = document.createElement('canvas');
      c.width = c.height = 1;
      sample = c.getContext('2d',{willReadFrequently:true});
    }
    sample.clearRect(0,0,1,1);
    sample.save();
    sample.translate(pose.x-Math.floor(x),pose.y-Math.floor(y));
    if (pose.angle) sample.rotate(pose.angle);
    if (pose.flip) sample.scale(-1,1);
    draw(sample,pose.L,pose.color,pose.r,pose.t,{...pose.options,hitOnly:true});
    sample.restore();
    return sample.getImageData(0,0,1,1).data[3]>8;
  }
  const api = { bodyPixel, profile, creature, portrait, portraitOf, plant, fungus, wonder, rgb };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Art = api;
})(typeof window !== 'undefined' ? window : globalThis);
