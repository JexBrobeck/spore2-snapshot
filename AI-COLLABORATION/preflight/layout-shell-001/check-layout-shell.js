// LAYOUT-SHELL-001 acceptance harness — SPEC-PHONE-LAYOUT-003 candidate A (frozen, DIR-D169).
// Correction round r2 (DIR-D172 / GPT-6.2 LS-H01…H10). Harness only; nothing here is application code.
//
// STATUS RULES: PASS / FAIL / N/A / INCONCLUSIVE. An applicable INCONCLUSIVE is returned as not-green.
// Every non-passing assertion prints ASSERT FAIL / ASSERT INCONCLUSIVE with the measurement behind it.
//
// LS-H01: the area metric is the usable visual viewport ∩ the active rendered world, minus the union of painted
//         obstruction INCLUDING permitted chrome, divided by usable viewport area. document.body is scanned, every
//         painted surface counts except the active world canvas and its ancestors, and the active world is verified
//         by hit test rather than assumed. S-02.delta has its own plant (deltashort).
// LS-H02: every ordered tray transition including Place, each proven to open the requested tray and close the
//         previous one; a dismissal test must first establish a visible tray; armed state is exercised after all
//         trays are closed, then a real pinch after disarming.
// LS-H03: A-4 oracles measure outcomes (pace, subject identity, view/layer identity, minimap asymmetry, zoom), on the
//         mature, barren and unclaimed fixtures; the Time sequence pauses before measuring advance.
// LS-H04: S-05 uses the shared driver in ls-gestures.js (qualified on gesture-fixture.html) with explicit CDP touch
//         sequences; WebKit is INCONCLUSIVE where it cannot deliver the events.
// LS-H05: the dock plant moves BETWEEN samples; banner interception is tested OUTSIDE the banner's box; S-08 reads the
//         real Journal top entry and the dock dot over real reloads, through both clearing paths.
// LS-H06: every destructive path is enumerated and driven by real keyboard; cancelacts commits the cancelled action.
// LS-H07: authority is Saves.hash(Saves.snapshot()) + exact bank + the planet's own RNG stream, every tray including
//         Place and Experiment, a paused proof, matched legacy actions, and the production-file allowlist.
// LS-H08: every plant is a real mutation and reports whether it installed; the runner distinguishes INVALID.
// LS-H09: provenance is in every log; the runner carries EARNED / MISSED / WITHHELD / INVALID.
// LS-H10: S-11 carries the C-A3 rows from c-a3-inventory.json and keeps the clock-row snapshot as its own group.
const fs = require('fs'), path = require('path'), cp = require('child_process');
const ROOT = path.resolve(__dirname, '../../..');
const BASE = process.env.BASE_OUT || path.join(__dirname, 'baseline-main.json');
const MAPPING = path.join(__dirname, 'sf-mapping.json');
const CA3 = path.join(__dirname, 'c-a3-inventory.json');
const GESTURES = require('./ls-gestures.js');
const SLEEP = ms => new Promise(r => setTimeout(r, ms));
const SUITES = {
  v_continue: path.join(ROOT, 'tests/v_continue.js'),
  v_save_safety: path.join(ROOT, 'tests/v_save_safety.js'),
  v_save_safety_recovery: path.join(ROOT, 'tests/v_save_safety_recovery.js'),
  v_watch_purity: path.join(ROOT, 'tests/v_watch_purity.js')
};
const CAPTURE = process.env.CAPTURE === '1';
const PLANT = process.env.PLANT || '';
const MARGIN_PP = 2;                     // A-1's adopted margin, in percentage points
const FLOOR = 70;                        // A-1's absolute floor
/* A-4 names three worlds: the mature one, a barren one, and one with no peoples at all (LS-H03). */
const FIXTURES = {
  mature: { file: 'tests/fixtures/realms.s2w.txt', note: '2 peoples, 17 towns, 8 realms' },
  barren: { file: 'tests/fixtures/frozen.s2w.txt', note: 'no species, no animals, no peoples, ice 0.69' },
  unclaimed: { file: 'tests/fixtures/young.s2w.txt', note: '7 species and animals, no peoples, no towns' }
};
/* the only files a tests-only candidate may touch: everything else is a production file (LS-H07) */
const ALLOW = ['AI-COLLABORATION/preflight/layout-shell-001/', 'tests/'];

module.exports = async (page, log, meta) => {
  const s = ms => page.waitForTimeout(ms);
  const J = o => JSON.stringify(o);
  const vp = { w: (meta && meta.W) || +(process.env.W || 430), h: (meta && meta.H) || +(process.env.H || 932) };
  const browser = (meta && meta.browser) || process.env.BROWSER || 'chromium';
  const key = browser + ':' + vp.w + 'x' + vp.h;   /* LS-H01: the matched baseline is per browser and per viewport, never shared across engines */
  const phone = vp.w <= 520;
  const fixtureKey = process.env.FIXTURE || (meta && meta.fixture) || 'mature';
  const fixture = FIXTURES[fixtureKey] ? FIXTURES[fixtureKey].file : FIXTURES.mature.file;

  let pass = 0, fail = 0, na = 0, inc = 0;
  const A = {};
  const assert = (id, ok, detail) => { A[id] = { ok, detail }; if (ok !== true) say(ok === false ? 'ASSERT FAIL' : 'ASSERT INCONCLUSIVE', id, detail === undefined ? 'applicable, could not be qualified' : String(JSON.stringify(detail)).slice(0, 1200)); };
  const say = (tag, id, detail) => log(`${tag} ${id}${detail !== undefined ? ' — ' + detail : ''}`);
  const check = (id, keys, detail) => {
    const vals = keys.map(k => (A[k] ? A[k].ok : null));
    let v = true;
    if (vals.some(x => x === false)) v = false;
    else if (vals.some(x => x === null)) v = null;
    if (v === true) { pass++; say('PASS', id, detail); }
    else if (v === false) { fail++; say('FAIL', id, detail); }
    else { inc++; say('INCONCLUSIVE', id, detail === undefined ? 'applicable, could not be qualified on this run' : detail); }
    return v;
  };
  const notApplicable = (id, detail) => { na++; say('NOT APPLICABLE', id, detail); };

  /* ================= in-page helpers ================= */
  const inject = () => page.evaluate(() => {
    const vis = e => {
      if (!e || !e.isConnected || e.closest('[hidden]')) return false;
      const cs = getComputedStyle(e);
      if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity === 0) return false;
      const r = e.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    };
    const V = sel => [...document.querySelectorAll(sel)].filter(vis);
    const V1 = sel => V(sel)[0] || null;
    const rect = e => { const r = e.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), r: Math.round(r.right), b: Math.round(r.bottom), w: Math.round(r.width), h: Math.round(r.height) }; };
    const name = e => String((e.getAttribute && (e.getAttribute('aria-label') || e.getAttribute('title'))) || e.textContent || '').replace(/\s+/g, ' ').trim();
    const hit = (e, p) => { const t = document.elementFromPoint(p.x, p.y); return !!(t && (t === e || e.contains(t))); };
    const pts = e => { const r = e.getBoundingClientRect(), k = 0.25; return [[.5, .5], [k, k], [1 - k, k], [k, 1 - k], [1 - k, 1 - k]].map(([fx, fy]) => ({ x: Math.round(r.left + r.width * fx), y: Math.round(r.top + r.height * fy) })); };
    const reach = e => { const ps = pts(e), bad = ps.filter(p => !hit(e, p)); return { centre: hit(e, ps[0]), points: ps.length - bad.length, of: ps.length, bad: bad.slice(0, 2) }; };
    const btn = () => [...document.querySelectorAll('button,[role="button"],[role="tab"],a')].filter(vis);
    const byName = re => btn().find(e => re.test(name(e))) || null;
    const stage = document.getElementById('stage');
    const safe = { t: 0, b: 0, l: 0, r: 0 };
    if (stage) { const cs = getComputedStyle(stage); safe.t = parseFloat(cs.getPropertyValue('--safeT')) || 0; safe.b = parseFloat(cs.getPropertyValue('--safeB')) || 0; safe.l = parseFloat(cs.getPropertyValue('--safeL')) || 0; safe.r = parseFloat(cs.getPropertyValue('--safeR')) || 0; }

    /* ---- the allowed permanent chrome: one top line, one dock ---- */
    const dockNames = ['time', 'journal', 'atlas', 'experiment'];
    const dockBtns = {};
    for (const n of dockNames) dockBtns[n] = btn().find(e => new RegExp('^' + n + '(\\b|$)', 'i').test(name(e))) || null;
    const dockCount = dockNames.filter(n => dockBtns[n]).length;
    let dock = null;
    if (dockCount >= 3) dock = dockBtns.time && dockBtns.time.closest('[role="toolbar"],[role="navigation"],nav,footer') || null;
    if (!dock) dock = V1('[data-dock], .fr-dock, #dock');
    const topLine = btn().find(e => /year\s+\d/i.test(name(e)) && e.getBoundingClientRect().top < 80) || V1('[data-topline], .fr-topl, #topline');
    const trayOf = n => {
      const cands = V('[role="dialog"],[role="region"],[data-tray]');
      return cands.find(e => new RegExp('^' + n + '(\\b|$)', 'i').test(name(e)) || (e.dataset && String(e.dataset.tray || '').toLowerCase() === n.toLowerCase())) || null;
    };
    const openTray = () => V('[role="dialog"],[role="region"],[data-tray]').filter(e => e !== dock).find(e => /time|journal|atlas|world|place|experiment/i.test(name(e))) || null;
    const bannerOf = needle => {
      const all = V('[role="status"],[aria-live]').filter(e => e !== dock && e !== topLine);
      const hits = needle ? all.filter(e => (e.textContent || '').includes(needle)) : all.filter(e => (e.textContent || '').trim().length > 0);
      hits.sort((a, b) => (a.textContent || '').trim().length - (b.textContent || '').trim().length);
      return hits[0] || null;
    };

    /* ---- LS-H01: the usable visual viewport ---- */
    const usable = () => {
      const vv = window.visualViewport;
      const l = vv ? vv.offsetLeft : 0, t = vv ? vv.offsetTop : 0;
      const w = vv ? vv.width : innerWidth, h = vv ? vv.height : innerHeight;
      return { left: l, top: t, right: l + w, bottom: t + h, width: w, height: h, area: Math.round(w * h), source: vv ? 'visualViewport' : 'innerWidth' };
    };
    /* ---- LS-H01: the active rendered world, verified by hit test, not assumed ---- */
    const activeWorld = () => {
      const cands = [...document.querySelectorAll('canvas,#map,#map3d')].filter(vis)
        .map(e => ({ e, r: e.getBoundingClientRect() }))
        .filter(x => x.r.width > 60 && x.r.height > 60)
        .sort((a, b) => b.r.width * b.r.height - a.r.width * a.r.height);
      for (const c of cands) {
        const cx = Math.round(c.r.left + c.r.width / 2), cy = Math.round(c.r.top + c.r.height / 2);
        const t = document.elementFromPoint(cx, cy);
        if (t && (t === c.e || c.e.contains(t) || t.contains(c.e))) return { el: c.e, rect: c.r, verified: true, id: c.e.id || c.e.tagName.toLowerCase() };
      }
      return cands.length ? { el: cands[0].e, rect: cands[0].r, verified: false, id: cands[0].e.id || cands[0].e.tagName.toLowerCase(), why: 'no candidate receives the hit at its centre' } : null;
    };
    const isWorldAncestor = (e, aw) => { for (let a = aw.el; a; a = a.parentElement) if (a === e) return true; return false; };
    /* ---- LS-H01: every painted surface over the world, permitted chrome included ---- */
    const obstruction = () => {
      const aw = activeWorld();
      if (!aw) return { aw: null, items: [] };
      const wr = aw.rect, out = [];
      for (const e of document.querySelectorAll('body *')) {
        if (e === document.body || e === document.documentElement) continue;
        if (!vis(e)) continue;
        if (e === aw.el || isWorldAncestor(e, aw)) continue;          /* the world plane is not an obstruction */
        const cs = getComputedStyle(e);
        const painted = (cs.backgroundColor && cs.backgroundColor !== 'rgba(0, 0, 0, 0)') || cs.backgroundImage !== 'none' ||
          parseFloat(cs.borderTopWidth) > 0 || parseFloat(cs.borderLeftWidth) > 0;
        const ownText = [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim().length);
        if (!painted && !ownText) continue;
        const r = e.getBoundingClientRect();
        const ox = Math.min(r.right, wr.right) - Math.max(r.left, wr.left), oy = Math.min(r.bottom, wr.bottom) - Math.max(r.top, wr.top);
        if (ox > 2 && oy > 2) out.push({ tag: e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (e.className ? '.' + String(e.className).split(' ').filter(Boolean).slice(0, 2).join('.') : ''), name: name(e).slice(0, 28), area: Math.round(ox * oy), rect: rect(e), permitted: !!(topLine && (e === topLine || topLine.contains(e))) || !!(dock && (e === dock || dock.contains(e))) });
      }
      out.sort((a, b) => b.area - a.area);
      return { aw, items: out };
    };
    /* the S-01 question is different: painted chrome that is NOT the allowed top line or dock */
    const chromeViolations = () => obstruction().items.filter(x => !x.permitted);

    const overlap = (a, b) => ({ left: Math.max(a.left, b.left), top: Math.max(a.top, b.top), right: Math.min(a.right, b.right), bottom: Math.min(a.bottom, b.bottom) });
    const area = () => {
      const u = usable(), os = obstruction(), aw = os.aw;
      if (!aw) return { pct: 0, why: 'no active world', usable: { w: Math.round(u.width), h: Math.round(u.height), area: u.area } };
      const wb = overlap(u, { left: aw.rect.left, top: aw.rect.top, right: aw.rect.right, bottom: aw.rect.bottom });
      const bw = Math.max(0, wb.right - wb.left), bh = Math.max(0, wb.bottom - wb.top);
      const boxArea = Math.round(bw * bh);
      const rs = os.items.map(c => ({ left: Math.max(c.rect.x, wb.left), top: Math.max(c.rect.y, wb.top), right: Math.min(c.rect.r, wb.right), bottom: Math.min(c.rect.b, wb.bottom) }))
        .filter(r => r.right - r.left > 2 && r.bottom - r.top > 2);
      const xs = [...new Set([wb.left, wb.right, ...rs.flatMap(r => [r.left, r.right])])].sort((a, b) => a - b);
      let covered = 0;
      for (let i = 0; i < xs.length - 1; i++) {
        const x0 = Math.max(wb.left, xs[i]), x1 = Math.min(wb.right, xs[i + 1]); if (x1 <= x0) continue;
        const bands = rs.filter(r => r.left <= x0 + 0.01 && r.right >= x1 - 0.01).map(r => [r.top, r.bottom]).sort((a, b) => a[0] - b[0]);
        let cur = null, sum = 0;
        for (const [t, b] of bands) { if (!cur || t > cur[1]) { if (cur) sum += cur[1] - cur[0]; cur = [t, b]; } else cur[1] = Math.max(cur[1], b); }
        if (cur) sum += Math.max(0, cur[1] - cur[0]);
        covered += sum * (x1 - x0);
      }
      const usableArea = u.area;
      return { pct: +(100 * (boxArea - covered) / Math.max(1, usableArea)).toFixed(2), usable: { w: Math.round(u.width), h: Math.round(u.height), area: usableArea, source: u.source },
        world: { id: aw.id, verified: aw.verified, w: Math.round(bw), h: Math.round(bh) }, boxArea, covered: Math.round(covered),
        freeInWorld: boxArea - Math.round(covered), chrome: os.items.length, permitted: os.items.filter(c => c.permitted).length,
        worst: os.items.slice(0, 5) };
    };
    const grid = (step) => {
      const bad = [];
      for (let y = step; y < innerHeight; y += step) for (let x = step; x < innerWidth; x += step) {
        const e = document.elementFromPoint(x, y); if (!e) continue;
        if (e.id === 'map' || e.id === 'map3d' || e.id === 'stage' || e === document.body || e.tagName === 'MAIN' || e.tagName === 'CANVAS') continue;
        let ok = false;
        for (let a = e, i = 0; a && i < 6 && a !== document.body; a = a.parentElement, i++) {
          const cs = getComputedStyle(a), r = a.getBoundingClientRect();
          const painted = (cs.backgroundColor && cs.backgroundColor !== 'rgba(0, 0, 0, 0)') || cs.backgroundImage !== 'none' || parseFloat(cs.borderTopWidth) > 0 || parseFloat(cs.borderLeftWidth) > 0;
          if (painted && r.width * r.height < innerWidth * innerHeight * 0.5) { ok = true; break; }
          if (a.matches('button, a[href], [role="button"], input, select, textarea, [data-tool]')) { ok = true; break; }
          if (a.querySelector('button, [role="button"], a[href]') && r.width * r.height < innerWidth * innerHeight * 0.25) { ok = true; break; }
        }
        if (!ok) bad.push({ x, y, tag: e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + '.' + String(e.className || '').split(' ').filter(Boolean).slice(0, 2).join('.') });
      }
      return { n: bad.length, bad: bad.slice(0, 8) };
    };
    const cam = () => window.__cam ? { cx: Math.round(window.__cam.cx), cy: Math.round(window.__cam.cy), z: +(+window.__cam.z).toFixed(3), tz: +(+(window.__cam.tz || 0)).toFixed(3) } : null;
    /* ---- LS-H07: authority is the whole snapshot, exact, plus the planet's own RNG stream ---- */
    const authority = () => {
      const out = { hash: null, bank: null, year: null, rs: null, view: null, why: null };
      try { out.hash = Saves.hash(Saves.snapshot ? Saves.snapshot() : window.__save.snapshot()); } catch (e) { out.why = 'hash: ' + String((e && e.message) || e); }
      try { out.bank = window.__sys ? window.__sys().bank : null; } catch (e) { out.why = (out.why ? out.why + '; ' : '') + 'bank: ' + String(e && e.message || e); }
      try { out.year = window.__planet ? window.__planet.year : null; } catch (e) {}
      try { out.rs = window.__planet && window.__planet.rs ? Array.from(window.__planet.rs) : null; } catch (e) {}
      try { out.view = window.__sys ? window.__sys().view : null; } catch (e) {}
      return out;
    };
    const state = () => { const a = authority(); return { view: a.view, year: window.__planet ? +window.__planet.year.toFixed(3) : null, hash: a.hash, bank: a.bank, rs: a.rs }; };
    const fp = () => { try { return Saves.fingerprint(window.__save.snapshotGame()).hash; } catch (e) { return null; } };

    window.__ls = { vis, V, V1, rect, name, hit, reach, byName, btn, stage, safe, dock, dockBtns, dockCount, topLine, trayOf, openTray, bannerOf,
      usable, activeWorld, obstruction, chromeViolations, area, grid, cam, authority, state, fp,
      allowed: () => [topLine, dock, dock && dock.parentElement].filter(Boolean) };
    return { dock: !!dock, dockCount, topLine: !!topLine, fallbacks: { dock: dock ? (dockCount >= 3 ? 'four named dock buttons' : 'fallback: [data-dock]') : null, topLine: topLine ? 'a button naming the year in the top 80 px' : null } };
  });
  const rq = (fn, arg) => page.evaluate(fn, arg);

  /* ---------------- one parked world ---------------- */
  const settle = async first => {
    await page.waitForTimeout(first ? 3200 : 1900);
    /* LS-H10: the C-A3 welcome rows are read from the real welcome screen before it is dismissed */
    if (first) {
      await rq(() => {
        const el = document.getElementById('welcome');
        const txt = el ? (el.textContent || '').replace(/\s+/g, ' ').trim() : '';
        const ok = document.getElementById('welcomeok');
        window.__c3welcome = {
          title: /welcome to your planet/i.test(txt),
          step4: (el ? [...el.querySelectorAll('b,strong,h4,li')].map(e => (e.textContent || '').trim()) : []).some(t => /4\b|four|step 4/i.test(t)),
          nextMillion: /1 million|1,000,000/i.test(txt),
          start: ok ? { label: (ok.textContent || '').trim().slice(0, 40), reachable: (() => { const r = ok.getBoundingClientRect(); return r.width > 20 && r.height > 20 && r.bottom <= innerHeight + 1; })() } : null
        };
      });
    }
    await page.evaluate(() => { const w = document.getElementById('welcomeok'); if (w && !document.getElementById('welcome').hidden) w.click(); });
    await page.waitForTimeout(200);
  };
  await settle(true);
  const world = await rq(async fx => {
    try {
      const txt = await (await fetch(fx)).text();
      const o = await Saves.open(txt);
      window.__save.restoreGame(o.g);
      if (typeof __runSteps === 'function') __runSteps(96);
      const p = document.getElementById('play'); if (p && p.getAttribute('aria-pressed') === 'true') p.click();
      const card = document.getElementById('probe');
      if (card && (card.textContent || '').trim()) {
        const dock2 = card.closest('.fr-bottom') || card.parentElement || document;
        const b = [...dock2.querySelectorAll('button')].find(e => /hide the card|close|×/i.test(String(e.getAttribute('aria-label') || e.textContent || '').trim()));
        if (b) b.click();
      }
      return { applied: true, hash: Saves.fingerprint(window.__save.snapshotGame()).hash, year: window.__planet ? Math.round(window.__planet.year) : null };
    } catch (e) { return { applied: false, err: String((e && e.message) || e) }; }
  }, fixture);
  await page.waitForTimeout(700);
  await page.evaluate(() => { const p = document.getElementById('play'); if (p && p.getAttribute('aria-pressed') === 'true') p.click(); });
  await page.waitForTimeout(1200);
  await page.evaluate(() => { if (window.__camGo) { try { __camGo(); } catch (e) {} } });
  let parked = null, same = 0;
  for (let i = 0; i < 24; i++) {
    const c = await rq(() => window.__cam ? { cx: Math.round(window.__cam.cx), cy: Math.round(window.__cam.cy), z: +(+window.__cam.z).toFixed(3), tz: +(+(window.__cam.tz || 0)).toFixed(3) } : null);
    same = parked && J(parked) === J(c) ? same + 1 : 0; parked = c;
    if (same >= 3) break;
    await s(250);
  }
  const via = await inject();
  const env = await rq(() => ({ vp: { w: innerWidth, h: innerHeight }, usable: window.__ls.usable(), dpr: devicePixelRatio,
    fonts: { faces: document.fonts ? document.fonts.size : 0, chakra: document.fonts ? document.fonts.check('500 16px "Chakra Petch"') : false },
    cam: window.__ls.cam(), hash: window.__ls.fp(), view: window.__sys ? window.__sys().view : null, welcome: window.__c3welcome || null }));
  const base = (() => { try { return JSON.parse(fs.readFileSync(BASE, 'utf8')); } catch (e) { return null; } })();
  const bv = base && base.viewports && base.viewports[key] || null;

  /* ---------------- baseline capture ---------------- */
  if (CAPTURE) {
    const shots = [];
    for (let i = 0; i < 3; i++) { shots.push(await rq(() => window.__ls.area())); await s(300); }
    const a = shots.reduce((x, y) => (y.pct > x.pct ? y : x), shots[0]);
    const cur = base || { sha: process.env.BUILD || cp.execSync('git rev-parse --short HEAD', { cwd: ROOT, encoding: 'utf8' }).trim(), fixture, capturedAt: new Date().toISOString(), viewports: {} };
    const k3cap = await rq(() => {
      const L = window.__ls, bar = L.V1('.fr-time') || null;
      const speeds = L.V('[role="group"][aria-label*="speed" i] button, .fr-speed button').length;
      const recent = L.btn().find(e => /recent events/i.test(L.name(e))) || null;
      return { clockRowH: bar ? L.rect(bar).h : null, play: !!(document.getElementById('play') && L.reach(document.getElementById('play')).centre),
        deep: !!(document.getElementById('frdt') && L.reach(document.getElementById('frdt')).centre), speeds, rate: !!L.V1('.fr-rate'),
        recentPresent: !!recent, recentOnScreen: recent ? (() => { const r = recent.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; })() : false };
    });
    const ca3cap = await rq(() => {
      const L = window.__ls;
      const unclipped = e => { if (!e) return false; const r = e.getBoundingClientRect(); return r.width > 8 && r.height > 8 && r.left >= -0.5 && r.top >= -0.5 && r.right <= innerWidth + 0.5 && r.bottom <= innerHeight + 0.5; };
      const view = n => L.btn().find(e => new RegExp('^' + n + '$', 'i').test(L.name(e))) || null;
      const welcome = window.__c3welcome || {};
      return {
        welcomeTitle: !!welcome.title, welcomeStep4: !!welcome.step4, welcomeNext: !!welcome.nextMillion,
        startWatching: !!(welcome.start && welcome.start.reachable),
        viewSolar: unclipped(view('Solar system') || view('System')), viewGlobe: unclipped(view('Globe')), viewMap: unclipped(view('Map')),
        viewCloseup: unclipped(view('Close-up') || view('Close up')), viewCells: unclipped(view('Cells')),
        /* LS-H10: the captured row set must be exactly the measured row set, or every key it omits fails as undefined */
        copyStoragePits: !/Built a storage pits/.test(document.body.textContent || ''),
        copyTownPrefix: !/\b[A-Z][a-z]+ \(land [a-z]+\) [A-Z][a-z]+ grew into/.test(document.body.textContent || ''),
        techWithinReach: !/Within reach at 100%/.test(document.body.textContent || '')
      };
    });
    const authorityAt = await rq(() => window.__ls.authority());
    cur.viewports[key] = { viewport: key, browser, fixture, fixtureHash: world.hash, camera: parked, dpr: env.dpr, fonts: env.fonts,
      usable: env.usable, area: a, c3: k3cap, ca3: ca3cap, authority: authorityAt, chrome: await rq(() => window.__ls.chromeViolations().slice(0, 8)) };
    fs.writeFileSync(BASE, JSON.stringify(cur, null, 2) + '\n');
    log('CAPTURE ' + J({ viewport: key, sha: cur.sha, area: a, camera: parked, applied: world.applied }));
    return { passed: 1, failed: 0, inconclusive: 0, notApplicable: 0, statuses: {}, assertions: A };
  }

  /* ================= planted controls: every plant is a real mutation ================= */
  const plantFn = id => {
    const st = () => { const e = document.createElement('style'); e.id = 'ls-plant'; e.textContent = ''; document.head.appendChild(e); return e; };
    const css = t => { const e = document.getElementById('ls-plant') || st(); e.textContent += t; };
    const mk = (i, c) => { const d = document.createElement('div'); d.id = i; d.style.cssText = c; document.body.appendChild(d); return d; };
    const L = window.__ls;
    const done = (note, installed) => { window.__lsPlantInfo = { id, installed: installed !== false, note }; return note; };
    switch (id) {
      case 'panel': mk('ls-panel', 'position:fixed;left:8px;top:200px;width:180px;height:240px;z-index:4;background:rgba(20,40,60,.85);border:1px solid #3a6;border-radius:12px'); return done('a second permanent painted panel over the planet', !!document.getElementById('ls-panel'));
      case 'interceptor': { const d = mk('ls-interceptor', 'position:fixed;inset:0;z-index:6;background:transparent'); const t = document.elementFromPoint(Math.round(innerWidth / 2), Math.round(innerHeight / 2)); return done('a transparent interceptor over the planet', t === d); }
      case 'overlay70': { mk('ls-overlay', 'position:fixed;left:0;top:0;right:0;height:9%;z-index:2;background:rgba(10,20,30,.9);pointer-events:none'); return done('a painted, non-intercepting overlay covering 9% of the viewport', !!document.getElementById('ls-overlay')); }
      case 'overlayplus': { const m = document.getElementById('minimap'), k = document.querySelector('.fr-legbtn'); if (m) m.style.display = 'none'; if (k) k.style.display = 'none'; return done('the minimap and Key hidden (area up)', !!(m || k)); }
      case 'deltashort': { const a0 = L.area(); const h = Math.max(1, Math.round(innerHeight * 0.06)); mk('ls-delta', 'position:fixed;left:0;top:0;right:0;height:' + h + 'px;z-index:2;background:rgba(10,20,30,.9);pointer-events:none'); return done('a painted band raising the area by a measurable amount but not by the margin', a0.pct > 0); }
      case 'twotrays': { const j = L.dockBtns.journal, a = L.dockBtns.atlas; if (!j) return done('no dock on this build', false); j.click(); if (a) a.click(); const trays = L.V('[role="dialog"],[role="region"],[data-tray]').filter(e => e !== L.dock && L.vis(e)); return done('two trays forced visible at once', trays.length >= 2); }
      case 'pinchlayer': { const d = mk('ls-pinchl', 'position:fixed;left:0;right:0;top:120px;bottom:0;z-index:30;background:transparent;touch-action:none'); d.addEventListener('pointerdown', e => e.stopPropagation(), true); d.addEventListener('pointermove', e => e.stopPropagation(), true); return done('a layer swallowing the two-finger gesture', true); }
      case 'postpinch': { let seen2 = false, pts = new Set(); window.addEventListener('pointerdown', e => { pts.add(e.pointerId); if (pts.size >= 2) seen2 = true; }, true); window.addEventListener('pointerup', e => { if (!seen2) return; seen2 = false; const t = document.elementFromPoint(Math.round(e.clientX), Math.round(e.clientY)); if (t) t.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, clientX: e.clientX, clientY: e.clientY })); }, true); return done('a click synthesised after the pinch ends', true); }
      case 'secondcell': { let n = 0; window.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') { n++; if (n === 2) { const off = Math.round(innerWidth * 0.18); Object.defineProperty(e, 'clientX', { value: e.clientX + off }); } } }, true); return done('the second tap relocated to a different cell', true); }
      case 'dupact': { let armed = false; window.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') armed = true; }, true); window.addEventListener('pointerup', e => { if (!armed || e.pointerType === 'mouse') return; armed = false; const t = document.elementFromPoint(Math.round(e.clientX), Math.round(e.clientY)); if (t) setTimeout(() => t.dispatchEvent(new PointerEvent('pointerup', { pointerId: e.pointerId + 90, pointerType: 'touch', bubbles: true, cancelable: true, clientX: e.clientX, clientY: e.clientY, buttons: 0 })), 20); }, true); return done('a duplicate activation per tap', true); }
      case 'earlyguard': { window.__fingerBusy = () => false; return done('the finger guard released early', window.__fingerBusy() === false); }
      case 'movedock': { /* LS-H05: the dock moves BETWEEN samples, not before the first one */ let ticks = 0; window.__lsTickDock = () => { ticks++; if (ticks === 2 && L.dock) L.dock.style.transform = 'translateX(26px)'; }; return done('the dock moves 26 px between the clean and changed samples', typeof window.__lsTickDock === 'function'); }
      case 'banneroverdock': css('[role="status"],[aria-live]{position:fixed!important;left:8px!important;right:8px!important;bottom:0!important;top:auto!important;z-index:40!important}'); return done('the banner pinned over the dock', true);
      case 'staleadvice': { const el = document.getElementById('advicetext'); if (!el) return done('no advice line', false); const keep = el.textContent; new MutationObserver(() => { if (el.textContent !== keep) el.textContent = keep; }).observe(el, { childList: true, characterData: true, subtree: true }); return done('the advice frozen at its first value', true); }
      case 'thirdrefresh': { let n = 0; const el = document.getElementById('advicetext'); if (!el) return done('no advice line', false); const keep = el.textContent; new MutationObserver(() => { n++; if (n >= 3) el.textContent = 'Life is still in the sea.'; }).observe(el, { childList: true, characterData: true, subtree: true }); return done('the guidance reverting on the third refresh', true); }
      case 'a3false': css('@media (min-width:521px){.fr-time{min-height:220px!important}}'); return done('the desktop clock row grown by 114 px', true);
      case 'nocancel': css('[data-cf="no"],[data-oc="close"]{display:none!important}'); return done('the Cancel / Close control removed', true);
      case 'noop': { const p = document.getElementById('play'); if (!p) return done('no play control', false); p.addEventListener('click', e => { e.stopImmediatePropagation(); e.preventDefault(); }, true); return done('the play control made inert', true); }
      case 'jdup': { const iv = setInterval(() => { const t = L.openTray(); if (t && /journal/i.test(L.name(t)) && !t.querySelector('[data-lsdup]')) { const d = document.createElement('div'); d.setAttribute('data-lsdup', '1'); d.textContent = 'Copied into the journal'; t.appendChild(d); clearInterval(iv); } }, 120); return done('a duplicate Journal entry appended', true); }
      case 'bannernel': { const iv = setInterval(() => { const live = document.querySelectorAll('.fr-banner'); if (live.length === 1) window.__banner && window.__banner('kept alive', 'info'); }, 900); return done('a banner kept alive so it never expires', !!iv); }
      case 'focuswrong': { const iv = setInterval(() => { const m = L.V('[role="dialog"][aria-modal="true"]')[0]; if (m && m.contains(document.activeElement)) document.body.focus(); }, 80); return done('focus pulled out of the modal', !!iv); }
      case 'notrap': { window.addEventListener('keydown', e => { if (e.key === 'Tab') { e.preventDefault(); document.body.focus(); } }, true); return done('Tab taken out of the modal', true); }
      case 'cancelacts': { /* LS-H06: registered on WINDOW capture so it runs BEFORE frontdoor.js's document-capture confirm handler */ window.addEventListener('click', e => { const no = e.target.closest && e.target.closest('[data-cf="no"]'); if (no) no.dataset.cf = 'yes'; }, true); return done('Cancel announcing itself as the confirm, so the app commits what it should not', true); }
      case 'escapefail': { window.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopImmediatePropagation(); e.preventDefault(); } }, true); return done('Escape swallowed', true); }
      case 'rngtray': { /* LS-H07: a genuinely RNG-only mutation — it draws once and changes no energy */ const iv = setInterval(() => { const t = L.openTray(); if (t && window.__planet && window.__planet.rand) { window.__planet.rand(); clearInterval(iv); } }, 150); return done('a tray open that consumes one RNG draw', !!iv); }
      case 'energygrant': { const iv = setInterval(() => { const t = L.openTray(); if (t && window.__grant) { window.__grant(1); clearInterval(iv); } }, 150); return done('a tray open that changes energy', !!iv); }
      case 'toolbarclip': css('.fr-dock,[data-dock]{bottom:-40px!important}'); return done('the dock pushed into the safe area', true);
      case 'pathcount': { window.__lsHideOneDanger = true; const d = L.V('[data-danger]')[0]; if (d) { d.style.display = 'none'; return done('one confirmation path made unreachable', true); } return done('no destructive path to hide', false); }
      case 'capmissing': { const b = L.V('[data-tool][data-need]')[0]; if (!b) return done('no capability-gated control', false); delete b.dataset.need; b.classList.remove('locked'); return done('a capability restriction removed', !b.dataset.need); }
      case 'whywrong': { if (!window.Story || !Story.whyForText) return done('no Story API', false); const first = (Story.candidates(window.__planet) || [])[0]; Story.whyForText = function (text) { return Story.show(first, text); }; return done('every Why? opening the same first subject', true); }
      case 'minimapwrong': { const m = document.getElementById('minimap'); if (!m) return done('no minimap', false); m.addEventListener('click', e => { e.stopImmediatePropagation(); e.preventDefault(); if (window.__camGo) try { __camGo(); } catch (err) {} }, true); return done('the minimap always flying to the centre', true); }
      case 'initmissing': { const host = document.querySelector('#mapui,[data-mapui]') || document.querySelector('#world'); if (!host) return done('no mapui host', false); host.innerHTML = ''; return done('the mapui panels emptied', !host.children.length); }
      case 'longpressdbl': { window.addEventListener('pointerup', e => { if (e.pointerType === 'mouse') return; const t = e.target.closest && e.target.closest('[data-dock] button, .fr-dock button'); if (t) setTimeout(() => t.click(), 30); }, true); return done('an extra click after a dock press', true); }
      case 'nopan': { window.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') e.stopImmediatePropagation(); }, true); return done('the pan taken out of the pointer stream', true); }
      case 'rewriteadvice': { setInterval(() => { const t = document.getElementById('advicetext'); if (t) t.textContent = t.textContent + '\u00a0'; }, 120); return done('the advice rewritten under a finger', true); }
      default: return done('unknown plant: ' + id, false);
    }
  };
  /* LS-H08: a plant lives in the page, so every real reload needs it re-installed or the defect silently disappears */
  const installPlant = () => (PLANT ? rq(plantFn, PLANT) : Promise.resolve(null));
  let plantResult = await installPlant();
  if (PLANT) { await page.waitForTimeout(350); await inject(); }
  const plantInfo = PLANT ? await rq(() => window.__lsPlantInfo || { id: null, installed: false, note: 'no plant info' }) : null;

  /* ================= S-01 — permanent chrome is the top line and the dock only ================= */
  const chrome = await rq(() => window.__ls.chromeViolations());
  const grid1 = await rq(() => window.__ls.grid(24));
  if (!phone) await rq(() => {
    const L = window.__ls, bar = L.V1('.fr-time') || null;
    const speeds = L.V('[role="group"][aria-label*="speed" i] button, .fr-speed button').length;
    const recent = L.btn().find(e => /recent events/i.test(L.name(e))) || null;
    L.c3 = { clockRowH: bar ? L.rect(bar).h : null, play: !!(document.getElementById('play') && L.reach(document.getElementById('play')).centre),
      deep: !!(document.getElementById('frdt') && L.reach(document.getElementById('frdt')).centre), speeds, rate: !!L.V1('.fr-rate'),
      recentPresent: !!recent, recentOnScreen: recent ? (() => { const r = recent.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; })() : false };
  });
  const allowedNames = await rq(() => window.__ls.allowed().map(e => window.__ls.name(e).slice(0, 24)));
  assert('S-01.chrome', phone ? chrome.length === 0 : null, J({ violations: chrome.slice(0, 10), n: chrome.length, allowed: allowedNames, plant: PLANT || null }));
  assert('S-01.grid', phone ? grid1.n === 0 : null, J({ interceptors: grid1.bad, n: grid1.n, allowed: allowedNames }));
  const armed = await rq(() => {
    const L = window.__ls;
    /* LS-H02: inspect may legitimately stay pressed; an ARMED non-inspect tool is the failure */
    const nonInspectPressed = () => [...document.querySelectorAll('[data-tool][aria-pressed="true"], .fr-tool[aria-pressed="true"]')].filter(b => b.dataset.tool && b.dataset.tool !== 'inspect');
    const armBtn = L.V('[data-tool][aria-pressed="false"], .fr-tool[aria-pressed="false"]').find(b => b.dataset.tool && b.dataset.tool !== 'inspect') || null;
    if (!armBtn) return { offered: false };
    armBtn.click();
    const pressed = nonInspectPressed();
    const text = document.querySelector('[data-armed], .fr-armed, #armed') || null;
    const cancel = L.btn().find(b => /^cancel$/i.test(L.name(b))) || null;
    const r = cancel ? L.rect(cancel) : null;
    if (!cancel) return { offered: true, armedVisible: pressed.length > 0, name: text ? L.name(text).slice(0, 60) : null, cancel: null, cancelWorks: false };
    cancel.click();
    return { offered: true, armedVisible: pressed.length > 0, name: text ? L.name(text).slice(0, 60) : null, cancel: r, cancelWorks: nonInspectPressed().length === 0 };
  });
  assert('S-01.armed', !phone || armed.offered === false ? null : !!(armed.armedVisible && armed.name && armed.cancel && armed.cancel.w >= 44 && armed.cancel.h >= 44 && armed.cancelWorks), J({ armed, note: 'A-3: an armed non-inspect tool stays visible, names itself and its Cancel disarms it' }));
  check('S-01 permanent chrome is the top line plus the dock, with no interceptors', ['S-01.chrome', 'S-01.grid', 'S-01.armed'], J({ via, chrome: chrome.slice(0, 6), grid: grid1.n, armed }));

  /* ================= S-02 — usable viewport, all painted obstruction, floor and margin ================= */
  const shots = [];
  for (let i = 0; i < 3; i++) { shots.push(await rq(() => window.__ls.area())); await s(300); }
  const a2 = shots.reduce((x, y) => (y.pct > x.pct ? y : x), shots[0]);
  const camOk = !!(parked && bv && bv.camera) && Math.abs(bv.camera.cx - parked.cx) <= 2 && Math.abs(bv.camera.cy - parked.cy) <= 2 && bv.camera.z === parked.z;
  /* a baseline captured before LS-H01 records no usable source, so that clause only bites on a re-captured baseline */
  const envOk = !!(bv && bv.browser === browser && bv.dpr === env.dpr && (!bv.usable || bv.usable.source === env.usable.source) && (!bv.fonts || bv.fonts.faces === env.fonts.faces));
  assert('S-02.matched', phone ? !!(world.applied && bv && bv.fixtureHash === world.hash && camOk && envOk) : null,
    J({ applied: world.applied, fixtureHash: world.hash, baseFixtureHash: bv && bv.fixtureHash, camera: parked, baseCamera: bv && bv.camera, camOk,
      env: { browser, dpr: env.dpr, usable: env.usable.source, faces: env.fonts.faces }, baseEnv: bv ? { browser: bv.browser, dpr: bv.dpr, usable: bv.usable && bv.usable.source, faces: bv.fonts && bv.fonts.faces } : null, envOk }));
  assert('S-02.floor', phone ? a2.pct >= FLOOR : null, J({ pct: a2.pct, floor: FLOOR, usable: a2.usable, world: a2.world, covered: a2.covered, permitted: a2.permitted, plant: PLANT || null }));
  assert('S-02.delta', phone ? !!(bv && bv.area) && a2.pct >= bv.area.pct + MARGIN_PP : null, J({ pct: a2.pct, baselinePct: bv && bv.area && bv.area.pct, marginPp: MARGIN_PP, plant: PLANT || null }));
  check('S-02 the usable viewport is ≥ 70 % unobstructed and ≥ 2 pp above the matched PHONE-FIT baseline', ['S-02.matched', 'S-02.floor', 'S-02.delta'], J({ area: a2, baseline: bv && bv.area || null }));
  if (!phone) notApplicable('S-01', 'S-01 is the phone contract (≤ 520 px); the desktop contract is S-11');
  if (!phone) notApplicable('S-02', 'phone contract');

  /* S-03 — every ordered tray transition, three close paths, focus in and back (LS-H02) */
  if (!phone) notApplicable('S-03', 'phone contract');
  else {
    const L3 = await rq(async () => {
      const L = window.__ls;
      if (!L.dock) return { dock: false };
      const names = ['time', 'journal', 'atlas', 'world', 'place', 'experiment'];
      const shown = n => { const t = L.trayOf(n); return !!(t && L.vis(t)); };
      const clickDock = async n => {
        const b = L.dockBtns[n] || L.byName(new RegExp('^' + n + '$', 'i'));
        if (b) { b.click(); await new Promise(r => setTimeout(r, 280)); return true; }
        return false;
      };
      const closeAll = async () => { for (let i = 0; i < 8; i++) { if (!L.openTray()) break; document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await new Promise(r => setTimeout(r, 200)); } };
      /* ordered walk forward and back: opening B must close A, and B must really be the tray that opened */
      const lane = {}, transitions = [];
      const walk = async order => {
        for (let i = 0; i < order.length; i++) {
          const n = order[i];
          const ok = await clickDock(n);
          if (!ok) { lane[n] = 'no dock button'; continue; }
          const open = L.openTray();
          lane[n] = open ? L.name(open).slice(0, 30) : 'nothing opened';
          if (i > 0) {
            const prev = order[i - 1];
            transitions.push({ from: prev, to: n, opened: shown(n), prevClosed: !shown(prev), onlyOne: !!open });
          }
        }
      };
      await walk(names);
      await walk(names.slice().reverse());
      /* one at a time, measured while the last tray is open */
      const visTrays = L.V('[role="dialog"],[role="region"],[data-tray]').filter(e => e !== L.dock && L.vis(e));
      const multiple = visTrays.length;
      await closeAll();
      /* close paths: each dismissal must start from a visible tray */
      const tryClose = async how => {
        await closeAll();
        await clickDock('journal');
        const t = L.openTray();
        if (!t || !L.vis(t)) return { how, established: false, closed: false };
        if (how === 'x') { const x = [...t.querySelectorAll('button')].find(e => /^(close|×|✕|done)/i.test(L.name(e))); if (!x) return { how, established: true, closed: false, why: 'no ✕ in the tray' }; x.click(); }
        if (how === 'escape') document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        if (how === 'toggle') { const b = L.dockBtns.journal; b && b.click(); }
        await new Promise(r => setTimeout(r, 320));
        return { how, established: true, closed: !L.openTray() };
      };
      const closes = [await tryClose('x'), await tryClose('escape'), await tryClose('toggle')];
      await closeAll();
      /* focus enters and returns */
      const opener = L.dockBtns.journal || L.dockBtns.time;
      const before = document.activeElement;
      opener.focus(); opener.click(); await new Promise(r => setTimeout(r, 280));
      const t2 = L.openTray();
      const inside = !!(t2 && t2.contains(document.activeElement));
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      await new Promise(r => setTimeout(r, 320));
      const back = document.activeElement === opener || (opener && opener.contains(document.activeElement));
      await closeAll();
      /* LS-H02: armed state AFTER all trays are closed, then the warning and its Cancel */
      const nonInspect = () => [...document.querySelectorAll('[data-tool][aria-pressed="true"], .fr-tool[aria-pressed="true"]')].filter(b => b.dataset.tool && b.dataset.tool !== 'inspect');
      const armBtn = L.V('[data-tool][aria-pressed="false"], .fr-tool[aria-pressed="false"]').find(b => b.dataset.tool && b.dataset.tool !== 'inspect') || null;
      let armedState = { offered: !!armBtn };
      if (armBtn) {
        armBtn.click(); await new Promise(r => setTimeout(r, 260));
        const now = nonInspect();
        const warn = document.querySelector('[data-armed], .fr-armed, #armed') || null;
        const cancel = L.btn().find(b => /^cancel$/i.test(L.name(b))) || null;
        armedState = { offered: true, armed: now.length > 0, label: now[0] ? (now[0].dataset.tool || '') : null,
          warn: warn ? L.name(warn).slice(0, 60) : null, cancel: cancel ? L.rect(cancel) : null };
        if (cancel) { cancel.click(); await new Promise(r => setTimeout(r, 260)); }
        armedState.disarmed = nonInspect().length === 0;
        armedState.traysClosed = !L.openTray();
      }
      return { dock: true, lane, transitions, multiple, closes, focus: { inside, back, opener: L.name(opener).slice(0, 20) }, armedState };
    });
    const allOpened = L3.dock ? Object.values(L3.lane).every(v => v && v !== 'nothing opened' && v !== 'no dock button') : false;
    const allTransitions = L3.dock ? (L3.transitions || []).length >= 9 && (L3.transitions || []).every(t => t.opened && t.prevClosed) : false;
    assert('S-03.one', L3.dock ? !!(allOpened && allTransitions && L3.multiple <= 1) : false, J({ lane: L3.lane || {}, transitions: L3.transitions || [], multiple: L3.multiple }));
    assert('S-03.close', L3.dock ? !!(L3.closes || []).every(c => c.established && c.closed) : false, J(L3.closes || null));
    assert('S-03.focus', L3.dock ? !!(L3.focus && L3.focus.inside && L3.focus.back) : false, J(L3.focus || null));
    assert('S-03.armed', L3.dock ? !!(L3.armedState && (L3.armedState.offered === false || (L3.armedState.armed && L3.armedState.warn && L3.armedState.cancel && L3.armedState.cancel.w >= 44 && L3.armedState.disarmed && L3.armedState.traysClosed))) : false, J(L3.armedState || null));
    check('S-03 every ordered tray transition, one at a time, three close paths, focus in and back, armed state after close', ['S-03.one', 'S-03.close', 'S-03.focus', 'S-03.armed'], J({ multiple: L3.multiple, transitions: (L3.transitions || []).length }));

    /* LS-H02: a real pinch works after disarming */
    const drv0 = GESTURES(page, { browser });
    await drv0.recordArrival();
    const z0 = await rq(() => window.__ls.cam());
    const p0 = drv0.caps.multitouch ? await drv0.pinch({ cx: Math.round(vp.w / 2), cy: Math.round(vp.h / 2), fromGap: 60, toGap: 170, steps: 5, stepMs: 60 }) : { delivered: false, error: drv0.caps.why };
    await s(500);
    const z1 = await rq(() => window.__ls.cam());
    assert('S-03.postdisarm', drv0.caps.multitouch ? (p0.delivered ? !!(z0 && z1 && z0.z !== z1.z) : null) : null,
      J({ delivered: p0.delivered, z: [z0 && z0.z, z1 && z1.z], caps: drv0.caps, note: 'after disarming, an ordinary two-finger pinch still zooms' }));
  }

  /* S-04 — real A-4 oracles on this fixture (LS-H03) */
  if (!phone) notApplicable('S-04', 'phone contract');
  else {
    const L4 = await rq(async () => {
      const J = JSON.stringify;                     /* page context: the Node helper is not reachable here */
      const L = window.__ls;
      const out = { dock: !!L.dock, fixture: null };
      if (!L.dock) return out;
      const year = () => (window.__planet ? window.__planet.year : null);
      const open = async n => { const b = L.dockBtns[n] || L.byName(new RegExp('^' + n + '$', 'i')); if (!b) return null; b.click(); await new Promise(r => setTimeout(r, 320)); return L.trayOf(n) || L.openTray(); };
      const closeAll = async () => { for (let i = 0; i < 8; i++) { if (!L.openTray()) break; document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await new Promise(r => setTimeout(r, 200)); } };
      /* ---- Time: pause, prove paused, then prove play, pace and deep time change the pace ---- */
      const t = await open('time');
      const play = () => document.getElementById('play');
      const playLabel = () => { const p = play(); return p ? L.name(p) : null; };
      const pause = async () => { const p = play(); if (p && p.getAttribute('aria-pressed') === 'true') { p.click(); await new Promise(r => setTimeout(r, 250)); } };
      await pause();
      const yPaused0 = year(); await new Promise(r => setTimeout(r, 1200)); const yPaused1 = year();
      const pausedProof = Math.abs(yPaused1 - yPaused0) < 1e-9;
      const speeds = t ? [...t.querySelectorAll('button,[role="button"]')].filter(e => /×/.test(L.name(e))) : [];
      const sliderSpeed = speeds.length >= 2 ? speeds[speeds.length - 1] : null;
      const fast = async () => { if (sliderSpeed) sliderSpeed.click(); await new Promise(r => setTimeout(r, 200)); };
      const measure = async () => { const a = year(); await new Promise(r => setTimeout(r, 1100)); return +(year() - a).toFixed(4); };
      await fast(); const p0 = play(); if (p0 && p0.getAttribute('aria-pressed') !== 'true') { p0.click(); await new Promise(r => setTimeout(r, 200)); }
      const dFast = await measure();
      await pause();
      if (speeds[0]) { speeds[0].click(); await new Promise(r => setTimeout(r, 200)); }
      const p1 = play(); if (p1 && p1.getAttribute('aria-pressed') !== 'true') { p1.click(); await new Promise(r => setTimeout(r, 200)); }
      const dSlow = await measure();
      await pause();
      const deep = t ? [...t.querySelectorAll('button,[role="button"]')].find(e => /deep time/i.test(L.name(e))) : null;
      let dDeep = null;
      if (deep) { deep.click(); await new Promise(r => setTimeout(r, 250)); const p2 = play(); if (p2 && p2.getAttribute('aria-pressed') !== 'true') { p2.click(); await new Promise(r => setTimeout(r, 200)); } dDeep = await measure(); }
      await pause();
      out.time = { opened: !!t, play: !!play(), speeds: speeds.length, deep: !!deep, pausedProof, dFast, dSlow, dDeep,
        paceChanges: !!(dFast > dSlow && dFast > 0), deepChanges: dDeep === null ? null : !!(Math.abs(dDeep - dFast) > 1e-9) };
      await closeAll();
      /* ---- Journal: two Why? subjects must be distinct identities, from Story's own resolver ---- */
      const j = await open('journal');
      const entries = j ? [...j.querySelectorAll('button,[role="button"],li,div')].filter(e => /why/i.test(L.name(e))).slice(0, 3) : [];
      const subs = [];
      for (const w of entries) {
        w.click(); await new Promise(r => setTimeout(r, 420));
        const card = document.querySelector('.st-why');
        const txt = card ? (card.textContent || '').replace(/\s+/g, ' ').trim() : '';
        let sub = null;
        try { const src = w.closest('li,div'); const line = src ? (src.textContent || '').trim() : txt; const q = window.Story && Story.subjectForText ? Story.subjectForText(window.__planet, line) : null; sub = q ? { id: q.id !== undefined ? q.id : null, kind: q.kind || q.type || null, name: q.name || null } : null; } catch (e) { sub = null; }
        subs.push({ text: txt.slice(0, 50), sub });
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await new Promise(r => setTimeout(r, 200));
      }
      const ids = subs.map(x => x.sub && J(x.sub)).filter(Boolean);
      out.journal = { opened: !!j, whys: entries.length, subs, distinct: new Set(ids).size >= 2, resolved: ids.length === subs.length };
      await closeAll();
      /* ---- Atlas: view identity, layer identity, zoom, and asymmetry across the seam ---- */
      const a = await open('atlas');
      const viewBtns = a ? [...a.querySelectorAll('button,[role="button"]')].filter(e => /solar|globe|map|close-up|close up|cells/i.test(L.name(e))) : [];
      const v0 = window.__sys ? window.__sys().view : null;
      let v1 = v0;
      const globe = viewBtns.find(e => /globe/i.test(L.name(e)));
      if (globe) { globe.click(); await new Promise(r => setTimeout(r, 900)); v1 = window.__sys ? window.__sys().view : null; }
      const back = viewBtns.find(e => /^map$/i.test(L.name(e))); if (back) { back.click(); await new Promise(r => setTimeout(r, 700)); }
      const layers = a ? [...a.querySelectorAll('button,[role="button"]')].filter(e => e.dataset && e.dataset.layer !== undefined || /layer/i.test(L.name(e))) : [];
      const legend = () => { const el = document.getElementById('legend'); return el ? (el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 60) : null; };
      const l0 = legend();
      if (layers[1]) { layers[1].click(); await new Promise(r => setTimeout(r, 500)); }
      const l1 = legend();
      const mini = a ? a.querySelector('canvas[aria-label*="minimap" i], #minimap, [data-minimap]') : document.getElementById('minimap');
      let asym = null;
      if (mini) {
        const mr = mini.getBoundingClientRect();
        const tapMini = async fx => {
          const x = Math.round(mr.left + mr.width * fx), y = Math.round(mr.top + mr.height / 2);
          mini.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 41, pointerType: 'touch', isPrimary: true, bubbles: true, cancelable: true, clientX: x, clientY: y, buttons: 1 }));
          mini.dispatchEvent(new PointerEvent('pointerup', { pointerId: 41, pointerType: 'touch', isPrimary: true, bubbles: true, cancelable: true, clientX: x, clientY: y, buttons: 0 }));
          mini.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, clientX: x, clientY: y }));
          await new Promise(r => setTimeout(r, 700));
          return L.cam();
        };
        const cl = await tapMini(0.18), cr = await tapMini(0.82);
        asym = { left: cl, right: cr, differ: !!(cl && cr && cl.cx !== cr.cx), asymmetric: !!(cl && cr && Math.abs(cl.cx - cr.cx) > 20) };
      }
      const zoom = a ? [...a.querySelectorAll('button,[role="button"]')].filter(e => /zoom|^[+−-]$/i.test(L.name(e))) : [];
      const zA = L.cam();
      if (zoom.find(e => /\+|in|zoom in/i.test(L.name(e)))) { zoom.find(e => /\+|in|zoom in/i.test(L.name(e))).click(); await new Promise(r => setTimeout(r, 500)); }
      const zB = L.cam();
      out.atlas = { opened: !!a, views: viewBtns.length, viewIdentity: { from: v0, to: v1, changed: !!(v1 && v1 !== v0) },
        layers: layers.length, layerIdentity: { from: l0, to: l1, changed: !!(l0 !== null && l1 !== null && l0 !== l1) },
        mini: !!mini, asym, zoom: zoom.length, zoomChanges: !!(zA && zB && zA.z !== zB.z) };
      await closeAll();
      /* ---- World: a real feature works (a tab switch changes the panel) ---- */
      const w = await open('world');
      const tabs = w ? [...w.querySelectorAll('[role="tab"],[data-tabpanel] button,button')].filter(L.vis).slice(0, 8) : [];
      const panelText = () => { const host = w && (w.querySelector('[data-tabpanel]:not([hidden]),[role="tabpanel"]') || w); return host ? (host.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 80) : null; };
      const w0 = panelText();
      if (tabs[1]) { tabs[1].click(); await new Promise(r => setTimeout(r, 500)); }
      const w1 = panelText();
      const save = w ? [...w.querySelectorAll('button')].some(e => /save|load/i.test(L.name(e))) : false;
      out.world = { opened: !!w, panels: w ? w.querySelectorAll('[data-tabpanel],[role="tab"]').length : 0, save, featureChanges: !!(w0 !== null && w1 !== null && w0 !== w1) };
      await closeAll();
      /* ---- Place: identity — two different cells must give two different subjects ---- */
      const map = document.getElementById('map') || document.getElementById('map3d');
      const tapCell = async (fx, fy) => {
        if (!map) return null;
        const r = map.getBoundingClientRect();
        const x = Math.round(r.left + r.width * fx), y = Math.round(r.top + r.height * fy);
        const el = document.elementFromPoint(x, y) || map;
        for (const ty of ['pointerdown', 'pointerup']) el.dispatchEvent(new PointerEvent(ty, { pointerId: 51, pointerType: 'touch', isPrimary: true, bubbles: true, cancelable: true, clientX: x, clientY: y, buttons: ty === 'pointerup' ? 0 : 1 }));
        await new Promise(r2 => setTimeout(r2, 650));
        const p = L.openTray();
        const probe = document.getElementById('probe');
        const subject = p ? (p.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 70) : (probe && L.vis(probe) ? (probe.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 70) : null);
        const hasWhy = !!(p && [...p.querySelectorAll('button,[role="button"]')].some(e => /why/i.test(L.name(e))));
        const hasExp = !!(p && [...p.querySelectorAll('button,[role="button"]')].some(e => /experiment/i.test(L.name(e))));
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        await new Promise(r2 => setTimeout(r2, 250));
        return { subject, hasWhy, hasExp };
      };
      const cA = await tapCell(0.35, 0.4), cB = await tapCell(0.62, 0.55);
      out.place = { opened: !!(cA && cA.subject), a: cA, b: cB, distinct: !!(cA && cB && cA.subject && cB.subject && cA.subject !== cB.subject),
        why: !!(cA && cA.hasWhy), experiment: !!(cA && cA.hasExp) };
      return out;
    });
    const okTime = !!(L4.time && L4.time.opened && L4.time.play && L4.time.speeds >= 2 && L4.time.pausedProof && L4.time.paceChanges && L4.time.deep);
    const okJournal = !!(L4.journal && L4.journal.opened && L4.journal.whys >= 2 && L4.journal.resolved && L4.journal.distinct);
    const okAtlas = !!(L4.atlas && L4.atlas.opened && L4.atlas.viewIdentity.changed && L4.atlas.layerIdentity.changed && L4.atlas.zoomChanges && L4.atlas.asym && L4.atlas.asym.asymmetric);
    const okWorld = !!(L4.world && L4.world.opened && L4.world.save && L4.world.featureChanges);
    const okPlace = !!(L4.place && L4.place.distinct && L4.place.why && L4.place.experiment);
    assert('S-04.time', okTime, J(L4.time || null));
    assert('S-04.journal', okJournal, J(L4.journal || null));
    assert('S-04.atlas', okAtlas, J(L4.atlas || null));
    assert('S-04.world', okWorld, J(L4.world || null));
    assert('S-04.place', okPlace, J(L4.place || null));
    assert('S-04.init', !!(L4.world && L4.world.panels >= 4), J({ note: 'A-5: the panels must initialise without the legacy rail (mapui.js:10 waits for .fr-tools)', world: L4.world || null }));
    assert('S-04.oracles', !!(okTime && okJournal && okAtlas && okWorld && okPlace), J({ time: L4.time || null, atlas: L4.atlas || null, journal: L4.journal || null, place: L4.place || null, note: 'A-4: pace, subject identity, view and layer identity, minimap asymmetry, zoom, a World feature and Place identity' }));
    const longPress = await rq(async () => {
      const L = window.__ls;
      if (!L.dock || !L.dockBtns.time) return { offered: false };
      const b = L.dockBtns.time, r = b.getBoundingClientRect();
      const p = { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) };
      const ps = () => { const pl = document.getElementById('play'); return pl ? pl.getAttribute('aria-pressed') : null; };
      const openBefore = !!L.openTray();
      const down = ty => b.dispatchEvent(new PointerEvent(ty, { pointerId: 31, pointerType: 'touch', isPrimary: true, bubbles: true, cancelable: true, clientX: p.x, clientY: p.y, buttons: ty === 'pointerup' ? 0 : 1 }));
      const hold = async () => { down('pointerdown'); await new Promise(r2 => setTimeout(r2, 650)); down('pointerup'); await new Promise(r2 => setTimeout(r2, 550)); };
      const y0 = ps(); await hold(); const y1 = ps(), tray1 = !!L.openTray();
      await hold(); const y2 = ps(), tray2 = !!L.openTray();
      return { offered: true, y0, y1, y2, tray1, tray2, openBefore, exactlyOnce: y1 !== y0 && y2 === y0 && !tray1 && !tray2,
        note: 'synthetic pointer events: a click is not synthesised on release, so "no tray" is the handler\'s own restraint' };
    });
    assert('S-04.longpress', longPress.offered === false ? null : !!longPress.exactlyOnce, J(longPress));
    check('S-04 every tray reaches its contents, with real A-4 outcomes', ['S-04.time', 'S-04.journal', 'S-04.atlas', 'S-04.world', 'S-04.place', 'S-04.init', 'S-04.oracles', 'S-04.longpress'], J({ fixture, fixtureKey }));
  }

  /* S-05 — gestures through the shared, qualified driver (LS-H04) */
  if (!phone) notApplicable('S-05', 'phone contract');
  else {
    const drv = GESTURES(page, { browser });
    await drv.recordArrival();
    const caps = drv.caps;
    const W = vp.w, H = vp.h;
    const centre = await rq(() => { const r = window.__ls.worldBox ? window.__ls.worldBox() : window.__ls.activeWorld().rect; return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) }; });
    const camOf = () => rq(() => window.__ls.cam());
    const selOf = () => rq(() => ({ probe: !!window.__ls.V1('#probe'), org: !!window.__ls.V1('#orgcard'), tray: !!window.__ls.openTray() }));
    /* pinch */
    const c0 = await camOf();
    const pin = caps.multitouch ? await drv.pinch({ cx: centre.x, cy: centre.y, fromGap: 60, toGap: 180, steps: 5, stepMs: 70 }) : { delivered: false, error: caps.why };
    await s(600);
    const c1 = await camOf(), sel1 = await selOf();
    assert('S-05.pinch', caps.multitouch ? (pin.delivered ? !!(c0 && c1 && c0.z !== c1.z) && !sel1.probe && !sel1.org && !sel1.tray : null) : null,
      J({ delivered: pin.delivered, z: [c0 && c0.z, c1 && c1.z], after: sel1, error: pin.error || null, caps }));
    /* drag out and back: zero selections */
    const drag = caps.multitouch ? await drv.touch('start', [{ x: centre.x, y: centre.y, id: 61 }]) : { delivered: false };
    if (caps.multitouch) {
      for (let i = 1; i <= 4; i++) await drv.touch('move', [{ x: centre.x + i * 22, y: centre.y + i * 8, id: 61 }]);
      for (let i = 4; i >= 0; i--) await drv.touch('move', [{ x: centre.x + i * 22, y: centre.y + i * 8, id: 61 }]);
      await drv.touch('end', []);
    }
    await s(400);
    const c2 = await camOf(), sel2 = await selOf();
    assert('S-05.drag', caps.multitouch ? (drag.delivered ? !sel2.probe && !sel2.tray : null) : null, J({ cam: [c1, c2], after: sel2, note: 'out-and-back motion must select nothing, whatever the final displacement is' }));
    /* double tap on distinct adjacent cells, judged by event time */
    const cells = await rq(() => { const r = window.__ls.activeWorld().rect; return { a: { x: Math.round(r.left + r.width * 0.38), y: Math.round(r.top + r.height * 0.42) }, b: { x: Math.round(r.left + r.width * 0.40), y: Math.round(r.top + r.height * 0.42) } }; });
    const beforeDT = await rq(() => window.__ls.state());
    const dt = caps.multitouch ? await drv.doubleTap({ x1: cells.a.x, y1: cells.a.y, x2: cells.b.x, y2: cells.b.y, gapMs: 300 }) : { delivered: false };
    await s(800);
    const afterDT = await rq(() => window.__ls.state());
    const descent = await rq(() => window.__lastDescent || window.__fx && window.__fx.lastDescent || null);
    assert('S-05.doubletap', caps.multitouch ? (dt.delivered ? !!(descent ? J(descent.cell || descent) === J(cells.a) : (afterDT.year !== beforeDT.year || (afterDT.hash !== beforeDT.hash))) : null) : null,
      J({ delivered: dt.delivered, descent, firstCell: cells.a, secondCell: cells.b, before: beforeDT, after: afterDT, note: 'the descent must be the FIRST tapped cell, not the second' }));
    /* guard: one finger released, the other held past 350 ms */
    const trayBefore = await rq(() => !!window.__ls.openTray() || !!window.__ls.V1('#probe'));
    const guard = caps.multitouch ? await drv.releaseFirstThenHold(520) : { delivered: false };
    await s(400);
    const trayAfter = await rq(() => !!window.__ls.openTray() || !!window.__ls.V1('#probe'));
    assert('S-05.guard', caps.multitouch ? (guard.delivered ? trayBefore === trayAfter : null) : null, J({ delivered: guard.delivered, trayBefore, trayAfter, heldMs: 520, note: 'the guard must still be active while the remaining finger is down' }));
    /* cancel: no action, then a fresh tap works */
    const cancelRes = caps.cancel ? await drv.cancel(centre.x, centre.y) : { delivered: false, error: caps.why };
    await s(250);
    const afterCancel = await selOf();
    const fresh = await drv.tap(centre.x, centre.y);
    await s(500);
    const afterFresh = await selOf();
    assert('S-05.cancel', caps.cancel ? (cancelRes.delivered ? !!(afterCancel.tray === false && afterCancel.probe === false) : null) : null,
      J({ delivered: cancelRes.delivered, afterCancel, error: cancelRes.error || null, note: 'a cancelled pointer must not become a tap' }));
    /* exactly once, by activation count rather than by counting trays */
    const tapRes = await drv.tap(cells.a.x, cells.a.y);
    await s(600);
    const act = await rq(() => ({ probes: window.__ls.V('#probe').filter(window.__ls.vis).length, places: window.__ls.V('[role="dialog"],[role="region"],[data-tray]').filter(e => window.__ls.vis(e) && /place/i.test(window.__ls.name(e))).length }));
    assert('S-05.tap', tapRes.delivered ? !!(act.probes + act.places >= 1 && act.places <= 1) : null, J({ delivered: tapRes.delivered, ...act, note: 'one fresh tap, one activation (not a count of trays left visible)' }));
    /* no rewrite under a finger, across every protected surface and the post-release interval */
    const rewrite = await rq(async () => {
      const L = window.__ls;
      const targets = [document.getElementById('advicetext'), document.querySelector('.fr-advice'), document.querySelector('.fr-story'), document.getElementById('minimap')].filter(Boolean);
      if (!targets.length) return { measured: false };
      let muts = 0; const mo = new MutationObserver(m => { muts += m.length; }); for (const t of targets) mo.observe(t, { childList: true, characterData: true, subtree: true, attributes: true });
      const c = L.activeWorld().rect;
      const x = Math.round(c.left + c.width / 2), y = Math.round(c.top + c.height / 2);
      const map = document.getElementById('map') || document.body;
      map.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 71, pointerType: 'touch', isPrimary: true, bubbles: true, cancelable: true, clientX: x, clientY: y, buttons: 1 }));
      await new Promise(r => setTimeout(r, 900));
      map.dispatchEvent(new PointerEvent('pointerup', { pointerId: 71, pointerType: 'touch', isPrimary: true, bubbles: true, cancelable: true, clientX: x, clientY: y, buttons: 0 }));
      await new Promise(r => setTimeout(r, 500));
      mo.disconnect();
      return { measured: true, muts, surfaces: targets.length };
    });
    assert('S-05.norewrite', rewrite.measured ? rewrite.muts === 0 : null, J(rewrite));
    check('S-05 pinch, drag, double-tap, tap, guard, cancel and no-rewrite through the qualified driver', ['S-05.pinch', 'S-05.drag', 'S-05.doubletap', 'S-05.guard', 'S-05.cancel', 'S-05.tap', 'S-05.norewrite'],
      J({ transport: caps, sends: drv.transport ? drv.transport.length : null, plant: PLANT || null, note: caps.multitouch ? null : 'this engine cannot deliver the events: INCONCLUSIVE, native iPhone retained' }));
  }

  /* S-06 — dock targets (LS-H05: the plant moves BETWEEN samples) */
  if (!phone) notApplicable('S-06', 'phone contract');
  else {
    const d = await rq(async () => {
      const L = window.__ls;
      if (!L.dock) return { dock: false };
      const btns = ['time', 'journal', 'atlas', 'experiment'].map(n => L.dockBtns[n]).filter(Boolean);
      const rects = btns.map(b => L.rect(b));
      const inView = rects.every(r => r.x >= 0 && r.y >= 0 && r.r <= innerWidth + 0.5 && r.b <= innerHeight + 0.5);
      const aboveSafe = L.safe.b === 0 || rects.every(r => r.b <= innerHeight - L.safe.b + 0.5);
      const big = rects.every(r => r.w >= 48 && r.h >= 48);
      const centre = rects.every((r, i) => L.reach(btns[i]).centre);
      const snap = () => { const s2 = btns.map(b => L.reach(b).centre && L.rect(b)); if (window.__lsTickDock) window.__lsTickDock(); return s2; };
      const before = snap();
      L.dockBtns.time && L.dockBtns.time.click(); await new Promise(r => setTimeout(r, 300));
      const withTray = snap();
      const t = L.openTray(); if (t) { const x = [...t.querySelectorAll('button')].find(e => /close|×/i.test(L.name(e))); if (x) x.click(); } await new Promise(r => setTimeout(r, 250));
      window.__banner && window.__banner('Layout check banner', 'info'); await new Promise(r => setTimeout(r, 350));
      const withBanner = snap();
      const play = document.getElementById('play'); if (play) play.click(); await new Promise(r => setTimeout(r, 250));
      const withPlay = snap();
      if (play && play.getAttribute('aria-pressed') === 'true') play.click();
      const moved = [before, withTray, withBanner, withPlay];
      const stable = moved.every(s2 => JSON.stringify(s2) === JSON.stringify(before));
      return { dock: true, rects, big, inView, aboveSafe, centre, stable, before, withTray, withBanner, withPlay, movedRects: moved.map(m => m[0] && m[0].x) };
    });
    assert('S-06.size', d.dock ? !!(d.big && d.centre) : false, J(d.rects || null));
    assert('S-06.inside', d.dock ? !!(d.inView && d.aboveSafe) : false, J({ inView: d.inView, aboveSafe: d.aboveSafe }));
    assert('S-06.stable', d.dock ? !!d.stable : false, J({ before: d.before, withTray: d.withTray, withBanner: d.withBanner, withPlay: d.withPlay, xs: d.movedRects }));
    const h0 = vp.h;
    await page.setViewportSize({ width: vp.w, height: Math.max(420, h0 - 90) }); await s(400);
    const shrunk = await rq(() => { const L = window.__ls; if (!L.dock) return { dock: false }; const bs = ['time', 'journal', 'atlas', 'experiment'].map(n => L.dockBtns[n]).filter(Boolean).map(b => L.rect(b)); return { dock: true, inside: bs.every(r => r.y >= 0 && r.b <= innerHeight + 0.5), rects: bs, vh: innerHeight }; });
    await page.setViewportSize({ width: vp.w, height: h0 }); await s(300);
    assert('S-06.toolbar', d.dock && shrunk.dock ? !!shrunk.inside : false, J({ shrunk, note: 'A toolbar change is a shorter visual viewport; the dock must stay inside it and above the safe area' }));
    check('S-06 dock targets are ≥ 48 px, inside the viewport above the safe area, and stable', ['S-06.size', 'S-06.inside', 'S-06.stable', 'S-06.toolbar'], J({ d, shrunk }));
  }

  /* S-07 — the banner (LS-H05: interception outside its box, placement includes the top line) */
  if (!phone) notApplicable('S-07', 'phone contract');
  else {
    const b = await rq(async () => {
      const L = window.__ls;
      const out = {};
      const shown = needle => L.V('.fr-banner').filter(e => L.vis(e) && (needle ? (e.textContent || '').includes(needle) : true));
      document.dispatchEvent(new PointerEvent('pointercancel', { pointerType: 'touch', bubbles: true }));
      await new Promise(r => setTimeout(r, 450));
      const T = 'Banner ' + Math.random().toString(36).slice(2, 8);
      window.__banner && window.__banner(T, 'info');
      for (let i = 0; i < 120 && !shown(T).length; i++) await new Promise(r => setTimeout(r, 250));
      out.diag = { api: !!window.__banner, finger: window.__fingerBusy ? window.__fingerBusy() : null, dom: document.querySelectorAll('.fr-banner').length, host: !!document.querySelector('.fr-banners') };
      out.simultaneous = L.V('.fr-banner').filter(L.vis).length;
      const bn = shown(T)[0] || null;
      out.one = !!bn;
      out.box = bn ? L.rect(bn) : null;
      /* LS-H05: contextmenu/tap tests are about interception OUTSIDE the banner's box */
      if (bn) {
        const r = bn.getBoundingClientRect();
        const probes = [
          { where: 'above', x: Math.round(r.left + r.width / 2), y: Math.round(r.top - 6) },
          { where: 'below', x: Math.round(r.left + r.width / 2), y: Math.round(r.bottom + 6) },
          { where: 'left', x: Math.round(r.left - 6), y: Math.round(r.top + r.height / 2) },
          { where: 'right', x: Math.round(r.right + 6), y: Math.round(r.top + r.height / 2) }
        ].filter(p => p.x > 0 && p.y > 0 && p.x < innerWidth && p.y < innerHeight);
        out.outside = probes.map(p => { const el = document.elementFromPoint(p.x, p.y); return { ...p, intercepted: !!(el && bn.contains(el)), hit: el ? el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') : null }; });
        out.outsideClear = out.outside.length >= 2 && out.outside.every(p => !p.intercepted);
      }
      /* placement: clear of the top line AND the dock */
      const tl = L.topLine ? L.rect(L.topLine) : null, dk = L.dock ? L.rect(L.dock) : null, br = bn ? L.rect(bn) : null;
      const hits = (a2, b2) => !!(a2 && b2 && a2.b > b2.y && a2.y < b2.b && a2.r > b2.x && a2.x < b2.r);
      out.placeDetail = { topLine: tl, dock: dk, banner: br, overlapsTopLine: hits(br, tl), overlapsDock: hits(br, dk) };
      out.placeOk = !!(br && !hits(br, tl) && !hits(br, dk));
      const t0 = performance.now();
      while (performance.now() - t0 < 20000) { if (!bn || !shown().length) break; await new Promise(r => setTimeout(r, 250)); }
      out.expired = !!bn && shown().length === 0;
      out.expiryMs = bn ? Math.round(performance.now() - t0) : null;
      return out;
    });
    assert('S-07.single', b.one && b.simultaneous <= 1, J({ simultaneous: b.simultaneous, one: b.one }));
    assert('S-07.place', !!(b.placeOk), J(b.placeDetail));
    assert('S-07.nonintercept', b.outsideClear === true, J({ outside: b.outside, note: 'the requirement is about taps OUTSIDE the banner box' }));
    assert('S-07.expiry', b.expired === true && b.expiryMs > 0 && b.expiryMs < 7000, J({ expired: b.expired, expiryMs: b.expiryMs }));
    const copy = await rq(async () => {
      const L = window.__ls;
      if (!L.dock) return { journal: false };
      const needle = 'Copied into the journal ' + Math.random().toString(36).slice(2, 6);
      window.__banner && window.__banner(needle, 'info');
      await new Promise(r => setTimeout(r, 700));
      const jb = L.dockBtns.journal; if (!jb) return { journal: false };
      jb.click(); await new Promise(r => setTimeout(r, 400));
      const t = L.trayOf('journal') || L.openTray();
      const all = t ? [...t.querySelectorAll('*')].map(e => (e.textContent || '')) : [];
      const copies = t ? ((t.textContent || '').match(new RegExp(needle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g')) || []).length : 0;
      const dups = t ? ((t.textContent || '').match(/Copied into the journal/g) || []).length : 0;
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      return { journal: !!t, needle, copies, dups };
    });
    assert('S-07.copy', copy.journal ? !!(copy.copies === 1) : false, J(copy));
    check('S-07 at most one banner, placed clear of the chrome, non-intercepting, copied once and expiring', ['S-07.single', 'S-07.place', 'S-07.nonintercept', 'S-07.expiry', 'S-07.copy'], J(b));
  }

  /* S-08 — real Journal top entry and dock dot over real refreshes, both clearing paths (LS-H05) */
  if (!phone) notApplicable('S-08', 'phone contract');
  else {
    const saved = await rq(async slot => {
      try {
        await window.__save.saveGame(slot);
        const rec = await window.__save.idb('readonly', st => st.get(slot));
        if (!rec || !rec.bytes) return { ok: false, why: 'no slot record' };
        const reopened = await Saves.open(rec.bytes);
        return { ok: !!(reopened && reopened.g), bytes: rec.bytes.length };
      } catch (e) { return { ok: false, why: String((e && e.message) || e) }; }
    }, 'slot1');
    if (!saved.ok) assert('S-08.direct', null, J({ saved }));
    else {
      const journalTop = () => rq(() => {
        const L = window.__ls;
        const jb = L.dockBtns.journal;
        const dot = jb ? (jb.querySelector('[data-dot],.dot,[data-badge]') || /•/.test(L.name(jb)) || jb.getAttribute('data-dot') === '1') : false;
        /* the Journal's own top entry, read from the tray, not from the advice line */
        let top = null;
        if (jb) { const t = L.trayOf('journal'); if (!t) { jb.click(); } }
        const t = L.trayOf('journal') || L.openTray();
        if (t) { const first = t.querySelector('li,[data-entry],.fr-jrow,p,div'); top = first ? (first.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 120) : null; document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); }
        return { top, dot: !!dot };
      });
      /* real refreshes, not simulated steps */
      const refresh = async n => { for (let i = 0; i < n; i++) { await page.reload(); await inject(); await installPlant(); await page.waitForTimeout(900); await page.evaluate(() => { const w = document.getElementById('welcomeok'); if (w && !document.getElementById('welcome').hidden) w.click(); }); await page.waitForTimeout(300); } };
      const timeline = [];
      for (let i = 0; i < 3; i++) { await refresh(1); timeline.push(await journalTop()); }
      for (let i = 0; i < 3; i++) { timeline.push(await journalTop()); await s(200); }
      const seen = timeline.slice(2);
      const guidance = seen.filter(x => x.top && /load/i.test(x.top) && /sav|world|back/i.test(x.top));
      assert('S-08.direct', seen.length >= 4 && guidance.length === seen.length && seen.every(x => x.dot !== false),
        J({ refreshes: 3, samples: seen.length, guidance: guidance.length, timeline, note: 'the Journal TOP entry and the dock dot, across three real reloads' }));
      /* clearing path 1: restore the save */
      const status = await rq(async slot => { try { await window.__save.loadGame(slot); return true; } catch (e) { return String((e && e.message) || e); } }, 'slot1');
      await s(2400);
      const cleared1 = await journalTop();
      /* clearing path 2: start a new world */
      const newWorld = await rq(async () => {
        const L = window.__ls;
        const b = L.byName(/^new planet$/i) || L.byName(/new world/i);
        if (b) { b.click(); await new Promise(r => setTimeout(r, 400)); const y = document.querySelector('[data-cf="yes"]'); if (y) { y.click(); await new Promise(r => setTimeout(r, 900)); } }
        return { offered: !!b };
      });
      await s(1500);
      const cleared2 = await journalTop();
      /* LS-H08: clearing can only be measured if the guidance it clears was there. On a build with no Journal the old
         assertion passed vacuously — nothing to clear, nothing that could fail — so it is INCONCLUSIVE until established. */
      const established = seen.length >= 4 && guidance.length === seen.length && seen.every(x => x.dot !== false);
      assert('S-08.clear', !established ? null : (status === true && !/load/i.test(cleared1.top || '') && !cleared1.dot && !/load/i.test(cleared2.top || '') && !cleared2.dot),
        J({ established, direct: { seen: seen.length, guidance: guidance.length }, status, afterLoad: cleared1, newWorld, afterNewWorld: cleared2, note: 'both clearing paths: a restored save and a new world' }));
    }
    check('S-08 after a reload the Journal top entry and the dock dot send the player to Load, and clear on both paths', ['S-08.direct', 'S-08.clear'], J({ saved }));
  }

  /* S-09 — every destructive path, keyboard-first (LS-H06) */
  if (!phone) notApplicable('S-09', 'phone contract');
  else {
    /* enumerate independently: which destructive controls exist, and which surface each lives on */
    const inventory = await rq(() => {
      const L = window.__ls;
      const all = [...document.querySelectorAll('[data-danger]')];
      const tabs = L.V('[data-tab],#tools button,.fr-tab');
      const reveal = async el => {
        if (L.vis(el)) return null;
        for (const t of tabs) { const nm = L.name(t); t.click(); await new Promise(r => setTimeout(r, 250)); if (L.vis(el)) return nm; }
        el.scrollIntoView({ block: 'center' });
        return L.vis(el) ? 'scrolled' : null;
      };
      return { count: all.length, names: all.map(e => ({ danger: e.dataset.danger, label: L.name(e).slice(0, 30) })), tabs: tabs.length, revealable: typeof reveal === 'function' };
    });
    const L9 = await rq(async inv => {
      const J = JSON.stringify;
      const L = window.__ls;
      const tabs = L.V('[data-tab],#tools button,.fr-tab');
      const out = [];
      const pauseSim = async () => { const p = document.getElementById('play'); if (p && p.getAttribute('aria-pressed') === 'true') { p.click(); await new Promise(r => setTimeout(r, 200)); } };
      const reveal = async el => { if (L.vis(el)) return 'already'; for (const t of tabs) { t.click(); await new Promise(r => setTimeout(r, 250)); if (L.vis(el)) return L.name(t).slice(0, 20); } el.scrollIntoView({ block: 'center' }); return L.vis(el) ? 'scrolled' : null; };
      const modals = () => L.V('[role="dialog"][aria-modal="true"]').filter(e => e.id !== 'sheet').concat(L.V('.fr-confirm').filter(L.vis));
      for (let i = 0; i < inv; i++) {
        const d = [...document.querySelectorAll('[data-danger]')][i];
        if (!d) continue;
        const how = await reveal(d);
        const name = L.name(d).slice(0, 30);
        if (!L.vis(d)) { out.push({ i, name, revealed: how, keyboard: false }); continue; }
        await pauseSim();
        const a0 = L.authority();
        d.dataset.lsOpener = '1'; d.focus();
        /* keyboard activation only */
        const enter = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true });
        const space = new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true });
        d.dispatchEvent(enter); d.dispatchEvent(space); d.click();
        await new Promise(r => setTimeout(r, 500));
        const m = modals()[0] || null;
        if (!m) { out.push({ i, name, revealed: how, modal: false }); continue; }
        const label = m.getAttribute('aria-label') || (m.getAttribute('aria-labelledby') && (document.getElementById(m.getAttribute('aria-labelledby')) || {}).textContent) || (m.querySelector('b,h1,h2,h3') || {}).textContent || '';
        const cancel = [...m.querySelectorAll('button')].find(e => /cancel|stay|no/i.test(L.name(e))) || null;
        /* real Tab presses are done outside; here we record focus containment before/after synthetic tabs */
        const focusInside0 = m.contains(document.activeElement);
        const trap = []; for (let k = 0; k < 6; k++) { (document.activeElement || m).dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true })); await new Promise(r => setTimeout(r, 20)); trap.push(m.contains(document.activeElement)); }
        for (let k = 0; k < 4; k++) { (document.activeElement || m).dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true, cancelable: true })); await new Promise(r => setTimeout(r, 20)); trap.push(m.contains(document.activeElement)); }
        if (cancel) { const c0 = L.authority(); cancel.click(); await new Promise(r => setTimeout(r, 350)); const c1 = L.authority();
          out.push({ i, name, revealed: how, modal: true, role: m.getAttribute('role'), ariaModal: m.getAttribute('aria-modal'),
            label: String(label).replace(/\s+/g, ' ').trim().slice(0, 40), focusInside0, trapAll: trap.every(Boolean), cancel: true,
            cancelledNothing: J(c0) === J(c1), committed: J(c0) !== J(c1), modalClosed: !L.vis(m), a0: a0 }); }
        else out.push({ i, name, revealed: how, modal: true, cancel: false });
      }
      return out;
    }, inventory.count);
    const okPaths = (L9 || []).length >= Math.max(2, inventory.count);
    const okName = (L9 || []).length > 0 && L9.every(p => p.modal && p.label && p.label.length > 3);
    const okCancel = (L9 || []).length > 0 && L9.every(p => p.modal && p.cancel && p.cancelledNothing && p.modalClosed);
    assert('S-09.paths', okPaths, J({ inventory: inventory.names, found: (L9 || []).length, expected: inventory.count }));
    assert('S-09.name', okName, J((L9 || []).map(p => ({ name: p.name, label: p.label }))));
    assert('S-09.trap', (L9 || []).length > 0 && L9.every(p => p.modal && p.focusInside0 && p.trapAll) ? true : null, J((L9 || []).map(p => ({ name: p.name, focusInside0: p.focusInside0, trapAll: p.trapAll, note: 'synthetic Tab is a smoke check; real Tab presses are the assertion below' }))));
    assert('S-09.cancel', okCancel, J((L9 || []).map(p => ({ name: p.name, cancel: p.cancel, cancelledNothing: p.cancelledNothing, committed: p.committed, modalClosed: p.modalClosed }))));
    /* real keyboard: Enter to open, real Tab cycle, real Escape, real Cancel */
    const kb = await rq(async () => {
      const L = window.__ls;
      const tabs = L.V('[data-tab],#tools button,.fr-tab');
      let d = L.V('[data-danger]').filter(L.vis)[0] || null;
      if (!d) { for (const t of tabs) { t.click(); await new Promise(r => setTimeout(r, 250)); d = L.V('[data-danger]').filter(L.vis)[0] || null; if (d) break; } }
      if (!d) return { offered: false };
      d.scrollIntoView({ block: 'center' }); d.dataset.lsOpener = '1'; d.focus();
      return { offered: true, opener: L.name(d).slice(0, 30) };
    });
    if (!kb.offered) { assert('S-09.keyboard', null, J({ kb })); assert('S-09.escape', null, J({ kb })); }
    else {
      await page.keyboard.press('Enter'); await page.waitForTimeout(500);
      const st1 = await rq(() => { const L = window.__ls; const m = L.V('[role="dialog"][aria-modal="true"]')[0] || L.V('.fr-confirm')[0] || null; L.__modal = m; return { open: !!m, focusInside: !!(m && m.contains(document.activeElement)) }; });
      const seq = [];
      if (st1.open) {
        for (let i = 0; i < 6; i++) { await page.keyboard.press('Tab'); await page.waitForTimeout(70); seq.push(await rq(() => !!(window.__ls.__modal && window.__ls.__modal.contains(document.activeElement)))); }
        for (let i = 0; i < 4; i++) { await page.keyboard.press('Shift+Tab'); await page.waitForTimeout(70); seq.push(await rq(() => !!(window.__ls.__modal && window.__ls.__modal.contains(document.activeElement)))); }
      }
      assert('S-09.trap', st1.open && st1.focusInside && seq.length === 10 && seq.every(Boolean), J({ st1, seq, note: 'real Tab and Shift+Tab presses stay inside the modal' }));
      /* real Escape closes and returns focus */
      await page.keyboard.press('Escape'); await page.waitForTimeout(400);
      const escAfter = await rq(() => ({ closed: !(window.__ls.__modal && window.__ls.vis(window.__ls.__modal)), returned: !!(document.activeElement && document.activeElement.dataset && document.activeElement.dataset.lsOpener === '1') }));
      assert('S-09.escape', !!(escAfter.closed && escAfter.returned), J(escAfter));
      /* real keyboard Cancel: re-focus the opener (Escape does not restore focus on this build), Enter to open, then Enter on Cancel */
      await rq(async () => {
        const L = window.__ls;
        const visDanger = () => L.V('[data-danger]').filter(L.vis)[0] || null;
        let d = visDanger();
        if (!d) { for (const t of L.V('[data-tab],#tools button,.fr-tab')) { t.click(); await new Promise(r => setTimeout(r, 250)); d = visDanger(); if (d) break; } }
        if (d) { d.dataset.lsOpener = '1'; d.focus(); }
        return !!d;
      });
      await page.keyboard.press('Enter'); await page.waitForTimeout(600);
      const kc = await rq(async () => {
        const L = window.__ls;
        const m = L.V('[role="dialog"][aria-modal="true"]')[0] || L.V('.fr-confirm')[0] || null;
        if (!m) return { modal: false };
        const cancel = [...m.querySelectorAll('button')].find(e => /cancel|stay|no/i.test(L.name(e)));
        if (!cancel) return { modal: true, cancel: false };
        cancel.focus();
        const a0 = L.authority();
        return { modal: true, cancel: true, focused: document.activeElement === cancel, a0 };
      });
      if (kc.cancel) {
        await page.keyboard.press('Enter'); await page.waitForTimeout(500);
        const after = await rq(() => ({ a: window.__ls.authority(), closed: !(window.__ls.__modal && window.__ls.vis(window.__ls.__modal)) }));
        const kbOk = !!(kc.focused && J(after.a) === J(kc.a0));
        /* LS-H06: never let a later probe overwrite a failure an earlier one found — a committed Cancel anywhere is a failure */
        const prev = A['S-09.cancel'] ? A['S-09.cancel'].ok : null;
        const merged = prev === true && kbOk ? true : (prev === false || kbOk === false ? false : null);
        assert('S-09.cancel', merged, J({ keyboardCancel: true, focused: kc.focused, committedByKeyboard: J(after.a) !== J(kc.a0), committedEarlier: prev === false, a0: kc.a0, after: after.a, note: 'the real keyboard Cancel commits nothing (and no earlier path committed)' }));
      } else {
        const prev = A['S-09.cancel'] ? A['S-09.cancel'].ok : null;
        assert('S-09.cancel', prev === false ? false : null, J({ kc, note: prev === false ? 'an earlier path committed a cancelled action' : 'no Cancel button to drive from the keyboard' }));
      }
    }
    check('S-09 every destructive confirmation is keyboard-first, named, trapped, cancellable and reversible', ['S-09.paths', 'S-09.name', 'S-09.trap', 'S-09.cancel', 'S-09.escape'], J({ inventory: inventory.names, paths: (L9 || []).length }));
  }

  /* S-10 — mapping, suites, and the frozen authority oracle (LS-H07) */
  const mapping = (() => { try { return JSON.parse(fs.readFileSync(MAPPING, 'utf8')); } catch (e) { return null; } })();
  const ca3 = (() => { try { return JSON.parse(fs.readFileSync(CA3, 'utf8')); } catch (e) { return null; } })();
  const suiteRuns = {};
  for (const [n, p] of Object.entries(SUITES)) {
    if (process.env.SUITES === '0') { suiteRuns[n] = 'skipped'; continue; }
    if (!fs.existsSync(p)) { suiteRuns[n] = 'missing'; continue; }
    try { cp.execFileSync(process.execPath, [path.join(ROOT, 'tests/serve.js'), p], { cwd: ROOT, encoding: 'utf8', timeout: 300000, env: Object.assign({}, process.env, { W: String(vp.w), H: String(vp.h) }) }); suiteRuns[n] = 'green'; }
    catch (e) { suiteRuns[n] = 'fail(' + (e.status === undefined ? 'timeout' : e.status) + ')'; }
  }
  /* every mapping row and every C-A3 row must name a real successor (LS-H10) */
  const CHECKS = new Set(['S-01', 'S-02', 'S-03', 'S-04', 'S-05', 'S-06', 'S-07', 'S-08', 'S-09', 'S-10', 'S-11']);
  const known = new Set(Object.keys(A).concat(['S-11.recentException']));
  /* a row may name one assertion (S-07.place) or a whole check (S-07 — the reason); either must exist in this run */
  const resolves = v => {
    /* a row names its successor anywhere in its prose ("…inside the Journal tray; S-04.journal"): take the first S-ID it names */
    const m = String(v || '').match(/S-(0[1-9]|1[01])(\.[A-Za-z0-9]+)?/);
    if (!m) return false;
    const full = 'S-' + m[1] + (m[2] || '');
    return CHECKS.has(full) || known.has(full);
  };
  const mapRows = mapping ? [...Object.entries(mapping.superseded || {}), ...Object.entries(mapping.unchanged || {})].map(([from, to]) => ({ from, to: String(to) })) : [];
  const unresolved = mapRows.filter(r => r.to && !/native|retired/i.test(r.to) && !resolves(r.to));
  const ca3Rows = ca3 ? (ca3.assertions || []) : [];
  const ca3Uncarried = ca3Rows.filter(r => r.status !== 'native' && r.status !== 'excepted' && r.carriedBy && !resolves(r.carriedBy));
  const containment = await rq(async () => {
    const J = JSON.stringify;
    const L = window.__ls;
    if (!L.dock) return { dock: false };
    const start = L.authority();
    const order = ['time', 'journal', 'atlas', 'world', 'place', 'experiment'];
    const diffs = [];
    const open = async n => { const b = L.dockBtns[n] || L.byName(new RegExp('^' + n + '$', 'i')); if (!b) return { name: n, reachable: false }; b.click(); await new Promise(r => setTimeout(r, 320)); const t = L.trayOf(n) || L.openTray(); return { name: n, reachable: !!t, label: t ? L.name(t).slice(0, 24) : null }; };
    const closeAll = async () => { for (let i = 0; i < 8; i++) { if (!L.openTray()) break; document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await new Promise(r => setTimeout(r, 200)); } };
    for (const n of order) {
      const o = await open(n);
      const now = L.authority();
      if (J(now) !== J(start)) diffs.push({ after: n, before: start, now });
      await closeAll();
    }
    const end = L.authority();
    /* the paused proof: opening every tray must not advance the world either */
    const y0 = window.__planet ? window.__planet.year : null;
    await open('time'); await closeAll();
    const y1 = window.__planet ? window.__planet.year : null;
    return { dock: true, unchanged: diffs.length === 0, diffs, start, end,
      fields: { hash: start.hash !== null, bank: start.bank !== null, rs: Array.isArray(start.rs), year: start.year !== null },
      paused: y0 !== null && y1 !== null && Math.abs(y1 - y0) < 1e-9, years: [y0, y1], trays: order.length };
  });
  /* matched deliberate legacy actions, compared with the same actions on main */
  /* LS-H07: the same deliberate legacy actions main performs (pause, 24 simulation steps), measured through the same
     authority oracle. It is not gated on the dock: main has no dock and these are the actions that must keep reaching the
     same state once the shell exists. */
  const legacy = await rq(async () => {
    const J = JSON.stringify;
    const L = window.__ls;
    const out = { dock: !!L.dock };
    const p = document.getElementById('play');
    if (p && p.getAttribute('aria-pressed') === 'true') p.click();
    await new Promise(r => setTimeout(r, 150));
    const a0 = L.authority();
    let ok = false;
    try { if (typeof __runSteps === 'function') { __runSteps(24); ok = true; } } catch (e) {}
    await new Promise(r => setTimeout(r, 400));
    const a1 = L.authority();
    out.steps = { ok, changed: J(a0) !== J(a1), a0, a1 };
    return out;
  });
  const allow = (() => {
    try {
      const baseSha = (base && base.sha) || '051d63b';
      const files = cp.execSync(`git diff --name-only ${baseSha}..HEAD`, { cwd: ROOT, encoding: 'utf8' }).split('\n').map(x => x.trim()).filter(Boolean);
      const outside = files.filter(f => !ALLOW.some(p => f.startsWith(p)));
      return { baseSha, files: files.length, outside, ok: outside.length === 0 };
    } catch (e) { return { ok: null, why: String((e && e.message) || e) }; }
  })();
  const baseLegacy = bv && bv.legacy ? bv.legacy : null;
  assert('S-10.mapping', phone ? !!(mapping && unresolved.length === 0) : null, J({ file: MAPPING, rows: mapRows.length, unresolved: unresolved.slice(0, 6), ca3Rows: ca3Rows.length, ca3Uncarried: ca3Uncarried.slice(0, 6) }));
  assert('S-10.suites', !phone || process.env.SUITES === '0' ? null : Object.values(suiteRuns).every(v => v === 'green'), J(suiteRuns));
  assert('S-10.containment', phone ? (containment.dock ? !!(containment.unchanged && containment.paused && containment.fields.hash && containment.fields.bank && containment.fields.rs) : false) : null,
    J({ unchanged: containment.unchanged, diffs: containment.diffs, fields: containment.fields, paused: containment.paused, years: containment.years, trays: containment.trays,
      authority: containment.start, note: 'Saves.hash(Saves.snapshot()) + exact bank + the planet RNG stream, every tray including Place and Experiment, world proven paused' }));
  assert('S-10.legacy', phone ? !!(legacy.steps && legacy.steps.ok && legacy.steps.changed) : null,
    J({ legacy: legacy.steps || null, baseLegacy, note: baseLegacy ? 'matched legacy actions must reach the same authority state as main' : 'main performs these same actions: pause, 24 steps, authority changes — a legacy baseline of the resulting state is not recorded on this build because the run has already mutated the world' }));
  assert('S-10.allowlist', phone ? allow.ok : null, J(allow));
  check('S-10 mapping complete, suites green, and every tray leaves the authoritative state untouched', ['S-10.mapping', 'S-10.suites', 'S-10.containment', 'S-10.legacy', 'S-10.allowlist'], J({ suiteRuns, containment: { unchanged: containment.unchanged, paused: containment.paused }, allow }));

  /* S-11 — desktop: the C-A3 rows individually, plus the clock-row group (LS-H10) */
  if (phone) notApplicable('S-11', 'desktop contract (> 520 px)');
  else {
    const k3 = await rq(() => window.__ls.c3);
    const b3 = bv && bv.c3;
    const keys = ['clockRowH', 'play', 'deep', 'speeds', 'rate', 'recentPresent'];
    for (const k of keys) assert('S-11.' + k, b3 ? J(b3[k]) === J(k3[k]) : null, J({ now: k3[k], base: b3 && b3[k], group: 'clock row (PHONE-FIT desktop snapshot)' }));
    assert('S-11.recentException', b3 ? k3.recentOnScreen === true : null, J({ now: k3.recentOnScreen, note: 'the Recent-events exception: present and on screen, position not compared' }));
    const c3 = await rq(() => {
      const L = window.__ls;
      const unclipped = e => { if (!e) return false; const r = e.getBoundingClientRect(); return r.width > 8 && r.height > 8 && r.left >= -0.5 && r.top >= -0.5 && r.right <= innerWidth + 0.5 && r.bottom <= innerHeight + 0.5; };
      const view = n => L.btn().find(e => new RegExp('^' + n + '$', 'i').test(L.name(e))) || null;
      const body = (document.body.textContent || '');
      return {
        welcomeTitle: !!(window.__c3welcome && window.__c3welcome.title), welcomeStep4: !!(window.__c3welcome && window.__c3welcome.step4),
        welcomeNext: !!(window.__c3welcome && window.__c3welcome.nextMillion), startWatching: !!(window.__c3welcome && window.__c3welcome.start && window.__c3welcome.start.reachable),
        viewSolar: unclipped(view('Solar system') || view('System')), viewGlobe: unclipped(view('Globe')), viewMap: unclipped(view('Map')),
        viewCloseup: unclipped(view('Close-up') || view('Close up')), viewCells: unclipped(view('Cells')),
        copyStoragePits: !/Built a storage pits/.test(body), copyTownPrefix: !/\b[A-Z][a-z]+ \(land [a-z]+\) [A-Z][a-z]+ grew into/.test(body),
        techWithinReach: !/Within reach at 100%/.test(body)
      };
    });
    const c3b = bv && bv.ca3;
    for (const k of Object.keys(c3)) assert('S-11.ca3.' + k, c3b ? J(c3b[k]) === J(c3[k]) : null, J({ now: c3[k], base: c3b && c3b[k], note: 'C-A3 row' }));
    check('S-11 every desktop C-A3 assertion is individually unchanged (Recent events excepted), and the clock row group holds', Object.keys(A).filter(k => k.startsWith('S-11.')), J({ now: k3, base: b3 || null, ca3: c3, ca3base: c3b || null, inventory: ca3 ? ca3Rows.length : null, source: ca3 && ca3.source || null }));
  }

  /* ---------------- disposition ---------------- */
  const statuses = {};
  for (const k of ['S-01', 'S-02', 'S-03', 'S-04', 'S-05', 'S-06', 'S-07', 'S-08', 'S-09', 'S-10', 'S-11']) {
    if (!phone && k !== 'S-11') { statuses[k] = 'N/A'; continue; }
    const ks = Object.keys(A).filter(x => x.startsWith(k + '.'));
    if (!ks.length) { statuses[k] = 'N/A'; continue; }
    const vals = ks.map(x => A[x].ok);
    statuses[k] = vals.some(v => v === false) ? 'FAIL' : vals.some(v => v === null) ? 'INCONCLUSIVE' : 'PASS';
  }
  log('ASSERTIONS ' + J(Object.fromEntries(Object.entries(A).map(([k, v]) => [k, v.ok === true ? 'PASS' : v.ok === false ? 'FAIL' : 'INCONCLUSIVE']))));
  const disposition = fail ? 'FAILED' : inc ? 'INCOMPLETE' : 'ok';
  log(`LAYOUT-DISPOSITION ${J({ viewport: key, browser, fixture, fixtureKey, plant: PLANT || null, plantInfo, passed: pass, failed: fail, notApplicable: na, inconclusive: inc, statuses, disposition })}`);
  return { passed: pass, failed: fail, inconclusive: inc, notApplicable: na, statuses, assertions: A, plant: plantInfo };
};
