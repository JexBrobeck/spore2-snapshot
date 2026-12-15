/* closeview.js — build 60: part of the game page, moved out of index.html.
   The close-up of one tile, the cell stage, and talking with an animal (the ask box).
   Contract — Owns: patch (the close-up), cellStage, the ask box and the conversation with a remarkable person.
   Reads: game.js state; CloseUp, Cells, Speech, Persons. Runs: only while the close-up or cell view is open.
   The parts share one scope: they are classic scripts loaded in order by the page (see index.html, BOOT), so a name declared here is visible to the parts after it.
   The order is load-bearing: game, render, closeview, places, ui, input, powers, view, loop. */
'use strict';
  // ---- close-up: one tile, with every animal an individual that thinks with its own neural network ----
  let patch = null;
  const SENSES = PlanetSim.SENSES.map(x => x.name);
  const memLine = m => { const bits = [], ago = x => x < 1 ? 'just now' : Math.round(x) + ' s ago';
    if (m.food) bits.push(`${m.food.what && m.food.what !== 'food' ? 'a ' + m.food.what : 'food'} it saw ${ago(m.food.ago)}, ${m.food.way}`);
    if (m.ground) bits.push(`good ground to the ${m.ground.way} where it has eaten ${m.ground.meals} time${m.ground.meals > 1 ? 's' : ''}`);
    if (m.call) bits.push(`#${m.call.by} calling ${ago(m.call.ago)}: ${m.call.danger ? 'a ' + m.call.what + ' coming' : m.call.what + ' to catch'}`);
    if (m.trust && m.trust.length) bits.push(`trusts the word of ${m.trust.map(i => '#' + i).join(', ')}`); if (m.doubts && m.doubts.length) bits.push(`doubts ${m.doubts.map(i => '#' + i).join(', ')}`);
    const calls = m.canCall ? ` Called out ${m.callsGiven} time${m.callsGiven === 1 ? '' : 's'}, heard ${m.callsHeard}.` : '';
    return bits.length || calls ? `<b>In mind:</b> ${bits.length ? bits.join('; ') + '.' : 'nothing held right now.'}${calls}<br>` : ''; };
  /* ---- the cell stage (cells.js) ---- */
  let cellStage = null, cellInfo = '';
  function openCells() { let k = probeAt ? probeAt.j * planet.W + probeAt.i : -1; if (k < 0 || planet.elev[k] > 0) { let best = -1, bv = -1; for (let q = 0; q < planet.N; q++) if (planet.elev[q] <= 0 && planet.elev[q] > -1500) { const v = (planet.plank ? planet.plank[q] : 0) + Math.cos(planet.lat[(q / planet.W) | 0] * Math.PI / 180); if (v > bv) { bv = v; best = q; } } k = best >= 0 ? best : 0; }
    probeAt = { i: k % planet.W, j: (k / planet.W) | 0 }; cellStage = new Cells.Stage(planet, k); window.__stage = cellStage; }
  function drawCells() {
    const S = cellStage, g = ctx, s = cv.width / S.W, w = cv.width, h = cv.height;
    const grd = g.createLinearGradient(0, 0, 0, h), L = Math.min(1, S.sun); grd.addColorStop(0, `rgb(${40 + 60 * L},${120 + 70 * L},${150 + 50 * L})`); grd.addColorStop(1, '#0b2440'); g.fillStyle = grd; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,255,255,0.05)'; for (let i = 0; i < 30; i++) { const x = (i * 197.3 + S.t * 3) % w, y = (i * 61.7) % h; g.beginPath(); g.arc(x, y, 2 + (i % 4), 0, 7); g.fill(); } // motes drifting
    /* UX01-F3: the water fills the whole stage and the stage's own field keeps its scale in the middle, so nothing is
       stretched; powers.js viewXY subtracts this same offset when a tap or a drag comes in. A 2:1 canvas gives oy 0. */
    const oy = Math.max(0, (cv.height - S.H * s) / 2), fhC = S.H * s;
    /* UX01-F3-F12: the bands above and below the water are not water. They are darkened, so the field's edge is visible and
       a tap that lands in one is answered by powers.js instead of doing nothing. */
    if (oy > 0) { g.fillStyle = 'rgba(4,10,18,0.55)'; g.fillRect(0, 0, w, oy); g.fillRect(0, oy + fhC, w, Math.max(0, h - oy - fhC)); }
    g.save(); g.translate(0, oy);
    for (const f of S.food) { g.fillStyle = f.dead ? 'rgba(170,120,80,0.9)' : 'rgba(220,240,170,0.85)'; g.beginPath(); g.arc(f.x * s, f.y * s, (f.dead ? 2.4 : 1.8) * s, 0, 7); g.fill(); }
    const drawCell = (c, x, y, r, th, mine) => { const n = k => c[k] || 0, R = r * s;
      if (n('flag')) { g.strokeStyle = 'rgba(230,240,255,0.8)'; g.lineWidth = 1.5; for (let f = 0; f < n('flag'); f++) { g.beginPath(); const bx = x * s - Math.cos(th + f * 0.5) * R, by = y * s - Math.sin(th + f * 0.5) * R; g.moveTo(bx, by); for (let q = 1; q <= 8; q++) { const d = q * R * 0.22, wv = Math.sin(S.t * 14 + q) * R * 0.18; g.lineTo(bx - Math.cos(th) * d - Math.sin(th) * wv, by - Math.sin(th) * d + Math.cos(th) * wv); } g.stroke(); } }
      if (n('cilia')) { g.strokeStyle = 'rgba(230,240,255,0.6)'; g.lineWidth = 1; for (let q = 0; q < 14; q++) { const a = q / 14 * 6.283 + Math.sin(S.t * 10 + q) * 0.1; g.beginPath(); g.moveTo(x * s + Math.cos(a) * R, y * s + Math.sin(a) * R); g.lineTo(x * s + Math.cos(a) * R * 1.25, y * s + Math.sin(a) * R * 1.25); g.stroke(); } }
      if (n('ecm')) { g.fillStyle = 'rgba(230,190,130,0.35)'; g.beginPath(); g.arc(x * s, y * s, R * 1.22, 0, 7); g.fill(); }
      g.fillStyle = mine ? 'rgba(235,238,250,0.95)' : 'rgba(215,220,235,0.85)'; g.beginPath(); g.arc(x * s, y * s, R, 0, 7); g.fill();
      g.lineWidth = n('wall') ? Math.max(2, R * 0.18) : 1; g.strokeStyle = n('wall') ? 'rgba(110,140,70,0.95)' : 'rgba(160,170,200,0.9)'; g.stroke();
      const dot = (a, d, rx, ry, col) => { g.fillStyle = col; g.beginPath(); g.ellipse(x * s + Math.cos(a) * R * d, y * s + Math.sin(a) * R * d, rx * R, ry * R, a, 0, 7); g.fill(); };
      if (n('vacuole')) dot(2.4, 0.35, 0.33, 0.28, 'rgba(150,200,240,0.7)');
      for (let q = 0; q < n('chloro'); q++) dot(0.9 + q * 1.4, 0.55, 0.2, 0.12, 'rgba(70,170,70,0.95)');
      for (let q = 0; q < n('mito'); q++) dot(3.6 + q * 1.1, 0.55, 0.17, 0.1, 'rgba(240,150,60,0.95)');
      if (n('lyso')) { dot(5.3, 0.6, 0.07, 0.07, 'rgba(220,70,70,0.9)'); dot(5.6, 0.45, 0.06, 0.06, 'rgba(220,70,70,0.9)'); }
      if (n('golgi')) for (let q = 0; q < 3; q++) dot(1.9, 0.62 - q * 0.08, 0.2, 0.04, 'rgba(120,190,90,0.9)');
      if (n('centrioles')) { dot(4.4, 0.25, 0.09, 0.03, 'rgba(120,120,140,0.9)'); dot(4.6, 0.25, 0.03, 0.09, 'rgba(120,120,140,0.9)'); }
      if (n('toxin')) for (let q = 0; q < 4; q++) dot(q * 1.57 + 0.4, 0.85, 0.06, 0.06, 'rgba(240,210,60,0.95)');
      if (n('eyespot')) dot(th, 0.75, 0.09, 0.09, 'rgba(230,40,40,0.95)');
      if (n('adhesion')) { g.strokeStyle = 'rgba(170,80,170,0.95)'; g.lineWidth = 1.5; for (let q = 0; q < 5; q++) { const a = q * 1.26 + 0.6; g.beginPath(); g.moveTo(x * s + Math.cos(a) * R, y * s + Math.sin(a) * R); g.lineTo(x * s + Math.cos(a) * R * 1.15, y * s + Math.sin(a) * R * 1.15); g.stroke(); } }
      dot(0, 0, 0.3, 0.3, 'rgba(140,60,170,0.95)'); dot(0, 0, 0.13, 0.13, 'rgba(200,110,200,0.95)'); }; // nucleus
    for (const a of S.cells) { if (!a.alive || a.mine) continue; drawCell(a.c, a.x, a.y, a.tr.r, Math.atan2(a.vy, a.vx), false); }
    const me = S.me; if (me.alive) { const th = Math.atan2(me.vy, me.vx), base = Cells.traits(me.colony[0].c, S.o2).r, k = me.colony.length > 1 ? 0.95 : 1; for (const m of me.colony) drawCell(m.c, me.x + m.dx * k, me.y + m.dy * k, base, th, true);
      const R = me.tr.r * s * 1.25 + 6, x = me.x * s, y = me.y * s, q = R * 0.45; g.strokeStyle = '#ffd400'; g.lineWidth = 3; for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { g.beginPath(); g.moveTo(x + sx * R, y + sy * (R - q)); g.lineTo(x + sx * R, y + sy * R); g.lineTo(x + sx * (R - q), y + sy * R); g.stroke(); } } // the yellow brackets mark your cell
    if (S.mark && S.t - S.mark.t < 1) { g.strokeStyle = `rgba(255,255,255,${1 - (S.t - S.mark.t)})`; g.lineWidth = 2; g.beginPath(); g.arc(S.mark.x * s, S.mark.y * s, 8, 0, 7); g.stroke(); }
    g.restore(); g.fillStyle = 'rgba(255,255,255,0.75)'; g.font = `${Math.round(11 * s / 2)}px system-ui`; g.fillText('light ↑', 8, 18); }
  function cellsCard() {
    if (!cellStage) return; const S = cellStage, d = S.describe(), O = Cells.ORGANELLES, pc = v => Math.round(v * 100) + '%';
    let h = `<div class="agent" id="cellcard"><div class="goal">Tap to steer · Eat for energy</div><div>${d.goalText}</div><div class="ebar" title="Energy"><i style="width:${Math.min(100, d.energy * 100).toFixed(0)}%"></i><u style="left:${(d.needToDivide * 100).toFixed(0)}%"></u><span>${d.ready ? 'Energy ' + pc(d.energy) + ' · Ready to divide' : 'Energy ' + pc(d.energy) + ' · divides at ' + pc(d.needToDivide)}</span></div><small class="cstats">${d.cells > 1 ? d.cells + ' cells' : 'One cell'} · health ${pc(d.hp)} · speed ${d.speed.toFixed(0)} · light ${d.light > 0.01 ? '+' + d.light.toFixed(2) + '/s' : 'none'} · upkeep ${d.upkeep.toFixed(2)}/s · tap or drag the water to swim</small>`;
    h += `<b>Evolution points:</b> ${Math.floor(d.points)} (from food) · <b>places used:</b> ${d.used} of ${d.slots}<br><b>Here:</b> reproduction ×${d.rep.toFixed(1)} (divides at ${pc(d.needToDivide)} energy) · mutation ×${d.mut.toFixed(1)} (${d.choices ? d.choices + ' changed daughters to choose from' : 'daughters come out the same'}). Change these with the planet sliders or artifacts.<br>`;
    h += `<b>Its make-up leads toward:</b> ${d.becomes.k ? d.becomes.k + ': ' + d.becomes.why : 'nothing yet: ' + d.becomes.why}.<br>`;
    if (d.ready) { if (!S.offer) S.offer = S.variants(); h += `<b>Ready to divide.</b> Pick the daughter${S.offer.length > 1 ? '' : ' (no mutations here: raise the mutation rate for choices)'}:<div class="vgrid">` + S.offer.map((v, i) => { const t = Cells.traits(v.c, S.o2); return `<button data-variant="${i}">${v.change}<br><small>speed ${t.speed.toFixed(0)} · store ${t.store} · ${Cells.kingdomOf(v.c).k || 'no road'}</small></button>`; }).join('') + '</div>'; }
    else S.offer = null;
    if (d.goal >= 3 && !S.made) h += `<button data-release="1" class="wide">Release your colony onto the planet</button><br>`;
    if (S.releaseMsg) h += `<i>${S.releaseMsg}</i><br>`;
    if (cellInfo) h += `<div class="cinfo"><b>${Cells.ORG[cellInfo].name}:</b> ${Cells.ORG[cellInfo].desc}</div>`;
    h += '<div class="orgs">' + O.map(o => { const n = d.design[o.id] || 0, add = S.canEdit(o.id, 1), rem = S.canEdit(o.id, -1); return `<div class="orow"><button data-oe="${o.id}" data-d="-1" ${rem ? 'disabled' : ''} title="${rem}">−</button><span data-oi="${o.id}"${n ? ' class="has"' : ''}>${o.name.replace(/ \((green|skin)\)/, '')}${n > 1 ? ' ×' + n : ''}<small>${o.id === 'wall' ? 'green · ' : o.id === 'ecm' ? 'skin · ' : ''}${o.cost} pts${n ? ' · have ' + n : ''}</small></span><button data-oe="${o.id}" data-d="1" ${add ? 'disabled' : ''} title="${add}">+</button></div>`; }).join('') + '</div><small>Tap a name to read what it does.</small><br>';
    h += (d.events.length ? '<b>Lately:</b> ' + d.events.slice(0, 3).map(e => e.text).join(' · ') + '<br>' : '') + `<small>${d.wild} wild cells of ${d.kinds} kinds live here and evolve on their own. All of this also happens without you: the planet makes its first plants, fungi and animals in deep time.</small></div>`;
    $('legend').innerHTML = h; }
  $('legend').addEventListener('pointerdown', ev => { if (view !== 'cells' || !cellStage) return;
    const e = ev.target.closest('[data-oe]'); if (e && !e.disabled) { ev.preventDefault(); cellStage.edit(e.dataset.oe, +e.dataset.d); cellInfo = e.dataset.oe; cellStage.offer = null; cellsCard(); return; }
    const i = ev.target.closest('[data-oi]'); if (i) { ev.preventDefault(); cellInfo = cellInfo === i.dataset.oi ? '' : i.dataset.oi; cellsCard(); return; }
    const v = ev.target.closest('[data-variant]'); if (v && cellStage.offer) { ev.preventDefault(); cellStage.divide(cellStage.offer[+v.dataset.variant]); cellStage.offer = null; cellsCard(); return; }
    const rl = ev.target.closest('[data-release]'); if (rl) { ev.preventDefault(); const res = cellStage.release(); cellStage.releaseMsg = res.text; if (res.ok) { planet.computeStats(); lineageList(); readouts(); } cellsCard(); return; } });
  let diveExact = false; /* diving in from the map goes to the very tile you were over, living things or not */
  function openPatch() {
    let k = probeAt ? probeAt.j * planet.W + probeAt.i : -1;
    if (!diveExact && (k < 0 || planet.animTot[k] < 0.02)) { let best = -1, bv = 0.02; for (let q = 0; q < planet.N; q++) { const v = planet.animTot[q] * (planet.elev[q] > 0 ? 1.5 : 1) * (planet.aPred[q] > 0.03 ? 2 : 1); if (v > bv) { bv = v; best = q; } } if (best >= 0 && k < 0) k = best; else if (k < 0) k = (planet.N / 2) | 0; }
    probeAt = { i: k % planet.W, j: (k / planet.W) | 0 }; if (patch && patch.keepMemory) patch.keepMemory(); patch = new CloseUp.Patch(planet, k); window.__patch = patch;
  }
  // Display list lives outside the patch so selection geometry never enters a save.
  const patchDisplays = new WeakMap();
  // Patch units exclude the letterbox. Draw and replay in the same canvas pixel grid,
  // including fractional origin offsets. Only viewXY subtracts oy from the pointer.
  function fieldTransform(width,height) {
    const s = cv.width / width;
    return {s,oy:Math.max(0,(cv.height-height*s)/2)};
  }
  function bodyAt(P,x,y) {
    const drawnBodies = patchDisplays.get(P);
    if (!drawnBodies || !window.Art?.bodyPixel) return null;
    const {s,oy}=fieldTransform(P.W,P.H);
    const px=x*s, py=y*s+oy;
    for (let i=drawnBodies.length-1;i>=0;i--) {
      const p=drawnBodies[i];
      if (p.agent.alive && Art.bodyPixel(Art.creature,p,px,py)) return p.agent;
    }
    return null;
  }
  function drawPatch() {
    const drawnBodies = patchDisplays.get(patch) || [];
    drawnBodies.length=0;
    patchDisplays.set(patch,drawnBodies);
    const P = patch, {s,oy} = fieldTransform(P.W,P.H), k = P.k, bc = BIOMES[planet.biome[k]].color, g = ctx;
    g.fillStyle = P.land ? `rgb(${bc})` : '#1d4f7a'; g.fillRect(0, 0, cv.width, cv.height);
    g.fillStyle = P.land ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.12)'; for (let i = 0; i < 40; i++) { const x = (i * 197.3) % cv.width, y = (i * 113.7) % cv.height; g.beginPath(); g.ellipse(x, y, 46, 18, (i % 5) * 0.4, 0, 7); g.fill(); } // ground texture
    if (P.land) { const tall = [5, 8, 9, 12, 13].includes(planet.biome[k]), dk = `rgb(${bc.map(v => Math.round(v * 0.72)).join(',')})`, lt = `rgb(${bc.map(v => Math.round(Math.min(255, v * 1.18 + 12))).join(',')})`;
      for (let i = 0; i < 90; i++) { const x = (i * 331.7 + 17) % cv.width, y = (i * 211.3 + 41) % cv.height; g.strokeStyle = i % 3 ? dk : lt; g.lineWidth = 1.6; for (let b2 = -1; b2 <= 1; b2++) { g.beginPath(); g.moveTo(x + b2 * 3, y); g.lineTo(x + b2 * 5, y - 7 - (i % 4)); g.stroke(); } } // tufts of growth
      if (tall) for (let i = 0; i < 14; i++) { const ed = i % 4, t0 = (i * 0.618) % 1, x = ed === 0 ? t0 * cv.width : ed === 1 ? cv.width - 18 : ed === 2 ? t0 * cv.width : 18, y = ed === 0 ? 16 : ed === 2 ? cv.height - 16 : t0 * cv.height, r = 26 + (i % 3) * 8;
        g.fillStyle = 'rgba(0,0,0,.18)'; g.beginPath(); g.arc(x + 6, y + 8, r, 0, 7); g.fill(); g.fillStyle = dk; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.1)'; g.beginPath(); g.arc(x - r * 0.3, y - r * 0.3, r * 0.5, 0, 7); g.fill(); } } // tree crowns round the edge where the land grows tall
    /* UX01-F3: the ground fills the whole stage; the patch keeps its own scale and sits in the middle. A 2:1 canvas gives
       oy 0 and fh = cv.height, so a wide screen draws exactly as before; powers.js viewXY subtracts the same offset. */
    const fh = P.H * s;
    /* UX01-F3-F12: the bands above and below the ground are not the patch. They are darkened, so the field's edge is visible
       and a tap that lands in one is answered by powers.js instead of silently selecting nothing. */
    if (oy > 0) { g.fillStyle = 'rgba(4,10,18,0.55)'; g.fillRect(0, 0, cv.width, oy); g.fillRect(0, oy + fh, cv.width, Math.max(0, cv.height - oy - fh)); }
    g.save(); g.translate(0, oy);
    const stl = planet.settlements.find(st => st.k === k); // a settlement on this tile: its huts, and a fire if its makers keep one
    if (stl) { const n = 3 + 3 * stl.tier, cx = P.W * s * 0.5, cy = fh * 0.52, fire = planet.animals.some(a => a.id === stl.sp && a.skills.fire);
      const ssp = planet.animals.find(a => a.id === stl.sp), hs = [];
      for (let i = 0; i < n; i++) { const an = i / n * 6.283 + 0.4 * (i % 2), rr = 52 + 18 * (i % 3) + 12 * stl.tier; hs.push({ x: cx + Math.cos(an) * rr * 1.5, y: cy + Math.sin(an) * rr, z: 15 + 2.5 * stl.tier, c: i % 5 === 0 ? 2 : i % 3 === 0 ? 0 : 1 }); }
      hs.sort((a, b) => a.y - b.y);
      for (const hh of hs) { if (window.Town && Town.house && Town.house(g, ssp, hh.x, hh.y, hh.z * 2, hh.c)) continue; /* houses built the way this people builds now (buildings.js, town.js) */
        const { x, y, z } = hh; g.fillStyle = ['#c9a36b', '#c9a36b', '#b9b2a3', '#d8d2c4', '#aab0bd'][stl.tier]; g.strokeStyle = '#1a1a1a'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x - z, y + z * 0.7); g.lineTo(x - z, y - z * 0.1); g.lineTo(x, y - z); g.lineTo(x + z, y - z * 0.1); g.lineTo(x + z, y + z * 0.7); g.closePath(); g.fill(); g.stroke(); }
      if (window.Art && window.Wonders && !Wonders.OFF.all) for (const w of (planet.wonders || []).filter(w => w.seat === stl.id).slice(0, 2)) { g.save(); g.translate(P.W * s * 0.82, fh * (0.3 + 0.28 * (w.id % 2))); Art.wonder(g, w.form, 120, { progress: w.state === 'standing' ? 1 : w.progress, cond: w.cond, ruin: w.state === 'ruin', t: P.t }); g.restore(); }
      if (fire) { const fl = 7 + 3 * Math.sin(P.t * 9); g.fillStyle = 'rgba(255,170,40,0.28)'; g.beginPath(); g.arc(cx, cy, 26 + fl, 0, 7); g.fill(); g.fillStyle = '#ff9a1f'; g.beginPath(); g.arc(cx, cy, fl, 0, 7); g.fill(); g.fillStyle = '#ffe08a'; g.beginPath(); g.arc(cx, cy, fl * 0.45, 0, 7); g.fill(); }
      g.fillStyle = 'rgba(10,14,20,0.75)'; g.fillRect(8, fh - 30, 12 + 9.5 * (SETTLE[stl.tier].length + stl.name.length + 4), 22); g.fillStyle = '#fff'; g.font = '15px sans-serif'; g.textAlign = 'start'; g.textBaseline = 'alphabetic'; g.fillText(`${SETTLE[stl.tier]} of ${stl.name}`, 14, fh - 14); }
    if (window.Art && P.land) { for (const q of P.fungi || []) { g.save(); g.translate(q.x * s, q.y * s); Art.fungus(g, q.fg.L, q.fg.mode, q.fg.color, Math.max(24, 26 * s * 0.4), P.t, { view: 'top', seed: q.seed, age: q.age }); g.restore(); } }
    for (const f of P.food) { if (f.pl && window.Art && f.pl.L) { const rr = f.size * s, sd = ((f.x * 7.3 + f.y * 3.1) | 0) % 997; g.save(); g.translate(f.x * s, f.y * s); Art.plant(g, f.pl.L, f.pl.type, f.color, rr * 2.4, P.t, { view: 'top', seed: sd, phase: seasonPhase(k), wind: 0.4 }); g.restore(); continue; }
      g.fillStyle = `rgb(${f.color})`; g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 1; g.beginPath(); g.arc(f.x * s, f.y * s, f.size * s * 0.6, 0, 7); g.fill(); g.stroke(); }
    for (const a of P.agents) { if (!a.alive) continue; const sp = a.sp, x = a.x * s, y = a.y * s, r = a.r * s * 0.9;
      g.save(); g.translate(x, y); g.rotate(a.th);
      if (window.Art) {
        const color = a.age > sp.life * 2 ? sp.color.map(v => Math.round(v * 0.6 + 200 * 0.4)) : sp.color;
        const radius = r * 1.15 * (a.age < 6 ? 0.6 + 0.4 * a.age / 6 : 1);
        const options = {studio:true, carn: sp.diet === 'carn', moving: Math.min(1, a.thrust === undefined ? 0.6 : a.thrust), seed: a.id * 1.7, person: !!a.person, sick: !!a.sick};
        Art.creature(g,sp.L,color,radius,P.t,options);
        drawnBodies.push({agent:a,x,y:y+oy,r:radius,angle:a.th,t:P.t,L:sp.L,color,options});
      }
      g.restore();
      g.fillStyle = a.e < 0.35 * a.max ? '#e5484d' : '#fff'; g.fillRect(x - r, y - r - 6, 2 * r * a.e / a.max, 2.5); // energy
      if (a === P.selected) { g.strokeStyle = '#fff'; g.lineWidth = 2.5; g.beginPath(); g.arc(x, y, r + 9, 0, 7); g.stroke(); g.strokeStyle = '#000'; g.lineWidth = 1; g.beginPath(); g.arc(x, y, r + 11, 0, 7); g.stroke(); } }
    for (const L of P.links) { if (!L.a.alive || !L.b.alive) continue; const ax = L.a.x * s, ay = L.a.y * s, bx = L.b.x * s, by = L.b.y * s; if (Math.abs(ax - bx) > cv.width / 2 || Math.abs(ay - by) > cv.height / 2) continue; /* one animal passing something on to another: a line, and a dot travelling along it */
      const f = 1 - L.ttl / 0.9; g.strokeStyle = L.insight ? 'rgba(255,224,130,.9)' : 'rgba(255,255,255,.75)'; g.lineWidth = 2; g.setLineDash([4, 4]); g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke(); g.setLineDash([]);
      g.fillStyle = L.insight ? '#ffe082' : '#fff'; g.strokeStyle = '#000'; g.lineWidth = 1; g.beginPath(); g.arc(ax + (bx - ax) * f, ay + (by - ay) * f, 4.5, 0, 7); g.fill(); g.stroke(); }
    for (const cl of P.calls || []) { const f = 1 - (P.t - cl.t) / 1.5; if (f <= 0) continue; g.strokeStyle = cl.danger ? `rgba(255,120,90,${0.8 * f})` : `rgba(255,200,90,${0.8 * f})`; g.lineWidth = 2; g.beginPath(); g.arc(cl.x * s, cl.y * s, (10 + 40 * (1 - f)) * s, 0, 6.283); g.stroke(); } /* a call: a ring spreading from the caller, red for danger, amber for prey */
    for (const b of P.agents) { if (!b.alive) continue; const x = b.x * s, y = b.y * s, r = b.r * s * 0.9; /* a spark over one that has just had an idea; a small lamp over one carrying an insight */
      if (b.spark > 0) { g.strokeStyle = '#ffe082'; g.lineWidth = 2.5; for (let i = 0; i < 6; i++) { const an = i * 1.047 + P.t * 4, r0 = r + 8, r1 = r + 8 + 9 * Math.min(1, b.spark); g.beginPath(); g.moveTo(x + Math.cos(an) * r0, y + Math.sin(an) * r0); g.lineTo(x + Math.cos(an) * r1, y + Math.sin(an) * r1); g.stroke(); } }
      if (b.insight) { g.fillStyle = '#ffe082'; g.strokeStyle = '#000'; g.lineWidth = 1; g.beginPath(); g.arc(x + r + 3, y - r - 9, 3.5, 0, 7); g.fill(); g.stroke(); } }
    { /* what is being said: the asker's words, then the answer (gold when it is an idea toward a skill) */
      const live = P.bubbles.filter(B => B.who.alive), sel = P.selected && live.filter(B => B.who === P.selected).pop(), pair = sel ? sel.pair : Math.max(0, ...live.map(B => B.pair)), shown = live.filter(B => B.pair === pair && B.t0 <= 0); /* one conversation at a time, so words never pile up: the followed animal's if it is talking, else the newest */ g.font = '600 23px sans-serif'; g.textBaseline = 'middle'; g.textAlign = 'left';
      for (const B of shown) { const wrap = (text, font) => { g.font = font; const out = ['']; for (const w of text.split(' ')) { if (g.measureText(out[out.length - 1] + ' ' + w).width > 310 && out[out.length - 1]) out.push(w); else out[out.length - 1] += (out[out.length - 1] ? ' ' : '') + w; } return out.map(t => ({ t, font, w: g.measureText(t).width })); };
        const lines = wrap(B.text, '600 23px sans-serif').concat(B.gloss ? wrap(B.gloss, 'italic 19px sans-serif') : []);
        const w = Math.max(...lines.map(l => l.w)) + 22, hh = lines.length * 27 + 14, ax = B.who.x * s, ay = B.who.y * s, x = Math.max(4, Math.min(cv.width - w - 4, ax - w / 2)), up = B.gold === undefined, y0 = up ? ay - B.who.r * s - 18 - hh : ay + B.who.r * s + 18, y = y0 < 4 ? ay + B.who.r * s + 18 : y0 + hh > fh - 4 ? ay - B.who.r * s - 18 - hh : y0; /* the question sits above the asker, the answer below the one answering, so the two never cover each other */
        g.globalAlpha = Math.min(1, B.ttl / 0.5); g.fillStyle = B.gold ? '#fff3c4' : '#ffffff'; g.strokeStyle = '#1a1a1a'; g.lineWidth = 2; g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, hh, 10); else g.rect(x, y, w, hh); g.fill(); g.stroke();
        lines.forEach((l, i) => { g.font = l.font; g.fillStyle = l.font[0] === 'i' ? '#555' : '#1a1a1a'; g.fillText(l.t, x + 11, y + 7 + 13.5 + i * 27); }); g.globalAlpha = 1; }
      g.textBaseline = 'alphabetic'; }
    const a = P.selected; if (a && a.act) { // the selected animal's brain, live: senses on the left, actions on the right
      const bx = cv.width - 236, by = 10 - oy, bw = 226, bh = 150, w = a.brain, { NI, NH: NHM, NO } = PlanetSim.BRAIN, NH = a.sp.nh, col = v => v >= 0 ? `rgba(120,220,140,${Math.min(1, Math.abs(v))})` : `rgba(240,110,110,${Math.min(1, Math.abs(v))})`;
      g.fillStyle = 'rgba(10,14,20,0.82)'; g.fillRect(bx, by, bw, bh); const px = c => bx + 22 + c * 91, py = (i, n) => by + 14 + (i + 0.5) * (bh - 28) / n;
      g.lineWidth = 1; for (let hh = 0; hh < NH; hh++) for (let i = 0; i < NI; i++) { const v = w[hh * NI + i] * a.act.inp[i]; if (Math.abs(v) < 0.05) continue; g.strokeStyle = col(v); g.beginPath(); g.moveTo(px(0), py(i, NI)); g.lineTo(px(1), py(hh, NH)); g.stroke(); }
      for (let o = 0; o < NO; o++) for (let hh = 0; hh < NH; hh++) { const v = w[NI * NHM + NHM + o * NHM + hh] * a.act.hid[hh]; if (Math.abs(v) < 0.05) continue; g.strokeStyle = col(v); g.beginPath(); g.moveTo(px(1), py(hh, NH)); g.lineTo(px(2), py(o, NO)); g.stroke(); }
      const node = (x, y, v) => { g.fillStyle = '#1b222c'; g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); g.fillStyle = col(v); g.fill(); g.strokeStyle = '#cfd6df'; g.stroke(); };
      for (let i = 0; i < NI; i++) node(px(0), py(i, NI), a.act.inp[i]); for (let hh = 0; hh < NH; hh++) node(px(1), py(hh, NH), a.act.hid[hh]); node(px(2), py(0, NO), a.act.out[0]); node(px(2), py(1, NO), a.act.out[1]);
      g.fillStyle = '#cfd6df'; g.font = '11px sans-serif'; g.textAlign = 'center'; g.fillText('senses', px(0), by + bh - 3); g.fillText('brain', px(1), by + bh - 3); g.fillText('turn / go', px(2) - 6, by + bh - 3); g.textAlign = 'start'; }
    g.restore();
  }
  /** The followed animal's evolved network drawn live: senses on the left, its hidden cells, and what it does (turn, drive) on the right. Line colour: warm pushes, cool pulls back; brightness: how much is flowing now. */
  function drawMind(a) { const c = $('mindcv'); if (!c || $('mindbox').open === false || !a.brain) return; const g = c.getContext('2d'), w = c.width, hgt = c.height, B = PlanetSim.BRAIN, nh = a.nh || a.sp.nh || B.NH, W = a.brain, act = a.act;
    g.clearRect(0, 0, w, hgt); const NI = B.NI, NH = B.NH, o0 = NI * NH + NH, xi = 70, xh = w / 2, xo = w - 60, yI = i => 10 + (i + 0.5) * (hgt - 20) / NI, yH = j => 12 + (j + 0.5) * (hgt - 24) / nh, yO = o => hgt / 2 + (o - 0.5) * 60;
    const inp = act ? act.inp : new Array(NI).fill(0), hid = act ? act.hid : new Array(NH).fill(0), out = act ? act.out : [0, 0.5];
    for (let j = 0; j < nh; j++) for (let i = 0; i < NI; i++) { const wt = W[j * NI + i], flow = Math.abs(wt * (inp[i] || 0)); if (Math.abs(wt) < 0.25 && flow < 0.05) continue; g.strokeStyle = wt > 0 ? `rgba(214,96,40,${Math.min(0.9, 0.08 + flow * 1.2)})` : `rgba(48,110,200,${Math.min(0.9, 0.08 + flow * 1.2)})`; g.lineWidth = Math.min(2.5, 0.4 + Math.abs(wt) * 0.8); g.beginPath(); g.moveTo(xi, yI(i)); g.lineTo(xh, yH(j)); g.stroke(); }
    for (let o = 0; o < 2; o++) for (let j = 0; j < nh; j++) { const wt = W[o0 + o * NH + j], flow = Math.abs(wt * (hid[j] || 0)); if (Math.abs(wt) < 0.25 && flow < 0.05) continue; g.strokeStyle = wt > 0 ? `rgba(214,96,40,${Math.min(0.9, 0.1 + flow)})` : `rgba(48,110,200,${Math.min(0.9, 0.1 + flow)})`; g.lineWidth = Math.min(2.5, 0.4 + Math.abs(wt) * 0.8); g.beginPath(); g.moveTo(xh, yH(j)); g.lineTo(xo, yO(o)); g.stroke(); }
    g.font = '9px sans-serif'; g.textBaseline = 'middle'; const names = PlanetSim.SENSES.map(s => s.name);
    for (let i = 0; i < NI; i++) { const on = Math.abs(inp[i] || 0); g.fillStyle = `rgba(30,30,30,${0.25 + 0.75 * Math.min(1, on * 2)})`; g.beginPath(); g.arc(xi, yI(i), 2.5 + 2 * Math.min(1, on), 0, 7); g.fill(); g.fillStyle = on > 0.05 ? '#222' : '#888'; g.textAlign = 'right'; g.fillText((names[i] || '').slice(0, 14), xi - 8, yI(i)); }
    for (let j = 0; j < nh; j++) { const v = hid[j] || 0; g.fillStyle = v >= 0 ? `rgba(214,96,40,${0.25 + 0.75 * Math.min(1, Math.abs(v))})` : `rgba(48,110,200,${0.25 + 0.75 * Math.min(1, Math.abs(v))})`; g.beginPath(); g.arc(xh, yH(j), 5, 0, 7); g.fill(); g.strokeStyle = '#333'; g.lineWidth = 0.8; g.stroke(); }
    const ol = ['turn', 'drive'], ov = [out[0], out[1]]; for (let o = 0; o < 2; o++) { g.fillStyle = '#333'; g.beginPath(); g.arc(xo, yO(o), 7, 0, 7); g.fill(); g.fillStyle = '#222'; g.textAlign = 'left'; g.fillText(`${ol[o]} ${(ov[o] || 0).toFixed(2)}`, xo + 11, yO(o)); }
    const top = act ? inp.map((v, i) => [Math.abs(v), i]).sort((x, y) => y[0] - x[0])[0] : null;
    $('mindcap').innerHTML = `${nh} hidden cells${nh < B.NH ? ` of ${B.NH} a fuller brain would have` : ''}. Warm lines push, cool lines hold back; the brighter, the more is flowing now.${top && top[0] > 0.05 ? ` Strongest sense now: <b>${names[top[1]]}</b>.` : ''}`; }
  /* ---- the ask box: questions the animal suggests from its own state, history and brain, and ones the player types (speech.js) ---- */
  var askLog = {};
  function askRefresh() { const box = $('askbox'); if (!box) return; const a = view === 'close' && patch && patch.selected; if (!a || !a.alive || !window.Speech || !Speech.questions) { box.hidden = true; return; } box.hidden = false;
    const d = patch.describe(a), qs = Speech.questions(a, d, planet, patch.k), sig = a.id + '|' + qs.map(q => q.id + q.label).join(',');
    drawMind(a);
    if (box.dataset.sig !== sig) { box.dataset.sig = sig; $('askwho').textContent = (a.pname || d.name) + ':'; $('askchips').innerHTML = qs.map(q => `<button class="org" data-dq="${q.id}" title="${Saves.esc(q.why)}">${Saves.esc(q.label)}</button>`).join(''); askShow(a); } }
  function askShow(a) { const L = askLog[a.id] || []; $('askans').innerHTML = L.slice(-3).reverse().map(r => `<div style="margin-top:6px"><span style="color:var(--muted)">You: ${Saves.esc(r.q)}</span><br>${r.own ? `<b>${Saves.esc(r.own)}</b>${r.written ? `<br><span style="letter-spacing:2px">${Saves.esc(r.written)}</span> <small style="color:var(--muted)">(written)</small>` : ''}<br><i>“${Saves.esc(r.text)}”</i>` : `“${Saves.esc(r.text)}”`} <span style="color:var(--muted)">(${Saves.esc(r.because)})</span></div>`).join(''); }
  function askDo(a, r) { if (!r) return; if (a.life && window.Lives) Lives.spoken(planet, Lives.byId(planet, a.life), r.q); /* build 84: a life you follow remembers being spoken to */ (askLog[a.id] = askLog[a.id] || []).push(r); if (askLog[a.id].length > 8) askLog[a.id].shift(); askShow(a); }
  $('askchips').addEventListener('click', ev => { const b = ev.target.closest('[data-dq]'); const a = patch && patch.selected; if (!b || !a || !a.alive) return; const r = Speech.replyDyn(a, patch.describe(a), planet, patch.k, b.dataset.dq); r.q = b.textContent; askDo(a, r); });
  const askGo = () => { const a = patch && patch.selected, t = Saves.plain($('askin').value); if (!a || !a.alive || !t.trim()) return; askDo(a, Speech.ask(a, patch.describe(a), planet, patch.k, t)); $('askin').value = ''; }; /* build 108: what you type is kept with ‹ › where a < or > was, so a question can never be read as markup, here or after a reload */
  /* build 96: your own voice. "Copy for my AI" puts the dossier and a prompt on the clipboard; with a voice address set (Game tab), typed questions also go there */
  $('askcopy').addEventListener('click', () => { const a = patch && patch.selected; if (!a || !Speech.dossier) return; const q = $('askin').value.trim() || 'Tell me about yourself.', t = Speech.prompt(Speech.dossier(a, patch.describe(a), planet, patch.k), q); window.__voicePrompt = t; try { navigator.clipboard.writeText(t).then(() => { $('askai').textContent = 'Copied: paste it into your AI'; }, () => { $('askai').textContent = 'Could not copy here'; }); } catch (e) {} });
  const voiceUrl = () => { try { return localStorage.getItem('spore2.voiceUrl') || ''; } catch (e) { return ''; } };
  function askAI(a, q) { const url = voiceUrl(); if (!url || !Speech.dossier) return; const D = Speech.dossier(a, patch.describe(a), planet, patch.k); $('askai').textContent = 'Asking your AI…';
    fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ dossier: D, question: q, prompt: Speech.prompt(D, q) }) }).then(r => r.json()).then(j => { const t = String((j && (j.answer || j.text)) || '').slice(0, 400); if (t) askDo(a, { q, text: t, own: '', because: 'your AI, from the dossier' }); $('askai').textContent = ''; }).catch(() => { $('askai').textContent = 'Your AI did not answer'; }); }
  window.__askAI = askAI;
  $('askgo').addEventListener('click', () => { const a = patch && patch.selected, t = Saves.plain($('askin').value); if (a && t.trim()) askAI(a, t.trim()); }, true);
  $('askgo').addEventListener('click', askGo); $('askin').addEventListener('keydown', ev => { if (ev.key === 'Enter') { ev.preventDefault(); askGo(); } });
  /** Build 84: follow one of the town's folk through their life, or see the life you follow. */
  function lifeLine(a) { if (!window.Lives || !a.alive) return '';
    if (a.life) { const L = Lives.byId(planet, a.life); if (!L) return ''; const T = Lives.told(planet, L, 2); return `<span style="color:var(--muted)">${Lives.line(planet, L)}${T.length ? '. ' + T.join('. ') : ''}.</span><br>`; }
    if (a.folk) { const n = (planet.lives || []).filter(L => L.alive).length; return n >= Lives.MAXLIVE ? `<small style="color:var(--muted)">You follow ${n} lives already.</small><br>` : '<button class="org" data-follow="1">Follow this life</button> <small style="color:var(--muted)">their years go on with the planet; you can find them here again</small><br>'; }
    return ''; }
  const TRADECOL = { food: '#e8c25a', salt: '#f4f4f4', shells: '#f2c6d0', flint: '#8f8f8f', ore: '#c47a4a', tin: '#b9c3cc', iron: '#7c8796', gold: '#ffd34d', coal: '#3c3c3c', obsidian: '#2b2340', stone: '#cfc6b4', timber: '#9a6b3c', hides: '#b58a5a' }; /* build 88: what a road mostly carries */
  /** Build 104: the Intervene button: carry what you saw here (and the chosen animal's brain) to the planet, by choice. */
  function interveneLine(a) {
    const n = Object.keys(patch?.pending || {}).length + Object.keys(patch?.cands || {}).length;
    const ideas = patch?.pendingIdeas.size || 0, news = patch?.pendingNewsCount || 0, brain = a && a.alive && !a.folk && !a.person && a.brain;
    const dropped = patch?.droppedPredationMemoryCount || 0;
    const predation = patch?.hasPendingPredationMemory
      ? 'share witnessed hunts' + (dropped ? ' (' + dropped + ' later reports omitted)' : '') : '';
    const actions = [n ? 'carry what you saw to the planet' : '', ideas ? `share ${ideas} local idea${ideas === 1 ? '' : 's'} with the wider lineage` : '',
      news ? 'share the results of local food reports' : '', predation, brain ? `make this ${Saves.esc(a.sp.name)}'s brain its lineage's` : ''].filter(Boolean);
    return actions.length ? `<button class="org" data-intervene="1">Intervene</button> <small style="color:var(--muted)">${actions.join(', and ')}.</small><br>` : '';
  }
  function patchCard() {
    const P = patch, k = P.k, c = P.counts(), a = P.selected, lat = planet.lat[(k / planet.W) | 0];
    let h = `<div style="height:6.8em;overflow:hidden"><div><b>${BIOMES[planet.biome[k]].name}</b> at ${Math.abs(lat).toFixed(0)}°${lat >= 0 ? 'N' : 'S'} · ${c.length ? c.map(x => `<span style="white-space:nowrap"><i style="display:inline-block;width:9px;height:9px;border-radius:2px;background:rgb(${x.sp.color})"></i> ${Saves.esc(x.sp.name)} ${x.n}</span>`).join(' · ') : 'no animals live on this tile'}</div>` +
      `<div>Born ${P.births} · died ${P.deaths} · caught ${P.kills} · calls ${P.alarms || 0} · ideas ${P.ideas} · passed on ${P.shared}${P.news ? ' · news ' + P.news + (P.newsPaid || P.newsEmpty ? ' (led to food ' + (P.newsPaid || 0) + ', to nothing ' + (P.newsEmpty || 0) + ')' : '') + (P.thanks || P.complaints ? ' · came back to say: good ' + (P.thanks || 0) + ', empty ' + (P.complaints || 0) : '') + (P.doubted ? ' · would not ask ' + P.doubted : '') : ''}${P.crossed ? ' (' + P.crossed + ' between peoples' + (P.misheard ? ', ' + P.misheard + ' misheard' : '') + ')' : ''}${P.took ? ' · took hold ' + P.took : ''}${P.events.length ? ' · ' + Saves.esc(P.events[0].text) : ''}</div></div><div id="agent" style="min-height:160px;margin-top:8px;color:var(--ink)">`;
    if (!a) h += interveneLine(null) + (P.lineages.length ? 'Tap an animal to follow it. You will see its life so far and its brain at work.' : 'Pick a tile with animals on the map (the Animals layer shows where they live), then come back here.');
    else { const d = P.describe(a), s = a.act, top = s ? s.inp.map((v, i) => [i === 7 ? 0 : Math.abs(v), i]).sort((x, y) => y[0] - x[0])[0] : null;
      h += `${a.pname ? `<b>${Saves.esc(a.pname)}</b> ${a.life ? '(the life you follow)' : a.folk ? '(one of the town\'s folk)' : '(a person of note: their own brain, fears and memories)'}<br>` : ''}${lifeLine(a)}${interveneLine(a)}<b>${Saves.esc(d.name)}</b> · ${Saves.esc(d.kind)} · ${d.alive ? Saves.esc(d.drive) : 'dead (' + Saves.esc(d.cause) + ')'}<br>Age ${d.age.toFixed(0)} of about ${d.lifespan} · energy ${Math.round(d.energy * 100)}% · generation ${d.generation}<br>Meals ${d.meals} · caught ${d.kills} · offspring ${d.offspring} · escapes ${d.escapes}<br>` +
        `<b>Senses:</b> ${d.senses.join(', ')}.<br>` + (d.alive ? memLine(d.memory) : '') +
        (d.alive && top && top[0] > 0.05 ? `Strongest signal now: <b>${SENSES[top[1]]}</b>. ` : '') + (d.alive && s && window.Persons && Persons.readNet ? (() => { const n = Persons.readNet(a.brain, s.inp, a.nh || a.sp.nh); return n ? `<br><small><b>Its network now:</b> ${n.text.replace(/^Its network sees/, 'Sees')}</small><br> ` : ''; })() : '') + (() => { if (!d.alive) return ''; const v = Speech.voice(a, d, planet, P.k); return (v.temperament.standout ? 'It is ' + v.temperament.standout.phrase + '.' : 'Its temperament is typical of its kind.') + `<br><b>${Saves.esc(v.heading)}:</b><br>` + v.lines.map(l => (l.own ? `<b>${Saves.esc(l.own)}</b><br><i>“${Saves.esc(l.text)}”</i>` : `“${Saves.esc(l.text)}”`) + ` <span style="color:var(--muted)">(${Saves.esc(l.because)})</span>`).join('<br>') + `<br><span style="color:var(--muted)">Ask it something:</span><br>` + '<div class="btns">' + Speech.ASK.map(q => `<button class="org" data-ask="${q.id}">${q.label}</button>`).join('') + '</div>' + (P.askFor === a.id && P.askId ? (() => { const r = Speech.reply(a, d, planet, P.k, P.askId); return `<br><span style="color:var(--muted)">You asked: ${Saves.esc(r.q)}</span><br>` + (r.own ? `<b>${Saves.esc(r.own)}</b><br><i>“${Saves.esc(r.text)}”</i>` : `“${Saves.esc(r.text)}”`) + ` <span style="color:var(--muted)">(${Saves.esc(r.because)})</span>`; })() : '') + `<br><span style="color:var(--muted)">All of this happens without you. If you like, do what could happen anyway:</span><br>` + '<div class="btns">' + [['idea', 'Give it an idea'], ['trick', 'Teach it a trick'], ['custom', 'Start a custom']].map(m => `<button class="org" data-gift="${m[0]}">${m[1]}</button>`).join('') + '</div>' +
          `<br><span style="color:var(--muted)">${v.level ? 'Or answer its first question yourself' : 'Or respond to its first urge yourself'}:</span><br>` + '<div class="btns">' + [['tell', v.level ? 'Tell it' : 'Show it how'], ['ask', v.level ? 'Ask it back' : 'Let it try'], ['story', v.level ? 'Give it a story' : 'Show its young']].map(m => `<button class="org" data-teach="${v.lines[0].about || ''}" data-mode="${m[0]}">${m[1]}</button>`).join('') + '</div>' +
          `<br><span style="color:var(--muted)">${P.teachMsg ? Saves.esc(P.teachMsg) : 'Biggest step now · faster learning for a while · knowledge that outlives them.'}</span><br>`; })() +
        (d.alive ? mindLine(d) : '') +
        (d.alive ? `<b>What it knows:</b> ${d.tricks.length ? d.tricks.map(t => Saves.esc(t.name) + (t.level > 1 ? ' ×' + t.level : '')).join(', ') : 'nothing beyond instinct'}${d.insight ? '; carrying an idea toward ' + Saves.esc(d.insight.name) : ''}${d.taught || d.learned ? ` (taught ${d.taught}, learned ${d.learned} from others)` : ''}<br>` : '') +
        '<b>Its life:</b><br>' + d.log.slice(-3).reverse().map(l => `<span style="color:var(--muted)">${l.t.toFixed(0)}s</span> ${Saves.esc(l.text)}`).join('<br>'); }
    $('legend').innerHTML = h + '</div>'; askRefresh();
  }
  $('legend').addEventListener('pointerdown', ev => { // the card is redrawn several times a second, so act on finger-down
    const qb = ev.target.closest('[data-ask]'); if (qb && patch && patch.selected) { ev.preventDefault(); const a = patch.selected; /* asking changes nothing in the world: the answer is read from what the animal has in mind */
      patch.askFor = a.id; patch.askId = qb.dataset.ask; if (!a.asked) { a.asked = 1; a.log.push({ t: patch.t, text: 'You asked it something' }); } patchCard(); return; }
    const ib = ev.target.closest('[data-intervene]'); if (ib && patch) { ev.preventDefault(); const t = patch.intervene(patch.selected); if (t) { patch.note('You stepped in: ' + t); say(`<b>You stepped in:</b> ${t}.`); } patchCard(); return; } /* build 104 */
    const fb = ev.target.closest('[data-follow]'); if (fb && patch && patch.selected && window.Lives) { ev.preventDefault(); const a = patch.selected; if (a.folk && !a.life) { const L = Lives.follow(planet, a.folk, a.brain); if (L) { a.life = L.id; a.folk = Lives.asFolk(planet, L); a.log.push({ t: patch.t, text: 'You began to follow their life' }); } } patchCard(); return; }
    const gb = ev.target.closest('[data-gift]'); if (gb && patch && patch.selected) { ev.preventDefault(); const a = patch.selected, kind = gb.dataset.gift; /* the player does what can happen anyway */
      if (kind === 'custom') { const sp = a.sp; if (!sp.skills.language) patch.teachMsg = `The ${sp.name} cannot speak yet. Customs need Language.`; else if (sp.customAsked === planet.year) patch.teachMsg = `The ${sp.name} have just taken up something new. Let the planet run on a step.`; else { const c = planet.inventCustom(sp); if (c) { sp.customAsked = planet.year; a.log.push({ t: patch.t, text: `Its kind began ${c.name}` }); patch.teachMsg = `The ${sp.name} began a custom: ${c.name}. ${c.what[0].toUpperCase() + c.what.slice(1)}.`; } else patch.teachMsg = `The ${sp.name} already keep as many customs as a people holds.`; } }
      else patch.teachMsg = patch.gift(a, kind);
      patchCard(); return; }
    const b = ev.target.closest('[data-teach]'); if (!b || !patch || !patch.selected) return; ev.preventDefault();
    const a = patch.selected, r = planet.teach(a.sp.id, b.dataset.teach || null, b.dataset.mode); if (a.person && window.Persons && r && r.ok !== false) { const [pp] = personById(a.person); if (pp) Persons.heard(planet, pp); } /* answering a person of note eases their fear too (persons.js) */
    if (r.ok) { a.log.push({ t: patch.t, text: (a.sp.skills.language ? 'You answered it' : 'You showed it how') + ': a step toward ' + r.skill.toLowerCase() }); patch.teachMsg = `${a.sp.name} is now ${r.prog < 0.1 ? (r.prog * 100).toFixed(1) : Math.round(r.prog * 100)}% of the way to ${r.skill}.` + (r.slow ? ' At this clock that is a small step: a skill like this takes ages, so use deep time between answers.' : '') + (r.mode === 'ask' ? ' Its kind will learn half again as fast for the next 30 steps of the clock.' : r.mode === 'story' ? ' If its kind dies out, its nearest relative inherits what it knew. Two speaking peoples who both have stories trade instead of fighting.' : ''); }
    else patch.teachMsg = r.why;
    patchCard();
  });
  /* Relief: each land cell lit from the north-west by its slope (both directions), cached until the land moves. */
  let _rel = null, _relKey = '';
  function relief() { const { W, H, elev } = planet; let key = W + ':'; for (let k = 0; k < elev.length; k += 97) key += (elev[k] | 0) + ','; if (key === _relKey && _rel) return _rel; _relKey = key; _rel = new Float32Array(W * H);
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const k = j * W + i; if (elev[k] <= 0) continue; const e = q => Math.max(0, elev[q]), dx = e(j * W + (i + 1) % W) - e(j * W + (i + W - 1) % W), dy = (j < H - 1 ? e(k + W) : e(k)) - (j > 0 ? e(k - W) : e(k));
      _rel[k] = Math.max(-0.32, Math.min(0.32, (dx + dy) / 3200)); } _coast = null; return _rel; }
  const RELIEF = { biome: 1, wind: 0.8, peoples: 0.9, realms: 0.9, disease: 0.9, ground: 1, plants: 0.9, fungi: 0.9, animals: 0.9, elev: 1, plates: 0.5, cur: 0.6, tide: 0.6, temp: 0.35, rain: 0.35, cloud: 0.25, albedo: 0.35 };
  /** A soft terrain under the overlay layers: pale, by height, with snow on high ground. */
  let _base = null, _baseKey = '';
  function baseCols() { const key = planet.year + ':' + _relKey + ':' + planet.N; if (_base && key === _baseKey) return _base; _baseKey = key; const N = planet.N, a = _base = new Float32Array(N * 3);
    for (let k = 0; k < N; k++) { const e = planet.elev[k], o = k * 3; if (e > 0) { const h = Math.min(1, e / 4000), b = BIOMES[planet.biome[k]].color, m = 0.25; a[o] = 206 - 30 * h + (b[0] - 206 + 30 * h) * m; a[o + 1] = 200 - 34 * h + (b[1] - 200 + 34 * h) * m; a[o + 2] = 182 - 26 * h + (b[2] - 182 + 26 * h) * m; }
      else { const dep = Math.min(1, Math.max(0, -e / 5000)); a[o] = 40 - 22 * dep; a[o + 1] = 70 - 34 * dep; a[o + 2] = 108 - 34 * dep; } } return a; }
  /** A soft terrain under the overlay layers (pale, by height) and the sea by depth: worked out once a year, not every frame. */
  function soft(k, f) { const a = baseCols(), o = k * 3; if (f === undefined) return [a[o], a[o + 1], a[o + 2]]; return [a[o] * f + 76.8 * (1 - f), a[o + 1] * f + 76.8 * (1 - f), a[o + 2] * f + 76.8 * (1 - f)]; }
  function sea(k, f) { const a = baseCols(), o = k * 3, m = f || 1; return [a[o] * m, a[o + 1] * m, a[o + 2] * m]; }
  /* The coastline as smooth lines (marching squares on height 0), drawn over every flat layer: cached with the relief. */
  let _coast = null;
  function coastPath() { if (_coast) return _coast; const { W, H, elev } = planet, sx = MS(), sy = sx, segs = [];
    const v = (i, j) => elev[Math.min(H - 1, Math.max(0, j)) * W + ((i % W) + W) % W];
    for (let j = 0; j < H - 1; j++) for (let i = 0; i < W; i++) { const a = v(i, j), b = v(i + 1, j), c = v(i + 1, j + 1), d0 = v(i, j + 1), idx = (a > 0 ? 8 : 0) | (b > 0 ? 4 : 0) | (c > 0 ? 2 : 0) | (d0 > 0 ? 1 : 0); if (idx === 0 || idx === 15) continue;
      const t = (p, q) => p / (p - q), X = x => (x + 0.5) * sx, Y = y => (y + 0.5) * sy,
        top = [X(i + t(a, b)), Y(j)], right = [X(i + 1), Y(j + t(b, c))], bot = [X(i + t(d0, c)), Y(j + 1)], left = [X(i), Y(j + t(a, d0))];
      const L = { 1: [[left, bot]], 2: [[bot, right]], 3: [[left, right]], 4: [[top, right]], 5: [[left, top], [bot, right]], 6: [[top, bot]], 7: [[left, top]], 8: [[left, top]], 9: [[top, bot]], 10: [[top, right], [left, bot]], 11: [[top, right]], 12: [[left, right]], 13: [[bot, right]], 14: [[left, bot]] }[idx];
      for (const sg of L) if (Math.abs(sg[0][0] - sg[1][0]) < cv.width / 2) segs.push(sg); }
    const pth = new Path2D(); for (const [p0, p1] of segs) { pth.moveTo(p0[0], p0[1]); pth.lineTo(p1[0], p1[1]); } _coast = { pth, w: cv.width, h: cv.height }; return _coast; }
  function draw() { drawView(); drawTrans(); drawScale(); crumbsBar(); }
  function drawView() {
    if (window.__wildlife?.coversMap()) return; // Only skip painting a fully covered map.
    if (window.__vis3d && window.__vis3d.handles(view)) return; // VISUAL-001: the 3D layer draws this view on its own canvas
    if (view === 'system') { drawSystem(); return; }
    if (view === 'close') { drawPatch(); return; }
    if (view === 'ground') { if (window.Ground) Ground.draw(ctx, cv.width, cv.height, planet, groundK, performance.now() / 1000); else { ctx.fillStyle = '#070b14'; ctx.fillRect(0, 0, cv.width, cv.height); } return; }
    if (view === 'cells') { drawCells(); return; }
    if (view === 'town') { drawTown(); return; }
    if (view === 'battle') { drawBattle(); return; }
    const { W, H } = planet, d = img.data, rel = relief();
    let zm = null;
    if (layer === 'cur') { zm = new Float32Array(H); for (let j = 0; j < H; j++) { let z = 0, n = 0; for (let i = 0; i < W; i++) { const k = j * W + i; if (planet.elev[k] <= 0) { z += planet.Ts[k]; n++; } } zm[j] = n ? z / n : 0; } }
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const k = j * W + i; let c;
      if (layer === 'biome' || layer === 'wind') {
        c = BIOMES[planet.biome[k]].color.slice();
        const land = planet.elev[k] > 0;
        if (!land) { const dep = Math.min(1, Math.max(0, -planet.elev[k] / 5000)); c[0] *= 1.12 - 0.3 * dep; c[1] *= 1.12 - 0.28 * dep; c[2] *= 1.08 - 0.2 * dep; } // the sea darkens with depth
        if (land && planet.flow[k] > 6000) { // rivers, stronger as they grow
          const a = Math.min(0.9, 0.35 + 0.55 * Math.log10(planet.flow[k] / 6000));
          c[0] += (52 - c[0]) * a; c[1] += (120 - c[1]) * a; c[2] += (190 - c[2]) * a;
        }
        const ice = planet.ice[k] * (land ? 0.85 : 0.9); // seasonal snow and sea ice
        c[0] += (238 - c[0]) * ice; c[1] += (243 - c[1]) * ice; c[2] += (247 - c[2]) * ice;
      } else if (layer === 'ground') { // what lies in the rock: each deposit in its own colour, dimmer where it has been worked out
        const land = planet.elev[k] > 0; if (!land) c = sea(k); else { const d = groundAt(k); let best = '', bv = 0; for (const x in d) if (d[x] > bv) { bv = d[x]; best = x; }
          const base = planet.ice[k] > 0.6 ? [236, 240, 244] : soft(k, 0.8);
          if (!best) c = base; else { const col = GROUND[best].c, left = 1 - (planet.dug ? planet.dug[k] : 0), f = 0.35 + 0.65 * left; c = [base[0] + (col[0] - base[0]) * f, base[1] + (col[1] - base[1]) * f, base[2] + (col[2] - base[2]) * f]; } }
      } else if (layer === 'plates') {
        const b = planet.bound[k], id = planet.plate[k];
        if (b === 1) c = [222, 62, 48]; else if (b === 2) c = [60, 170, 235]; else if (b === 3) c = [150, 150, 150];
        else { c = hsl((id * 137.5) % 360, 0.38, planet.plates[id].cont ? 0.62 : 0.4); const m = planet.elev[k] > 0 ? 1.12 : 0.78; c[0] *= m; c[1] *= m; c[2] *= m; }
      } else if (layer === 'peoples') { // the ground each settlement holds, in its people's colour; edges between settlements drawn darker
        const o = planet.owner[k], land = planet.elev[k] > 0, rs = land ? planet.resourceAt(k) : null; c = land ? (planet.ice[k] > 0.6 ? [236, 240, 244] : rs === 'ore' ? [196, 140, 112] : rs === 'stone' ? [176, 176, 180] : rs === 'soil' ? [176, 192, 150] : soft(k)) : sea(k);
        if (o) { const st = planet.settlements[o - 1], sp = st && planet.animals.find(a => a.id === st.sp); if (sp) { const i = k % W, j = (k / W) | 0, edge = planet.owner[j * W + (i + 1) % W] !== o || planet.owner[j * W + (i + W - 1) % W] !== o || (j > 0 && planet.owner[k - W] !== o) || (j < H - 1 && planet.owner[k + W] !== o), f = edge ? 0.95 : 0.5, m = edge ? 0.7 : 1;
          c = [c[0] + (sp.color[0] * m - c[0]) * f, c[1] + (sp.color[1] * m - c[1]) * f, c[2] + (sp.color[2] * m - c[2]) * f]; } }
      } else if (layer === 'realms') { // the ground of each realm in its own colour; places with no ruler in their people's colour, faded; borders between realms darker
        const o = planet.owner[k], land = planet.elev[k] > 0; c = land ? (planet.ice[k] > 0.6 ? [236, 240, 244] : soft(k)) : sea(k);
        if (o) { const st = planet.settlements[o - 1], sp = st && planet.animals.find(a => a.id === st.sp); if (sp) { const rc = st.realm ? realmColor(st.realm) : sp.color, i = k % W, j = (k / W) | 0, ro = q => { const t = planet.owner[q]; const s2 = t && planet.settlements[t - 1]; return s2 ? (s2.realm || -t) : 0; }, me = st.realm || -o;
          const edge = ro(j * W + (i + 1) % W) !== me || ro(j * W + (i + W - 1) % W) !== me || (j > 0 && ro(k - W) !== me) || (j < H - 1 && ro(k + W) !== me), f = edge ? 0.95 : st.realm ? 0.6 : 0.3, m = edge ? 0.62 : 1;
          c = [c[0] + (rc[0] * m - c[0]) * f, c[1] + (rc[1] * m - c[1]) * f, c[2] + (rc[2] * m - c[2]) * f]; } }
      } else if (layer === 'disease') { // sickness: the ground of each settlement tinted by how much sickness it holds now; a faint amber where one lives on quietly (disease.js)
        const o = planet.owner[k], land = planet.elev[k] > 0; c = land ? (planet.ice[k] > 0.6 ? [236, 240, 244] : soft(k, 0.55)) : sea(k);
        if (o) { const st = planet.settlements[o - 1]; if (st && window.Disease) { const ld = Disease.load(st), en = Disease.endemic(st), past = st.dzLast && planet.year - st.dzLast.year < 30 ? 1 - (planet.year - st.dzLast.year) / 30 : 0;
          const tc = ld > 0.02 ? [196, 40, 52] : en ? [214, 162, 60] : past ? [120, 110, 150] : null, f = ld > 0.02 ? 0.35 + 0.5 * ld : en ? 0.35 : past ? 0.3 * past : 0;
          if (tc) c = [c[0] + (tc[0] - c[0]) * f, c[1] + (tc[1] - c[1]) * f, c[2] + (tc[2] - c[2]) * f]; } }
      } else if (layer === 'animals') { // teal: plant eaters, red: hunters; both on land and in the sea
        const a = planet.aGraze[k], q = planet.aPred[k], base = planet.elev[k] > 0 ? (planet.ice[k] > 0.6 ? [236, 240, 244] : soft(k, 0.55)) : sea(k, 0.75), f = Math.min(1, a + q * 2.5), n = Math.max(1e-6, a + q * 2.5);
        c = [base[0] + ((a * 60 + q * 2.5 * 220) / n - base[0]) * f, base[1] + ((a * 190 + q * 2.5 * 70) / n - base[1]) * f, base[2] + ((a * 180 + q * 2.5 * 60) / n - base[2]) * f];
      } else if (layer === 'fungi') {
        if (planet.elev[k] > 0) { // orange: decomposers, violet: root partners, red: parasites
          const a = planet.fRot[k], b = planet.fMyco[k], q = planet.fPara[k], tot = a + b + q, f = Math.min(1, tot), n = Math.max(1e-6, tot), base = planet.ice[k] > 0.6 ? [236, 240, 244] : soft(k, 0.55);
          c = [base[0] + ((a * 214 + b * 150 + q * 205) / n - base[0]) * f, base[1] + ((a * 140 + b * 90 + q * 60) / n - base[1]) * f, base[2] + ((a * 50 + b * 200 + q * 80) / n - base[2]) * f];
        } else c = sea(k, 0.75);
      } else if (layer === 'plants') {
        if (planet.elev[k] > 0) {
          let r = 0, g = 0, b = 0, tot = 0;
          for (const sp of planet.species) { const v = sp.cover[k]; if (!v) continue; const pc = sp.color; r += v * pc[0]; g += v * pc[1]; b += v * pc[2]; tot += v; }
          const bare = planet.ice[k] > 0.6 ? [236, 240, 244] : [150, 132, 112], f = Math.max(0, 1 - tot), n = Math.max(1, tot);
          c = [r / n + bare[0] * f, g / n + bare[1] * f, b / n + bare[2] * f];
        } else { const v = planet.plank[k]; c = [14 + 30 * v, 40 + 130 * v, 84 + 40 * v]; }
      } else if (layer === 'cur') c = planet.elev[k] > 0 ? soft(k, 0.45) : ramp(RAMPS.cur, planet.Ts[k] - zm[j]);
      else if (layer === 'tide') c = planet.elev[k] > 0 ? soft(k, 0.45) : planet.tide[k] > 0 ? ramp(RAMPS.tide, planet.tide[k]) : sea(k);
      else if (layer === 'temp') c = ramp(RAMPS.temp, planet.Ts[k]);
      else if (layer === 'rain') c = ramp(RAMPS.rain, planet.rain[k]);
      else if (layer === 'cloud') c = ramp(RAMPS.cloud, planet.cloud[k]);
      else if (layer === 'albedo') c = ramp(RAMPS.albedo, planet.albedo[k]);
      else c = ramp(RAMPS.elev, planet.elev[k]);
      if (planet.elev[k] > 0) { const f = 1 + rel[k] * RELIEF[layer]; c[0] *= f; c[1] *= f; c[2] *= f; } // light from the north-west on every land layer
      const o = k * 4; d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = 255;
    }
    octx.putImageData(img, 0, 0);
    if (view === 'globe') drawGlobe(); else { ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
      const Wd = planet.W, sx = MS(), sy = sx, zz = cam.z, y0 = cv.height / 2 - cam.cy * sy * zz; ctx.fillStyle = '#070b14'; ctx.fillRect(0, 0, cv.width, cv.height);
      for (const c of [-1, 0, 1]) { const x0 = cv.width / 2 + (c * Wd - cam.cx) * sx * zz; if (x0 > cv.width || x0 + Wd * sx * zz < 0) continue; /* the world wraps: copies on both sides when you are near the seam */
        ctx.imageSmoothingEnabled = sx * zz < 9; /* close in, the tiles show as crisp cells, as Planetary Life's do; far out they blend */ ctx.drawImage(off, x0, y0, Wd * sx * zz, planet.H * sy * zz); ctx.imageSmoothingEnabled = true;
        if (layer !== 'plates') { const cp = coastPath(); if (cp.w !== cv.width || cp.h !== cv.height) _coast = null; ctx.save(); ctx.setTransform(zz, 0, 0, zz, x0, y0); ctx.lineJoin = 'round'; ctx.strokeStyle = 'rgba(12,22,36,.5)'; ctx.lineWidth = 1.6 / zz; ctx.stroke(coastPath().pth); ctx.restore(); } } }
    const AL = 13;
    if (layer === 'wind') for (let j = 2; j < H; j += 4) for (let i = 2 + (j % 8 ? 3 : 0); i < W; i += 6) arrow(i, j, planet.windU[j], planet.windV[j] * 0.6, AL, [['rgba(0,0,0,.55)', 4], ['#fff', 1.8]]); // +u blows east, +v toward the north pole
    if (layer === 'cur') for (let j = 3; j < H - 3; j += 3) for (let i = 1 + (j % 2 ? 2 : 0); i < W; i += 4) { // drift with the wind belt, turning along coasts
      const k = j * W + i; if (planet.elev[k] > 0 || planet.ice[k] > 0.5) continue; const v = planet.curV[k];
      arrow(i, j, planet.curU[j] * (1 - 0.6 * Math.min(1, Math.abs(v))), (planet.lat[j] > 0 ? 1 : -1) * v * 1.2, 12, [['rgba(15,25,40,.8)', 1.6]], 5);
    }
    if (layer === 'plates') for (const P of planet.plates) arrow(P.lon / 360 * W - 0.5, (90 - P.lat) / 180 * H - 0.5, P.east, P.north, 14 + 26 * Math.min(1, Math.hypot(P.east, P.north)), [['rgba(0,0,0,.6)', 5], ['#fff', 2.2]], 8); // each plate's drift
    if (layer === 'peoples' || layer === 'realms') for (const r of planet.ruins || []) { const a = pos(r.k % W, (r.k / W) | 0); if (!a.vis) continue; const f = 1 - 0.6 * r.d; // ruins of towns that are gone: broken grey squares, fading as they crumble
      ctx.strokeStyle = `rgba(70,64,56,${f})`; ctx.lineWidth = 2; ctx.setLineDash([3, 3]); ctx.strokeRect(a.x - 6, a.y - 6, 12, 12); ctx.setLineDash([]); ctx.fillStyle = `rgba(120,112,100,${f})`; ctx.fillRect(a.x - 2, a.y - 2, 4, 4); }
    if (layer === 'peoples' || layer === 'realms') { // trade routes: faint dashes for a quiet road; a road that carried goods this year is thicker, coloured by its main good, with loads moving the way they went (build 88)
      const FL = window.Society && Society.flows ? Society.flows(planet) : { list: [] }, fm = new Map(FL.list.map(f => [f.a < f.b ? f.a + ':' + f.b : f.b + ':' + f.a, f])), now = performance.now() / 1000;
      for (const r of planet.routes || []) {
        const a = pos(r.a % W, (r.a / W) | 0), b = pos(r.b % W, (r.b / W) | 0); if (!a.vis || !b.vis || (farX(Math.abs(a.x - b.x)))) continue;
        const f = fm.get(r.a < r.b ? r.a + ':' + r.b : r.b + ':' + r.a), v = f ? f.vol : 0, w = v > 0 ? Math.min(6, 2 + 2.2 * Math.sqrt(v)) : 1.3;
        const main = f ? Object.entries(f.goods).sort((x, y) => y[1] - x[1])[0][0].slice(1) : null, col = main ? (TRADECOL[main] || '#ffe9a8') : 'rgba(255,240,200,.95)';
        ctx.strokeStyle = 'rgba(20,24,30,.45)'; ctx.lineWidth = w + 1.7; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); ctx.strokeStyle = col; ctx.lineWidth = w; if (!f) ctx.setLineDash([5, 5]); ctx.stroke(); ctx.setLineDash([]);
        if (f && Math.hypot(b.x - a.x, b.y - a.y) > 24) for (const [dir, amt] of [[1, f.ab], [-1, f.ba]]) { if (amt <= 0) continue; const [p0, p1] = (f.a === r.a) === (dir === 1) ? [a, b] : [b, a], n = Math.min(4, 1 + Math.round(2 * Math.sqrt(amt)));
          for (let i = 0; i < n; i++) { const t = (now * 0.25 + i / n + (dir < 0 ? 0.5 / n : 0)) % 1, x = p0.x + (p1.x - p0.x) * t, y = p0.y + (p1.y - p0.y) * t; ctx.fillStyle = '#2a1e12'; ctx.beginPath(); ctx.arc(x, y, 3.2, 0, 7); ctx.fill(); ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, 2, 0, 7); ctx.fill(); } } } }
    if (layer === 'peoples' || layer === 'realms') for (const w of planet.wars || []) { if (w.ended) continue; // wars going on: a red line between the two sides' seats, crossed blades in the middle
      const at = key => { const id = +key.slice(1); if (key[0] === 'r') { const R = (planet.realms || []).find(r => r.id === id); return R && planet.settlements.find(s => s.id === R.seat); } return planet.settlements.find(s => s.id === id); };
      const A = at(w.a), B = at(w.b); if (!A || !B) continue; const a = pos(A.k % W, (A.k / W) | 0), b = pos(B.k % W, (B.k / W) | 0); if (!a.vis || !b.vis || (farX(Math.abs(a.x - b.x)))) continue;
      ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); ctx.strokeStyle = '#e8402a'; ctx.lineWidth = 2.5; ctx.setLineDash([10, 6]); ctx.stroke(); ctx.setLineDash([]);
      const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2; ctx.strokeStyle = '#1a1a1a'; ctx.lineWidth = 5; for (const sgn of [1, -1]) { ctx.beginPath(); ctx.moveTo(mx - 8 * sgn, my - 8); ctx.lineTo(mx + 8 * sgn, my + 8); ctx.stroke(); } ctx.strokeStyle = '#f2f2f2'; ctx.lineWidth = 2.5; for (const sgn of [1, -1]) { ctx.beginPath(); ctx.moveTo(mx - 8 * sgn, my - 8); ctx.lineTo(mx + 8 * sgn, my + 8); ctx.stroke(); } }
    if (layer === 'disease') { // where sickness travelled in the last few years: a glowing red line along the route, the way it went (disease.js)
      for (const r of planet.dzCarry || []) { const a = pos(r.a % W, (r.a / W) | 0), b = pos(r.b % W, (r.b / W) | 0); if (!a.vis || !b.vis || (farX(Math.abs(a.x - b.x)))) continue; const fade = 1 - (planet.year - r.year) / 3;
        ctx.strokeStyle = `rgba(255,90,80,${0.25 * fade})`; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); ctx.strokeStyle = `rgba(200,30,40,${0.9 * fade})`; ctx.lineWidth = 2; ctx.stroke();
        const mx = a.x + (b.x - a.x) * 0.6, my = a.y + (b.y - a.y) * 0.6, an = Math.atan2(b.y - a.y, b.x - a.x); ctx.fillStyle = `rgba(200,30,40,${0.9 * fade})`; ctx.beginPath(); ctx.moveTo(mx + Math.cos(an) * 7, my + Math.sin(an) * 7); ctx.lineTo(mx + Math.cos(an + 2.5) * 6, my + Math.sin(an + 2.5) * 6); ctx.lineTo(mx + Math.cos(an - 2.5) * 6, my + Math.sin(an - 2.5) * 6); ctx.closePath(); ctx.fill(); }
      const t = performance.now() / 1000;
      for (const st of planet.settlements) { if (!window.Disease) break; const q = pos(st.k % W, (st.k / W) | 0); if (!q.vis) continue; const ld = Disease.load(st), en = Disease.endemic(st); if (!(ld > 0.02) && !en) continue; // a ring: pulsing red where an epidemic rages, a steady amber ring where a sickness lives on
        const R0 = 14 + 2 * (st.tier || 0), R = ld > 0.02 ? R0 + 4 * Math.sin(t * 4 + st.id) + 8 * ld : R0; ctx.strokeStyle = ld > 0.02 ? 'rgba(210,30,45,.95)' : 'rgba(214,150,40,.85)'; ctx.lineWidth = ld > 0.02 ? 3 : 2; ctx.beginPath(); ctx.arc(q.x, q.y, R, 0, 7); ctx.stroke(); }
    }
    { // settlements: a small mark in its people's colour that grows with the place: a tent, a hut, a cluster of houses, a walled town with a tower
      const gsc = view === 'globe' ? 1 : Math.min(2.2, 1 + 0.32 * Math.log2(cam.z)), quiet = !['biome', 'peoples', 'realms', 'plants', 'animals', 'ground', 'fungi', 'disease'].includes(layer), g = ctx, list = planet.settlements.slice().sort((a, b) => a.tier - b.tier);
      for (const st of list) { const q = pos(st.k % W, (st.k / W) | 0); if (!q.vis) continue; const sp = planet.animals.find(a => a.id === st.sp), col = sp ? sp.color : [240, 230, 200];
        const z = (quiet ? 0.8 : 1) * gsc * [6, 8, 9.5, 11, 12][st.tier || 0], fill = `rgb(${col.map(v => Math.round(Math.min(255, v * 1.1 + 25))).join(',')})`;
        g.save(); g.globalAlpha = quiet ? 0.85 : 1; g.lineJoin = 'round'; g.strokeStyle = 'rgba(15,18,24,.92)'; g.lineWidth = 1.6; g.fillStyle = fill;
        const wl = window.Society ? Society.wallLevel(st) : 0;
        if (wl && st.tier >= 1) { g.beginPath(); g.arc(q.x, q.y + z * 0.15, z + 3.5, 0, 7); g.fillStyle = 'rgba(15,18,24,.35)'; g.fill(); g.lineWidth = 1.5 + 0.6 * wl; g.strokeStyle = wl >= 2 ? '#ece6d8' : '#c89a5c'; g.stroke(); g.strokeStyle = 'rgba(15,18,24,.92)'; g.lineWidth = 1.6; g.fillStyle = fill; }
        const house = (x, y, w) => { g.beginPath(); g.moveTo(x - w, y + w * 0.75); g.lineTo(x - w, y - w * 0.05); g.lineTo(x, y - w * 0.85); g.lineTo(x + w, y - w * 0.05); g.lineTo(x + w, y + w * 0.75); g.closePath(); g.fill(); g.stroke(); };
        if (!st.tier) { g.beginPath(); g.moveTo(q.x - z, q.y + z * 0.7); g.lineTo(q.x, q.y - z * 0.8); g.lineTo(q.x + z, q.y + z * 0.7); g.closePath(); g.fill(); g.stroke(); } // a camp: a tent
        else if (st.tier === 1) house(q.x, q.y, z * 0.8);
        else if (st.tier === 2) { house(q.x - z * 0.45, q.y + z * 0.15, z * 0.6); house(q.x + z * 0.45, q.y - z * 0.05, z * 0.65); }
        else { house(q.x - z * 0.55, q.y + z * 0.25, z * 0.5); house(q.x + z * 0.55, q.y + z * 0.25, z * 0.5); g.beginPath(); g.rect(q.x - z * 0.28, q.y - z * 1.05, z * 0.56, z * 1.5); g.fill(); g.stroke(); g.beginPath(); g.moveTo(q.x - z * 0.4, q.y - z * 1.05); g.lineTo(q.x, q.y - z * 1.5); g.lineTo(q.x + z * 0.4, q.y - z * 1.05); g.closePath(); g.fill(); g.stroke(); // a tower over the town
          if (st.tier >= 4) { g.fillStyle = 'rgba(70,70,74,.9)'; g.fillRect(q.x + z * 0.75, q.y - z * 1.2, z * 0.22, z * 0.9); g.fillStyle = 'rgba(200,200,205,.6)'; g.beginPath(); g.arc(q.x + z * 0.95, q.y - z * 1.45, z * 0.28, 0, 7); g.fill(); } } // industry: a chimney with smoke
        if (layer === 'realms' && st.realm) { const Rm = (planet.realms || []).find(r => r.id === st.realm); if (Rm && Rm.seat === st.id) { const t = q.y - z * (st.tier >= 3 ? 1.6 : 1.1) - 3; g.fillStyle = '#ffd34d'; g.lineWidth = 1.3; g.beginPath(); g.moveTo(q.x - 7, t); g.lineTo(q.x - 7, t - 8); g.lineTo(q.x - 3.5, t - 4); g.lineTo(q.x, t - 10); g.lineTo(q.x + 3.5, t - 4); g.lineTo(q.x + 7, t - 8); g.lineTo(q.x + 7, t); g.closePath(); g.fill(); g.stroke(); } } // a crown over each realm's seat
        g.restore(); }
      if (layer === 'realms' || layer === 'peoples') { g.save(); g.font = '600 19px system-ui, sans-serif'; g.textAlign = 'center'; g.lineJoin = 'round'; // the names of the biggest places, kept apart
        const placed = []; for (const st of planet.settlements.filter(s => s.tier >= 3).sort((a, b) => b.size - a.size).slice(0, 8)) { const q = pos(st.k % W, (st.k / W) | 0); if (!q.vis) continue; const y = q.y + 27, w = g.measureText(st.name).width / 2 + 4; if (placed.some(p => Math.abs(p.x - q.x) < p.w + w && Math.abs(p.y - y) < 22)) continue; placed.push({ x: q.x, y, w });
          g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 4; g.strokeText(st.name, q.x, y); g.fillStyle = '#1b1f27'; g.fillText(st.name, q.x, y); } g.restore(); }
    }
    if (window.Insight && !Insight.OFF.all && (layer === 'peoples' || layer === 'realms' || layer === 'disease') && !['cells'].includes(layer)) { const g = ctx;
      if (techSkill) for (const q of Insight.spread(planet, techSkill)) { const a = pos(q.k % W, (q.k / W) | 0); if (!a.vis) continue; g.save(); g.lineWidth = 3; g.strokeStyle = q.knows ? 'rgba(42,160,70,.95)' : 'rgba(120,120,120,.8)'; if (!q.knows) g.setLineDash([3, 3]); g.beginPath(); g.arc(a.x, a.y, 11, 0, 7); g.stroke(); g.restore(); }
      const BC = { famine: '#e0a21c', plague: '#6dbb3b', siege: '#d63c32', sack: '#3a2f2a' };
      for (const st of planet.settlements || []) { const bs = Insight.badges(planet, st); if (!bs.length) continue; const a = pos(st.k % W, (st.k / W) | 0); if (!a.vis) continue; bs.slice(0, 3).forEach((b, i) => { g.save(); g.fillStyle = BC[b.id] || '#999'; g.strokeStyle = '#fff'; g.lineWidth = 1.5; const x = a.x - 9 + i * 9, y = a.y - 14; g.beginPath(); if (b.id === 'siege') { g.moveTo(x, y - 5); g.lineTo(x + 5, y + 4); g.lineTo(x - 5, y + 4); g.closePath(); } else g.arc(x, y, 4.5, 0, 7); g.fill(); g.stroke(); g.restore(); }); } }
    if (window.Wonders && window.Art && !Wonders.OFF.all && (planet.wonders || []).length && !['cells'].includes(layer)) { // wonders: raised, rising or ruined, beside their towns (wonders.js)
      const g = ctx, t = performance.now() / 1000;
      for (const w of planet.wonders) { const a = pos(w.k % W, (w.k / W) | 0); if (!a.vis) continue; const sz = clampv(18 + cam.z * 3, 18, 64);
        if (cam.z < 1.4) { g.fillStyle = w.state === 'ruin' ? 'rgba(120,112,100,.9)' : w.state === 'building' ? 'rgba(230,170,60,.95)' : 'rgba(250,244,220,.95)'; g.strokeStyle = 'rgba(40,32,22,.9)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(a.x + 8, a.y - 12); g.lineTo(a.x + 13, a.y - 3); g.lineTo(a.x + 3, a.y - 3); g.closePath(); g.fill(); g.stroke(); continue; }
        g.save(); g.translate(a.x + sz * 0.45, a.y - 2); Art.wonder(g, w.form, sz, { progress: w.state === 'standing' ? 1 : w.progress, cond: w.cond, ruin: w.state === 'ruin', t }); g.restore(); } }
    if (window.Boats && !Boats.OFF.all && !['cells'].includes(layer)) { // boats: a small hull off each coastal town of a boat people, sail if it has one; recent voyages as dotted arcs over the water (boats.js)
      const g = ctx, t = performance.now() / 1000;
      for (const v of (planet.voyages || []).slice(0, 8)) { const a = pos(v.a % W, (v.a / W) | 0), b = pos(v.b % W, (v.b / W) | 0); if (!a.vis || !b.vis || (farX(Math.abs(a.x - b.x)))) continue;
        const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2 - 0.2 * Math.hypot(b.x - a.x, b.y - a.y); g.save(); g.setLineDash([3, 5]); g.strokeStyle = 'rgba(230,240,255,.75)'; g.lineWidth = 2; g.beginPath(); g.moveTo(a.x, a.y); g.quadraticCurveTo(mx, my, b.x, b.y); g.stroke(); g.restore(); }
      for (const st of planet.settlements || []) { const sp = planet.animals.find(a => a.id === st.sp); if (!sp || !sp.boat || !Boats.coast(planet, st.k)) continue; const q = pos(st.k % W, (st.k / W) | 0); if (!q.vis) continue;
        const B = sp.boat, x = q.x + 16, y = q.y + 12 + Math.sin(t * 1.5 + st.k) * 1.5, L = 6 + Math.min(10, B.len / 5);
        g.fillStyle = B.power ? '#555' : '#8a5a30'; g.strokeStyle = 'rgba(15,18,24,.9)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x - L, y); g.lineTo(x + L, y); g.lineTo(x + L * 0.7, y + 4); g.lineTo(x - L * 0.7, y + 4); g.closePath(); g.fill(); g.stroke();
        if (B.outrig) { g.beginPath(); g.moveTo(x - L * 0.6, y + 7); g.lineTo(x + L * 0.6, y + 7); g.stroke(); }
        if (B.sail > 0.2) { g.fillStyle = 'rgba(245,240,225,.95)'; g.beginPath(); g.moveTo(x, y - 1); g.lineTo(x, y - 6 - 8 * B.sail); g.lineTo(x + 5 + 3 * B.sail, y - 2); g.closePath(); g.fill(); g.stroke(); }
        if (B.power) { g.fillStyle = '#333'; g.fillRect(x - 1.5, y - 6, 3, 6); } } }
    if (window.Campaign && (planet.hosts || []).length && !['cells'].includes(layer)) { // hosts in the field: a dashed road ahead, tents round a besieged town, a banner in the realm's colour (campaign.js)
      const g = ctx, t = performance.now() / 1000;
      for (const h of Campaign.view(planet)) { const q = pos(h.k % W, (h.k / W) | 0); if (!q.vis) continue; const col = realmColor(h.realm), cs = `rgb(${col.join(',')})`;
        if (h.state !== 'siege' && h.ahead.length > 1) { g.save(); g.setLineDash([8, 6]); g.strokeStyle = h.state === 'home' ? 'rgba(235,235,235,.7)' : cs; g.lineWidth = 3; g.beginPath(); let first = true, last = null;
          for (const k of h.ahead) { const p2 = pos(k % W, (k / W) | 0); if (!p2.vis || (last && farX(Math.abs(p2.x - last.x)))) { first = true; last = p2; continue; } if (first) g.moveTo(p2.x, p2.y); else g.lineTo(p2.x, p2.y); first = false; last = p2; } g.stroke(); g.restore(); }
        if (h.state === 'siege' && h.targetK !== undefined) { const tq = pos(h.targetK % W, (h.targetK / W) | 0); if (tq.vis) { for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283 + 0.2 * Math.sin(t * 0.5), r = 30, x = tq.x + Math.cos(a) * r, y = tq.y + Math.sin(a) * r * 0.75; g.fillStyle = cs; g.strokeStyle = 'rgba(15,18,24,.9)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(x - 6, y + 5); g.lineTo(x, y - 6); g.lineTo(x + 6, y + 5); g.closePath(); g.fill(); g.stroke(); } } }
        const bx = h.state === 'siege' && h.targetK !== undefined ? pos(h.targetK % W, (h.targetK / W) | 0).x + 36 : q.x, by = h.state === 'siege' && h.targetK !== undefined ? pos(h.targetK % W, (h.targetK / W) | 0).y - 4 : q.y, z = 10 + Math.min(7, Math.sqrt(h.men) / 25);
        g.save(); if (h.atSea) { const ns = Math.min(4, Math.max(1, Math.round(Math.log2(1 + (h.ships || 1))))); for (let i = 0; i < ns; i++) { const sx = bx + (i - (ns - 1) / 2) * z * 1.5, sy = by + (i % 2) * 5 + Math.sin(t * 2 + i + h.id) * 1.5; g.fillStyle = 'rgba(70,45,25,.95)'; g.strokeStyle = 'rgba(15,18,24,.95)'; g.lineWidth = 1.3; g.beginPath(); g.moveTo(sx - z * 0.8, sy); g.lineTo(sx + z * 0.8, sy); g.lineTo(sx + z * 0.5, sy + z * 0.4); g.lineTo(sx - z * 0.5, sy + z * 0.4); g.closePath(); g.fill(); g.stroke(); g.fillStyle = h.state === 'home' ? 'rgba(220,220,220,.9)' : cs; g.beginPath(); g.moveTo(sx, sy - z * 1.1); g.lineTo(sx + z * 0.7, sy - z * 0.1); g.lineTo(sx, sy - z * 0.1); g.closePath(); g.fill(); g.stroke(); } } else { g.strokeStyle = 'rgba(15,18,24,.95)'; g.lineWidth = 2; g.beginPath(); g.moveTo(bx, by + z * 0.6); g.lineTo(bx, by - z * 1.6); g.stroke(); // a banner on a pole, or ships at sea (build 30)
        const wave = Math.sin(t * 3 + h.id) * 1.5; g.fillStyle = h.state === 'home' ? 'rgba(220,220,220,.9)' : cs; g.lineWidth = 1.3; g.beginPath(); g.moveTo(bx, by - z * 1.6); g.lineTo(bx + z * 1.5, by - z * 1.3 + wave); g.lineTo(bx, by - z * 0.8); g.closePath(); g.fill(); g.stroke(); }
        g.font = '700 16px system-ui, sans-serif'; g.textAlign = 'left'; g.lineWidth = 4; g.strokeStyle = 'rgba(15,18,24,.85)'; const lab = h.men >= 1000 ? (h.men / 1000).toFixed(h.men >= 10000 ? 0 : 1) + 'k' : String(h.men); g.strokeText(lab, bx + 4, by + z * 0.6 + 14); g.fillStyle = '#fff'; g.fillText(lab, bx + 4, by + z * 0.6 + 14); g.restore(); }
    }
    for (const a of planet.artifacts) { // artifacts: a ring as wide as the reach of its effect (about 5 tiles), as Planetary Life draws them, and its badge in the middle
      const A = ARTIFACTS[a.type], ai = a.k % W, aj = (a.k / W) | 0, q = pos(ai, aj); if (!q.vis) continue;
      const e = pos(ai + 5, aj), rr = view === 'globe' ? Math.abs(e.x - q.x) : 5 * MS() * cam.z, sel = window.__artSel === a;
      if (rr > 14) { ctx.strokeStyle = sel ? '#fff' : 'rgba(255,255,255,.7)'; ctx.lineWidth = sel ? 2.5 : 1.5; ctx.setLineDash(sel ? [] : [5, 5]); ctx.beginPath(); ctx.arc(q.x, q.y, rr, 0, 7); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = A.color + '22'; ctx.fill(); }
      const br = Math.max(11, Math.min(20, rr * 0.28));
      ctx.fillStyle = A.color; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(q.x, q.y, br, 0, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.font = `700 ${Math.round(br * 0.9)}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(A.mark, q.x, q.y + 1);
      if (sel && rr > 30) { ctx.font = '600 13px sans-serif'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(10,14,20,.8)'; ctx.strokeText(A.name, q.x, q.y - br - 12); ctx.fillStyle = '#fff'; ctx.fillText(A.name, q.x, q.y - br - 12); }
    }
    if (view !== 'globe') { // the latitude where the sun is overhead
      const y = pos(0, (90 - (planet.decl || 0) * 180 / Math.PI) / 180 * planet.H - 0.5).y;
      ctx.strokeStyle = 'rgba(255,200,80,.75)'; ctx.setLineDash([6, 8]); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(cv.width, y); ctx.stroke(); ctx.setLineDash([]);
    }
    if (probeAt) { const q = pos(probeAt.i, probeAt.j); if (q.vis) {
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(q.x, q.y, 7, 0, 7); ctx.stroke();
      ctx.strokeStyle = '#000'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(q.x, q.y, 8.5, 0, 7); ctx.stroke(); } }
  }

  function hsl(h, s, l) { const f = n => { const k = (n + h / 30) % 12; return 255 * (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1))); }; return [f(0), f(8), f(4)]; }
