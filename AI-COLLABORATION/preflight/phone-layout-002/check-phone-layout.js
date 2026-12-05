// PHONE-LAYOUT-002 check harness — SPEC-PHONE-LAYOUT-002 (L-01…L-09, Amendment A) and L-10 (DIR-D150 P3).
//
// Tests only: nothing here is application code, and no check needs the implementation to invent a class name. The bar is
// the row that holds Pause, the speed menu and Deep time; the chip is the smallest on-screen element that starts "Next";
// the rail is the visible tool column. Where the design names a control the build does not have yet, the check fails with
// that reason instead of guessing — on a build that has not done the layout the harness must fail, and that is the point.
//
// Run (phone and desktop):
//   NODE_PATH=<repo>/.tools/pw/node_modules W=430 H=932 bun tests/serve.js AI-COLLABORATION/preflight/phone-layout-002/check-phone-layout.js
//   NODE_PATH=<repo>/.tools/pw/node_modules W=1400 H=850 bun tests/serve.js AI-COLLABORATION/preflight/phone-layout-002/check-phone-layout.js
// CAPTURE=1 records the comparison baseline and writes it to $BASE_OUT (default: this directory's
// baseline-phone-fit.json). It is meant to be run on the PHONE-FIT build, whose numbers the layout must beat:
//   CAPTURE=1 BASE_OUT=<this dir>/baseline-phone-fit.json W=430 H=932 bun tests/serve.js <abs path>/check-phone-layout.js
const fs = require('fs'), path = require('path'), cp = require('child_process');
const ROOT = path.resolve(__dirname, '../../..');
const BASE = process.env.BASE_OUT || path.join(__dirname, 'baseline-phone-fit.json');
const PF_RUNNER = path.join(ROOT, 'AI-COLLABORATION/preflight/phone-fit-001/run-phone-fit.js');
const CAPTURE = process.env.CAPTURE === '1';

module.exports = async (page, log) => {
  const s = ms => page.waitForTimeout(ms);
  const J = o => JSON.stringify(o);
  let pass = 0, fail = 0, inc = 0;
  const check = (n, ok, detail) => {
    if (ok === null) { inc++; log(`INCONCLUSIVE ${n}${detail !== undefined ? ' — ' + detail : ''}`); }
    else if (ok) { pass++; log(`PASS ${n}${detail !== undefined ? ' — ' + detail : ''}`); }
    else { fail++; log(`FAIL ${n}${detail !== undefined ? ' — ' + detail : ''}`); }
  };

  /* One in-page helper set, re-injected after any reload. Everything is read from the page as it stands: no simulation
     state is changed by the measurements, and the only writes are the ones a player could make (the event line's text in
     L-03, the Save button in L-10). */
  const inject = () => page.evaluate(() => {
    const vis = e => {
      if (!e || !e.isConnected) return false;
      if (e.closest('[hidden]')) return false;
      const cs = getComputedStyle(e);
      if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity === 0) return false;
      const r = e.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    };
    const V = sel => [...document.querySelectorAll(sel)].filter(vis);
    const V1 = sel => V(sel)[0] || null;
    const rect = e => { const r = e.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), r: Math.round(r.right), b: Math.round(r.bottom), w: Math.round(r.width), h: Math.round(r.height) }; };
    const name = e => String((e.getAttribute && (e.getAttribute('aria-label') || e.getAttribute('title'))) || e.textContent || '').replace(/\s+/g, ' ').trim();
    const reaches = e => { const r = e.getBoundingClientRect(); if (!r.width || !r.height) return false; const t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!(t && (t === e || e.contains(t))); };
    /* the planet's unobstructed pixels: points where the topmost element is the map canvas itself */
    const planet = step => {
      const W = innerWidth, H = innerHeight; let hit = 0, total = 0;
      for (let y = step; y < H; y += step) for (let x = step; x < W; x += step) {
        total++; const e = document.elementFromPoint(x, y);
        if (e && (e.id === 'map' || e.id === 'map3d')) hit++;
      }
      return { area: hit * step * step, points: hit, sampled: total, step, vw: W, vh: H };
    };
    const bands = () => {
      const out = {};
      for (const [k, sel] of Object.entries({ top: '.fr-top', crumbs: '#crumbs, .fr-crumbs', time: '.fr-time', status: '.fr-status', icons: '.fr-icons' })) {
        const e = V1(sel); out[k] = e ? rect(e) : null;
      }
      return out;
    };
    const control = e => { const t = e.tagName; return t === 'BUTTON' || t === 'A' || t === 'INPUT' || t === 'SELECT' || t === 'TEXTAREA' || t === 'CANVAS' || e.getAttribute('role') === 'button' || e.getAttribute('role') === 'tab' || getComputedStyle(e).cursor === 'pointer'; };
    /* 24 px grid over the upper half: the map, or something a player can see and use. A container that swallows taps is
       never exempt, however large or transparent. */
    const grid = step => {
      const EXEMPT = el => !el || el.id === 'stage' || el.id === 'map' || el.id === 'map3d' || el.id === 'minimap' ||
        el === document.body || el === document.documentElement || el.tagName === 'MAIN';
      const bad = [];
      for (let y = step; y < innerHeight / 2; y += step) for (let x = step; x < innerWidth; x += step) {
        const e = document.elementFromPoint(x, y);
        if (EXEMPT(e) || control(e)) continue;
        const cs = getComputedStyle(e);
        const invisible = +cs.opacity === 0 || cs.visibility === 'hidden' || cs.pointerEvents === 'none' ? false : true;
        if (cs.pointerEvents === 'none') continue;
        const painted = (cs.backgroundColor && cs.backgroundColor !== 'rgba(0, 0, 0, 0)') || cs.backgroundImage !== 'none' ||
          (parseFloat(cs.borderTopWidth) + parseFloat(cs.borderLeftWidth) > 0) || (e.textContent || '').trim().length > 0;
        bad.push({ x, y, tag: e.tagName.toLowerCase() + '.' + String(e.className || '').split(' ').filter(Boolean).join('.'), painted, invisible });
      }
      /* a painted, readable card is not an "invisible tap interceptor": only unpainted containers are */
      const badUnpainted = bad.filter(b => !b.painted);
      return { n: badUnpainted.length, sample: badUnpainted.slice(0, 6), paintedCards: bad.length - badUnpainted.length };
    };
    /* the chrome, located by role. Every entry is the visible element, never the first match in the document (the hidden
       Tools tab panel is #tools; the visible rail is .fr-tools). */
    const chrome = () => {
      const out = {}, els = {};
      const add = (k, e) => { els[k] = e || null; out[k] = e ? Object.assign(rect(e), { reaches: reaches(e), name: name(e).slice(0, 40) }) : null; };
      const play = V1('#play'), deep = V1('#frdt');
      let bar = V1('.fr-time');
      if (!bar && play && deep) { let a = play; while (a && !a.contains(deep)) a = a.parentElement; bar = a; }
      add('bar', bar); add('play', play); add('deep', deep);
      /* the speed control: the one-button cycler on the folded phone clock, else the four-button menu */
      add('speed', V1('.fr-xcyc') || V1('.fr-speed'));
      add('fold', V1('.fr-fold')); add('timefold', V1('.fr-tc')); // the card's ×, and the clock's ⌄/⌃
      const next = V1('#advice');
      add('next', next);
      let chip = null;
      if (next) {
        /* the chip carries the sentence, not just the word: "Next:" on its own is the label inside the card */
        const cands = [next, ...next.querySelectorAll('*')].filter(e => {
          if (!vis(e)) return false;
          const t = name(e);
          return /^next[:.]?\s*\S/i.test(t) && t.replace(/^next[:.]?\s*/i, '').length > 6;
        });
        cands.sort((a, b) => { const A = a.getBoundingClientRect(), B = b.getBoundingClientRect(); return A.width * A.height - B.width * B.height; });
        chip = cands[0] || null;
      }
      add('chip', chip);
      add('tools', V('button,[role=button]').find(e => /^(tools|show tools|hide tools)$/i.test(name(e))) || null);
      add('rail', V1('.fr-tools'));
      add('zoomIn', V1('#zin')); add('zoomOut', V1('#zout'));
      add('mini', V1('#minimap') || V1('.fr-mini'));
      add('key', V1('.fr-legbtn'));
      add('tile', V('.fr-bottom:not(.empty)')[0] || null);
      add('views', V1('#views'));
      add('sheet', V1('#sheet'));
      window.__els = els; window.__bar = bar; window.__chip = chip;
      return Object.assign(out, { vp: { w: innerWidth, h: innerHeight } });
    };
    const nested = (a, b) => { const x = window.__els[a], y = window.__els[b]; return !!(x && y && (x === y || x.contains(y) || y.contains(x))); };
    window.__pl = { vis, V, V1, rect, name, reaches, planet, bands, grid, chrome, nested };
  });

  const settle = async (first) => {
    await page.waitForTimeout(first ? 3200 : 1800);
    await page.evaluate(() => { const w = document.getElementById('welcomeok'); if (w && !document.getElementById('welcome').hidden) w.click(); });
    await page.waitForTimeout(150);
    await page.evaluate(() => { const p = document.getElementById('play'); if (p && p.getAttribute('aria-pressed') === 'true') p.click(); }); // paused: one state for every run
    await page.waitForTimeout(900);
  };

  await settle(true);
  await inject();
  /* One explicit parked state for every measurement. At desktop the clock cell is centred in a 1fr column between the status
     card and the icon strip, so any change in the status card's own text moves its x by a few pixels. Pausing and waiting
     longer than the atlas rail's 800 ms repaint makes the capture and the check read the same text. */
  await page.evaluate(() => { const p = document.getElementById('play'); if (p && p.getAttribute('aria-pressed') === 'true') p.click(); });
  await page.waitForTimeout(1400);
  const vp = await page.evaluate(() => ({ w: innerWidth, h: innerHeight }));
  const phone = vp.w < 1000;            // the design is phone-only; 1400×850 is the desktop contract (L-06)
  const viewport = vp.w + 'x' + vp.h;
  const base = (() => { try { return JSON.parse(fs.readFileSync(BASE, 'utf8')); } catch (e) { return null; } })();
  const tap = async r => { await page.touchscreen.tap(r.x + r.w / 2, r.y + r.h / 2); };

  /* ---------- capture: the PHONE-FIT numbers this build must beat (run on the PHONE-FIT commit) ---------- */
  if (CAPTURE) {
    const px = await page.evaluate(() => window.__pl.planet(8));
    const bands = await page.evaluate(() => window.__pl.bands());
    const cur = base || { build: process.env.BUILD || 'PHONE-FIT', planet: {}, desktop: null };
    cur.planet[viewport] = px.area;
    if (vp.w >= 1000) cur.desktop = bands;
    fs.writeFileSync(BASE, JSON.stringify(cur, null, 2) + '\n');
    log('CAPTURE ' + J({ viewport, area: px.area, bands }));
    return { passed: 1, failed: 0 };
  }

  /* ---------- L-01: more unobstructed planet than the PHONE-FIT build (Amendment A: pixels, same state) ---------- */
  const px = await page.evaluate(() => window.__pl.planet(8));
  const basePx = base && base.planet && base.planet[viewport];
  check('L-01 the planet has more unobstructed area than the PHONE-FIT build',
    !phone ? null : (basePx ? px.area > basePx * 1.02 : null),
    J({ viewport, now: px.area, base: basePx || 'no baseline for this viewport', ratio: basePx ? +(px.area / basePx).toFixed(3) : null, points: px.points }));

  /* ---------- L-06: the desktop 1400×850 bands are unchanged from the PHONE-FIT build ---------- */
  if (!phone) {
    const now = await page.evaluate(() => window.__pl.bands());
    const bd = base && base.desktop;
    const pick = o => o && J({ top: o.top, crumbs: o.crumbs, time: o.time });
    check('L-06 the desktop 1400×850 chrome bands are unchanged from the PHONE-FIT build',
      bd ? pick(now) === pick(bd) : null, J({ now, base: bd || 'no baseline' }));
  } else {
    check('L-06 the desktop 1400×850 chrome bands are unchanged from the PHONE-FIT build', null, 'desktop-only check; this run is a phone viewport');
  }

  /* ---------- L-02: every required control available, then no two chrome elements intersect (Amendment A order) ---------- */
  const REQUIRED = ['play', 'speed', 'deep', 'next', 'tools', 'zoomIn', 'zoomOut', 'mini'];
  const availability = c => ({
    missing: REQUIRED.filter(k => !c[k]),
    clipped: REQUIRED.filter(k => c[k] && (c[k].x < 0 || c[k].y < 0 || c[k].r > c.vp.w || c[k].b > c.vp.h || !c[k].w || !c[k].h)),
    unreachable: REQUIRED.filter(k => c[k] && !c[k].reaches)
  });
  /* the chrome that must never overlap another piece of chrome. The panel a rail opens is not in the list: a panel covering
     the map is its job; what must stay reachable is the bottom bar and the Tools control, asserted where it opens. */
  const pairKeys = ['bar', 'next', 'tools', 'rail', 'zoomIn', 'zoomOut', 'mini', 'key', 'tile'];
  /* one read of the last chrome snapshot: only elements that are visible, and skip a control nested in its own card */
  const intersections = () => page.evaluate(keys => {
    const P = window.__pl, E = window.__els, out = [];
    for (let i = 0; i < keys.length; i++) for (let j = i + 1; j < keys.length; j++) {
      const a = keys[i], b = keys[j], ea = E[a], eb = E[b];
      if (!ea || !eb || ea === eb || !P.vis(ea) || !P.vis(eb)) continue;
      if (ea.contains(eb) || eb.contains(ea)) continue;
      const ra = ea.getBoundingClientRect(), rb = eb.getBoundingClientRect();
      const ox = Math.min(ra.right, rb.right) - Math.max(ra.left, rb.left), oy = Math.min(ra.bottom, rb.bottom) - Math.max(ra.top, rb.top);
      if (ox > 0 && oy > 0) out.push({ a, b, area: Math.round(ox * oy) });
    }
    return out;
  }, pairKeys);
  const l2 = { default: null, railOpen: null, tileOpen: null };
  if (phone) {
    const A = await page.evaluate(() => window.__pl.chrome());
    l2.default = { availability: availability(A), intersections: await intersections(A) };

    /* rail open */
    if (A.tools) {
      await tap(A.tools); await s(500);
      const B = await page.evaluate(() => window.__pl.chrome());
      const av = availability(B);
      const keep = ['bar', 'tools'];
      l2.railOpen = {
        opened: !!(B.rail || B.sheet),
        keepAvailable: { missing: keep.filter(k => !B[k]), clipped: keep.filter(k => B[k] && (B[k].x < 0 || B[k].y < 0 || B[k].r > B.vp.w || B[k].b > B.vp.h)), unreachable: keep.filter(k => B[k] && !B[k].reaches) },
        chipVisible: !!B.chip,
        unavailable: { missing: av.missing, clipped: av.clipped, unreachable: av.unreachable },
        panel: B.rail || B.sheet, intersections: await intersections(B)
      };
      await page.keyboard.press('Escape'); await s(300);
    } else l2.railOpen = { opened: false, why: 'no visible Tools control to open a rail with' };

    /* tile card open */
    await page.touchscreen.tap(Math.round(vp.w / 2), Math.round(vp.h / 2)); await s(600);
    const C = await page.evaluate(() => window.__pl.chrome());
    l2.tileOpen = { tile: C.tile, intersections: await intersections(C) };
    const fold = await page.evaluate(() => { const e = window.__pl.V('.fr-fold')[0] || window.__pl.V('[aria-label*="Hide the card"]')[0]; return e ? window.__pl.rect(e) : null; });
    if (fold) { await tap(fold); await s(300); }
    l2.tileOpen.dismissed = await page.evaluate(() => !window.__pl.vis(window.__els.tile));
  }
  const avOk = a => !a.missing.length && !a.clipped.length && !a.unreachable.length;
  const railOk = r => r && r.opened && avOk(r.keepAvailable) && !r.intersections.length;
  const tileOk = t => t && !!t.tile && !t.intersections.length;
  check('L-02 every required control is available, and no two chrome elements intersect (default, rail open, tile card open)',
    !phone ? null : (avOk(l2.default.availability) && !l2.default.intersections.length && railOk(l2.railOpen) && tileOk(l2.tileOpen)),
    J(l2));

  /* ---------- L-03: the event line lives in the bar, and the bar's controls do not move as it changes ---------- */
  let l3;
  if (!phone) l3 = null;
  else {
    const line = await page.evaluate(() => {
      const P = window.__pl, bar = window.__bar;
      const cand = ['#advice', '.fr-banners', '.fr-story', '.fr-advice'].flatMap(s => P.V(s));
      const inside = cand.filter(e => bar && e !== bar && bar.contains(e));
      window.__line = inside[0] || null;
      return window.__line ? { sel: window.__line.id || String(window.__line.className), text: (window.__line.textContent || '').trim().slice(0, 60) } : null;
    });
    if (!line) l3 = { inBar: false, why: 'no event/advice line inside the bar (the design puts it in the bottom bar)' };
    else {
      const walk = async (label, text) => {
        const r = await page.evaluate(t => {
          const P = window.__pl, line = window.__line;
          const tgt = line.querySelector('#advicetext') || line;
          tgt.textContent = t;
          const rects = {};
          for (const k of ['play', 'speed', 'deep', 'timefold']) { const e = window.__els[k]; rects[k] = e ? P.rect(e) : null; }
          return { rects, bar: P.rect(window.__bar) };
        }, text);
        return Object.assign({ label }, r);
      };
      const states = [];
      states.push(await walk('absent', ''));
      states.push(await walk('present', 'Rain on land falling: 1,000 mm → 700 mm in 1 year.'));
      states.push(await walk('long', ('Rain on land falling: 1,000 mm → 700 mm in 1 year. ').repeat(3).trim()));
      states.push(await walk('absent again', ''));
      const ref = J(states[0].rects);
      l3 = { inBar: true, line, same: states.every(x => J(x.rects) === ref), states };
    }
  }
  check('L-03 the bar holds the event line and its controls keep identical rects as it goes absent → present → long → absent',
    !phone ? null : !!(l3 && l3.inBar && l3.same), J(l3));

  /* ---------- L-07: the bar is docked, safe-area aware, its controls tappable, ⌄ opens upward, cards dismiss ---------- */
  const l7 = {};
  if (phone) {
    const A = await page.evaluate(() => window.__pl.chrome());
    l7.bar = A.bar;
    l7.docked = !!(A.bar && A.bar.b <= A.vp.h && A.bar.b >= A.vp.h - 24 && A.bar.y > A.vp.h / 2);
    l7.inside = ['play', 'speed', 'deep'].every(k => A[k] && A[k].x >= 0 && A[k].y >= 0 && A[k].r <= A.vp.w && A[k].b <= A.vp.h);
    l7.tappable = ['play', 'speed', 'deep'].every(k => A[k] && A[k].reaches);
    /* the root already reserves env(safe-area-inset-bottom); the bar must sit inside the visible viewport regardless */
    l7.safeArea = await page.evaluate(() => {
      const bar = window.__bar; if (!bar) return false;
      const rules = [];
      for (const sh of document.styleSheets) { let rs; try { rs = sh.cssRules; } catch (e) { continue; } for (const r of rs) if (r.cssText && /safe-area-inset-bottom/.test(r.cssText)) rules.push(r.selectorText || 'root'); }
      return rules.length > 0;
    });
    /* the expand control (⌄): a button in the bar that says it expands something */
    const exp = await page.evaluate(() => {
      const P = window.__pl, bar = window.__bar; if (!bar) return null;
      const b = [...bar.querySelectorAll('button')].filter(P.vis).find(e => /⌄|▾|chevron|expand|collapse|\bmore\b|controls|bottom bar/i.test(P.name(e)));
      window.__exp = b || null;
      return b ? { name: P.name(b).slice(0, 40), rect: P.rect(b), expanded: b.getAttribute('aria-expanded') } : null;
    });
    l7.expand = exp;
    if (exp) {
      await tap(exp.rect); await s(500);
      const after = await page.evaluate(() => { const P = window.__pl; return { bar: P.rect(window.__bar), controls: ['play', 'speed', 'deep'].map(k => window.__els[k] ? P.rect(window.__els[k]) : null), vp: { w: innerWidth, h: innerHeight } }; });
      l7.expanded = {
        grew: !!(after.bar && A.bar && after.bar.h > A.bar.h + 4),
        bottomStable: !!(after.bar && A.bar && Math.abs(after.bar.b - A.bar.b) <= 2),
        upward: !!(after.bar && A.bar && after.bar.y < A.bar.y),
        controlsInside: after.controls.every(r => r && r.y >= 0 && r.x >= 0 && r.r <= after.vp.w && r.b <= after.vp.h)
      };
      await tap(exp.rect); await s(300);
    }
    /* the tile card is dismissable in both clock states */
    const dismiss = async () => {
      await page.touchscreen.tap(Math.round(vp.w / 2), Math.round(vp.h / 2)); await s(600);
      const shown = await page.evaluate(() => { const P = window.__pl; const t = P.V('.fr-bottom:not(.empty)')[0] || null; window.__tileNow = t; return !!(t && P.vis(t)); });
      const fold = await page.evaluate(() => { const P = window.__pl; const b = P.V('.fr-fold')[0] || P.V('[aria-label*="Hide the card"]')[0]; return b ? P.rect(b) : null; });
      if (!shown) return { shown: false, dismissed: false, why: 'a tap on the map opened no card' };
      if (!fold) return { shown, dismissed: false, why: 'no dismiss control on the card' };
      await tap(fold); await s(350);
      return { shown, dismissed: await page.evaluate(() => !window.__pl.vis(window.__tileNow)) };
    };
    l7.pausedCard = await dismiss();
    await page.evaluate(() => { const p = document.getElementById('play'); if (p.getAttribute('aria-pressed') !== 'true') p.click(); }); await s(500);
    l7.runningCard = await dismiss();
    await page.evaluate(() => { const p = document.getElementById('play'); if (p.getAttribute('aria-pressed') === 'true') p.click(); }); await s(400);
  }
  check('L-07 the bar is docked inside the viewport, its controls are tappable, ⌄ expands upward, and the card dismisses in both clock states',
    !phone ? null : !!(l7.docked && l7.inside && l7.tappable && l7.safeArea && l7.expand && l7.expanded && l7.expanded.grew && l7.expanded.bottomStable && l7.expanded.upward && l7.expanded.controlsInside && l7.pausedCard.dismissed && l7.runningCard.dismissed),
    J(l7));

  /* ---------- L-08: the chip sits below Tools (rail open and closed) and the upper area holds no tap interceptors ---------- */
  const l8 = {};
  if (phone) {
    const closed = await page.evaluate(() => window.__pl.chrome());
    const below = c => { const t = c.tools, ch = c.chip; if (!t || !ch) return null; return ch.y >= t.b || ch.r <= t.x || ch.x >= t.r; };
    l8.closed = { chip: closed.chip, tools: closed.tools, below: below(closed) };
    if (closed.tools) {
      await tap(closed.tools); await s(500);
      const open = await page.evaluate(() => window.__pl.chrome());
      l8.open = { chip: open.chip, tools: open.tools, rail: open.rail, below: below(open) };
      await page.keyboard.press('Escape'); await s(300);
    } else l8.open = { below: false, why: 'no Tools control' };
    l8.grid = await page.evaluate(() => window.__pl.grid(24));
  }
  check('L-08 the Next chip sits below Tools with the rail open and closed, and the upper area has no invisible tap interceptors',
    !phone ? null : !!(l8.closed.below === true && l8.open.below === true && l8.grid && l8.grid.n === 0), J(l8));

  /* ---------- L-05: the chip is one line ≤ 44 px, and a real tap opens its full text with a Why? and a Close ---------- */
  const l5 = {};
  if (phone) {
    const chip = await page.evaluate(() => { const e = window.__chip; return e ? Object.assign(window.__pl.rect(e), { text: (e.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 120) }) : null; });
    l5.chip = chip;
    if (!chip) l5.ok = false;
    else {
      await tap(chip); await s(600);
      const opened = await page.evaluate(() => {
        const P = window.__pl;
        const sheet = P.V('.fr-advice.open')[0] || P.V('#sheet')[0] || P.V('.fr-sheet')[0] || P.V('[role="dialog"]')[0] || null;
        if (!sheet) return { open: false };
        const why = [...sheet.querySelectorAll('button,[role="button"],a')].find(e => /why/i.test(P.name(e))) || null;
        const close = [...sheet.querySelectorAll('button')].find(e => /close|×|done|hide/i.test(P.name(e))) || null;
        return { open: true, distinct: sheet !== window.__chip, text: (sheet.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 500), why: why ? P.name(why).slice(0, 40) : null, whyReaches: why ? P.reaches(why) : false, close: close ? P.name(close).slice(0, 40) : null };
      });
      const subject = chip.text.replace(/^next:?\s*/i, '').slice(0, 28).toLowerCase();
      l5.opened = opened; l5.subject = subject;
      l5.sameText = !!(opened.open && subject.length > 4 && opened.text.toLowerCase().includes(subject));
      l5.ok = chip.h > 0 && chip.h <= 44 && subject.length > 4 && l5.sameText && opened.distinct && !!opened.why && opened.whyReaches && !!opened.close;
      if (opened.open) { await page.keyboard.press('Escape'); await s(250); }
    }
  }
  check('L-05 the Next chip is non-empty, ≤ 44 px, and a real tap opens its full text with a reachable Why? and a Close',
    !phone ? null : !!l5.ok, J(l5));

  /* ---------- L-09: a destructive action opens a named modal with a focus trap, focus return and a Tab cycle ---------- */
  const l9 = {};
  if (phone) {
    const opener = await page.evaluate(() => {
      const P = window.__pl;
      let e = P.V('[data-danger]')[0];
      if (!e) {
        const life = P.V('button').find(b => /^life$/i.test(P.name(b)));
        if (life) { const r = P.rect(life); window.__life = { x: r.x + r.w / 2, y: r.y + r.h / 2 }; }
        return null;
      }
      window.__danger = e; e.dataset.plOpener = '1';
      return Object.assign(P.rect(e), { name: P.name(e).slice(0, 40) });
    });
    if (!opener) {
      const pt = await page.evaluate(() => window.__life || null);
      if (pt) { await page.touchscreen.tap(pt.x, pt.y); await s(600); }
      const hidden = await page.evaluate(() => {
        const P = window.__pl, e = P.V('[data-danger]')[0];
        if (!e) return null;
        window.__danger = e; e.dataset.plOpener = '1';
        return Object.assign(P.rect(e), { name: P.name(e).slice(0, 40) });
      });
      l9.opener = hidden;
      if (hidden) { await tap(hidden); await s(500); }
    } else { l9.opener = opener; await tap(opener); await s(500); }

    const modal = await page.evaluate(() => {
      const P = window.__pl;
      const m = P.V('.fr-confirm')[0] || P.V('[role="dialog"][aria-modal="true"]')[0] || null;
      if (!m) return { open: false };
      const lab = m.getAttribute('aria-labelledby');
      const label = m.getAttribute('aria-label') || (lab && (document.getElementById(lab) || {}).textContent) || '';
      return { open: true, role: m.getAttribute('role'), modal: m.getAttribute('aria-modal'), name: String(label).replace(/\s+/g, ' ').trim(), focusInside: m.contains(document.activeElement) };
    });
    l9.modal = modal;
    if (modal.open) {
      await page.keyboard.press('Tab'); await page.keyboard.press('Tab'); await page.keyboard.press('Tab');
      l9.trap = await page.evaluate(() => { const P = window.__pl; const m = P.V('[role="dialog"][aria-modal="true"]')[0]; return { inside: !!(m && m.contains(document.activeElement)), active: document.activeElement && (document.activeElement.tagName + ' ' + String(document.activeElement.getAttribute('aria-label') || document.activeElement.textContent || '').trim().slice(0, 24)) }; });
      await page.keyboard.press('Shift+Tab'); await page.keyboard.press('Shift+Tab');
      l9.trapBack = await page.evaluate(() => { const P = window.__pl; const m = P.V('[role="dialog"][aria-modal="true"]')[0]; return !!(m && m.contains(document.activeElement)); });
      await page.keyboard.press('Escape'); await s(300);
      l9.escape = await page.evaluate(() => { const P = window.__pl; const m = P.V('[role="dialog"][aria-modal="true"]')[0]; return { closed: !(m && P.vis(m)), returned: !!(document.activeElement && document.activeElement.dataset && document.activeElement.dataset.plOpener === '1') }; });
      await page.keyboard.press('Escape'); await s(200); // put the panel that held it away
    }
  }
  check('L-09 a destructive action opens a named, modal dialog with a focus trap, a Tab cycle, Escape to close and focus returned',
    !phone ? null : !!(l9.modal && l9.modal.open && l9.modal.role === 'dialog' && l9.modal.modal === 'true' && l9.modal.name && l9.modal.focusInside && l9.trap && l9.trap.inside && l9.trapBack && l9.escape && l9.escape.closed && l9.escape.returned),
    J(l9));

  /* ---------- L-04: every PHONE-FIT contract still passes (the suite is re-run here) ---------- */
  if (!fs.existsSync(PF_RUNNER)) {
    check('L-04 every PHONE-FIT contract still passes (the suite is re-run here)', null, 'no PHONE-FIT suite in this build: not executed, never a pass');
  } else {
    let l4;
    try {
      const out = cp.execFileSync(process.execPath, [PF_RUNNER], { cwd: ROOT, encoding: 'utf8', timeout: 300000, env: Object.assign({}, process.env, { BROWSER: 'chromium', W: String(vp.w), H: String(vp.h) }) });
      l4 = { exit: 0, tail: out.trim().split('\n').slice(-1)[0] };
    } catch (e) { l4 = { exit: e.status === undefined ? 'timeout/crash' : e.status, tail: String(e.stdout || '').trim().split('\n').slice(-1)[0] }; }
    check('L-04 every PHONE-FIT contract still passes (the suite is re-run here)', l4.exit === 0, J(l4));
  }

  /* ---------- L-10 (DIR-D150 P3): on returning to a saved world the Next/advice line must point to Load ---------- */
  /* a real tap on a real control, scrolled into view first: the Game panel is longer than a phone screen */
  const tapSel = async sel => {
    const found = await page.evaluate(sel => { const P = window.__pl; const e = P.V1(sel); if (!e) return false; e.scrollIntoView({ block: 'center', inline: 'center' }); return !e.disabled; }, sel);
    if (!found) return false;
    await s(250);
    const r = await page.evaluate(sel => { const P = window.__pl; const e = P.V1(sel); return e ? P.rect(e) : null; }, sel);
    if (!r) return false;
    await tap(r);
    return true;
  };
  const saveWorld = async () => {
    const game = await page.evaluate(() => { const P = window.__pl; const b = P.V('button').find(e => /^game$/i.test(P.name(e))); if (!b) return null; const r = P.rect(b); return { x: r.x + r.w / 2, y: r.y + r.h / 2 }; });
    if (game) { await page.touchscreen.tap(game.x, game.y); await s(800); }
    if (await tapSel('[data-sv="save"][data-slot="slot1"]')) {
      for (let i = 0; i < 50; i++) { const msg = await page.evaluate(() => (document.getElementById('savemsg') || {}).textContent || ''); if (/^Saved/.test(msg)) return { ok: true, how: 'the Save button', msg: msg.slice(0, 90) }; await s(300); }
    }
    /* no usable Save control (a layout in progress may move it): leave the world in slot 1 with the app's own encoder. The
       notice under test is produced by the reload, not by this write. */
    const w = await page.evaluate(async () => {
      try {
        const g = Saves.snapshot(), text = await Saves.encode(g), bytes = new TextEncoder().encode(text), sum = Saves.summary(g);
        await __save.idb('readwrite', st => st.put({ v: Saves.SAVE_VERSION, bytes, meta: { name: 'slot1', planet: sum.planet, year: sum.year, geo: g.geoYears || 0, when: g.when, size: bytes.length } }, 'slot1'));
        return 'wrote slot 1 directly';
      } catch (e) { return 'failed: ' + (e && e.message); }
    });
    return { ok: /^wrote/.test(w), how: 'no usable Save button; ' + w };
  };
  const saved = await saveWorld();
  if (!saved.ok) check('L-10 on returning to a saved world the Next/advice line points to Load, not the blank world', null, J({ saved, why: 'could not leave a saved world to return to' }));
  else {
    await page.reload();
    await settle(false);
    await inject();
    const samples = [];
    for (let i = 0; i < 16; i++) {
      samples.push(await page.evaluate(() => { const a = document.getElementById('advicetext'); const n = document.getElementById('advice'); return String((a && a.textContent) || (n && n.textContent) || '').replace(/\s+/g, ' ').trim(); }));
      await s(250);
    }
    const final = samples[samples.length - 1] || '';
    const saveLine = await page.evaluate(() => (document.getElementById('savemsg') || {}).textContent || '');
    check('L-10 on returning to a saved world the Next/advice line points to Load, not the blank world',
      /load/i.test(final), J({ saved, final: final.slice(0, 140), everPointedToLoad: samples.some(t => /load/i.test(t)), saveLine: saveLine.slice(0, 120), early: samples[0] && samples[0].slice(0, 90) }));
  }

  return { passed: pass, failed: fail };
};
