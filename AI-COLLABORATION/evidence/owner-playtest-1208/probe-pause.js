/* DIR-D282: is the motion on the paused map presentation-only, misleading, or authoritative?
   Runs the product at main 4dc39a8 in Chromium, pauses, and records:
     - Saves.hash(snapshot) and __planet.year / step_ before and after 10 s paused
     - route endpoints and Society.flows volumes (the objects the markers are drawn from)
     - canvas pixels after an unprompted wait, and after a forced repaint, to see what moves
   Nothing here is committed; it only prints a log. */
const { chromium } = require('playwright');
const fs = require('fs');

const URL = 'http://127.0.0.1:8931/index.html';
const FIX = 'C:/Users/Brendan/AppData/Local/Temp/d282/main/tests/fixtures/realms.s2w.txt';
const OUT = 'C:/Users/Brendan/AppData/Local/Temp/d282';
const log = (...a) => console.log(...a);

const PX = `
  window.__grab = () => {
    const c = document.getElementById('map');
    const t = document.createElement('canvas'); t.width = 160; t.height = Math.max(1, Math.round(160 * c.height / c.width));
    const g = t.getContext('2d'); g.drawImage(c, 0, 0, t.width, t.height);
    return { w: t.width, h: t.height, d: g.getImageData(0, 0, t.width, t.height).data };
  };
  window.__setBase = () => { const q = __grab(); window.__base = { w: q.w, h: q.h, d: new Uint8ClampedArray(q.d) }; return q.w + 'x' + q.h; };
  window.__diff = () => {
    const a = __grab(), b = window.__base;
    if (!b || b.w !== a.w) return { err: 'no base' };
    let changed = 0, minx = 1e9, miny = 1e9, maxx = -1, maxy = -1;
    for (let y = 0; y < a.h; y++) for (let x = 0; x < a.w; x++) {
      const i = (y * a.w + x) * 4;
      const dd = Math.abs(a.d[i]-b.d[i]) + Math.abs(a.d[i+1]-b.d[i+1]) + Math.abs(a.d[i+2]-b.d[i+2]);
      if (dd > 24) { changed++; if (x<minx) minx=x; if (y<miny) miny=y; if (x>maxx) maxx=x; if (y>maxy) maxy=y; }
    }
    const total = a.w * a.h;
    return { w: a.w, h: a.h, changed, total, pct: +(100*changed/total).toFixed(2), bbox: changed ? [minx,miny,maxx,maxy] : null };
  };
  window.__state = () => {
    const P = window.__planet, g = Saves.snapshot();
    const FL = window.Society && Society.flows ? Society.flows(P).list : [];
    return {
      year: P.year, step: P.step_ || 0, speed: Clock.speed,
      playing: document.getElementById('play').getAttribute('aria-pressed') === 'true',
      playLabel: document.getElementById('play').textContent.trim(),
      view: __sys().view, layer,
      hash: Saves.hash(g), hashPlanet: Saves.hash(P),
      routes: (P.routes || []).length,
      routeCells: (P.routes || []).slice(0, 10).map(r => [r.a, r.b]),
      flows: FL.length, flowVol: +FL.reduce((s, f) => s + f.vol, 0).toFixed(6),
      flowSample: FL.slice(0, 6).map(f => [f.a, f.b, +f.vol.toFixed(6), +f.ab.toFixed(6), +f.ba.toFixed(6)]),
      settlements: (P.settlements || []).length,
      stSample: (P.settlements || []).slice(0, 6).map(s => [s.id, s.k, s.pop | 0]),
      now: Math.round(performance.now()),
    };
  };
  // every route-load dot the layer would draw right now, from the same numbers closeview.js uses
  window.__dots = () => {
    const P = window.__planet, W = P.W, now = performance.now() / 1000;
    const FL = Society.flows(P).list, fm = new Map(FL.map(f => [f.a < f.b ? f.a + ':' + f.b : f.b + ':' + f.a, f]));
    const out = [];
    for (const r of P.routes || []) {
      const f = fm.get(r.a < r.b ? r.a + ':' + r.b : r.b + ':' + r.a); if (!f) continue;
      const a = __pos(r.a % W, (r.a / W) | 0), b = __pos(r.b % W, (r.b / W) | 0);
      if (!a.vis || !b.vis) continue;
      for (const [dir, amt] of [[1, f.ab], [-1, f.ba]]) {
        if (amt <= 0) continue;
        const p0 = ((f.a === r.a) === (dir === 1)) ? a : b, p1 = ((f.a === r.a) === (dir === 1)) ? b : a;
        const n = Math.min(4, 1 + Math.round(2 * Math.sqrt(amt)));
        for (let i = 0; i < n; i++) { const t = (now * 0.25 + i / n + (dir < 0 ? 0.5 / n : 0)) % 1; out.push([+(p0.x + (p1.x - p0.x) * t).toFixed(1), +(p0.y + (p1.y - p0.y) * t).toFixed(1)]); }
      }
    }
    return out;
  };
  // where the route loads are drawn: same formula as closeview.js (now * 0.25 + i / n) % 1
  window.__loadPos = () => {
    const P = window.__planet, now = performance.now() / 1000;
    const out = [];
    for (const r of (P.routes || []).slice(0, 3)) out.push([r.a, r.b, +(((now * 0.25) % 1)).toFixed(4)]);
    return { now: +now.toFixed(3), phase: +(((now * 0.25) % 1)).toFixed(4), sample: out };
  };
`;

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 2 });
  const errs = [];
  page.on('pageerror', e => errs.push('PAGE_ERR ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errs.push('CONSOLE_ERR ' + m.text()); });

  await page.goto(URL, { waitUntil: 'load' });
  await page.waitForFunction(() => !!window.__planet && !!window.Clock && !!window.Saves, null, { timeout: 120000 });
  log('boot  ', JSON.stringify(await page.evaluate(() => ({ year: __planet.year, view: __sys().view, n: __planet.settlements.length }))));

  await page.evaluate(PX);

  // ---- load the fixture through the product's own load path (Saves.open + Saves.apply) ----
  const loaded = await page.evaluate(async () => {
    const txt = await (await fetch('/tests/fixtures/realms.s2w.txt')).text();
    const o = await Saves.open(txt);
    Saves.apply(o, 'realms.s2w.txt');
    return { planet: o.preview.planet, year: o.preview.year, towns: o.preview.towns };
  });
  log('load  ', JSON.stringify(loaded));
  await page.waitForFunction(() => window.__planet && window.__planet.settlements.length > 0, null, { timeout: 120000 });
  // dismiss the start screen the same way the Back button does, so the world is what is on screen
  const over = await page.evaluate(() => { const b = document.querySelector('.fr-start [data-act="back"]'); if (b) { b.click(); return 'clicked back'; } const o = document.querySelector('.fr-start'); if (o) { o.hidden = true; return 'hid overlay'; } return 'none'; });
  log('start ', over);
  await page.evaluate(() => { const w = document.getElementById('welcome'); const b = document.getElementById('welcomeok'); if (w && b) b.click(); });
  await page.waitForTimeout(1200);

  // ---- advance until the route loads exist (they are only drawn for routes carrying goods) ----
  const adv = await page.evaluate(() => {
    const P = __planet; let n = 0;
    const busy = () => Society.flows(P).list.filter(f => f.vol > 0);
    for (; n < 6000; n += 100) { __runSteps(100); if (busy().length >= 3) break; }
    const FL = Society.flows(P).list;
    return { ran: n, year: P.year, routes: (P.routes || []).length, flows: FL.length, vol: +FL.reduce((s, f) => s + f.vol, 0).toFixed(4), busy: busy().length };
  });
  log('advance', JSON.stringify(adv));

  // ---- Peoples layer, map view, zoomed to the busiest settlement ----
  await page.evaluate(() => { document.querySelector('#layergroups [data-g="folk"]').click(); document.querySelector('#layers [data-l="peoples"]').click(); });
  log('layer ', JSON.stringify(await page.evaluate(() => ({ layer, pressed: document.querySelector('#layers [data-l="peoples"]').getAttribute('aria-pressed') }))));
  await page.evaluate(() => {
    const P = __planet;
    const best = P.settlements.slice().sort((a, b) => (b.pop | 0) - (a.pop | 0))[0];
    __camFly(best ? best.k : 0, 2.6, true);
  });
  await page.waitForTimeout(300);

  // ---- pause exactly as the Owner does ----
  await page.evaluate(() => document.getElementById('play').click());
  await page.waitForTimeout(400);
  const s0 = await page.evaluate(() => __state());
  log('PAUSED', JSON.stringify(s0));
  log('px    ', await page.evaluate(() => __setBase()));
  await page.evaluate(() => __draw());
  await page.waitForTimeout(200);
  log('px    base after forced draw', JSON.stringify(await page.evaluate(() => __diff())));
  await page.evaluate(() => __setBase());
  // ---- control: two repaints at the same instant must not move anything ----
  const ctl = await page.evaluate(() => { __setBase(); __draw(); __draw(); return __diff(); });
  log('CTRL  two draws, no wait', JSON.stringify(ctl));
  const lp0 = await page.evaluate(() => __loadPos());
  const dots0 = await page.evaluate(() => __dots());
  log('load  t0', JSON.stringify(lp0));
  log('dots  t0', dots0.length, JSON.stringify(dots0.slice(0, 6)));

  // ---- A: 10 s paused, nothing touched ----
  await page.waitForTimeout(10000);
  const s1 = await page.evaluate(() => __state());
  const dA = await page.evaluate(() => __diff());
  const lp1 = await page.evaluate(() => __loadPos());
  log('A 10s paused, untouched');
  log('  state', JSON.stringify(s1));
  log('  pixels vs base', JSON.stringify(dA));
  log('  load phase', JSON.stringify(lp1));
  log('  hashSame', s1.hash === s0.hash, 'planetSame', s1.hashPlanet === s0.hashPlanet, 'yearSame', s1.year === s0.year, 'routesSame', JSON.stringify(s1.routeCells) === JSON.stringify(s0.routeCells), 'flowsSame', s1.flowVol === s0.flowVol);

  // ---- B: same pause, force one repaint ----
  await page.evaluate(() => __draw());
  await page.waitForTimeout(150);
  const dB = await page.evaluate(() => __diff());
  const s2 = await page.evaluate(() => __state());
  const dots1 = await page.evaluate(() => __dots());
  const moved = dots0.length === dots1.length ? dots0.map((p, i) => +Math.hypot(p[0] - dots1[i][0], p[1] - dots1[i][1]).toFixed(1)) : [];
  log('B forced repaint after 10 s paused');
  log('  pixels vs base', JSON.stringify(dB));
  log('  dots after', dots1.length, JSON.stringify(dots1.slice(0, 6)));
  log('  dot travel px (first 8)', JSON.stringify(moved.slice(0, 8)), 'max', Math.max(...moved));
  log('  hashSame', s2.hash === s0.hash, 'yearSame', s2.year === s0.year);
  const shot = await page.screenshot({ path: OUT + '/paused-peoples.png' });
  log('  shot', shot.length, 'bytes');

  // ---- C: another 10 s, another repaint ----
  await page.evaluate(() => __setBase());
  await page.waitForTimeout(10000);
  await page.evaluate(() => __draw());
  await page.waitForTimeout(150);
  const dC = await page.evaluate(() => __diff());
  const s3 = await page.evaluate(() => __state());
  log('C second 10 s, forced repaint');
  log('  pixels vs base', JSON.stringify(dC));
  log('  hashSame', s3.hash === s0.hash, 'yearSame', s3.year === s0.year, 'stepSame', s3.step === s0.step);
  log('  load phase', JSON.stringify(await page.evaluate(() => __loadPos())));

  // ---- D: camera pan while paused (a repaint for a different reason) ----
  await page.evaluate(() => __setBase());
  await page.evaluate(() => { const P = __planet; const b = P.settlements.slice().sort((x, y) => (y.pop | 0) - (x.pop | 0))[1] || P.settlements[0]; __camFly(b.k, 7, false); });
  await page.waitForTimeout(1500);
  const dD = await page.evaluate(() => __diff());
  const s4 = await page.evaluate(() => __state());
  log('D camera pan while paused');
  log('  pixels vs base', JSON.stringify(dD));
  log('  hashSame', s4.hash === s0.hash, 'yearSame', s4.year === s0.year);

  // ---- E: resume, confirm the clock really is stopped while paused ----
  await page.evaluate(() => document.getElementById('play').click());
  await page.waitForTimeout(3000);
  const s5 = await page.evaluate(() => __state());
  log('E resumed 3 s', JSON.stringify({ year: s5.year, step: s5.step, playing: s5.playing, playLabel: s5.playLabel, hash: s5.hash, changedVsPaused: s5.hash !== s0.hash }));

  log('errors', JSON.stringify(errs.slice(0, 8)));
  await browser.close();
})().catch(e => { console.error('FATAL', e); process.exit(1); });
