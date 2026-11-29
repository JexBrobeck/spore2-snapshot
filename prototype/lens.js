/* UI-001-P1 — the lineage lens study.
 *
 * Stand-alone. No game code, no simulation, no save. It reads window.LENS, written by prototype/extract.js from one
 * fixture, and draws four views of the same data so they can be compared:
 *   A  the planet as the game shows it today (biome colour, sea depth, ice, relief) — aggregates only
 *   B  every lineage at once, by its own range
 *   C  one selected lineage: its range, its descendants' ranges, its recorded ancestry and its 40-year history
 *   D  the same selection on a turning sphere
 * Nothing here is connected to the game. It cannot change a world.
 */
'use strict';
(function () {
  const L = window.LENS;
  if (!L) { document.body.innerHTML = '<p style="padding:2em;font:16px system-ui">lens-data.js is missing. Run: node prototype/extract.js ancient.s2w.txt</p>'; return; }

  const W = L.meta.W, H = L.meta.H, N = W * H;
  const $ = id => document.getElementById(id);
  const dec = (s, C) => { const b = atob(s), buf = new ArrayBuffer(b.length), u = new Uint8Array(buf); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new C(buf); };
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const css = c => 'rgb(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ')';
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const grey = (c, t) => { const g = 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2]; return mix(c, [g, g, g], t); };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const fmt = v => v >= 10000 ? (v / 1000).toFixed(1) + 'k' : v >= 100 ? Math.round(v) : v >= 1 ? v.toFixed(0) : v ? v.toFixed(2) : '0';

  const elev = dec(L.fields.elev, Int16Array), ice = dec(L.fields.ice, Uint8Array), biome = dec(L.fields.biome, Uint8Array);
  const covers = new Map(); for (const r of L.rows) covers.set(r.id, dec(r.cover, Uint8Array));
  const byId = new Map(L.rows.map(r => [r.id, r]));
  const kidsOf = id => L.rows.filter(r => r.parent === id);
  let sel = null, dragging = false, dragX = 0, globeOff = -1, globeSel = null, globeDirty = true, msN = 0, msSum = 0;

  /* ---------- a base picture of the world: what the game's Biomes layer shows, approximated ---------- */
  const relief = new Float32Array(N);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const k = j * W + i; if (elev[k] <= 0) continue;
    const e = q => Math.max(0, elev[q]);
    const dx = e(j * W + (i + 1) % W) - e(j * W + (i + W - 1) % W);
    const dy = (j < H - 1 ? e(k + W) : e(k)) - (j > 0 ? e(k - W) : e(k));
    relief[k] = clamp((dx + dy) / 3200, -0.32, 0.32);
  }
  const base = new Uint8Array(N * 3);
  for (let k = 0; k < N; k++) {
    const bio = L.biomes[biome[k]] || { color: [120, 120, 110] };
    let c = bio.color.slice();
    if (elev[k] <= 0) { const dep = clamp(-elev[k] / 5000, 0, 1); c = [c[0] * (1.12 - 0.3 * dep), c[1] * (1.12 - 0.28 * dep), c[2] * (1.08 - 0.2 * dep)]; }
    const f = 1 + relief[k]; c = [c[0] * f, c[1] * f, c[2] * f];
    c = mix(c, [238, 243, 247], ice[k] / 255 * 0.88);
    base[k * 3] = clamp(c[0], 0, 255); base[k * 3 + 1] = clamp(c[1], 0, 255); base[k * 3 + 2] = clamp(c[2], 0, 255);
  }
  const baseRGB = k => [base[k * 3], base[k * 3 + 1], base[k * 3 + 2]];

  /* ---------- offscreen rasters at the simulation's own resolution ---------- */
  const raster = () => { const cv = document.createElement('canvas'); cv.width = W; cv.height = H; return cv; };
  const ra = raster(), rb = raster(), rc = raster();
  const ctxA = ra.getContext('2d'), ctxB = rb.getContext('2d'), ctxC = rc.getContext('2d');
  const imgA = ctxA.createImageData(W, H), imgB = ctxB.createImageData(W, H), imgC = ctxC.createImageData(W, H);
  const put = (img, k, c, a) => { const o = k * 4; img.data[o] = c[0]; img.data[o + 1] = c[1]; img.data[o + 2] = c[2]; img.data[o + 3] = a === undefined ? 255 : a; };

  function paintA() { for (let k = 0; k < N; k++) put(imgA, k, baseRGB(k)); ctxA.putImageData(imgA, 0, 0); }

  /* every lineage at once: its own colour, weighted by its cover of that cell */
  const allCov = L.rows.map(r => ({ color: r.color, cov: covers.get(r.id) }));
  function paintB(id) {
    for (let k = 0; k < N; k++) {
      let c = grey(baseRGB(k), 0.6);
      for (const r of allCov) { const v = r.cov[k]; if (v > 6) c = mix(c, r.color, (v / 255) * 0.9); }
      put(imgB, k, c);
    }
    if (id && byId.get(id)) {
      const cov = covers.get(id), col = byId.get(id).color;
      for (let k = 0; k < N; k++) {
        if (cov[k] < 6) continue;
        const i = k % W, j = (k / W) | 0;
        const edge = cov[j * W + (i + 1) % W] < 6 || cov[j * W + (i + W - 1) % W] < 6 || (j > 0 && cov[k - W] < 6) || (j < H - 1 && cov[k + W] < 6);
        put(imgB, k, edge ? [255, 246, 220] : mix(col, [255, 255, 255], 0.15));
      }
    }
    ctxB.putImageData(imgB, 0, 0);
  }

  /* one lineage: its own range strong, its descendants' ranges faint, everything else grey */
  function paintC(id) {
    const row = byId.get(id), covSel = covers.get(id);
    const desc = []; const walk = pid => { for (const q of kidsOf(pid)) { desc.push({ color: q.color, cov: covers.get(q.id) }); walk(q.id); } };
    if (id) walk(id);
    for (let k = 0; k < N; k++) {
      let c = grey(baseRGB(k), 0.84);
      for (const d of desc) { const v = d.cov[k]; if (v > 6) c = mix(c, d.color, (v / 255) * 0.5); }
      if (covSel && covSel[k] > 6 && row) c = mix(c, row.color, 0.32 + 0.62 * covSel[k] / 255);
      put(imgC, k, c);
    }
    if (covSel && row) { /* stronghold: where its cover is greatest — not an origin, because origin is not recorded */
      let best = -1, bv = 0; for (let k = 0; k < N; k++) if (covSel[k] > bv) { bv = covSel[k]; best = k; }
      if (best >= 0) for (const [di, dj] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) { const i = (best % W + di + W) % W, j = clamp(((best / W) | 0) + dj, 0, H - 1); put(imgC, j * W + i, [255, 250, 235]); }
    }
    ctxC.putImageData(imgC, 0, 0);
  }

  /* ---------- visible canvases ---------- */
  function fit(cv, aspect) {
    const dpr = clamp(window.devicePixelRatio || 1, 1, 2);
    const w = Math.max(160, Math.round(cv.clientWidth * dpr)), h = Math.round(w * (aspect === undefined ? 0.5 : aspect));
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    return cv.getContext('2d');
  }
  function blit(cv, src, towns) {
    const g = fit(cv, 0.5);
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    g.clearRect(0, 0, cv.width, cv.height); g.drawImage(src, 0, 0, cv.width, cv.height);
    if (!towns) return;
    const sx = cv.width / W, sy = cv.height / H;
    for (const t of L.towns) {
      const i = t.k % W, j = (t.k / W) | 0;
      g.fillStyle = 'rgba(20,14,6,.75)'; g.beginPath(); g.arc((i + 0.5) * sx, (j + 0.5) * sy, Math.max(2.4, sx), 0, 7); g.fill();
      g.fillStyle = 'rgba(255,214,120,.95)'; g.beginPath(); g.arc((i + 0.5) * sx, (j + 0.5) * sy, Math.max(1.5, sx * 0.62), 0, 7); g.fill();
    }
  }

  function drawAll() {
    const t0 = performance.now();
    paintB(sel); paintC(sel);
    blit($('mapNow'), ra, true);
    blit($('mapAll'), rb, true);
    blit($('mapSel'), rc, false);
    globeDirty = true; drawGlobe();
    const dt = performance.now() - t0; msN++; msSum += dt;
    $('cost').textContent = 'draw ' + dt.toFixed(1) + ' ms · mean ' + (msSum / msN).toFixed(1) + ' ms over ' + msN + ' redraws';
  }

  /* ---------- the globe: rotation about the pole, shading by depth, a terminator ---------- */
  const GS = 300, gcv = document.createElement('canvas'); gcv.width = gcv.height = GS;
  const gctx = gcv.getContext('2d'), gimg = gctx.createImageData(GS, GS);
  const gIdx = new Int32Array(GS * GS), gShade = new Float32Array(GS * GS), gLon = new Int32Array(GS * GS), gRow = new Int32Array(GS * GS);
  for (let py = 0; py < GS; py++) for (let px = 0; px < GS; px++) {
    const x = (px + 0.5) / GS * 2 - 1, y = 1 - (py + 0.5) / GS * 2, r2 = x * x + y * y, p = py * GS + px;
    if (r2 > 1) { gIdx[p] = -1; continue; }
    const z = Math.sqrt(1 - r2), lat = Math.asin(clamp(y, -1, 1)), lon = Math.atan2(x, z);
    gIdx[p] = p;
    gLon[p] = Math.floor((((lon + Math.PI) / (2 * Math.PI)) % 1 + 1) % 1 * W) % W;
    gRow[p] = clamp(Math.floor((Math.PI / 2 - lat) / Math.PI * H), 0, H - 1);
    gShade[p] = 0.35 + 0.65 * Math.pow(z, 0.5);
  }
  let rot = 0;
  const spin = !(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const covList = L.rows.map(r => ({ color: r.color, cov: covers.get(r.id) }));

  function drawGlobe(force) {
    const off = ((Math.floor(rot / (2 * Math.PI) * W) % W) + W) % W;
    if (!force && !globeDirty && off === globeOff && sel === globeSel) { present(); return; }
    const row = sel ? byId.get(sel) : null, covSel = sel ? covers.get(sel) : null;
    for (let p = 0; p < GS * GS; p++) {
      if (gIdx[p] < 0) { gimg.data[p * 4 + 3] = 0; continue; }
      const k = gRow[p] * W + (gLon[p] + off) % W;
      let c = baseRGB(k);
      if (covSel) { const v = covSel[k]; if (v > 6) c = mix(c, row ? row.color : [255, 255, 255], 0.3 + 0.7 * v / 255); }
      else { for (const r of covList) { const v = r.cov[k]; if (v > 6) c = mix(c, r.color, (v / 255) * 0.75); } }
      const px = p % GS, nx = (px + 0.5) / GS * 2 - 1, ny = ((p / GS | 0) + 0.5) / GS * 2 - 1;
      const z = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
      const lit = clamp(0.2 + 0.9 * Math.max(0, -(nx * 0.5 + ny * 0.7) * 0.45 + z * 0.6), 0.1, 1.12);
      const s = gShade[p] * lit, o = p * 4;
      gimg.data[o] = clamp(c[0] * s, 0, 255); gimg.data[o + 1] = clamp(c[1] * s, 0, 255); gimg.data[o + 2] = clamp(c[2] * s, 0, 255); gimg.data[o + 3] = 255;
    }
    gctx.putImageData(gimg, 0, 0);
    globeOff = off; globeSel = sel; globeDirty = false;
    present();
  }
  function present() {
    const cv = $('globe'), g = fit(cv, 1), R = Math.min(cv.width, cv.height) * 0.46, cx = cv.width / 2, cy = cv.height / 2;
    g.fillStyle = '#060a12'; g.fillRect(0, 0, cv.width, cv.height);
    g.save(); g.translate(cx, cy); g.drawImage(gcv, -R, -R, 2 * R, 2 * R); g.restore();
    g.strokeStyle = 'rgba(140,190,255,.28)'; g.lineWidth = Math.max(2, R * 0.02); g.beginPath(); g.arc(cx, cy, R, 0, 7); g.stroke();
  }
  let lastT = 0;
  (function animate(now) {
    const dt = lastT ? Math.min(120, now - lastT) : 16; lastT = now;
    if (spin && !dragging) rot += dt * 0.00012;
    if (sel || spin) drawGlobe(false);
    requestAnimationFrame(animate);
  })(0);

  /* ---------- the record of the selected lineage ---------- */
  function historyOf(row) {
    const out = [];
    for (const h of L.hist) {
      if (row.kind === 'animal') { const v = h.a && h.a[row.id]; if (v) out.push({ y: h.y, v: v[0], unit: 'animals' }); }
      else if (row.kind === 'plant') { const v = h.pl && h.pl[row.id]; if (v !== undefined) out.push({ y: h.y, v: v * 100, unit: '% of the land' }); }
      else { const v = h.f && h.f[row.id]; if (v !== undefined) out.push({ y: h.y, v: v * 100, unit: '% of the land' }); }
    }
    return out;
  }
  function spark(row) {
    const cv = $('spark'), g = fit(cv, 0.16), d = historyOf(row), w = cv.width, h = cv.height;
    if ($('sparkcap')) $('sparkcap').innerHTML = 'Recorded ' + (row.kind === 'animal' ? 'population' : 'share of the land') + ' — ' + (d.length ? 'the last ' + d.length + ' saved years (' + d[0].y + '–' + d[d.length - 1].y + ')' : 'no record for this line') + '.';
    g.clearRect(0, 0, w, h);
    g.strokeStyle = 'rgba(255,255,255,.13)'; g.lineWidth = 1;
    for (let i = 1; i < 4; i++) { const y = h * i / 4; g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    if (d.length < 2) { g.fillStyle = 'rgba(255,255,255,.5)'; g.font = '12px system-ui,sans-serif'; g.fillText('no record for this line in the saved years', 8, h / 2); return; }
    const vs = d.map(x => x.v), lo = Math.min.apply(null, vs), hi = Math.max.apply(null, vs), span = hi - lo || 1;
    g.beginPath();
    d.forEach((x, i) => { const px = i / (d.length - 1) * (w - 2) + 1, py = h - 8 - (x.v - lo) / span * (h - 20); i ? g.lineTo(px, py) : g.moveTo(px, py); });
    g.strokeStyle = css(row.color); g.lineWidth = 2; g.stroke();
    g.lineTo(w, h); g.lineTo(0, h); g.closePath();
    g.fillStyle = 'rgba(' + (row.color[0] | 0) + ',' + (row.color[1] | 0) + ',' + (row.color[2] | 0) + ',.2)'; g.fill();
    g.fillStyle = 'rgba(255,255,255,.6)'; g.font = '11px system-ui,sans-serif';
    g.fillText(String(d[0].y), 3, 12); g.textAlign = 'right'; g.fillText(String(d[d.length - 1].y), w - 3, 12); g.textAlign = 'left';
    g.fillText(fmt(hi) + ' ' + d[d.length - 1].unit, 3, h - 4);
  }

  /* ---------- ancestry, descendants, facts ---------- */
  function chain(row) {
    const anc = []; let a = row, guard = 0;
    while (a && a.parent && guard++ < 40) { const p = byId.get(a.parent); if (!p) { if (a.parentName) anc.push({ name: a.parentName, gone: true }); break; } anc.push(p); a = p; }
    if (!anc.length && row.parentName) anc.push({ name: row.parentName, gone: true });
    return anc.reverse();
  }
  function descendants(id) {
    const out = []; const walk = (pid, d) => { for (const q of kidsOf(pid)) { out.push({ row: q, d }); walk(q.id, d + 1); } }; walk(id, 1); return out;
  }
  function card(row) {
    const anc = chain(row), des = descendants(row.id), h = historyOf(row);
    $('card').innerHTML =
      '<div class="sub">' + esc(row.kind) + (row.latin ? ' · <i>' + esc(row.latin) + '</i>' : '') + '</div>' +
      '<h2><i class="sw" style="background:' + css(row.color) + '"></i>' + esc(row.name) + '</h2>' +
      '<p class="traits">' + (row.traits || []).map(esc).join(' · ') + '</p>' +
      '<div class="figs"><div><small>population</small><b>' + fmt(row.pop) + '</b></div>' +
      '<div><small>share of the planet</small><b>' + (row.share * 100).toFixed(1) + '%</b></div>' +
      '<div><small>energy</small><b>' + (row.cost !== undefined ? row.cost + ' / ' + row.cap : '—') + '</b></div>' +
      '<div><small>recorded years</small><b>' + (h.length ? h[0].y + '–' + h[h.length - 1].y : 'none') + '</b></div></div>' +
      '<h3>Ancestry, as recorded</h3>' +
      (anc.length
        ? '<div class="chain">' + anc.map(a => a.gone
          ? '<span class="chip gone" title="The simulation drops a lineage when it dies out, so only its name survives — on its child">' + esc(a.name) + ' · gone</span>'
          : '<button class="chip" data-sel="' + a.id + '">' + esc(a.name) + '</button>').join('<span class="arrow">›</span>') + '</div>'
        : '<p class="note">No parent is recorded: this is one of the world\'s first lines.</p>') +
      '<h3>Descendants</h3>' +
      (des.length
        ? '<div class="kids">' + des.slice(0, 14).map(d => '<button class="chip k' + Math.min(3, d.d) + '" data-sel="' + d.row.id + '">' + esc(d.row.name) + ' <em>' + (d.row.kind === 'animal' ? fmt(d.row.pop) : (d.row.share * 100).toFixed(1) + '%') + '</em></button>').join('') + (des.length > 14 ? '<span class="note">and ' + (des.length - 14) + ' more</span>' : '') + '</div>'
        : '<p class="note">No living line has split from it: it is a single line.</p>') +
      '<button class="follow" id="follow">Follow this line</button>';
    $('follow').addEventListener('click', () => { $('marked').textContent = 'Following ' + row.name + ' — in this study only; the game is untouched.'; $('marked').classList.add('on'); });
  }

  /* ---------- selection ---------- */
  function select(id) {
    sel = id; globeDirty = true;
    const row = byId.get(id);
    drawAll();
    if (row) { card(row); spark(row); } else { $('card').innerHTML = '<p class="note">Select a lineage.</p>'; }
    for (const b of document.querySelectorAll('#list button')) b.classList.toggle('on', +b.dataset.sel === id);
  }
  function list() {
    const order = { animal: 0, plant: 1, fungus: 2 };
    $('list').innerHTML = L.rows.slice().sort((a, b) => order[a.kind] - order[b.kind] || (b.pop || b.share) - (a.pop || a.share))
      .map(r => '<button data-sel="' + r.id + '"><i class="sw" style="background:' + css(r.color) + '"></i><span>' + esc(r.name) + '</span><em>' + (r.kind === 'animal' ? fmt(r.pop) : (r.share * 100).toFixed(1) + '%') + '</em></button>').join('');
  }
  document.addEventListener('click', ev => { const b = ev.target.closest('[data-sel]'); if (b) select(+b.dataset.sel); });

  /* ---------- drag to turn the globe ---------- */
  const gc = $('globe');
  gc.addEventListener('pointerdown', ev => { dragging = true; dragX = ev.clientX; try { gc.setPointerCapture(ev.pointerId); } catch (e) { } });
  gc.addEventListener('pointermove', ev => { if (!dragging) return; rot += (ev.clientX - dragX) * 0.006; dragX = ev.clientX; drawGlobe(false); });
  gc.addEventListener('pointerup', () => { dragging = false; });
  gc.addEventListener('pointercancel', () => { dragging = false; });

  /* ---------- the audit strip: what the data can and cannot support ---------- */
  function audit() {
    const a = L.audit, rows = [
      ['Lineages in the saved world', a.canopy, 'each with a full 144 × 72 range array — enough for the range lens'],
      ['Longest recorded ancestry chain', a.chains + ' generations', 'a lineage is dropped when it dies out, so its children keep only its name'],
      ['Lineages whose parent is gone', a.deadStops, 'shown as a name-only ghost in the ancestry'],
      ['First lines with no parent', a.roots, 'the world\'s beginnings, correctly shown as roots'],
      ['Yearly records kept', a.histYears, 'population for animals, share for plants and fungi — a 40-year sparkline'],
      ['Animal extinctions', a.deaths.animal, 'the world counted them; ' + L.extinct.length + ' still have a named ledger entry, because the ledger is trimmed'],
      ['Plant extinctions', a.deaths.plant, 'counted only — no name, no year, so they cannot be drawn'],
      ['Fungus extinctions', a.deaths.fungus, 'counted only — no name, no year'],
      ['Deaths with a name', a.named + ' of ' + (a.deaths.animal + a.deaths.plant + a.deaths.fungus), 'the rest are numbers, not histories'],
      ['Range history', 'none', 'only the current cover is stored: expansion and contraction over time cannot be shown']
    ];
    $('audit').innerHTML = rows.map(r => '<tr><td>' + esc(r[0]) + '</td><td class="v">' + r[1] + '</td><td>' + esc(r[2]) + '</td></tr>').join('');
    $('extinct').innerHTML = '<li class="note" style="border:0;padding-bottom:6px">' + L.extinct.length + ' named, of ' + a.deaths.animal + ' animal deaths</li>' +
      (L.extinct.length
        ? L.extinct.map(e => '<li>' + esc(e.name) + ' <em>year ' + e.y + (e.share !== undefined ? ' · ' + (e.share * 100).toFixed(2) + '% at the end' : '') + '</em></li>').join('')
        : '<li class="note">No animal extinction entry survives in the ledger.</li>');
  }

  /* ---------- start ---------- */
  const m = L.meta, name = (m.planet && m.planet !== 'this world') ? m.planet : m.fixture.replace(/\.s2w\.txt$/, '');
  $('title').textContent = name + ' — year ' + m.year + (m.geoYears ? ' · ' + (m.geoYears / 1e6).toFixed(2) + ' Myr' : '');
  $('sub').textContent = L.rows.length + ' lineages · ' + L.towns.length + ' towns · ' + m.W + ' × ' + m.H + ' cells · read from ' + m.fixture + ' · drawn in this page only';
  paintA(); audit(); list();
  /* a hook for review scripts: the same function the lineage list calls */
  window.__lensSelect = select;
  const first = L.rows.filter(r => r.kind === 'animal').sort((a, b) => b.pop - a.pop)[0] || L.rows[0];
  if (first) select(first.id);
  window.addEventListener('resize', () => { drawAll(); if (byId.get(sel)) spark(byId.get(sel)); });
})();
