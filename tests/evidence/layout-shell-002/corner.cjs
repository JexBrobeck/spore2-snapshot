// LAYOUT-SHELL-002 — the top-left clear-tap corner measurement (DIR-D212/D227).
//
// DIR-D212 recorded, against the old phone frame, that the top-left 200 px square at 430x932 had a 0 px clear tap
// disc (the clock card and the Next advice card filled it); at 1400 it was 8 px. This measures the same square on the
// step-2 shell and prints the largest disc of points that really reach the planet, so "fixed" is a number.
//
// A point is clear when document.elementFromPoint(x, y) resolves to the active world canvas or something inside it.
// The disc is the largest circle (centre on a 10 px grid, radius in 4 px steps, three sampled rings) whose samples are
// all clear and which fits inside the square. No overlap is assumed; the page is asked.
//
//   W=430 H=932 SHOT=/tmp/corner-430x932.png "$FREEBUFF_BUN" tests/serve.js tests/evidence/layout-shell-002/corner.cjs
module.exports = async (page, log) => {
  const s = ms => new Promise(r => setTimeout(r, ms));
  await s(5600);
  await page.evaluate(() => { const w = document.getElementById('welcomeok'); if (w && !document.getElementById('welcome').hidden) w.click(); });
  await s(900);

  const m = await page.evaluate(() => {
    const SQ = 200;
    const cv = document.getElementById('map') || document.getElementById('map3d');
    const clear = (x, y) => { const e = document.elementFromPoint(x, y); return !!(e && cv && (e === cv || cv.contains(e))); };
    const cache = new Map();
    const at = (x, y) => { const k = x + ',' + y; if (!cache.has(k)) cache.set(k, clear(x, y)); return cache.get(k); };
    let best = 0, centre = null, clearPoints = 0;
    for (let y = 0; y < SQ; y += 2) for (let x = 0; x < SQ; x += 2) if (at(x, y)) clearPoints++;
    for (let cy = 0; cy <= SQ; cy += 10) for (let cx = 0; cx <= SQ; cx += 10) {
      let r = 0;
      for (let rr = 4; rr <= SQ; rr += 4) {
        if (cx - rr < 0 || cy - rr < 0 || cx + rr > SQ || cy + rr > SQ) break;
        let ok = at(cx, cy);
        for (const f of [1, 0.66, 0.33]) for (let a = 0; a < 360 && ok; a += 20) {
          const x = Math.round(cx + rr * f * Math.cos(a * Math.PI / 180));
          const y = Math.round(cy + rr * f * Math.sin(a * Math.PI / 180));
          if (!at(x, y)) ok = false;
        }
        if (!ok) break;
        r = rr;
      }
      if (r > best) { best = r; centre = { x: cx, y: cy }; }
    }
    const st = document.getElementById('stage');
    return { square: SQ + 'x' + SQ, discPx: best, centre, clearPoints2pxGrid: clearPoints,
      shell: !!(st && st.classList.contains('ls-phone')), vp: [innerWidth, innerHeight],
      topLine: (() => { const t = document.querySelector('[data-topline]'); return t ? (() => { const r = t.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }; })() : null; })(),
      dock: (() => { const d = document.querySelector('.ls-dock'); if (!d || !d.getClientRects().length) return null; const r = d.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }; })() };
  });
  log('CORNER ' + JSON.stringify(m));
  if (process.env.SHOT) { try { await page.screenshot({ path: process.env.SHOT }); log('SHOT ' + process.env.SHOT); } catch (e) { log('SHOT failed: ' + String(e && e.message || e)); } }

  let pass = 0, fail = 0;
  const check = (n, ok, x) => { ok ? pass++ : fail++; log((ok ? 'PASS ' : 'FAIL ') + n + (x !== undefined ? ' — ' + x : '')); };
  check('The top-left 200 px square offers a clear tap disc (was 0 px on the old frame at 430x932)', m.discPx > 0, JSON.stringify({ discPx: m.discPx, centre: m.centre, clearPoints: m.clearPoints2pxGrid }));
  if (m.vp[0] <= 520) check('The phone shell draws one top line and one dock, and the clear disc sits below them',
    !!m.shell && !!m.topLine && !!m.dock && m.centre && m.centre.y > m.topLine.h + 8, JSON.stringify({ shell: m.shell, topLine: m.topLine, dock: m.dock, centre: m.centre }));
  log(pass + ' passed, ' + fail + ' failed');
  return { passed: pass, failed: fail };
};
