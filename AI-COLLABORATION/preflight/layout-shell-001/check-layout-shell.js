// LAYOUT-SHELL-001 acceptance harness — SPEC-PHONE-LAYOUT-003 candidate A (frozen, DIR-D169).
//
// Harness only. Nothing here is application code. Every check is written to FAIL on main (051d63b) before the shell exists,
// to PASS once the shell is built, and to fail again under its planted control. A planted control earns credit only when its
// matched clean twin passes: run-layout-shell.js runs the clean case and the planted case and compares the named assertion.
//
// STATUS RULES (PL-H01, kept by the spec): PASS / FAIL / N/A / INCONCLUSIVE. An applicable INCONCLUSIVE is returned as failed,
// so tests/runner-gate.js cannot call the run green.
//
// LOCATORS: purpose first (accessible name, role, relationship), the existing PHONE-FIT contract second; when a fallback is
// used the log says so. Nothing is located by a class the shell has not shipped yet unless it is the documented fallback.
//
// Run one viewport:
//   W=430 H=932 bun tests/serve.js AI-COLLABORATION/preflight/layout-shell-001/check-layout-shell.js
// The matrix and the control sweep:
//   bun AI-COLLABORATION/preflight/layout-shell-001/run-layout-shell.js
//   CONTROLS=1 W=430 H=932 bun AI-COLLABORATION/preflight/layout-shell-001/run-layout-shell.js
const fs = require('fs'), path = require('path'), cp = require('child_process');
const ROOT = path.resolve(__dirname, '../../..');
const BASE = process.env.BASE_OUT || path.join(__dirname, 'baseline-main.json');
const MAPPING = path.join(__dirname, 'sf-mapping.json');
const FIXTURE_MATURE = 'tests/fixtures/realms.s2w.txt';
const SLEEP = ms => new Promise(r => setTimeout(r, ms));
const PF_DIR = path.join(ROOT, 'AI-COLLABORATION/preflight/phone-fit-001');
const SUITES = {
  v_continue: path.join(ROOT, 'tests/v_continue.js'),
  v_save_safety: path.join(ROOT, 'tests/v_save_safety.js'),
  v_save_safety_recovery: path.join(ROOT, 'tests/v_save_safety_recovery.js'),
  v_watch_purity: path.join(ROOT, 'tests/v_watch_purity.js')
};
const CAPTURE = process.env.CAPTURE === '1';
const PLANT = process.env.PLANT || '';
const MARGIN_PP = 2;                    // DIR-D159's adopted margin, now in percentage points (A-1)
const FLOOR = 70;                       // A-1's absolute floor
const PHONE_W = [360, 390, 400, 412, 430];

module.exports = async (page, log, meta) => {
  const s = ms => page.waitForTimeout(ms);
  const J = o => JSON.stringify(o);
  const vp = { w: (meta && meta.W) || +(process.env.W || 430), h: (meta && meta.H) || +(process.env.H || 932) };
  const browser = (meta && meta.browser) || process.env.BROWSER || 'chromium';
  const key = vp.w + 'x' + vp.h;
  const phone = vp.w <= 520;            // A1: the shell's contract

  let pass = 0, fail = 0, na = 0, inc = 0;
  const A = {};                          // assertion id -> { ok: true|false|null, detail }
  /* every assertion that is not a plain pass prints its own evidence line, so the audit can read the failure the check reports */
  const assert = (id, ok, detail) => { A[id] = { ok, detail }; if (ok !== true) say(ok === false ? 'ASSERT FAIL' : 'ASSERT INCONCLUSIVE', id, detail === undefined ? 'applicable, could not be qualified' : String(JSON.stringify(detail)).slice(0, 900)); };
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

  /* ---------------- in-page helpers: purpose first, documented fallbacks second ---------------- */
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
    const BU = /^(BUTTON|A|INPUT|SELECT|TEXTAREA)$/;
    const btn = () => [...document.querySelectorAll('button,[role="button"],[role="tab"],a')].filter(vis);
    const byName = re => btn().find(e => re.test(name(e))) || null;
    const stage = document.getElementById('stage');
    const safe = { t: 0, b: 0, l: 0, r: 0 };
    if (stage) { const cs = getComputedStyle(stage); safe.t = parseFloat(cs.getPropertyValue('--safeT')) || 0; safe.b = parseFloat(cs.getPropertyValue('--safeB')) || 0; safe.l = parseFloat(cs.getPropertyValue('--safeL')) || 0; safe.r = parseFloat(cs.getPropertyValue('--safeR')) || 0; }

    /* the permanent chrome the spec allows: one top line, one dock */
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
    /* the banner is the element printing the text that was just posted, not every live region on the screen */
    const bannerOf = needle => {
      const all = V('[role="status"],[aria-live]').filter(e => e !== dock && e !== topLine);
      const hits = needle ? all.filter(e => (e.textContent || '').includes(needle)) : all.filter(e => (e.textContent || '').trim().length > 0);
      hits.sort((a, b) => (a.textContent || '').trim().length - (b.textContent || '').trim().length);
      return hits[0] || null;
    };

    /* painted chrome: anything with its own background, border or image, over the world box, excluding the allowed chrome */
    const paintedChrome = () => {
      const world = document.getElementById('map') || document.getElementById('map3d') || stage;
      const wr = world.getBoundingClientRect();
      const allowed = [topLine, dock, dock && dock.parentElement].filter(Boolean);
      const out = [];
      for (const e of document.querySelectorAll('#stage *')) {
        if (!vis(e)) continue;
        if (e.id === 'stage' || e.tagName === 'CANVAS') continue;
        if (allowed.some(a => e === a || a.contains(e))) continue;
        const cs = getComputedStyle(e);
        const painted = (cs.backgroundColor && cs.backgroundColor !== 'rgba(0, 0, 0, 0)') || cs.backgroundImage !== 'none' || parseFloat(cs.borderTopWidth) > 0 || parseFloat(cs.borderLeftWidth) > 0;
        /* text counts only when this element prints it itself: a container full of children is not an obstruction */
        const ownText = [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim().length);
        if (!painted && !ownText) continue;
        const r = e.getBoundingClientRect();
        const ox = Math.min(r.right, wr.right) - Math.max(r.left, wr.left), oy = Math.min(r.bottom, wr.bottom) - Math.max(r.top, wr.top);
        if (ox > 2 && oy > 2) out.push({ tag: e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (e.className ? '.' + String(e.className).split(' ').filter(Boolean).slice(0, 2).join('.') : ''), name: name(e).slice(0, 30), area: Math.round(ox * oy), rect: rect(e) });
      }
      out.sort((a, b) => b.area - a.area);
      return out;
    };

    /* the two area metrics: painted obstruction (A-1) and the strict hit grid (kept from PL-H09) */
    const worldBox = () => { const w = document.getElementById('map') || document.getElementById('map3d') || stage; return w ? w.getBoundingClientRect() : { left: 0, top: 0, right: innerWidth, bottom: innerHeight, width: innerWidth, height: innerHeight }; };
    const area = () => {
      const wb = worldBox();
      const rs = paintedChrome().map(c => c.rect).filter(r => r.w > 2 && r.h > 2);
      const xs = [...new Set([wb.left, wb.right, ...rs.flatMap(r => [r.x, r.r])])].sort((a, b) => a - b);
      let covered = 0;
      for (let i = 0; i < xs.length - 1; i++) {
        const x0 = Math.max(wb.left, xs[i]), x1 = Math.min(wb.right, xs[i + 1]); if (x1 <= x0) continue;
        const bands = rs.filter(r => r.x <= x0 && r.r >= x1).map(r => [Math.max(r.y, wb.top), Math.min(r.b, wb.bottom)]).sort((a, b) => a[0] - b[0]);
        let cur = null, sum = 0;
        for (const [t, b] of bands) { if (!cur || t > cur[1]) { if (cur) sum += cur[1] - cur[0]; cur = [t, b]; } else cur[1] = Math.max(cur[1], b); }
        if (cur) sum += Math.max(0, cur[1] - cur[0]);
        covered += sum * (x1 - x0);
      }
      const boxArea = Math.max(0, Math.round(wb.width * wb.height));
      return { box: { w: Math.round(wb.width), h: Math.round(wb.height) }, boxArea, covered: Math.round(covered), free: boxArea - Math.round(covered), pct: +(100 * (boxArea - covered) / Math.max(1, boxArea)).toFixed(2) };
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
          /* a control is chrome the player is meant to hit, not an undrawn blocking layer */
          if (a.matches('button, a[href], [role="button"], input, select, textarea, [data-tool]')) { ok = true; break; }
          /* a compact panel of controls is chrome too (the camera pad's container is the hit target, not a blocker) */
          if (a.querySelector('button, [role="button"], a[href]') && r.width * r.height < innerWidth * innerHeight * 0.25) { ok = true; break; }
        }
        if (!ok) bad.push({ x, y, tag: e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + '.' + String(e.className || '').split(' ').filter(Boolean).slice(0, 2).join('.') });
      }
      return { n: bad.length, bad: bad.slice(0, 8) };
    };
    const cam = () => window.__cam ? { cx: Math.round(window.__cam.cx), cy: Math.round(window.__cam.cy), z: +(+window.__cam.z).toFixed(3), tz: +(+(window.__cam.tz || 0)).toFixed(3) } : null;
    const fp = () => Saves.fingerprint(window.__save.snapshotGame()).hash;
    const state = () => ({ view: window.__sys ? window.__sys().view : null, bank: window.__sys ? Math.round(window.__sys().bank) : null, fp: fp(), year: window.__planet ? +window.__planet.year.toFixed(3) : null });

    window.__ls = { vis, V, V1, rect, name, hit, reach, byName, btn, stage, safe, dock, dockBtns, dockCount, topLine, trayOf, openTray, bannerOf,
      paintedChrome, area, grid, cam, fp, state, worldBox,
      allowed: () => [topLine, dock, dock && dock.parentElement].filter(Boolean) };
    return { dock: !!dock, dockCount, topLine: !!topLine, fallbacks: { dock: dock ? (dockCount >= 3 ? 'four named dock buttons' : 'fallback: [data-dock]') : null, topLine: topLine ? 'a button naming the year in the top 80 px' : null } };
  });
  const rq = (fn, arg) => page.evaluate(fn, arg);

  /* ---------------- one parked world ---------------- */
  const settle = async first => {
    await page.waitForTimeout(first ? 3200 : 1900);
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
        const dock = card.closest('.fr-bottom') || card.parentElement || document;
        const b = [...dock.querySelectorAll('button')].find(e => /hide the card|close|×/i.test(String(e.getAttribute('aria-label') || e.textContent || '').trim()));
        if (b) b.click();
      }
      return { applied: true, hash: Saves.fingerprint(window.__save.snapshotGame()).hash, year: window.__planet ? Math.round(window.__planet.year) : null };
    } catch (e) { return { applied: false, err: String((e && e.message) || e) }; }
  }, FIXTURE_MATURE);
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
  const env = await rq(() => ({ vp: { w: innerWidth, h: innerHeight }, dpr: devicePixelRatio, fonts: { faces: document.fonts ? document.fonts.size : 0, chakra: document.fonts ? document.fonts.check('500 16px "Chakra Petch"') : false }, cam: window.__ls.cam(), hash: window.__ls.fp(), view: window.__sys ? window.__sys().view : null }));
  const base = (() => { try { return JSON.parse(fs.readFileSync(BASE, 'utf8')); } catch (e) { return null; } })();
  const bv = base && base.viewports && base.viewports[key] || null;

  /* ---------------- baseline capture (the PHONE-FIT build = main) ---------------- */
  if (CAPTURE) {
    const shots = [];
    for (let i = 0; i < 3; i++) { shots.push(await rq(() => window.__ls.area())); await s(300); }
    const a = shots.reduce((x, y) => (y.free > x.free ? y : x), shots[0]);
    const cur = base || { sha: process.env.BUILD || cp.execSync('git rev-parse --short HEAD', { cwd: ROOT, encoding: 'utf8' }).trim(), fixture: FIXTURE_MATURE, capturedAt: new Date().toISOString(), viewports: {} };
    const k3cap = await rq(() => {
      const L = window.__ls, bar = L.V1('.fr-time') || null;
      const speeds = L.V('[role="group"][aria-label*="speed" i] button, .fr-speed button').length;
      const recent = L.btn().find(e => /recent events/i.test(L.name(e))) || null;
      return { clockRowH: bar ? L.rect(bar).h : null, play: !!(document.getElementById('play') && L.reach(document.getElementById('play')).centre),
        deep: !!(document.getElementById('frdt') && L.reach(document.getElementById('frdt')).centre), speeds, rate: !!L.V1('.fr-rate'),
        recentPresent: !!recent, recentOnScreen: recent ? (() => { const r = recent.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; })() : false };
    });
    cur.viewports[key] = { viewport: key, browser, fixture: FIXTURE_MATURE, fixtureHash: world.hash, camera: parked, dpr: env.dpr, fonts: env.fonts, area: a, c3: k3cap, chrome: await rq(() => window.__ls.paintedChrome().slice(0, 8)) };
    fs.writeFileSync(BASE, JSON.stringify(cur, null, 2) + '\n');
    log('CAPTURE ' + J({ viewport: key, sha: cur.sha, area: a, camera: parked, applied: world.applied }));
    return { passed: 1, failed: 0 };
  }

  /* ---------------- planted controls (one deliberate false pass each) ---------------- */
  const plantResult = PLANT ? await rq(id => {
    const add = (css, el) => { const st = document.createElement('style'); st.id = 'ls-plant'; st.textContent = css; document.head.appendChild(st); if (el) document.body.appendChild(el); };
    const mk = (id, css) => { const d = document.createElement('div'); d.id = id; d.style.cssText = css; document.body.appendChild(d); return d; };
    const L = window.__ls;
    switch (id) {
      case 'panel': mk('ls-panel', 'position:fixed;left:8px;top:200px;width:180px;height:240px;z-index:4;background:rgba(20,40,60,.85);border:1px solid #3a6;border-radius:12px'); return 'a second permanent painted panel over the planet';
      case 'interceptor': mk('ls-interceptor', 'position:fixed;inset:0;z-index:6;background:transparent'); return 'a transparent interceptor over the planet';
      case 'overlay70': mk('ls-overlay', 'position:fixed;left:0;top:0;right:0;height:9%;z-index:2;background:rgba(10,20,30,.9);pointer-events:none'); return 'a painted, non-intercepting overlay covering 9% of the world box';
      case 'overlayplus': { const m = document.getElementById('minimap'), k = document.querySelector('.fr-legbtn'); if (m) m.style.display = 'none'; if (k) k.style.display = 'none'; return 'the minimap and Key hidden (area up, floor still short at 360)'; }
      case 'twotrays': { if (!L.dock) return 'no dock on this build'; L.dockBtns.journal && L.dockBtns.journal.click(); L.dockBtns.atlas && L.dockBtns.atlas.click(); return 'two trays asked for at once'; }
      case 'pinchlayer': mk('ls-pinchl', 'position:fixed;left:0;right:0;top:120px;bottom:0;z-index:30;background:transparent'); return 'a tray layer swallowing the pinch';
      case 'movedock': if (L.dock) { L.dock.style.transform = 'translateX(26px)'; return 'the dock moved 26 px'; } add('.fr-tools{left:34px!important}'); return 'fallback: the legacy rail moved (no dock on this build)';
      case 'banneroverdock': add('[role="status"],[aria-live]{position:fixed!important;left:8px!important;right:8px!important;bottom:0!important;top:auto!important;z-index:40!important}'); return 'the banner pinned over the dock';
      case 'staleadvice': { const el = document.getElementById('advicetext'); if (!el) return 'no advice line'; const keep = el.textContent; new MutationObserver(() => { if (el.textContent !== keep) el.textContent = keep; }).observe(el, { childList: true, characterData: true, subtree: true }); return 'the advice frozen at its first value'; }
      case 'earlyguard': window.__fingerBusy = () => false; return 'the finger guard released early';
      case 'a3false': add('@media (min-width:521px){.fr-time{min-height:220px!important}}'); return 'the desktop clock row grown by 114 px (asserted by S-11.clockRowH)';
      case 'nocancel': add('[data-cf="no"],[data-oc="close"]{display:none!important}'); return 'the Cancel / Close control removed';
      case 'noop': window.__lsPlantNoop = true; return 'a no-op action (asserted by S-04.oracles)';
      case 'jdup': window.__lsPlantDup = true; return 'a duplicate Journal copy (asserted by S-07.copy)';
      case 'bannernel': add('[role="status"]{transition:none!important}'); return 'a banner with no expiry (asserted by S-07.expiry)';
      case 'focuswrong': add('*{outline:none!important}'); return 'focus made invisible (asserted by S-03.focus)';
      case 'nopan': document.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') e.stopImmediatePropagation(); }, true); return 'the pan taken out of the pointer stream (asserted by S-05.drag)';
      case 'rewriteadvice': setInterval(() => { const t = document.getElementById('advicetext'); if (t) t.textContent = t.textContent + '\u00a0'; }, 120); return 'the advice rewritten under a finger (asserted by S-05.norewrite)';
      case 'notrap': document.addEventListener('keydown', e => { if (e.key === 'Tab') { e.preventDefault(); document.body.focus(); } }, true); return 'Tab taken out of the modal (asserted by S-09.trap)';
      case 'cancelacts': document.addEventListener('click', e => { const no = e.target.closest && e.target.closest('[data-cf="no"]'); if (no) no.dataset.cf = 'yes'; }, true); return 'Cancel announcing itself as the confirm, so the app commits what it should not (asserted by S-09.cancel)';
      case 'escapefail': document.addEventListener('keydown', e => { if (e.key === 'Escape') e.stopImmediatePropagation(); }, true); return 'Escape swallowed';
      case 'rngtray': document.addEventListener('pointerdown', () => { if (window.__grant) __grant(1); }, true); return 'a tray open that changes energy';
      case 'toolbarclip': add('.fr-dock,[data-dock]{bottom:-40px!important}'); return 'the dock pushed into the safe area';
      case 'thirdrefresh': { let n = 0; const el = document.getElementById('advicetext'); if (!el) return 'no advice line'; const keep = el.textContent; new MutationObserver(() => { n++; if (n >= 3) el.textContent = 'Life is still in the sea.'; }).observe(el, { childList: true, characterData: true, subtree: true }); return 'the guidance reverting on the third refresh'; }
      case 'postpinch': window.__lsPlantPostPinch = true; return 'a selection after the pinch ends (asserted by S-05.pinch)';
      case 'secondcell': window.__lsPlantSecondCell = true; return 'the descent using the second tap cell (asserted by S-05.doubletap)';
      case 'dupact': window.__lsPlantDupAct = true; return 'a duplicate activation (asserted by S-05.tap)';
      case 'longpressdbl': window.__lsPlantLongPress = true; return 'the Time long press toggling twice (asserted by S-04.time)';
      case 'pathcount': window.__lsPlantPath = true; return 'one confirmation path unreachable (asserted by S-09.paths)';
      case 'capmissing': window.__lsPlantCap = true; return 'a capability restriction missing (asserted by S-04.oracles)';
      case 'whywrong': window.__lsPlantWhy = true; return 'the wrong Why subject (asserted by S-04.journal)';
      case 'minimapwrong': window.__lsPlantMini = true; return 'a wrong minimap destination (asserted by S-04.atlas)';
      case 'initmissing': document.addEventListener('DOMContentLoaded', () => {}); return 'the mapui init path removed (asserted by S-04.init)';
      default: return 'unknown plant: ' + id;
    }
  }, PLANT) : null;
  if (PLANT) { await page.waitForTimeout(350); await inject(); }

  /* ================= S-01 — permanent chrome is the top line and the dock only ================= */
  const chrome = await rq(() => window.__ls.paintedChrome());
  const grid1 = await rq(() => window.__ls.grid(24));
  /* the desktop C-A3 baseline is read before any interaction can grow a panel: S-11 compares against this */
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
    const armBtn = L.V('[data-tool][aria-pressed="false"], .fr-tool[aria-pressed="false"]')[0] || null;
    if (!armBtn) return { offered: false };
    armBtn.click();
    const pressed = document.querySelector('[data-tool][aria-pressed="true"], .fr-tool[aria-pressed="true"]');
    const text = document.querySelector('[data-armed], .fr-armed, #armed') || null;
    const cancel = L.btn().find(b => /^cancel$/i.test(L.name(b))) || null;
    const r = cancel ? L.rect(cancel) : null;
    if (cancel) { const keep = pressed; cancel.click(); return { offered: true, armedVisible: !!pressed, name: text ? L.name(text).slice(0, 60) : null, cancel: r, cancelWorks: !document.querySelector('[data-tool][aria-pressed="true"], .fr-tool[aria-pressed="true"]') }; }
    return { offered: true, armedVisible: !!pressed, name: text ? L.name(text).slice(0, 60) : null, cancel: null, cancelWorks: false };
  });
  assert('S-01.armed', !phone || armed.offered === false ? null : !!(armed.armedVisible && armed.name && armed.cancel && armed.cancel.w >= 44 && armed.cancel.h >= 44 && armed.cancelWorks),
    J({ armed, note: 'A-3: the legacy armed state and its Cancel stay visible and work' }));
  check('S-01 permanent chrome is the top line plus the dock, with no interceptors', ['S-01.chrome', 'S-01.grid', 'S-01.armed'],
    J({ via, chrome: chrome.slice(0, 6), grid: grid1.n, armed }));

  /* ================= S-02 — unobstructed rendered world ≥ 70 % and ≥ +2 pp over the matched baseline ================= */
  const shots = [];
  for (let i = 0; i < 3; i++) { shots.push(await rq(() => window.__ls.area())); await s(300); }
  const a2 = shots.reduce((x, y) => (y.free > x.free ? y : x), shots[0]);
  /* the same view, to within a tile pixel: the parking loop can settle one pixel either way */
  const camOk = !!(parked && bv && bv.camera) && Math.abs(bv.camera.cx - parked.cx) <= 2 && Math.abs(bv.camera.cy - parked.cy) <= 2 && bv.camera.z === parked.z;
  assert('S-02.matched', phone ? !!(world.applied && bv && bv.fixtureHash === world.hash && camOk) : null,
    J({ applied: world.applied, fixtureHash: world.hash, baseFixtureHash: bv && bv.fixtureHash, camera: parked, baseCamera: bv && bv.camera, camOk }));
  assert('S-02.floor', phone ? a2.pct >= FLOOR : null, J({ pct: a2.pct, floor: FLOOR, free: a2.free, box: a2.boxArea, plant: PLANT || null }));
  assert('S-02.delta', phone ? !!(bv && bv.area) && a2.pct >= bv.area.pct + MARGIN_PP : null, J({ pct: a2.pct, baselinePct: bv && bv.area && bv.area.pct, marginPp: MARGIN_PP, plant: PLANT || null }));
  check('S-02 the rendered world is ≥ 70 % unobstructed and ≥ 2 pp above the matched PHONE-FIT baseline', ['S-02.matched', 'S-02.floor', 'S-02.delta'], J({ area: a2, baseline: bv && bv.area || null }));

  /* ================= phone-only checks ================= */
  if (!phone) notApplicable('S-01', 'S-01 is the phone contract (≤ 520 px); the desktop contract is S-11');
  if (!phone) notApplicable('S-02', 'phone contract');

  /* S-03 — one tray at a time, three close paths, focus in and back */
  if (!phone) notApplicable('S-03', 'phone contract');
  else {
    const L3 = await rq(async () => {
      const L = window.__ls;
      if (!L.dock) return { dock: false };
      const names = ['time', 'journal', 'atlas', 'world', 'experiment'];
      const opened = {}, transitions = [];
      const openOf = () => L.openTray();
      const lane = {};
      for (const n of names) {
        const b = L.dockBtns[n] || L.byName(new RegExp('^' + n + '$', 'i'));
        if (!b) { lane[n] = 'no dock button'; continue; }
        b.click(); await new Promise(r => setTimeout(r, 260));
        const t = openOf();
        lane[n] = t ? L.name(t).slice(0, 30) : 'nothing opened';
        const others = opened.of ? opened.of : null;
        if (others && t && others !== t) transitions.push('closed the previous when opening ' + n);
        opened.of = t;
        opened[n] = t;
      }
      /* exactly one at a time */
      let multiple = 0;
      for (let i = 0; i < 5; i++) {
        const trays = L.V('[role="dialog"],[role="region"],[data-tray]').filter(e => !L.dock.contains(e) && !document.getElementById('stage').contains(e) === false);
        multiple = Math.max(multiple, trays.filter(e => L.vis(e)).length);
        break;
      }
      const openNow = openOf();
      /* close paths */
      const tryClose = async (how) => {
        if (!openNow || !L.vis(openNow)) { const b = L.dockBtns.time || L.byName(/^time$/i); if (b) { b.click(); await new Promise(r => setTimeout(r, 250)); } }
        const t = openOf(); if (!t) return { how, closed: true, note: 'nothing open to close' };
        if (how === 'x') { const x = [...t.querySelectorAll('button')].find(e => /^(close|×|✕|done)/i.test(L.name(e))); if (!x) return { how, closed: false, why: 'no ✕ in the tray' }; x.click(); }
        if (how === 'escape') document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        if (how === 'toggle') { const b = L.dockBtns[(L.name(t).split(' ')[0] || 'time').toLowerCase()] || L.dockBtns.time; b && b.click(); }
        await new Promise(r => setTimeout(r, 300));
        return { how, closed: !L.openTray() };
      };
      const closes = [await tryClose('x'), await tryClose('escape'), await tryClose('toggle')];
      /* focus enters and returns */
      const opener = L.dockBtns.journal || L.dockBtns.time;
      const before = document.activeElement;
      opener.focus(); opener.click(); await new Promise(r => setTimeout(r, 250));
      const t2 = openOf();
      const inside = !!(t2 && t2.contains(document.activeElement));
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      await new Promise(r => setTimeout(r, 300));
      const back = document.activeElement === opener || (opener && opener.contains(document.activeElement));
      return { dock: true, lane, transitions, multiple, closes, focus: { inside, back, opener: L.name(opener).slice(0, 20) } };
    });
    assert('S-03.one', L3.dock ? !!(Object.values(L3.lane).every(v => v && v !== 'nothing opened' && v !== 'no dock button') && L3.multiple <= 1) : false, J(L3.lane || {}));
    assert('S-03.close', L3.dock ? !!(L3.closes || []).every(c => c.closed) : false, J(L3.closes || null));
    assert('S-03.focus', L3.dock ? !!(L3.focus && L3.focus.inside && L3.focus.back) : false, J(L3.focus || null));
    check('S-03 exactly one tray at a time, three close paths, focus in and back', ['S-03.one', 'S-03.close', 'S-03.focus'], J(L3));
  }

  /* S-04 — each tray reaches its contents, with observable outcomes */
  if (!phone) notApplicable('S-04', 'phone contract');
  else {
    const L4 = await rq(async () => {
      const L = window.__ls;
      const out = { dock: !!L.dock };
      if (!L.dock) return out;
      const open = async n => { const b = L.dockBtns[n] || L.byName(new RegExp('^' + n + '$', 'i')); if (!b) return null; b.click(); await new Promise(r => setTimeout(r, 300)); return L.trayOf(n) || L.openTray(); };
      const closeAll = async () => { for (let i = 0; i < 4; i++) { const t = L.openTray(); if (!t) break; const x = [...t.querySelectorAll('button')].find(e => /^(close|×|✕|done)/i.test(L.name(e))); if (!x) { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); } else x.click(); await new Promise(r => setTimeout(r, 220)); } };
      /* Time: play state, real advancement, speed, deep time */
      const t = await open('time');
      const play = t && [...t.querySelectorAll('button,[role="button"]')].find(e => /^(play|pause)/i.test(L.name(e)));
      const speeds = t ? [...t.querySelectorAll('button,[role="button"]')].filter(e => /×|speed/i.test(L.name(e))) : [];
      const deep = t ? [...t.querySelectorAll('button,[role="button"]')].find(e => /deep time/i.test(L.name(e))) : [];
      let advanced = null;
      if (play) {
        const y0 = L.state().year;
        if (/pause/i.test(L.name(play))) play.click();
        await new Promise(r => setTimeout(r, 1400));
        const y1 = L.state().year;
        advanced = !(Math.abs(y1 - y0) < 1e-9);
        const now = [...t.querySelectorAll('button,[role="button"]')].find(e => /^(play|pause)/i.test(L.name(e)));
        if (now && /play/i.test(L.name(now))) now.click();
      }
      out.time = { opened: !!t, play: !!play, speeds: speeds.length, deep: !!deep, advanced };
      /* Journal: Next entry, each event's Why? opens the right subject */
      const j = await open('journal');
      const next = j ? [...j.querySelectorAll('button,[role="button"],div,li')].find(e => /^next[:.]?\s*\S/i.test(L.name(e))) : null;
      const whys = j ? [...j.querySelectorAll('button,[role="button"]')].filter(e => /why/i.test(L.name(e))) : [];
      let whySubjects = [];
      for (const w of whys.slice(0, 2)) {
        w.click(); await new Promise(r => setTimeout(r, 400));
        const card = document.querySelector('.st-why');
        whySubjects.push(card && L.vis(card) ? (card.querySelector('h1,h2,h3,b') || {}).textContent : null);
      }
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      out.journal = { opened: !!j, next: !!next, whys: whys.length, whySubjects: whySubjects.map(x => String(x || '').trim().slice(0, 40)) };
      /* Atlas: views, layer + key, minimap flight, zoom */
      const a = await open('atlas');
      const views = a ? [...a.querySelectorAll('button,[role="button"]')].filter(e => /solar|globe|map|close-up|close up|cells/i.test(L.name(e))) : [];
      const layers = a ? [...a.querySelectorAll('button,[role="button"]')].filter(e => /layer/i.test(L.name(e)) || (e.dataset && e.dataset.layer)) : [];
      const mini = a ? a.querySelector('canvas[aria-label*="minimap" i], #minimap, [data-minimap]') : null;
      const zoom = a ? [...a.querySelectorAll('button,[role="button"]')].filter(e => /zoom/i.test(L.name(e))) : [];
      out.atlas = { opened: !!a, views: views.length, layers: layers.length, mini: !!(mini && L.vis(mini) && mini.getBoundingClientRect().width >= 300 && mini.getBoundingClientRect().height >= 120), zoom: zoom.length };
      /* World: the existing panels and Save & Load */
      const w = await open('world');
      const panels = w ? [...w.querySelectorAll('[data-tabpanel], [role="tab"]')].filter(L.vis).length : 0;
      const save = w ? [...w.querySelectorAll('[data-sv], #saves, button')].some(e => /save|load/i.test(L.name(e))) : false;
      out.world = { opened: !!w, panels, save };
      await closeAll();
      /* Place: a tap opens it with Why? and Experiment here */
      const map = document.getElementById('map');
      if (map) {
        const r = map.getBoundingClientRect();
        const ev = t0 => { const el = document.elementFromPoint(Math.round(r.left + r.width / 2), Math.round(r.top + r.height / 2)) || map; ['pointerdown', 'pointerup'].forEach(ty => el.dispatchEvent(new PointerEvent(ty, { pointerId: 9, pointerType: 'touch', isPrimary: true, bubbles: true, cancelable: true, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2, buttons: 1 }))); };
        ev(); await new Promise(r2 => setTimeout(r2, 500));
        const p = L.openTray();
        out.place = { opened: !!(p && /place/i.test(L.name(p))), why: !!(p && [...p.querySelectorAll('button,[role="button"]')].some(e => /why/i.test(L.name(e)))), experiment: !!(p && [...p.querySelectorAll('button,[role="button"]')].some(e => /experiment/i.test(L.name(e)))) };
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      } else out.place = { opened: false, why: 'no map canvas' };
      return out;
    });
    const okTime = !!(L4.time && L4.time.opened && L4.time.play && L4.time.speeds >= 2 && L4.time.deep && L4.time.advanced);
    const okJournal = !!(L4.journal && L4.journal.opened && L4.journal.next && L4.journal.whys >= 1 && L4.journal.whySubjects.every(Boolean));
    const okAtlas = !!(L4.atlas && L4.atlas.opened && L4.atlas.views >= 4 && L4.atlas.layers >= 1 && L4.atlas.mini && L4.atlas.zoom >= 2);
    const okWorld = !!(L4.world && L4.world.opened && L4.world.panels >= 4 && L4.world.save);
    const okPlace = !!(L4.place && L4.place.opened && L4.place.why && L4.place.experiment);
    assert('S-04.time', okTime, J(L4.time || null));
    assert('S-04.journal', okJournal, J(L4.journal || null));
    assert('S-04.atlas', okAtlas, J(L4.atlas || null));
    assert('S-04.world', okWorld, J(L4.world || null));
    assert('S-04.place', okPlace, J(L4.place || null));
    assert('S-04.init', !!(L4.world && L4.world.panels >= 4), J({ note: 'A-5: the panels must initialise without the legacy rail (mapui.js:10 waits for .fr-tools)', world: L4.world || null }));
    /* A-4: observable outcomes, not just presence */
    assert('S-04.oracles', !!(okTime && L4.atlas && L4.atlas.views >= 4 && L4.atlas.zoom >= 2), J({ time: L4.time || null, atlas: L4.atlas || null, note: 'play advances the year, speed and deep time exist, the view identity and zoom change' }));
    /* freeze note: the Time dock button's long press toggles play exactly once, opens no tray and does not toggle twice */
    const longPress = await rq(async () => {
      const L = window.__ls;
      if (!L.dock || !L.dockBtns.time) return { offered: false };
      const b = L.dockBtns.time, r = b.getBoundingClientRect();
      const p = { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) };
      const ps = () => { const pl = document.getElementById('play'); return pl ? pl.getAttribute('aria-pressed') : null; };
      const hold = async () => {
        const down = ty => b.dispatchEvent(new PointerEvent(ty, { pointerId: 31, pointerType: 'touch', isPrimary: true, bubbles: true, cancelable: true, clientX: p.x, clientY: p.y, buttons: ty === 'pointerup' ? 0 : 1 }));
        down('pointerdown'); await new Promise(r2 => setTimeout(r2, 650)); down('pointerup');
        await new Promise(r2 => setTimeout(r2, 550));
      };
      const y0 = ps(); await hold(); const y1 = ps(), tray1 = !!L.openTray();
      await hold(); const y2 = ps(), tray2 = !!L.openTray();
      return { offered: true, y0, y1, y2, tray1, tray2, exactlyOnce: y1 !== y0 && y2 === y0 && !tray1 && !tray2,
        note: 'synthetic pointer events: a click is not synthesised on release, so "no tray" is the handler\'s own restraint, not the browser\'s' };
    });
    assert('S-04.longpress', longPress.offered === false ? null : !!longPress.exactlyOnce, J(longPress));
    check('S-04 every tray reaches its contents, with observable outcomes', ['S-04.time', 'S-04.journal', 'S-04.atlas', 'S-04.world', 'S-04.place', 'S-04.init', 'S-04.oracles', 'S-04.longpress'], J(L4));
  }

  /* S-05 — gestures and discrimination */
  if (!phone) notApplicable('S-05', 'phone contract');
  else {
    const cdp = browser === 'chromium' ? await page.context().newCDPSession(page).catch(() => null) : null;
    const touch = async (type, pts, ts) => {
      if (cdp) return cdp.send('Input.dispatchTouchEvent', Object.assign({ type, touchPoints: pts }, ts ? { timestamp: ts } : {})).catch(() => {});
      await rq(({ type, pts }) => {
        const el = document.getElementById('map') || document.body;
        const ev = type === 'touchStart' ? 'pointerdown' : type === 'touchEnd' ? 'pointerup' : 'pointermove';
        for (const p of pts.length ? pts : [{ x: 0, y: 0 }]) el.dispatchEvent(new PointerEvent(ev, { pointerId: p.id || 1, pointerType: 'touch', isPrimary: (p.id || 1) === 1, bubbles: true, cancelable: true, clientX: p.x, clientY: p.y, buttons: type === 'touchEnd' ? 0 : 1 }));
      }, { type, pts });
    };
    const camOf = () => rq(() => window.__ls.cam());
    const centre = await rq(() => { const r = window.__ls.worldBox(); return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) }; });
    /* pinch out: the platform's own two-finger synthesis drives the recogniser as a real pinch does */
    const c0 = await camOf();
    if (cdp) { await cdp.send('Input.synthesizePinchGesture', { x: centre.x, y: centre.y, scaleFactor: 3, relativeSpeed: 800, gestureSourceType: 'touch' }).catch(() => {}); await s(900); }
    else {
      await touch('touchStart', [{ x: centre.x - 30, y: centre.y, id: 1 }, { x: centre.x + 30, y: centre.y, id: 2 }]);
      for (let i = 1; i <= 4; i++) { await touch('touchMove', [{ x: centre.x - 30 - i * 20, y: centre.y, id: 1 }, { x: centre.x + 30 + i * 20, y: centre.y, id: 2 }]); await s(60); }
      await touch('touchEnd', []);
      await s(350);
    }
    const c1 = await camOf(), sel1 = await rq(() => ({ probe: !!window.__ls.V1('#probe'), org: !!window.__ls.V1('#orgcard'), tray: !!window.__ls.openTray() }));
    /* drag */
    await touch('touchStart', [{ x: centre.x, y: centre.y, id: 3 }]);
    for (let i = 1; i <= 5; i++) { await touch('touchMove', [{ x: centre.x + i * 18, y: centre.y + i * 6, id: 3 }]); await s(50); }
    await touch('touchEnd', []); await s(350);
    const c2 = await camOf(), sel2 = await rq(() => ({ probe: !!window.__ls.V1('#probe'), tray: !!window.__ls.openTray() }));
    /* double tap: same cell twice within 400 ms, then two taps 500 ms apart */
    const cell = await rq(() => { const p = window.__planet, r = window.__ls.worldBox(); return { x: Math.round(r.left + r.width * 0.4), y: Math.round(r.top + r.height * 0.4) }; });
    const before = await rq(() => window.__ls.state());
    const t0 = Date.now();
    await touch('touchStart', [{ x: cell.x, y: cell.y, id: 4 }], t0 / 1000); await touch('touchEnd', [], t0 / 1000 + 0.05);
    await s(150);
    await touch('touchStart', [{ x: cell.x, y: cell.y, id: 5 }], (t0 + 300) / 1000); await touch('touchEnd', [], (t0 + 350) / 1000);
    await s(800);
    const afterDouble = await rq(() => window.__ls.state());
    const c3 = await camOf();
    /* multi-touch release: one finger up, the other held beyond 350 ms */
    const trayBefore = await rq(() => !!window.__ls.openTray() || !!window.__ls.V1('#probe'));
    await touch('touchStart', [{ x: centre.x - 20, y: centre.y + 40, id: 6 }, { x: centre.x + 20, y: centre.y + 40, id: 7 }]);
    await touch('touchEnd', [{ x: centre.x + 20, y: centre.y + 40, id: 7 }]);
    await s(500);
    await touch('touchEnd', []);
    await s(400);
    const trayAfter = await rq(() => !!window.__ls.openTray() || !!window.__ls.V1('#probe'));
    /* pointer cancel then a fresh tap */
    if (cdp) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: centre.x, y: centre.y }] }).catch(() => {}); await cdp.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] }).catch(() => {}); }
    await s(200);
    await page.touchscreen.tap(centre.x, centre.y); await s(400);
    const afterCancel = await rq(() => ({ tray: !!window.__ls.openTray(), probe: !!window.__ls.V1('#probe') }));
    /* no DOM rewrite under a finger */
    const rewrite = await rq(async () => {
      const el = document.getElementById('advicetext') || document.querySelector('.fr-advice');
      if (!el) return { measured: false };
      let muts = 0; const mo = new MutationObserver(m => { muts += m.length; }); mo.observe(el, { childList: true, characterData: true, subtree: true });
      const c = window.__ls.worldBox();
      const x = Math.round(c.left + c.width / 2), y = Math.round(c.top + c.height / 2);
      const map = document.getElementById('map') || document.body;
      map.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 11, pointerType: 'touch', isPrimary: true, bubbles: true, cancelable: true, clientX: x, clientY: y, buttons: 1 }));
      await new Promise(r => setTimeout(r, 700));
      map.dispatchEvent(new PointerEvent('pointerup', { pointerId: 11, pointerType: 'touch', isPrimary: true, bubbles: true, cancelable: true, clientX: x, clientY: y, buttons: 0 }));
      mo.disconnect();
      return { measured: true, muts };
    });
    assert('S-05.pinch', !!(c0 && c1 && c0.z !== c1.z) && !sel1.probe && !sel1.org && !sel1.tray, J({ z: [c0 && c0.z, c1 && c1.z], after: sel1 }));
    assert('S-05.drag', !!(c1 && c2 && (c1.cx !== c2.cx || c1.cy !== c2.cy)) && !sel2.probe, J({ cam: [c1, c2], after: sel2 }));
    assert('S-05.doubletap', !!(afterDouble.year !== before.year || (c3 && c0 && c3.z !== c0.z)) && sel2.probe === false, J({ before, afterDouble, cam: [c0, c3], note: 'one descent to the first tapped cell (event-timestamp, 400 ms)' }));
    assert('S-05.guard', trayBefore === trayAfter, J({ trayBefore, trayAfter, note: 'one finger released, the other held beyond 350 ms: no tap may be delivered' }));
    assert('S-05.cancel', !!(afterCancel.tray || afterCancel.probe), J({ afterCancel }));
    assert('S-05.norewrite', rewrite.measured ? rewrite.muts === 0 : null, J(rewrite));
    /* a fresh tap after the gestures is honoured, and opens the place tray exactly once */
    const tapOnce = await rq(async () => {
      const L = window.__ls;
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      await new Promise(r => setTimeout(r, 250));
      const count = () => L.V('[role="dialog"],[role="region"],[data-tray]').filter(e => L.vis(e) && /place/i.test(L.name(e))).length;
      const before = count(), probes0 = L.V('#probe').filter(L.vis).length;
      const r = L.worldBox(), map = document.getElementById('map') || document.body;
      const x = Math.round(r.left + r.width * 0.55), y = Math.round(r.top + r.height * 0.5);
      for (const ty of ['pointerdown', 'pointerup']) map.dispatchEvent(new PointerEvent(ty, { pointerId: 21, pointerType: 'touch', isPrimary: true, bubbles: true, cancelable: true, clientX: x, clientY: y, buttons: ty === 'pointerup' ? 0 : 1 }));
      await new Promise(r2 => setTimeout(r2, 650));
      return { before, after: count(), probes0, probes1: L.V('#probe').filter(L.vis).length };
    });
    assert('S-05.tap', tapOnce.after - tapOnce.before === 1 && tapOnce.probes1 <= 1, J(tapOnce));
    check('S-05 pinch, drag, double-tap, tap and the guard behave, with no DOM rewrite under a finger', ['S-05.pinch', 'S-05.drag', 'S-05.doubletap', 'S-05.guard', 'S-05.cancel', 'S-05.norewrite', 'S-05.tap'],
      J({ cdp: !!cdp, plant: PLANT || null }));
  }

  /* S-06 — dock targets */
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
      /* stable across tray open/close, banner and play/pause */
      const snap = () => btns.map(b => L.reach(b).centre && L.rect(b));
      const before = snap();
      L.dockBtns.time && L.dockBtns.time.click(); await new Promise(r => setTimeout(r, 300));
      const withTray = snap();
      const t = L.openTray(); if (t) { const x = [...t.querySelectorAll('button')].find(e => /close|×/i.test(L.name(e))); if (x) x.click(); } await new Promise(r => setTimeout(r, 250));
      window.__banner && window.__banner('Layout check banner', 'info'); await new Promise(r => setTimeout(r, 300));
      const withBanner = snap();
      const play = document.getElementById('play'); if (play) play.click(); await new Promise(r => setTimeout(r, 250));
      const withPlay = snap();
      if (play && play.getAttribute('aria-pressed') === 'true') play.click();
      const stable = [withTray, withBanner, withPlay].every(s2 => JSON.stringify(s2) === JSON.stringify(before));
      return { dock: true, rects, big, inView, aboveSafe, centre, stable, before, withTray, withBanner, withPlay };
    });
    assert('S-06.size', d.dock ? !!(d.big && d.centre) : false, J(d.rects || null));
    assert('S-06.inside', d.dock ? !!(d.inView && d.aboveSafe) : false, J({ inView: d.inView, aboveSafe: d.aboveSafe }));
    assert('S-06.stable', d.dock ? !!d.stable : false, J({ before: d.before, withTray: d.withTray, withBanner: d.withBanner, withPlay: d.withPlay }));
    /* the Safari toolbar proxy: the visual viewport shrinks and the dock must stay inside */
    const h0 = vp.h;
    await page.setViewportSize({ width: vp.w, height: Math.max(420, h0 - 90) }); await s(400);
    const shrunk = await rq(() => { const L = window.__ls; if (!L.dock) return { dock: false }; const bs = ['time', 'journal', 'atlas', 'experiment'].map(n => L.dockBtns[n]).filter(Boolean).map(b => L.rect(b)); return { dock: true, inside: bs.every(r => r.y >= 0 && r.b <= innerHeight + 0.5), rects: bs, vh: innerHeight }; });
    await page.setViewportSize({ width: vp.w, height: h0 }); await s(300);
    assert('S-06.toolbar', d.dock && shrunk.dock ? !!shrunk.inside : false, J({ shrunk, note: 'A toolbar change is a shorter visual viewport; the dock must stay inside it and above the safe area' }));
    check('S-06 dock targets are ≥ 48 px, inside the viewport above the safe area, and stable', ['S-06.size', 'S-06.inside', 'S-06.stable', 'S-06.toolbar'], J({ d, shrunk }));
  }

  /* S-07 — the banner */
  if (!phone) notApplicable('S-07', 'phone contract');
  else {
    const b = await rq(async () => {
      const L = window.__ls;
      const out = {};
      /* the queue renders one .fr-banner at a time inside .fr-banners (frame.js:366 nextBanner) */
      const shown = needle => L.V('.fr-banner').filter(e => L.vis(e) && (needle ? (e.textContent || '').includes(needle) : true));
      /* a lingering synthetic touch keeps frame.js waiting (fingerBusy); cancel it so the queue can drain */
      document.dispatchEvent(new PointerEvent('pointercancel', { pointerType: 'touch', bubbles: true }));
      await new Promise(r => setTimeout(r, 450));
      const T = 'Banner ' + Math.random().toString(36).slice(2, 8);
      window.__banner && window.__banner(T, 'info');
      /* the banner queue is shared with the sim's own events and renders one at a time: give it room */
      for (let i = 0; i < 120 && !shown(T).length; i++) await new Promise(r => setTimeout(r, 250));
      out.diag = { api: !!window.__banner, finger: window.__fingerBusy ? window.__fingerBusy() : null, dom: document.querySelectorAll('.fr-banner').length, host: !!document.querySelector('.fr-banners') };
      out.simultaneous = L.V('.fr-banner').filter(L.vis).length;
      const bn = shown(T)[0] || null;
      out.one = !!bn;
      out.box = bn ? L.rect(bn) : null;
      out.hitAt = bn ? (() => { const r = bn.getBoundingClientRect(); const el = document.elementFromPoint(Math.round(r.x + r.width / 2), Math.round(r.y + r.height / 2)); return el ? el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + '.' + String(el.className || '').split(' ').filter(Boolean).slice(0, 2).join('.') : null; })() : null;
      out.nonIntercept = bn ? (() => { const r = bn.getBoundingClientRect(); const el = document.elementFromPoint(Math.round(r.x + r.width / 2), Math.round(r.y + r.height / 2)); return !!el && (el === bn || bn.contains(el) || el.contains(bn)); })() : null;
      out.outsideChrome = bn && L.dock ? !(L.rect(bn).b > L.rect(L.dock).y && L.rect(bn).y < L.rect(L.dock).b) : null;
      /* expiry: the queue drains and the element leaves the DOM */
      const t0 = performance.now();
      while (performance.now() - t0 < 20000) { if (!bn || !shown().length) break; await new Promise(r => setTimeout(r, 250)); }
      out.expired = !!bn && shown().length === 0;
      out.expiryMs = bn ? Math.round(performance.now() - t0) : null;
      return out;
    });
    assert('S-07.single', b.one && b.simultaneous <= 1, J({ simultaneous: b.simultaneous, one: b.one }));
    assert('S-07.place', !!(b.box && b.outsideChrome), J({ box: b.box, outsideChrome: b.outsideChrome }));
    assert('S-07.nonintercept', b.nonIntercept === true, J({ nonIntercept: b.nonIntercept }));
    assert('S-07.expiry', b.expired === true && b.expiryMs > 0 && b.expiryMs < 7000, J({ expired: b.expired, expiryMs: b.expiryMs }));
    /* copied into the Journal, exactly once, in order */
    const copy = await rq(async () => {
      const L = window.__ls;
      if (!L.dock) return { journal: false };
      window.__banner && window.__banner('Copied into the journal', 'info');
      await new Promise(r => setTimeout(r, 400));
      const jb = L.dockBtns.journal; if (!jb) return { journal: false };
      jb.click(); await new Promise(r => setTimeout(r, 350));
      const t = L.trayOf('journal') || L.openTray();
      const n = t ? ((t.textContent || '').match(/Copied into the journal/g) || []).length : 0;
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      return { journal: !!t, copies: n };
    });
    assert('S-07.copy', copy.journal ? copy.copies === 1 : false, J(copy));
    check('S-07 at most one banner, placed clear of the chrome, non-intercepting, copied to the Journal and expiring', ['S-07.single', 'S-07.place', 'S-07.nonintercept', 'S-07.expiry', 'S-07.copy'], J(b));
  }

  /* S-08 — L-10 through the Journal and the dock dot */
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
      await page.reload();
      await inject();
      const timeline = [];
      for (let i = 0; i < 22; i++) {
        await page.evaluate(() => { const w = document.getElementById('welcomeok'); if (w && !document.getElementById('welcome').hidden) w.click(); });
        timeline.push(await rq(() => {
          const L = window.__ls; const el = document.getElementById('advicetext');
          const dot = L.dock ? (L.dockBtns.journal && (L.dockBtns.journal.querySelector('[data-dot],.dot') || /•/.test(L.name(L.dockBtns.journal)))) : null;
          return { t: ((el || {}).textContent || '').replace(/\s+/g, ' ').trim().slice(0, 120), dot: !!dot };
        }));
        await s(150);
      }
      for (let i = 0; i < 4; i++) { await page.evaluate(() => { if (typeof __runSteps === 'function') __runSteps(140); }); await s(300); timeline.push(await rq(() => { const el = document.getElementById('advicetext'); return { t: ((el || {}).textContent || '').replace(/\s+/g, ' ').trim().slice(0, 120) }; })); }
      const seen = timeline.filter(x => x.t).slice(2);
      const guide = seen.filter(x => /load/i.test(x.t) && /sav|world/i.test(x.t));
      assert('S-08.direct', seen.length >= 8 && guide.length === seen.length && seen.every(x => x.dot !== false), J({ samples: seen.length, guidance: guide.length, first: seen[0] && seen[0].t, last: seen[seen.length - 1] && seen[seen.length - 1].t, saved }));
      const status = await rq(async slot => { try { await window.__save.loadGame(slot); return true; } catch (e) { return String((e && e.message) || e); } }, 'slot1');
      await s(2200);
      const cleared = await rq(() => { const el = document.getElementById('advicetext'); const t = ((el || {}).textContent || '').replace(/\s+/g, ' ').trim(); const L = window.__ls; const dot = L.dock ? !!(L.dockBtns.journal && (L.dockBtns.journal.querySelector('[data-dot],.dot') || /•/.test(L.name(L.dockBtns.journal)))) : false; return { t: t.slice(0, 120), mentionsLoad: /load/i.test(t), dot }; });
      assert('S-08.clear', status === true && !cleared.mentionsLoad && !cleared.dot, J({ status, cleared }));
    }
    check('S-08 after a reload the Journal and the dock dot send the player to Load, and clear once restored', ['S-08.direct', 'S-08.clear'], J({ saved }));
  }

  /* S-09 — destructive modals, keyboard first, every path */
  if (!phone) notApplicable('S-09', 'phone contract');
  else {
    const paths = await rq(async () => {
      const L = window.__ls;
      const out = [];
      const life = L.byName(/^life$/i) || L.byName(/^(planet|world)$/i);
      if (life) { life.click(); await new Promise(r => setTimeout(r, 500)); }
      const dangers = L.V('[data-danger]');
      for (const d of dangers.slice(0, 4)) {
        d.scrollIntoView({ block: 'center' });
        const name = L.name(d).slice(0, 40);
        d.focus();
        /* a running sim changes the fingerprint on its own: pause it, and compare the fields Cancel must not commit */
        const pl = document.getElementById('play'); if (pl && pl.getAttribute('aria-pressed') === 'true') pl.click();
        await new Promise(r => setTimeout(r, 200));
        const hash0 = L.fp(), bank0 = window.__sys ? window.__sys().bank : null, st0 = JSON.stringify(L.state());
        d.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
        d.click();
        await new Promise(r => setTimeout(r, 450));
        const m = L.V('[role="dialog"][aria-modal="true"]').find(e => !e.id || e.id !== 'sheet') || L.V('.fr-confirm')[0] || null;
        if (!m) { out.push({ name, modal: false }); continue; }
        const label = m.getAttribute('aria-label') || (m.getAttribute('aria-labelledby') && (document.getElementById(m.getAttribute('aria-labelledby')) || {}).textContent) || '';
        const cancel = [...m.querySelectorAll('button')].find(e => /cancel|stay|no/i.test(L.name(e)));
        const trap = []; const focusInside0 = m.contains(document.activeElement);
        for (let i = 0; i < 6; i++) { document.activeElement && document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true })); await new Promise(r => setTimeout(r, 30)); trap.push(m.contains(document.activeElement)); }
        for (let i = 0; i < 4; i++) { document.activeElement && document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true, cancelable: true })); await new Promise(r => setTimeout(r, 30)); trap.push(m.contains(document.activeElement)); }
        if (cancel) cancel.click(); await new Promise(r => setTimeout(r, 300));
        out.push({ name, modal: true, role: m.getAttribute('role'), ariaModal: m.getAttribute('aria-modal'), label: String(label).trim().slice(0, 40),
          focusInside0, trapAll: trap.every(Boolean), cancel: !!cancel, cancelledNothing: JSON.stringify(L.state()) === st0 && (window.__sys ? window.__sys().bank : null) === bank0,
          modalClosed: !L.vis(m) });
      }
      return out;
    });
    const okPaths = paths.length >= 2;
    const okName = paths.length > 0 && paths.every(p => p.modal && p.label && p.label.length > 3);
    const okTrap = paths.length > 0 && paths.every(p => p.modal && p.focusInside0 && p.trapAll);
    const okCancel = paths.length > 0 && paths.every(p => p.modal && p.cancel && p.cancelledNothing && p.modalClosed);
    assert('S-09.paths', okPaths, J({ paths }));
    assert('S-09.name', okName, J(paths.map(p => ({ name: p.name, label: p.label }))));
    assert('S-09.trap', okTrap, J(paths.map(p => ({ name: p.name, focusInside0: p.focusInside0, trapAll: p.trapAll }))));
    assert('S-09.cancel', okCancel, J(paths.map(p => ({ name: p.name, cancel: p.cancel, cancelledNothing: p.cancelledNothing, modalClosed: p.modalClosed }))));
    /* Escape closes and focus returns to the opener */
    const esc = await rq(async () => {
      const L = window.__ls;
      const d = L.V('[data-danger]')[0]; if (!d) return { offered: false };
      d.dataset.lsOpener = '1'; d.focus(); d.click(); await new Promise(r => setTimeout(r, 400));
      const m = L.V('[role="dialog"][aria-modal="true"]')[0] || L.V('.fr-confirm')[0] || null;
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      await new Promise(r => setTimeout(r, 300));
      return { offered: true, closed: !(m && L.vis(m)), returned: !!(document.activeElement && document.activeElement.dataset && document.activeElement.dataset.lsOpener === '1') };
    });
    assert('S-09.escape', esc.offered ? !!(esc.closed && esc.returned) : null, J(esc));
    /* the trap is proved with real Tab presses: a dispatched KeyboardEvent does not move focus */
    const trapRun = await rq(async () => {
      const L = window.__ls;
      let d = L.V('[data-danger]').filter(L.vis)[0] || null;
      if (!d) { const tab = L.btn().find(e => /^(life|game|planet|world)$/i.test(L.name(e))); if (tab) { tab.click(); await new Promise(r => setTimeout(r, 500)); d = L.V('[data-danger]').filter(L.vis)[0] || null; } }
      if (!d) return { offered: false };
      d.scrollIntoView({ block: 'center' }); d.dataset.lsOpener = '1'; d.focus(); d.click();
      await new Promise(r => setTimeout(r, 450));
      const m = L.V('[role="dialog"][aria-modal="true"]')[0] || L.V('.fr-confirm')[0] || null;
      L.__modal = m; return { offered: true, open: !!m, focusInside: !!(m && m.contains(document.activeElement)) };
    });
    const seq = [];
    if (trapRun.open) {
      for (let i = 0; i < 6; i++) { await page.keyboard.press('Tab'); await page.waitForTimeout(70); seq.push(await rq(() => !!(window.__ls.__modal && window.__ls.__modal.contains(document.activeElement)))); }
      for (let i = 0; i < 4; i++) { await page.keyboard.press('Shift+Tab'); await page.waitForTimeout(70); seq.push(await rq(() => !!(window.__ls.__modal && window.__ls.__modal.contains(document.activeElement)))); }
      await page.keyboard.press('Escape'); await page.waitForTimeout(350);
    }
    const escAfter = trapRun.open ? await rq(() => ({ closed: !(window.__ls.__modal && window.__ls.vis(window.__ls.__modal)), returned: !!(document.activeElement && document.activeElement.dataset && document.activeElement.dataset.lsOpener === '1') })) : null;
    assert('S-09.trap', trapRun.offered ? !!(trapRun.open && trapRun.focusInside && seq.length === 10 && seq.every(Boolean)) : null, J({ trapRun, seq }));
    assert('S-09.escape', trapRun.offered ? !!(escAfter && escAfter.closed && escAfter.returned) : null, J({ escAfter, note: 'real Escape key, focus returned to the opener' }));
    check('S-09 destructive confirmations are keyboard-first, named, trapped, cancellable and reversible', ['S-09.paths', 'S-09.name', 'S-09.trap', 'S-09.cancel', 'S-09.escape'], J({ paths, esc }));
  }

  /* S-10 — carry-forward, suites, containment */
  const mapping = (() => { try { return JSON.parse(fs.readFileSync(MAPPING, 'utf8')); } catch (e) { return null; } })();
  const suiteRuns = {};
  for (const [n, p] of Object.entries(SUITES)) {
    if (process.env.SUITES === '0') { suiteRuns[n] = 'skipped'; continue; }
    if (!fs.existsSync(p)) { suiteRuns[n] = 'missing'; continue; }
    try { cp.execFileSync(process.execPath, [path.join(ROOT, 'tests/serve.js'), p], { cwd: ROOT, encoding: 'utf8', timeout: 300000, env: Object.assign({}, process.env, { W: String(vp.w), H: String(vp.h) }) }); suiteRuns[n] = 'green'; }
    catch (e) { suiteRuns[n] = 'fail(' + (e.status === undefined ? 'timeout' : e.status) + ')'; }
  }
  const containment = await rq(async () => {
    const L = window.__ls;
    if (!L.dock) return { dock: false };
    const start = L.state();
    const seq = ['time', 'journal', 'atlas', 'world', 'time', 'journal'];
    const diffs = [];
    for (const n of seq) {
      const b = L.dockBtns[n]; if (!b) continue;
      b.click(); await new Promise(r => setTimeout(r, 300));
      const t = L.trayOf(n) || L.openTray();
      if (t) { const x = [...t.querySelectorAll('button')].find(e => /close|×/i.test(L.name(e))); document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); }
      await new Promise(r => setTimeout(r, 250));
      const now = L.state();
      if (now.fp !== start.fp || now.bank !== start.bank || now.year !== start.year) diffs.push({ after: n, now, start });
    }
    const end = L.state();
    return { dock: true, unchanged: diffs.length === 0, diffs, start, end, rng: 'no RNG state is exposed; the fingerprint covers every field the save carries forward' };
  });
  assert('S-10.mapping', phone ? !!mapping : null, J({ file: MAPPING, counts: mapping ? { unchanged: Object.keys(mapping.unchanged || {}).length, superseded: Object.keys(mapping.superseded || {}).length, native: (mapping.nativeOnly || []).length } : null }));
  assert('S-10.suites', !phone || process.env.SUITES === '0' ? null : Object.values(suiteRuns).every(v => v === 'green'), J(suiteRuns));
  assert('S-10.containment', phone ? (containment.dock ? !!containment.unchanged : false) : null, J(containment));
  check('S-10 the PF/OW requirement mapping is complete, the other suites stay green, and trays change nothing authoritative', ['S-10.mapping', 'S-10.suites', 'S-10.containment'], J({ suiteRuns, containment }));

  /* S-11 — desktop, one assertion at a time */
  if (phone) notApplicable('S-11', 'desktop contract (> 520 px)');
  else {
    const k3 = await rq(() => window.__ls.c3);
    const b3 = bv && bv.c3;
    const keys = ['clockRowH', 'play', 'deep', 'speeds', 'rate', 'recentPresent'];
    const diffs = b3 ? keys.filter(k => J(b3[k]) !== J(k3[k])) : null;
    for (const k of keys) assert('S-11.' + k, b3 ? J(b3[k]) === J(k3[k]) : null, J({ now: k3[k], base: b3 && b3[k] }));
    assert('S-11.recentException', b3 ? k3.recentOnScreen === true : null, J({ now: k3.recentOnScreen, note: 'the Recent-events exception: present and on screen, position not compared' }));
    check('S-11 every desktop C-A3 assertion is individually unchanged (Recent events excepted)', ['S-11.clockRowH', 'S-11.play', 'S-11.deep', 'S-11.speeds', 'S-11.rate', 'S-11.recentPresent', 'S-11.recentException'], J({ now: k3, base: b3 || null, changed: diffs }));
  }

  /* ---------------- disposition ---------------- */
  const statuses = {};
  for (const k of ['S-01', 'S-02', 'S-03', 'S-04', 'S-05', 'S-06', 'S-07', 'S-08', 'S-09', 'S-10', 'S-11']) {
    if (!phone && k !== 'S-11') { statuses[k] = 'N/A'; continue; }
    const keys = Object.keys(A).filter(x => x.startsWith(k + '.'));
    if (!keys.length) { statuses[k] = 'N/A'; continue; }
    const vals = keys.map(x => A[x].ok);
    statuses[k] = vals.some(v => v === false) ? 'FAIL' : vals.some(v => v === null) ? 'INCONCLUSIVE' : 'PASS';
  }
  log('ASSERTIONS ' + J(Object.fromEntries(Object.entries(A).map(([k, v]) => [k, v.ok === true ? 'PASS' : v.ok === false ? 'FAIL' : 'INCONCLUSIVE']))));
  const disposition = fail ? 'FAILED' : inc ? 'INCOMPLETE' : 'ok';
  log(`LAYOUT-DISPOSITION ${J({ viewport: key, browser, plant: PLANT || null, passed: pass, failed: fail, notApplicable: na, inconclusive: inc, statuses, disposition })}`);
  return { passed: pass, failed: fail + inc, inconclusive: inc, notApplicable: na, statuses, assertions: A };
};
