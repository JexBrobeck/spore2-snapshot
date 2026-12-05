// PHONE-LAYOUT-002 checks — L-01…L-09 (SPEC-PHONE-LAYOUT-002, Amendment A) plus the L-09 modal accessibility contract.
// Draft harness: it is written against the DESIGN, so on a build that has not implemented the layout it fails, which is
// what proves it discriminates. Nothing here needs a new class name: the bar is the common ancestor of the clock controls,
// the chip is the one-line "Next…" element, and both are located by what they are, not by what the implementation calls them.
// Run: NODE_PATH=... W=430 H=932 bun tests/serve.js AI-COLLABORATION/preflight/phone-layout-002/check-phone-layout.js
// CAPTURE=1 prints the PHONE-FIT baselines this file compares against (L-01 planet pixels, L-06 desktop bands).
const fs = require('fs'), path = require('path'), cp = require('child_process');
const ROOT = path.resolve(__dirname, '../../..');
const BASE = path.join(__dirname, 'baseline-phone-fit.json');
const PF_RUNNER = path.join(ROOT, 'AI-COLLABORATION/preflight/phone-fit-001/run-phone-fit.js');
const CAPTURE = process.env.CAPTURE === '1';

module.exports = async (page, log) => {
  const s = ms => page.waitForTimeout(ms);
  let pass = 0, fail = 0, inc = 0;
  const check = (n, ok, detail) => { if (ok === null) { inc++; log(`INCONCLUSIVE ${n}${detail ? ' — ' + detail : ''}`); } else if (ok) { pass++; log(`PASS ${n}${detail ? ' — ' + detail : ''}`); } else { fail++; log(`FAIL ${n}${detail ? ' — ' + detail : ''}`); } };
  await s(3200);
  await page.evaluate(() => {
    const w = document.getElementById('welcomeok'); if (w && !document.getElementById('welcome').hidden) w.click();
    const p = document.getElementById('play'); if (p.getAttribute('aria-pressed') === 'true') p.click();
  });
  await s(1200); /* one settle for every run, capture included, so the baselines and the verdicts see the same state */
  const vp = await page.evaluate(() => ({ w: innerWidth, h: innerHeight }));
  const phone = vp.w < 1200; /* the design is phone-only; L-06 is the desktop contract and the rest do not apply there */

  /* the phone chrome, located by role: the clock row is the ancestor of Play, the speed cycler and the fold control */
  const bar = () => page.evaluate(() => {
    const els = ['#play', '#frdt', '.fr-tc'].map(x => document.querySelector(x)).filter(Boolean);
    if (els.length < 3) return null;
    let a = els[0];
    for (const e of els.slice(1)) { while (a && !a.contains(e)) a = a.parentElement; }
    if (!a || a === document.body || a.id === 'stage') return null;
    const r = a.getBoundingClientRect();
    return { sel: a.tagName.toLowerCase() + '.' + String(a.className || '').split(' ').filter(Boolean).join('.'), x: Math.round(r.x), y: Math.round(r.y), r: Math.round(r.right), b: Math.round(r.bottom), h: Math.round(r.h), vw: innerWidth, vh: innerHeight };
  });

  const controlRects = () => page.evaluate(() => {
    const out = {};
    for (const [k, sel] of Object.entries({ play: '#play', speed: '.fr-xcyc', deep: '#frdt', fold: '.fr-tc' })) {
      const e = document.querySelector(sel);
      out[k] = e && e.getClientRects().length ? (({ x, y, width, height }) => ({ x: Math.round(x), y: Math.round(y), w: Math.round(width), h: Math.round(height) }))(e.getBoundingClientRect()) : null;
    }
    return out;
  });

  const planetPixels = () => page.evaluate(() => {
    const step = 8, W = innerWidth, H = innerHeight; let hit = 0, chrome = 0;
    for (let y = step; y < H; y += step) for (let x = step; x < W; x += step) {
      const e = document.elementFromPoint(x, y);
      if (e && e.id === 'map') hit++; else chrome++;
    }
    return { points: hit, area: hit * step * step, chrome, vw: W, vh: H };
  });

  const chip = () => page.evaluate(() => {
    const all = [...document.querySelectorAll('body *')].filter(e => e.getClientRects().length && (e.textContent || '').trim().startsWith('Next') && (e.textContent || '').trim().length > 10 && e.children.length <= 3);
    if (!all.length) return null;
    all.sort((a, b) => a.getBoundingClientRect().height - b.getBoundingClientRect().height);
    const e = all[0], r = e.getBoundingClientRect();
    return { text: (e.textContent || '').trim().slice(0, 80), x: Math.round(r.x), y: Math.round(r.y), r: Math.round(r.right), b: Math.round(r.bottom), h: Math.round(r.height), w: Math.round(r.width), tag: e.tagName.toLowerCase() + '.' + String(e.className || '').split(' ').filter(Boolean).join('.') };
  });

  const chromeRects = () => page.evaluate(() => {
    const SEL = { clock: '.fr-time', crumbs: '#crumbs', tools: '#tools, .fr-tools', views: '#views', zoomIn: '#zin', zoomOut: '#zout', next: '#advice', top: '.fr-top' };
    const out = {};
    for (const [k, sel] of Object.entries(SEL)) {
      const e = document.querySelector(sel);
      if (!e || !e.getClientRects().length) { out[k] = null; continue; }
      const r = e.getBoundingClientRect();
      out[k] = { x: Math.round(r.x), y: Math.round(r.y), r: Math.round(r.right), b: Math.round(r.bottom), w: Math.round(r.width), h: Math.round(r.height), topmost: document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2) === e };
    }
    return out;
  });

  const desktopBands = () => page.evaluate(() => {
    const out = {};
    for (const [k, sel] of Object.entries({ top: '.fr-top', crumbs: '#crumbs', time: '.fr-time', next: '#advice' })) {
      const e = document.querySelector(sel);
      out[k] = e && e.getClientRects().length ? (({ x, y, width, height }) => ({ x: Math.round(x), y: Math.round(y), w: Math.round(width), h: Math.round(height) }))(e.getBoundingClientRect()) : null;
    }
    return out;
  });

  if (CAPTURE) {
    log('CAPTURE ' + JSON.stringify({ w: await page.evaluate(() => innerWidth), h: await page.evaluate(() => innerHeight), planet: await planetPixels(), bands: await desktopBands() }));
    return { passed: 1, failed: 0 };
  }

  const baseline = (() => { try { return JSON.parse(fs.readFileSync(BASE, 'utf8')); } catch (e) { return null; } })();
  const db0 = await desktopBands(); /* measured before any check mutates the page: the later ones click and write text */

  /* ---------- L-01: the planet's unobstructed area grows against the PHONE-FIT build ---------- */
  const px = await planetPixels();
  const basePx = baseline && baseline.planet[process.env.W + 'x' + process.env.H];
  check('L-01 the planet has more unobstructed area than the PHONE-FIT build',
    !phone ? null : (basePx ? px.area > basePx * 1.02 : null),
    JSON.stringify({ now: px, base: basePx || 'no baseline for this viewport', ratio: basePx ? +(px.area / basePx).toFixed(3) : null, scoped: phone ? 'phone' : 'not applicable at desktop width' }));

  /* ---------- L-02: every required control exists, visible, unclipped and tappable; and none intersect ---------- */
  const cr = await chromeRects();
  const required = ['clock', 'crumbs', 'tools', 'zoomIn', 'zoomOut'];
  const missing = required.filter(k => !cr[k]);
  const clipped = required.filter(k => cr[k] && (cr[k].x < 0 || cr[k].y < 0 || cr[k].r > vp.w || cr[k].b > vp.h || cr[k].w === 0 || cr[k].h === 0));
  const notTop = required.filter(k => cr[k] && !cr[k].topmost);
  const pairs = [];
  const keys = Object.keys(cr).filter(k => cr[k] && k !== 'top');
  for (let i = 0; i < keys.length; i++) for (let j = i + 1; j < keys.length; j++) {
    const a = cr[keys[i]], b = cr[keys[j]];
    const ox = Math.min(a.r, b.r) - Math.max(a.x, b.x), oy = Math.min(a.b, b.b) - Math.max(a.y, b.y);
    if (ox > 0 && oy > 0) pairs.push({ a: keys[i], b: keys[j], overlap: ox * oy });
  }
  check('L-02 every required control is present, visible, unclipped, tappable, and no two intersect',
    !phone ? null : (missing.length === 0 && clipped.length === 0 && notTop.length === 0 && pairs.length === 0),
    JSON.stringify({ missing, clipped, notTop, pairs, rects: cr }));

  /* ---------- L-03 / L-07: the bottom bar is docked, inside the viewport, and its controls do not move ---------- */
  const b0 = await bar();
  check('L-07 the clock controls are docked in a bottom bar inside the visible viewport',
    !phone ? null : !!(b0 && b0.b <= b0.vh && b0.y > b0.vh / 2 && b0.b >= b0.vh - 24),
    JSON.stringify({ bar: b0, vh: b0 && b0.vh }));

  const line = await page.evaluate(() => {
    const els = ['#play', '#frdt', '.fr-tc'].map(x => document.querySelector(x)).filter(Boolean);
    let a = els[0]; for (const e of els.slice(1)) { while (a && !a.contains(e)) a = a.parentElement; }
    if (!a) return null;
    const c = [...a.querySelectorAll('*')].filter(e => e.getClientRects().length && !e.closest('button') && (e.textContent || '').trim().length > 3);
    if (!c.length) return null;
    c.sort((x, y) => y.textContent.length - x.textContent.length);
    window.__pfLine = c[0];
    return { sel: c[0].tagName.toLowerCase() + '.' + String(c[0].className || '').split(' ').filter(Boolean).join('.'), text: c[0].textContent.trim().slice(0, 60) };
  });
  let l3 = null;
  if (!line) l3 = { ok: false, why: 'no event line element inside the bar' };
  else {
    const setLine = t => page.evaluate(t => { if (window.__pfLine) window.__pfLine.textContent = t; }, t);
    const states = [];
    const walk = async (label, text) => { await setLine(text); await s(120); states.push({ label, rects: await controlRects() }); };
    await walk('absent', '');
    await walk('present', 'Rain on land falling: 1,000 mm → 700 mm in 1 year.');
    await walk('long', 'Rain on land falling: 1,000 mm → 700 mm in 1 year. '.repeat(3).trim());
    await walk('absent again', '');
    const ref = JSON.stringify(states[0].rects);
    l3 = { ok: states.every(x => JSON.stringify(x.rects) === ref) && !!(b0 && b0.b >= b0.vh - 24 && b0.y > b0.vh / 2), states };
  }
  check('L-03 the bar controls keep identical rects as the event line goes absent → present → long → absent', phone ? l3.ok : null, JSON.stringify(l3));

  /* ---------- L-04: the PHONE-FIT functional contracts still pass ---------- */
  let l4 = null;
  if (!fs.existsSync(PF_RUNNER)) l4 = { present: false, why: 'no PHONE-FIT suite in this build' };
  else {
    try {
      const out = cp.execFileSync(process.execPath, [PF_RUNNER], { cwd: ROOT, encoding: 'utf8', timeout: 420000, env: Object.assign({}, process.env, { BROWSER: 'chromium', W: '430', H: '932' }) });
      l4 = { present: true, exit: 0, tail: out.trim().split('\n').slice(-1)[0] };
    } catch (e) { l4 = { present: true, exit: e.status === undefined ? 'timeout/crash' : e.status, tail: String(e.stdout || '').trim().split('\n').slice(-1)[0] }; }
  }
  check('L-04 every PHONE-FIT contract still passes (the suite is re-run here)', l4.present ? l4.exit === 0 : null, JSON.stringify(l4));

  /* ---------- L-05: the Next chip is one line, ≤ 44 px, and opens its full text with a working Why? and Close ---------- */
  const c0 = await chip();
  let l5 = { chip: c0 };
  if (!c0) l5.ok = false;
  else {
    const r = await page.evaluate(() => { const e = [...document.querySelectorAll('body *')].filter(x => x.getClientRects().length && (x.textContent || '').trim().startsWith('Next')).sort((a, b) => a.getBoundingClientRect().height - b.getBoundingClientRect().height)[0]; if (!e) return null; e.click(); return true; });
    await s(400);
    const opened = await page.evaluate(() => {
      const ov = document.querySelector('.st-why, .fr-sheet, #sheet');
      const why = document.querySelector('.st-why .fr-advice-why, .fr-sheet .fr-advice-why, .st-why button, .fr-sheet [data-why]');
      const close = document.querySelector('.st-why .st-close, .fr-sheet .fr-close');
      return { visible: !!(ov && !ov.hidden), why: !!why, close: !!close };
    });
    l5 = Object.assign(l5, { tapped: r, opened });
    l5.ok = c0.h > 0 && c0.h <= 44 && c0.text.length > 5 && opened.visible && opened.why && opened.close;
  }
  check('L-05 the Next chip is non-empty, ≤ 44 px, and opens its full text with a reachable Why? and Close', phone ? !!l5.ok : null, JSON.stringify(l5));

  /* ---------- L-06: the desktop 1400×850 bands are unchanged ---------- */
  const db = db0;
  const baseD = baseline && baseline.desktop;
  const fixed = o => o && JSON.stringify({ top: o.top, crumbs: o.crumbs, time: o.time }); /* the advice card is state, not layout */
  check('L-06 the desktop 1400×850 chrome bands are unchanged from the PHONE-FIT build',
    phone ? null : (baseD ? fixed(db) === fixed(baseD) : null),
    JSON.stringify({ viewport: vp, now: phone ? 'desktop-only check; this run is a phone viewport' : db, base: baseD || 'no baseline' }));

  /* ---------- L-08: the chip sits below Tools, with the rail open and closed, and no invisible tap interceptors ---------- */
  const chip2 = await chip(), toolsR = (await chromeRects()).tools;
  const belowTools = !!(chip2 && toolsR && chip2.y >= toolsR.b && !(chip2.x < toolsR.r && chip2.y < toolsR.b));
  const grid = await page.evaluate(() => {
    const step = 24, bad = [];
    for (let y = step; y < innerHeight / 2; y += step) for (let x = step; x < innerWidth; x += step) {
      const e = document.elementFromPoint(x, y);
      if (!e) continue;
      if (e.id === 'map') continue;
      const cs = getComputedStyle(e);
      if (cs.visibility === 'hidden' || cs.display === 'none' || +cs.opacity === 0 || e.getBoundingClientRect().width === 0) bad.push({ x, y, tag: e.tagName + '.' + e.className });
    }
    return { bad: bad.slice(0, 8), n: bad.length };
  });
  check('L-08 the Next chip sits below Tools and the reclaimed upper area has no invisible tap interceptors',
    !phone ? null : (belowTools && grid.n === 0), JSON.stringify({ chip: chip2, tools: toolsR, belowTools, interceptors: grid }));

  /* ---------- L-09: a destructive action asks through a modal with a name, a focus trap, focus return and a Tab cycle ---------- */
  const l9 = await page.evaluate(() => {
    const opener = document.querySelector('#wipe, #newp, [data-danger]');
    if (!opener) return { opener: false };
    opener.focus();
    opener.click();
    const m = document.querySelector('.fr-confirm');
    const label = m ? (m.getAttribute('aria-label') || (m.getAttribute('aria-labelledby') ? (document.getElementById(m.getAttribute('aria-labelledby')) || {}).textContent : '') || '') : '';
    return { opener: true, visible: !!(m && !m.hidden), role: m && m.getAttribute('role'), modal: m && m.getAttribute('aria-modal'), name: (label || '').trim(), focusInside: !!(m && m.contains(document.activeElement)) };
  });
  let trap = null, escape = null, cycle = null;
  if (l9.visible) {
    await page.keyboard.press('Tab'); await page.keyboard.press('Tab'); await page.keyboard.press('Tab');
    trap = await page.evaluate(() => { const m = document.querySelector('.fr-confirm'); return { inside: !!(m && m.contains(document.activeElement)), active: document.activeElement && (document.activeElement.tagName + ':' + (document.activeElement.textContent || '').trim().slice(0, 20)) }; });
    for (let i = 0; i < 6; i++) await page.keyboard.press('Tab');
    cycle = await page.evaluate(() => { const m = document.querySelector('.fr-confirm'); return !!(m && m.contains(document.activeElement)); });
    await page.keyboard.press('Escape');
    await s(150);
    escape = await page.evaluate(() => { const m = document.querySelector('.fr-confirm'); return { closed: !!(m && m.hidden), returned: document.activeElement && document.activeElement.hasAttribute('data-danger') }; });
  }
  check('L-09 a destructive action opens a named modal with a focus trap, focus return and a working Tab cycle',
    !phone ? null : !!(l9.visible && l9.role === 'dialog' && l9.modal === 'true' && l9.name && l9.focusInside && trap && trap.inside && cycle && escape && escape.closed && escape.returned),
    JSON.stringify({ open: l9, trap, cycle, escape }));

  return { passed: pass, failed: fail, inconclusive: inc };
};
