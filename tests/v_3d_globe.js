// T48 (duet-R101, TASKS.md): browser check of the T43 globe on the real page, at desktop 1400x850 and phone 400x850.
// The check loads a committed world with towns and cloud cover (mature.s2w.txt) through the page's own import path,
// pauses the planet (the sun and the year hold still; the globe keeps spinning and drawing), drags the camera to a
// half-lit view so the day side and the night side are both on screen (on a phone it first zooms out with the page's
// own zoom-out button so the whole globe fits the narrow screen, T54-F1), and reads the real frame back from a screenshot:
//  - the day side is lit and the night side is dark away from towns;
//  - settlement lights glow on the night side, on the settlement's own cell;
//  - a tap on a lit settlement picks that same cell (the page's own probeAt, set by its tap handler);
//  - the clouds and the atmosphere are drawn (cloud layer draw call, cloud cover, blue glow on the day limb);
//  - no page or console error (tests/serve.js fails the run when the page throws or logs an error).
// A town on the night side can sit under a cloud, which hides its light; the check tries every visible night town and
// lets the globe spin for a few seconds if none shows a glow yet. Returns { passed, failed } for the runner's verdict.
const fs = require('fs'), path = require('path');
const { openTray, closeTray } = require('./trays.js');
const FIXTURE = 'mature.s2w.txt';
module.exports = async (page, log) => {
  const s = ms => new Promise(r => setTimeout(r, ms));
  let pass = 0, fail = 0;
  const check = (n, ok, x) => { ok ? pass++ : fail++; log((ok ? 'PASS ' : 'FAIL ') + n + (x !== undefined ? ' — ' + x : '')); };
  const pickView = v => page.evaluate(v => { const b = document.querySelector(`#views [data-v="${v}"]`); if (b) b.click(); return !!b; }, v);
  await s(6000);

  /* ---- a world with towns and clouds, loaded the way the Import world control loads one ---- */
  const loaded = await page.evaluate(async (text) => {
    const w = document.getElementById('welcomeok'); if (w && !document.getElementById('welcome').hidden) w.click();
    const o = await Saves.open(text); Saves.apply(o, 'T48 globe check');
    const P = window.__planet;
    let cloud = 0;
    for (let k = 0; P.cloud && k < P.cloud.length; k++) if (P.cloud[k] > 0.3) cloud++;
    return { year: P.year, W: P.W, H: P.H, settlements: (P.settlements || []).length, cloudCover: cloud };
  }, fs.readFileSync(path.join(__dirname, 'fixtures', FIXTURE), 'utf8'));
  check('The committed world loads with towns and cloud cover', loaded.settlements > 0 && loaded.cloudCover > 0,
    `${loaded.settlements} towns, ${loaded.cloudCover} cloudy cells` + ' — ' + JSON.stringify(Object.assign({ fixture: FIXTURE }, loaded)));

  /* ---- enter the globe the way a player does, and switch 3D on ---- */
  await pickView('globe'); await s(600);
  await openTray(page, 'atlas');
  await page.click('#btn3d');
  await s(4000);
  const W = await page.evaluate(() => innerWidth);
  if (W < 700) { /* a narrow screen crops the default close globe: zoom out with the page's own zoom-out button while the atlas tray holds the camera controls, so the whole globe and its limb are on screen (T54-F1: no wheel, so WebKit runs the same path) */
    for (let i = 0; i < 9; i++) {
      const z = await page.evaluate(() => window.__vis3d.zoomState());
      if (z && z.dist >= 6) break;
      await page.click('#zout'); await s(140);
    }
  }
  await closeTray(page);
  await s(300);
  const on = await page.evaluate(() => ({ active: window.__vis3d.active(), cls: document.body.classList.contains('using3d'), view: window.__sys().view, info: window.__vis3d.info(), buf: window.__vis3d.buffer(), zoom: window.__vis3d.zoomState() }));
  check('3D is on, on the globe, and drawing', on.active && on.cls && on.view === 'globe' && !!(on.info && on.info.triangles > 0),
    'active on the globe — ' + JSON.stringify({ active: on.active, cls: on.cls, view: on.view, info: on.info && { calls: on.info.calls, tris: on.info.triangles }, buf: on.buf, zoom: on.zoom }));
  check('The cloud layer and the atmosphere are in the globe draw calls', !!on.info && on.info.calls >= 4 && loaded.cloudCover > 0,
    '>= 4 draw calls with cloud cover > 0 — ' + JSON.stringify({ calls: on.info && on.info.calls, cloudCover: loaded.cloudCover }));

  /* ---- pause: the sun and the year hold still, so the day side stays on one side of the screen ---- */
  const held = await page.evaluate(async () => {
    const play = document.getElementById('play');
    if (play.getAttribute('aria-pressed') === 'true') play.click();
    const a = { pressed: play.getAttribute('aria-pressed'), t: window.__sys().system.t, y: eval('planet').year };
    await new Promise(r => setTimeout(r, 500));
    return { a, b: { t: window.__sys().system.t, y: eval('planet').year } };
  });
  check('The pause holds the system clock and the year still', held.a.pressed === 'false' && held.b.t === held.a.t && held.b.y === held.a.y,
    `t ${held.a.t.toFixed(3)}, year ${held.a.y} hold — ` + JSON.stringify(held));

  /* ---- drag the camera to a half-lit view: camera direction square to the sun, so the terminator runs through the middle ---- */
  const geo = await page.evaluate(() => {
    const M = window.Vis3DMath, S = window.__sys(), sys = S.system, cur = S.cur, B = sys.bodies, lay = M.orbitLayout(B), p = M.orbitPoint(B[cur], sys.t, lay[cur]);
    const sun = M.sunDirection(p);
    const yawT = Math.atan2(sun.x, sun.z) + Math.PI / 2; // with this yaw the day side faces screen left and the night side screen right
    return { sun, yawT, dx: -(yawT - 0.5) / 0.006, W: innerWidth, H: innerHeight };
  });
  const yDrag = Math.round(geo.H / 2), xDrag = Math.round(geo.W / 2);
  let remain = geo.dx;
  while (Math.abs(remain) > 1) {
    const step = Math.max(-90, Math.min(90, remain));
    await page.mouse.move(xDrag, yDrag); await page.mouse.down();
    const n = Math.max(3, Math.ceil(Math.abs(step) / 15));
    for (let i = 1; i <= n; i++) { await page.mouse.move(xDrag + step * i / n, yDrag); await s(12); }
    await page.mouse.up(); await s(90);
    remain -= step;
  }
  await s(500);

  /* ---- read the frame: limb glow, dark night away from towns, lit day ---- */
  const shot = await page.screenshot({ type: 'png' });
  const frame = await page.evaluate(async (b64) => {
    const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode();
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d'); g.drawImage(img, 0, 0);
    const sx = img.width / innerWidth, sy = img.height / innerHeight;
    const data = g.getImageData(0, 0, img.width, img.height).data;
    const rgb = (x, y) => { const X = Math.max(0, Math.min(img.width - 1, Math.round(x * sx))), Y = Math.max(0, Math.min(img.height - 1, Math.round(y * sy))), o = (Y * img.width + X) * 4; return [data[o], data[o + 1], data[o + 2]]; };
    const P = eval('planet'), cv = document.getElementById('map3d'), r = cv.getBoundingClientRect();
    const Wv = innerWidth, Hv = innerHeight, cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    const tf = Math.tan(42 * Math.PI / 360), dist = window.__vis3d.zoomState().dist; // perspective camera: fov 42 deg (vis3d.js)
    const proj = rad => (rad / Math.sqrt(dist * dist - rad * rad)) / tf * (Hv / 2);
    const Rp = proj(1), Ra = proj(1.055);
    const visible = (x, y) => x >= 0 && x < Wv && y >= 0 && y < Hv && document.elementFromPoint(x, y) === cv;
    const Wp = P.W, towns = P.settlements || [];
    const townSet = new Set(towns.map(t => t.k));
    const townDist = k => { let best = 99; const i = k % Wp, j = (k / Wp) | 0; for (const t of towns) { const ti = t.k % Wp, tj = (t.k / Wp) | 0; let di = Math.abs(i - ti); di = Math.min(di, Wp - di); best = Math.min(best, Math.max(di, Math.abs(j - tj))); } return best; };
    /* atmosphere: the shell just outside the planet silhouette, where it is visible and not under the UI */
    const ring = { glow: 0, dark: 0, samples: 0, glowRgb: null, darkRgb: null };
    for (let a = 0; a < 360; a += 2) {
      const ang = a * Math.PI / 180;
      for (const f of [0.45, 0.65, 0.85]) {
        const rad = Rp + (Ra - Rp) * f;
        const x = cx + rad * Math.cos(ang), y = cy + rad * Math.sin(ang);
        if (!visible(x, y)) continue;
        const p = rgb(x, y); ring.samples++;
        if (p[2] > 70 && p[2] > p[0] + 30) { ring.glow++; if (!ring.glowRgb) ring.glowRgb = p; }
        if (Math.max(p[0], p[1], p[2]) < 45) { ring.dark++; if (!ring.darkRgb) ring.darkRgb = p; }
      }
    }
    /* night side dark away from towns, day side lit away from towns: picks over the visible disc, cells > 2 from any town */
    const stride = Wv > 700 ? 40 : 24, night = [], day = [];
    for (let y = Math.max(40, cy - Rp * 0.86); y <= Math.min(Hv - 30, cy + Rp * 0.86); y += stride) {
      for (let x = Math.max(2, cx - Rp * 0.86); x <= Math.min(Wv - 2, cx + Rp * 0.86); x += stride) {
        if (Math.hypot(x - cx, y - cy) > Rp * 0.86) continue;
        if (!visible(x, y)) continue;
        const side = x > cx + Rp * 0.14 ? 'n' : x < cx - Rp * 0.24 ? 'd' : '';
        if (!side) continue;
        const h = window.__vis3d.pick(x, y); if (!h || h.cell === undefined) continue;
        const k = h.cell;
        if (townSet.has(k) || townDist(k) <= 2) continue;
        const p = rgb(x, y), lum = p[0] + p[1] + p[2];
        if (side === 'n') night.push(lum); else day.push(lum);
      }
    }
    const mean = a => a.length ? a.reduce((s, v) => s + v, 0) / a.length : 0;
    return {
      cx, cy, Wv, Hv, Rp, Ra, ring,
      night: { n: night.length, dark: night.filter(v => v < 110).length, lit: night.filter(v => v > 140).length, max: Math.max(0, ...night), mean: mean(night) },
      day: { n: day.length, lit: day.filter(v => v > 220).length, mean: mean(day), max: Math.max(0, ...day) }
    };
  }, shot.toString('base64'));
  check('The atmosphere draws a blue glow on the day limb', frame.ring.glow >= 3, '>= 3 blue limb samples — ' + JSON.stringify(frame.ring));
  check('The limb glow stays dark on the night limb', frame.ring.dark >= 3, '>= 3 dark limb samples — ' + JSON.stringify(frame.ring));
  check('The night side, away from towns, is dark', frame.night.n >= 12 && frame.night.dark === frame.night.n,
    `${frame.night.n} samples dark, max sum ${frame.night.max} — ` + JSON.stringify(frame.night));
  check('The day side, away from towns, is lit (so darkness is night, not a blank render)', frame.day.n >= 12 && frame.day.lit >= frame.day.n * 0.8,
    `${frame.day.lit}/${frame.day.n} bright, mean sum ${Math.round(frame.day.mean)} — ` + JSON.stringify(frame.day));

  /* ---- settlement lights: a town cell on the night side with a warm glow pixel on its own cell ---- */
  const scanTowns = () => page.evaluate(() => {
    const P = eval('planet'), cv = document.getElementById('map3d'), r = cv.getBoundingClientRect();
    const Wv = innerWidth, Hv = innerHeight, cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    const tf = Math.tan(42 * Math.PI / 360), dist = window.__vis3d.zoomState().dist;
    const Rp = (1 / Math.sqrt(dist * dist - 1)) / tf * (Hv / 2);
    const townSet = new Set((P.settlements || []).map(t => t.k));
    const visible = (x, y) => x >= 0 && x < Wv && y >= 0 && y < Hv && document.elementFromPoint(x, y) === cv;
    const pts = new Map(), stride = Rp > 250 ? 10 : 6;
    for (let y = Math.max(50, cy - Rp * 0.86); y <= Math.min(Hv - 30, cy + Rp * 0.86); y += stride) {
      for (let x = Math.max(2, cx + Rp * 0.06); x <= Math.min(Wv - 2, cx + Rp * 0.86); x += stride) {
        if (Math.hypot(x - cx, y - cy) > Rp * 0.86 || !visible(x, y)) continue;
        const h = window.__vis3d.pick(x, y); if (!h || h.cell === undefined || !townSet.has(h.cell)) continue;
        const a = pts.get(h.cell) || { k: h.cell, n: 0, sx: 0, sy: 0 };
        a.n++; a.sx += x; a.sy += y; pts.set(h.cell, a);
      }
    }
    return [...pts.values()].map(a => ({ k: a.k, n: a.n, x: a.sx / a.n, y: a.sy / a.n }));
  });
  /* refine the cell's screen point from a small local pick scan around a known point */
  const refine = (k, x0, y0, rad, margin) => page.evaluate(({ k, x0, y0, rad, margin }) => {
    const cv = document.getElementById('map3d'), r = cv.getBoundingClientRect();
    const Wv = innerWidth, Hv = innerHeight;
    const visible = (x, y) => x >= 0 && x < Wv && y >= 0 && y < Hv && document.elementFromPoint(x, y) === cv;
    const pts = [];
    for (let y = y0 - rad; y <= y0 + rad; y += 2) for (let x = x0 - rad; x <= x0 + rad; x += 2) {
      if (!visible(x, y)) continue;
      const h = window.__vis3d.pick(x, y);
      if (h && h.cell === k) pts.push([x, y]);
    }
    if (pts.length < 3) return null;
    let sx = 0, sy = 0; for (const p of pts) { sx += p[0]; sy += p[1]; }
    const x = sx / pts.length, y = sy / pts.length;
    const ok = (dx, dy) => { const h = window.__vis3d.pick(x + dx, y + dy); return !!(h && h.cell === k); };
    return { k, x, y, n: pts.length, inside: ok(-margin, 0) && ok(margin, 0) && ok(0, -margin) && ok(0, margin) };
  }, { k, x0, y0, rad, margin });
  const margin = frame.Rp > 250 ? 4 : 2;

  let seenTowns = 0, glowInfo = null, tap = null, tapInfo = null, tries = 0;
  for (; tries < 8 && !tap; tries++) {
    const nightTowns = await scanTowns();
    if (nightTowns.length > seenTowns) seenTowns = nightTowns.length;
    for (const t of nightTowns) {
      const spot = await refine(t.k, t.x, t.y, 16, margin);
      if (!spot) continue;
      /* the glow: warm pixels near the settlement cell's point, with a dark neighbourhood (night side) */
      const shot2 = await page.screenshot({ type: 'png' });
      const glow = await page.evaluate(async ({ b64, x, y, Rp }) => {
        const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode();
        const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d'); g.drawImage(img, 0, 0);
        const sx = img.width / innerWidth, sy = img.height / innerHeight;
        const data = g.getImageData(0, 0, img.width, img.height).data;
        const d4 = (px, py) => { const X = Math.max(0, Math.min(img.width - 1, Math.round(px * sx))), Y = Math.max(0, Math.min(img.height - 1, Math.round(py * sy))), o = (Y * img.width + X) * 4; return [data[o], data[o + 1], data[o + 2]]; };
        const R = Math.min(24, Math.max(9, Rp * 0.075));
        let warm = 0, best = null, bestLum = 0, bright = 0;
        for (let dy = -R; dy <= R; dy += 1) for (let dx = -R; dx <= R; dx += 1) {
          if (dx * dx + dy * dy > R * R) continue;
          const d = d4(x + dx, y + dy), lum = d[0] + d[1] + d[2];
          if (d[0] > 40 && d[0] - d[2] > 15 && d[1] - d[2] > 4 && lum > 70 && lum < 600) { warm++; if (lum > bestLum) { bestLum = lum; best = [d[0], d[1], d[2]]; } }
          else if (lum > 140) bright++;
        }
        let darkRing = 0, nRing = 0;
        for (let a = 0; a < 16; a++) {
          const ang = a * Math.PI / 8, d = d4(x + (R + 10) * Math.cos(ang), y + (R + 10) * Math.sin(ang));
          const lum = d[0] + d[1] + d[2]; nRing++; if (lum < 130) darkRing++;
        }
        return { warm, best, darkRing, nRing, bright, R };
      }, { b64: shot2.toString('base64'), x: spot.x, y: spot.y, Rp: frame.Rp });
      const lit = glow.warm >= 2 && glow.darkRing >= glow.nRing * 0.75;
      if (lit || !glowInfo) glowInfo = { k: spot.k, spot, glow };
      if (!lit) continue;
      glowInfo = { k: spot.k, spot, glow };
      /* fresh point inside the cell, then tap at once */
      const fresh = await refine(t.k, spot.x, spot.y, 26, margin);
      if (!fresh || !fresh.inside) continue;
      if (frame.Wv < 700) await page.touchscreen.tap(fresh.x, fresh.y); else await page.mouse.click(fresh.x, fresh.y);
      await s(220);
      const after = await page.evaluate(() => ({ view: window.__sys().view, probe: window.__sys().probe }));
      const i = t.k % loaded.W, j = (t.k / loaded.W) | 0;
      tapInfo = { target: { i, j }, fresh, after, glow };
      if (after.probe && after.probe.i === i && after.probe.j === j && after.view === 'globe') { tap = after; break; }
    }
    if (!tap) await s(1200); /* the globe spins: let another night town come round */
  }
  check('A settlement cell is visible on the night side', seenTowns > 0, '>= 1 town on the night side — ' + seenTowns);
  check('Settlement lights glow on their town cell on the night side', !!(glowInfo && glowInfo.glow.warm >= 2 && glowInfo.glow.darkRing >= glowInfo.glow.nRing * 0.75),
    '>= 2 warm pixels on the cell, dark ring — ' + JSON.stringify(glowInfo && { k: glowInfo.k, spot: glowInfo.spot, glow: glowInfo.glow }));
  check('A tap on a lit settlement picks that same cell', !!(tap && tapInfo && tap.probe && tap.probe.i === tapInfo.target.i && tap.probe.j === tapInfo.target.j),
    'probeAt equals the town cell — ' + JSON.stringify(tapInfo && { target: tapInfo.target, probe: tapInfo.after.probe, view: tapInfo.after.view, fresh: tapInfo.fresh, tries }));

  log(pass + ' passed, ' + fail + ' failed');
  return { passed: pass, failed: fail };
};
