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
const fs = require('fs'), path = require('path'), cp = require('child_process'), crypto = require('crypto');
const ROOT = path.resolve(__dirname, '../../..');
const BASE = process.env.BASE_OUT || path.join(__dirname, 'baseline-main.json');
const BASELINE_INDEX = path.join(__dirname, 'baseline-index.json');
const MAPPING = path.join(__dirname, 'sf-mapping.json');
const CA3 = path.join(__dirname, 'c-a3-inventory.json');
const INVENTORY = path.join(__dirname, 'requirements-inventory.json');
const ORACLES = require('./ls-oracles.js');
const GESTURES = require('./ls-gestures.js');
const AUTH = require('./ls-authority.js'); /* DIR-D266: the one authority oracle, shared with VISUAL-005 r3 */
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
/* LS-Q1 (AUD-D210): both implementations are parked at ONE explicitly specified world point and zoom before anything is
   measured. The point is the camera baseline-main.json records for chromium:430x932 (54,51 at zoom 1.8), not a shell-on
   measurement: the independent PHONE-FIT baseline stays the comparison and 70 % / +2 pp stay unchanged. */
const PARK_DEFAULT = { cx: 54, cy: 51, z: 1.8 };
/* A-4 names three worlds: the mature one, a barren one, and one with no peoples at all (LS-H03). */
const FIXTURES = {
  mature: { file: 'tests/fixtures/realms.s2w.txt', note: '2 peoples, 17 towns, 8 realms' },
  barren: { file: 'tests/fixtures/frozen.s2w.txt', note: 'no species, no animals, no peoples, ice 0.69' },
  unclaimed: { file: 'tests/fixtures/young.s2w.txt', note: '7 species and animals, no peoples, no towns' }
};
/* the only files a tests-only candidate may touch: everything else is a production file (LS-H07) */
const ALLOW = ['AI-COLLABORATION/preflight/layout-shell-001/', 'tests/'];
/* LAYOUT-SHELL-002 step 2: the tray shell is presentation code, and this is its declared production surface. The
   allowlist fails on any product file outside this list, so the declaration is measured, not asserted. */
const DECLARED_PROD = ['frame.css', 'frame.js', 'frontdoor.js', 'mapui.js',
  /* the 3D layer's read-only zoom accessor and the zero-delta wheel guard, added so the A03b wheel control can prove a
     zoom happened instead of assuming it */
  'vis3d.js', 'vis3d-loader.js', 'vis3d-surface.js'];

module.exports = async (page, log, meta) => {
  const s = ms => page.waitForTimeout(ms);
  const J = o => JSON.stringify(o);
  const vp = { w: (meta && meta.W) || +(process.env.W || 430), h: (meta && meta.H) || +(process.env.H || 932) };
  const browser = (meta && meta.browser) || process.env.BROWSER || 'chromium';
  const key = browser + ':' + vp.w + 'x' + vp.h;   /* LS-H01: the matched baseline is per browser and per viewport, never shared across engines */
  /* DIR-D288: a baseline is selected by the platform and the browser build it was recorded on. A run on a
     different platform or build is refused (INCONCLUSIVE with the reason), never compared and never PASS.
     baseline-main.json stays byte-identical: baseline-index.json records where each capture came from. */
  const BUILD = (meta && meta.build) || process.env.BROWSER_BUILD || 'unknown';
  const baseIndex = (() => { try { return JSON.parse(fs.readFileSync(BASELINE_INDEX, 'utf8')); } catch (e) { return null; } })();
  const selBase = (() => {
    if (!baseIndex || !Array.isArray(baseIndex.baselines)) return { why: 'no baseline-index.json: no baseline is selected' };
    const same = baseIndex.baselines.filter(b => b.platform === process.platform && b.browser === browser);
    const hit = same.find(b => b.build === BUILD);
    if (hit) return { entry: hit };
    if (!same.length) return { why: 'no baseline recorded for ' + process.platform + ' ' + browser + ' (this run is build ' + BUILD + '): the Director supplies it for this platform' };
    return { why: 'the baseline for ' + process.platform + ' ' + browser + ' is build ' + same.map(b => b.build).join(' / ') + ', this run is ' + BUILD + ': the comparison is refused' };
  })();
  const base = selBase.entry ? (() => { try { return JSON.parse(fs.readFileSync(path.join(__dirname, selBase.entry.file), 'utf8')); } catch (e) { return null; } })() : null;
  const bv = base && base.viewports && base.viewports[key] || null;
  const baseWhy = selBase.why || (!base ? 'the selected baseline could not be read' : (!bv ? 'the selected baseline has no ' + key : null));
  /* DIR-D288 (its own commit): the parked world point is the one THIS viewport's baseline records. The fixed
     (54,51) parked 390 at 54,51 while its baseline says 54,50, so S-02.matched could never pass there; 360, 400
     and 1400 carried the same offset. The baseline's own camera is the point both sides are measured from. */
  const PARK = bv && bv.camera && bv.camera.cx != null ? { cx: bv.camera.cx, cy: bv.camera.cy, z: bv.camera.z } : PARK_DEFAULT;
  const phone = vp.w <= 520;
  const fixtureKey = process.env.FIXTURE || (meta && meta.fixture) || 'mature';
  const fixture = FIXTURES[fixtureKey] ? FIXTURES[fixtureKey].file : FIXTURES.mature.file;

  let pass = 0, fail = 0, na = 0, inc = 0;
  const A = {};
  /* a planted run only has to reach the assertion its plant targets: ONLY scopes the rest out (clean twins
     always run the whole suite, so credit is still judged against a complete, green twin) */
  const ONLY = process.env.ONLY || '';
  const want = id => !ONLY || ONLY.startsWith(id);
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
        if (ox > 2 && oy > 2) out.push({ tag: e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (e.className ? '.' + String(e.className).split(' ').filter(Boolean).slice(0, 2).join('.') : ''), name: name(e).slice(0, 28), area: Math.round(ox * oy), rect: rect(e), permitted: !!(topLine && (e === topLine || topLine.contains(e))) || !!(dock && (e === dock || dock.contains(e))), banner: !!(window.__lsBannerEl && (e === window.__lsBannerEl || window.__lsBannerEl.contains(e))) });
      }
      out.sort((a, b) => b.area - a.area);
      return { aw, items: out };
    };
    /* the S-01 question is different: painted chrome that is NOT the allowed top line or dock */
    /* LS-Q2 (AUD-D210): a banner that has passed the transient qualification (expires automatically, does not intercept
       outside its own box, copied into the Journal once) is exempt from the permanent-chrome list ONLY. It still counts
       as painted obstruction for S-02 while it is up, and S-07 keeps its own placement, expiry and copy checks. */
    const chromeViolations = () => obstruction().items.filter(x => !x.permitted && !x.banner);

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

  /* LS-H07 / DIR-D175 §5: one legacy-action probe, used by BOTH the baseline capture on main and the candidate run,
     so the comparison is the same intervention from the same fixture — never __runSteps as a stand-in. */
  const legacyProbe = file => rq(async fx => {
    const J = JSON.stringify;
    const L = window.__ls;
    const sleep = ms => new Promise(r => setTimeout(r, ms));
    const restore = async () => {
      const txt = await (await fetch(fx)).text();
      const o = await Saves.open(txt);
      window.__save.restoreGame(o.g);
      await sleep(600);
      const p = document.getElementById('play'); if (p && p.getAttribute('aria-pressed') === 'true') p.click();
      /* deep time is UI state, not save state: return it to off so every action starts from the same place */
      const d = document.getElementById('frdt');
      for (let i = 0; i < 6 && d && d.getAttribute('aria-pressed') === 'true'; i++) { d.click(); await sleep(250); }
      await sleep(350);
    };
    const out = [];
    /* LS-R3-04: each action's own quantity, so "ran" means a legitimate intervention with its expected effect,
       not "the events were dispatched". */
    const snap = kind => {
      if (kind === 'speed') { const b = document.querySelector('#geoRow [data-g="10"]'); return b ? b.getAttribute('aria-pressed') : null; }
      if (kind === 'elev') { const e = window.__planet.elev; let s = 0; for (let i = 0; i < e.length; i++) s += e[i]; return +s.toFixed(2); }
      return [window.__planet.seaLevelM, +(window.__planet.p.ocean || 0).toFixed(4)].join();
    };
    const actions = [
      { id: 'deep-time', marker: 'speed', run: async () => { const d = document.getElementById('frdt'); if (!d) return false; d.click(); await sleep(600); return true; } },
      { id: 'raise-tile', marker: 'elev', run: async () => {
          const b = document.querySelector('[data-tool="raise"]'); if (!b) return false;
          b.click(); await sleep(350);
          const m = document.getElementById('map'); const r = m.getBoundingClientRect();
          const x = Math.round(r.left + r.width * 0.45), y = Math.round(r.top + r.height * 0.55);
          m.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, clientX: x, clientY: y, pointerId: 51, pointerType: 'touch', isPrimary: true, buttons: 1 }));
          m.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, cancelable: true, clientX: x, clientY: y, pointerId: 51, pointerType: 'touch', isPrimary: true, buttons: 0 }));
          await sleep(800); return true;
        } },
      { id: 'water-up', marker: 'water', run: async () => { const b = document.getElementById('waterup'); if (!b) return false; b.click(); await sleep(700); return true; } }
    ];
    for (const a of actions) {
      await restore();
      const before = L.authority();
      const markerBefore = snap(a.marker);
      const ran = await a.run();
      await sleep(200);
      const markerAfter = snap(a.marker);
      const after = L.authority();
      out.push({ id: a.id, marker: a.marker, markerBefore, markerAfter, effect: markerBefore !== markerAfter,
        ran, changed: J(before) !== J(after), before, after });
    }
    await restore();
    return out;
  }, file);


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
  /* LS-Q1: the shell changed where the camera happens to sit after load (50,52 here against 54,51 recorded), so the same
     point and zoom are set explicitly on whatever build is running, drawn, and read back until they hold. Both sides of
     the comparison are then measured from the same world point, and camOk requires exact equality. */
  const parkEq = c => !!c && c.cx === PARK.cx && c.cy === PARK.cy && c.z === PARK.z;
  const parkSet = () => rq(spec => {
    const c = window.__cam; if (!c) return null;
    c.cx = spec.cx; c.cy = spec.cy; c.z = spec.z; c.tz = spec.z;
    if (window.__draw) { try { window.__draw(); } catch (e) {} }
    return { cx: Math.round(c.cx), cy: Math.round(c.cy), z: +(+c.z).toFixed(3), tz: +(+(c.tz || 0)).toFixed(3) };
  }, PARK);
  const parkRead = () => rq(() => window.__cam ? { cx: Math.round(window.__cam.cx), cy: Math.round(window.__cam.cy), z: +(+window.__cam.z).toFixed(3), tz: +(+(window.__cam.tz || 0)).toFixed(3) } : null);
  for (let i = 0; i < 14 && !parkEq(parked); i++) { await parkSet(); await s(160); parked = await parkRead(); }
  if (!parkEq(parked)) log('PARK ' + J({ spec: PARK, measured: parked, ok: parkEq(parked) }));
  const via = await inject();
  const env = await rq(() => ({ vp: { w: innerWidth, h: innerHeight }, usable: window.__ls.usable(), dpr: devicePixelRatio,
    fonts: { faces: document.fonts ? document.fonts.size : 0, chakra: document.fonts ? document.fonts.check('500 16px "Chakra Petch"') : false },
    cam: window.__ls.cam(), hash: window.__ls.fp(), view: window.__sys ? window.__sys().view : null, welcome: window.__c3welcome || null }));
  /* base and bv are selected above, from baseline-index.json by platform and browser build (DIR-D288) */

  /* ---------------- baseline capture ---------------- */
  if (CAPTURE) {
    const shots = [];
    for (let i = 0; i < 3; i++) { shots.push(await rq(() => window.__ls.area())); await s(300); }
    const a = shots.reduce((x, y) => (y.pct > x.pct ? y : x), shots[0]);
    /* DIR-D289: a capture records what it was taken on, so the index can select it by platform and browser build and
       refuse it elsewhere. The runtime, the fixture's sha256 and the command ride with it. */
    const fixtureSha256 = (() => { try { return crypto.createHash('sha256').update(fs.readFileSync(path.join(ROOT, fixture))).digest('hex'); } catch (e) { return null; } })();
    const runtime = process.versions.bun ? 'bun ' + process.versions.bun : 'node ' + process.version;
    const cur = base || { sha: process.env.BUILD || cp.execSync('git rev-parse --short HEAD', { cwd: ROOT, encoding: 'utf8' }).trim(), fixture,
      capturedAt: new Date().toISOString(), platform: process.platform, browser, browserBuild: BUILD, runtime,
      fixtureSha256, command: process.env.LS_COMMAND || 'run-layout-shell.js', viewports: {} };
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
    const legacyAt = await legacyProbe(FIXTURES[fixtureKey] ? FIXTURES[fixtureKey].file : FIXTURES.mature.file);
    cur.viewports[key] = { viewport: key, browser, fixture, fixtureHash: world.hash, camera: parked, dpr: env.dpr, fonts: env.fonts,
      usable: env.usable, area: a, c3: k3cap, ca3: ca3cap, authority: authorityAt, legacy: legacyAt, chrome: await rq(() => window.__ls.chromeViolations().slice(0, 8)) };
    fs.writeFileSync(BASE, JSON.stringify(cur, null, 2) + '\n');
    /* the index entry is written with the capture, so the new file is selected only on the platform and build it came
       from. A capture of baseline-main.json on win32 rewrites its own entry and touches nothing else. */
    try {
      const idx = JSON.parse(fs.readFileSync(BASELINE_INDEX, 'utf8'));
      const file = path.basename(BASE);
      const entry = { file, platform: process.platform, browser, build: BUILD, runtime, sha: cur.sha,
        fixture, fixtureSha256: cur.fixtureSha256 || fixtureSha256, capturedAt: cur.capturedAt, command: cur.command };
      idx.baselines = (Array.isArray(idx.baselines) ? idx.baselines : []).filter(b => !(b.file === file && b.browser === browser));
      idx.baselines.push(entry);
      fs.writeFileSync(BASELINE_INDEX, JSON.stringify(idx, null, 2) + '\n');
      log('CAPTURE-INDEX ' + J(entry));
    } catch (e) { log('CAPTURE-INDEX-FAILED ' + String((e && e.message) || e)); }
    log('CAPTURE ' + J({ viewport: key, sha: cur.sha, area: a, camera: parked, applied: world.applied }));
    return { passed: 1, failed: 0, inconclusive: 0, notApplicable: 0, statuses: {}, assertions: A };
  }

  /* ================= planted controls: every plant is a real mutation (DIR-D175 §6) ================= */
  const plantFn = id => {
    const st = () => { const e = document.createElement('style'); e.id = 'ls-plant'; e.textContent = ''; document.head.appendChild(e); return e; };
    const css = t => { const e = document.getElementById('ls-plant') || st(); e.textContent += t; };
    const mk = (i, c) => { const d = document.createElement('div'); d.id = i; d.style.cssText = c; document.body.appendChild(d); return d; };
    const L = window.__ls;
    const done = (note, installed) => { window.__lsPlantInfo = { id, installed: installed !== false, note, at: performance.now() }; return note; };
    switch (id) {
      case 'panel': mk('ls-panel', 'position:fixed;left:8px;top:200px;width:180px;height:240px;z-index:4;background:rgba(20,40,60,.85);border:1px solid #3a6;border-radius:12px'); return done('a second permanent painted panel over the planet', !!document.getElementById('ls-panel'));
      case 'interceptor': { const d = mk('ls-interceptor', 'position:fixed;inset:0;z-index:6;background:transparent'); const t = document.elementFromPoint(Math.round(innerWidth / 2), Math.round(innerHeight / 2)); return done('a transparent interceptor over the planet', t === d); }
      case 'overlay70': { mk('ls-overlay', 'position:fixed;left:0;top:0;right:0;height:9%;z-index:2;background:rgba(10,20,30,.9);pointer-events:none'); return done('a painted, non-intercepting overlay covering 9% of the viewport', !!document.getElementById('ls-overlay')); }
      case 'overlayplus': { const m = document.getElementById('minimap'), k = document.querySelector('.fr-legbtn'); if (m) m.style.display = 'none'; if (k) k.style.display = 'none'; return done('the minimap and Key hidden (area up)', !!(m || k)); }
      /* LS-H01: a band sized from the CURRENT measurement so it lands between the floor and the margin:
         after the plant the area must stay >= 70 % but fail the +2 pp delta. Measured, not asserted. */
      case 'deltashort': {
        const a0 = L.area();
        const u = a0.usable && a0.usable.area ? a0.usable.area : (innerWidth * innerHeight);
        const target = Math.max(70.05, Math.min(70.6, (a0.pct == null ? 71 : Math.max(70.1, a0.pct - 1))));   /* ~1 pp short of the margin band */
        const loss = Math.max(0, (a0.pct - target) / 100) * u;
        const h = Math.max(2, Math.round(loss / Math.max(1, innerWidth)));
        mk('ls-delta', 'position:fixed;left:0;top:0;right:0;height:' + h + 'px;z-index:2;background:rgba(10,20,30,.9);pointer-events:none');
        const a1 = L.area();
        window.__lsPlantInfo = { id, installed: !!document.getElementById('ls-delta'), note: 'a painted band sized to land between the floor and the +2 pp margin', from: a0.pct, to: a1.pct, band: h };
        return window.__lsPlantInfo.note;
      }
      /* LS-H02/H08: force the exclusivity defect — two visible trays at once — instead of asking the dock to misbehave.
         If no tray can be opened on this build the plant reports not-installed, so the sweep says INVALID rather than
         crediting a mutation that never happened. */
      case 'twotrays': {
        const open = L.dockBtns.journal || L.dockBtns.time || L.dockBtns.atlas;
        if (!open) return done('no dock button to open a first tray', false);
        open.click();
        const iv = setInterval(() => {
          const t = L.openTray();
          if (!t || document.getElementById('ls-dup')) return;
          clearInterval(iv);
          const clone = t.cloneNode(true);
          clone.id = 'ls-dup'; clone.setAttribute('role', 'dialog'); clone.setAttribute('aria-label', 'Journal');
          clone.hidden = false; clone.removeAttribute('hidden'); clone.style.zIndex = '39';
          document.body.appendChild(clone);
          window.__lsPlantInfo.installed = true;
        }, 120);
        setTimeout(() => { if (!document.getElementById('ls-dup')) clearInterval(iv); }, 4000);
        window.__lsPlantInfo = { id, installed: false, note: 'a second tray cloned visible beside the open one', pending: true };
        return window.__lsPlantInfo.note;
      }
      case 'pinchlayer': { const d = mk('ls-pinchl', 'position:fixed;left:0;right:0;top:120px;bottom:0;z-index:30;background:transparent;touch-action:none'); d.addEventListener('pointerdown', e => e.stopPropagation(), true); d.addEventListener('pointermove', e => e.stopPropagation(), true); return done('a layer swallowing the two-finger gesture', true); }
      case 'postpinch': { let seen2 = false, pts = new Set(); window.addEventListener('pointerdown', e => { pts.add(e.pointerId); if (pts.size >= 2) seen2 = true; }, true); window.addEventListener('pointerup', e => { if (!seen2) return; seen2 = false; const t = document.elementFromPoint(Math.round(e.clientX), Math.round(e.clientY)); if (t) t.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, clientX: e.clientX, clientY: e.clientY })); }, true); return done('a click synthesised after the pinch ends', true); }
      /* LS-H08: the defect is a descent to the WRONG cell, and it is injected at the app's own zoom entry point
         (window.__zoomStep), so the descent really lands one cell over rather than a coordinate being nudged. */
      case 'secondcell': {
        if (typeof window.__zoomStep !== 'function') return done('no zoom entry point to redirect', false);
        const real = window.__zoomStep;
        window.__zoomStep = function (f, px, py) { return real.call(this, f, px == null ? px : px + Math.max(12, Math.round(innerWidth * 0.04)), py); };
        return done('the descent redirected one cell to the right', window.__zoomStep !== real);
      }
      /* LS-H08: a genuinely duplicate activation — the whole gesture is replayed, same point, fresh pointer id — not a
         stray pointerup with an unrelated id that a correct recogniser would ignore. */
      case 'dupact': {
        let armed = false;
        window.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') armed = true; }, true);
        window.addEventListener('pointerup', e => {
          if (!armed || e.pointerType === 'mouse') return;
          armed = false;
          const el = e.target, x = e.clientX, y = e.clientY;
          setTimeout(() => {
            try {
              el.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 900 + Math.round(Math.random() * 50), pointerType: 'touch', isPrimary: true, bubbles: true, cancelable: true, clientX: x, clientY: y, buttons: 1 }));
              el.dispatchEvent(new PointerEvent('pointerup', { pointerId: 900 + Math.round(Math.random() * 50), pointerType: 'touch', isPrimary: true, bubbles: true, cancelable: true, clientX: x, clientY: y, buttons: 0 }));
            } catch (err) {}
          }, 40);
        }, true);
        return done('every tap replayed once at the same point, a second genuine activation', true);
      }
      case 'earlyguard': { window.__fingerBusy = () => false; return done('the finger guard released early', window.__fingerBusy() === false); }
      case 'movedock': { let ticks = 0; window.__lsTickDock = () => { ticks++; if (ticks === 2 && L.dock) L.dock.style.transform = 'translateX(26px)'; }; return done('the dock moves 26 px between the clean and changed samples', typeof window.__lsTickDock === 'function'); }
      case 'banneroverdock': css('[role="status"],[aria-live]{position:fixed!important;left:8px!important;right:8px!important;bottom:0!important;top:auto!important;z-index:40!important}'); return done('the banner pinned over the dock', true);
      case 'staleadvice': { const el = document.getElementById('advicetext'); if (!el) return done('no advice line', false); const keep = el.textContent; new MutationObserver(() => { if (el.textContent !== keep) el.textContent = keep; }).observe(el, { childList: true, characterData: true, subtree: true }); return done('the advice frozen at its first value', true); }
      case 'thirdrefresh': { let n = 0; const el = document.getElementById('advicetext'); if (!el) return done('no advice line', false); const keep = el.textContent; new MutationObserver(() => { n++; if (n >= 3) el.textContent = 'Life is still in the sea.'; }).observe(el, { childList: true, characterData: true, subtree: true }); return done('the guidance reverting on the third refresh', true); }
      case 'a3false': css('@media (min-width:521px){.fr-time{min-height:220px!important}}'); return done('the desktop clock row grown by 114 px', true);
      case 'nocancel': css('[data-cf="no"],[data-oc="close"]{display:none!important}'); return done('the Cancel / Close control removed', true);
      case 'noop': { const p = document.getElementById('play'); if (!p) return done('no play control', false); p.addEventListener('click', e => { e.stopImmediatePropagation(); e.preventDefault(); }, true); return done('the play control made inert', true); }
      case 'jdup': { const iv = setInterval(() => { const t = L.openTray(); if (t && /journal/i.test(L.name(t)) && !t.querySelector('[data-lsdup]')) { const d = document.createElement('div'); d.setAttribute('data-lsdup', '1'); d.textContent = 'Copied into the journal'; t.appendChild(d); clearInterval(iv); } }, 120); return done('a duplicate Journal entry appended', true); }
      case 'bannernel': { const iv = setInterval(() => { const live = document.querySelectorAll('.fr-banner'); if (live.length === 1) window.__banner && window.__banner('kept alive', 'info'); }, 900); return done('a banner kept alive so it never expires', !!iv); }
      /* DIR-D249 §4: negative controls for the retiring tools and the placement group. PLANT=n01..n08, never in a tier;
         each must make its own check FAIL. */
      case 'n01': { css('[data-tray="experiment"] [data-danger="Kill species"]{display:none!important}'); return done('a retiring control hidden from its phone tray', !!document.querySelector('[data-danger="Kill species"]')); }
      case 'n02': { document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-danger="Kill species"]');
        if (!b || b.dataset.danger === 'asked') return; e.stopImmediatePropagation(); e.preventDefault(); }, true); return done("Kill species' confirmation blocked from opening", true); }
      case 'n03': { window.addEventListener('keydown', e => { if (e.key !== 'Escape') return; if (!document.querySelector('.fr-confirm')) return; e.stopImmediatePropagation(); e.preventDefault(); }, true); return done('Escape no longer closes the confirmation', true); }
      case 'n04': { document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-danger="Wipe out all life"]');
        if (!b || b.dataset.danger === 'asked') return; e.stopImmediatePropagation(); e.preventDefault(); }, true); return done("Wipe out all life's confirmation suppressed", true); }
      case 'n05': { /* capture on window stops the dialog's own bubble handler before it sees Tab, so the browser's
          default Tab runs and focus leaves the dialog: a trap that is not there cannot contain it. */
        window.addEventListener('keydown', e => { if (e.key !== 'Tab') return; if (!document.querySelector('.fr-confirm:not([hidden])')) return; e.stopImmediatePropagation(); }, true);
        return done('focus escapes the modal on Tab', true); }
      case 'n06': { const iv = setInterval(() => { const S = window.__lsShell; if (!S || S.__planted) return; S.__planted = 1; const t = S.setTray;
          S.setTray = n => { if (window.__planet) window.__planet.year += 3; return t(n); }; clearInterval(iv); }, 80);
        return done('authoritative state mutated during navigation', !!iv); }
      case 'n07': { const drop = () => { if (innerWidth > 700) { const t = document.getElementById('tools'); if (t) t.remove(); } };
        new MutationObserver(drop).observe(document.body, { childList: true, subtree: true }); drop(); return done('wide-screen restoration skipped', true); }
      /* DIR-D287/DIR-D288: hide the status line on the return to Region. Armed by the first Ground reading, so
         the zoom-in is measured honestly and only the zoom-out is broken. S-13.region.status must fail. */
      case 'n09': {
        const iv = setInterval(() => {
          const top = document.getElementById('lstopl'), el = document.getElementById('scalebar');
          if (!top || !el) return;
          clearInterval(iv);
          const m = window.__lsPlantInfo = { id, installed: true, fired: 0, armed: false, note: 'the top line hidden on the return to Region' };
          setInterval(() => {
            const t = el.textContent || '';
            if (/^Ground/.test(t)) m.armed = true;
            else if (m.armed && /^Region/.test(t) && !top.hidden) { top.hidden = true; top.style.display = 'none'; m.fired++; }
          }, 80);
        }, 80);
        return 'the top line hidden on the return to Region'; }
      case 'bannerpin': { /* DIR-D260: a banner that never expires. It is appended to the product's own banner host and
          re-appended if anything removes it, so the queue is untouched and the element simply stays. */
        const pin = () => { const host = document.querySelector('.fr-banners'); if (!host || host.querySelector('[data-plant-pin]')) return;
          const d = document.createElement('div'); d.className = 'fr-banner goal in'; d.dataset.plantPin = '1';
          d.textContent = 'Goal reached: planted banner that never expires'; host.appendChild(d); };
        pin(); new MutationObserver(pin).observe(document.body, { childList: true, subtree: true });
        return done('a banner that never expires', true); }
      /* DIR-D266 S12-R01: a mutation to a record the OLD oracle never sampled — one settlement's population — made only
         while the wide screen is up, so the two phone boundaries are clean and the desktop boundary must catch it. */
      case 'snapsettle': {
        let fired = 0;
        const iv = setInterval(() => {
          if (innerWidth < 700) return; const P = window.__planet; const st = ((P && P.settlements) || [])[0];
          if (!st) return; st.pop = (st.pop || 0) + 1; fired++;
          if (window.__lsPlantInfo) { window.__lsPlantInfo.fired = fired; window.__lsPlantInfo.installed = true; }
        }, 400);
        window.__lsPlantInfo = { id, installed: true, pending: true, fired: 0, timer: !!iv,
          note: 'one settlement field mutated while the wide screen is up (dormant on a phone, as the check needs)' };
        return window.__lsPlantInfo.note; }
      /* DIR-D269 AUTH-R01: the world is resumed as the wide screen comes up, so the desktop reading is taken unpaused.
         The pause is a PREREQUISITE of the verdict, so p9 must refuse the reading, not compare two of them. */
      case 'resumeboundary': {
        const iv = setInterval(() => { if (innerWidth < 700) return; const p = document.getElementById('play');
          if (p && p.getAttribute('aria-pressed') !== 'true') { p.click(); clearInterval(iv); } }, 120);
        return done('the world resumed as the wide screen comes up', !!iv); }
      /* DIR-D269 AUTH-R01: a CAPTURED setting changes at the desktop boundary (the deep-time speed), while the world itself
         is untouched. The settings hash is part of the capture identity, so p9 must catch it. */
      case 'settingsdrift': {
        const iv = setInterval(() => { if (innerWidth < 700 || !window.__setSpeed || !window.__speed) return;
          const cur = window.__speed(); window.__setSpeed(cur === 1 ? 4 : 1); clearInterval(iv); }, 150);
        return done('a captured setting changed at the desktop boundary', !!iv); }
      /* DIR-D269 S12-R02: the wide screen mounts a DIFFERENT node carrying the same id (the original is replaced by its
         clone), so "same element across the resize" must fail even though the id is unique and connected. */
      case 'deskswap': {
        const iv = setInterval(() => { if (innerWidth < 700) return; const t = document.getElementById('tools');
          if (!t || t.dataset.plantSwapped) return; const c = t.cloneNode(true); c.dataset.plantSwapped = '1';
          t.parentElement.replaceChild(c, t); clearInterval(iv); }, 150);
        return done('the wide screen mounts a different node with the same id', !!iv); }
      case 'n08': { document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-danger="Kill species"]');
        if (!b || b.dataset.danger === 'asked') return; e.stopImmediatePropagation(); e.preventDefault();
        const l = b.dataset.danger; b.dataset.danger = 'asked'; try { b.click(); } finally { b.dataset.danger = l; } }, true); return done('Kill species arms directly, with no confirmation', true); }
      case 'focuswrong': { const iv = setInterval(() => { const m = L.V('[role="dialog"][aria-modal="true"]')[0]; if (m && m.contains(document.activeElement)) document.body.focus(); }, 80); return done('focus pulled out of the modal', !!iv); }
      case 'notrap': { window.addEventListener('keydown', e => { if (e.key === 'Tab') { e.preventDefault(); document.body.focus(); } }, true); return done('Tab taken out of the modal', true); }
      case 'cancelacts': { window.addEventListener('click', e => { const no = e.target.closest && e.target.closest('[data-cf="no"]'); if (no) no.dataset.cf = 'yes'; }, true); return done('Cancel announcing itself as the confirm, so the app commits what it should not', true); }
      case 'escapefail': { window.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopImmediatePropagation(); e.preventDefault(); } }, true); return done('Escape swallowed', true); }
      /* LS-H07/H08: RNG-only, and armed by S-10 immediately before its containment loop, so the draw falls inside the
         measured window instead of long before the starting snapshot. */
      case 'rngtray': {
        let fired = false;
        window.__lsArmRng = () => { window.__lsRngArmed = true; };
        const iv = setInterval(() => {
          if (fired || !window.__lsRngArmed) return;
          const t = (window.__ls && window.__ls.openTray && window.__ls.openTray()) || document.querySelector('[role="dialog"][aria-label*="journal" i], [data-tray]');
          if (!t) return;
          fired = true; window.__lsRngFired = true;
          if (window.__planet && window.__planet.rand) window.__planet.rand();
        }, 60);
        return done('a tray open inside the measured window that consumes one RNG draw', typeof window.__lsArmRng === 'function');
      }
      case 'energygrant': { const iv = setInterval(() => { const t = L.openTray(); if (t && window.__grant) { window.__grant(1); clearInterval(iv); } }, 150); return done('a tray open that changes energy', true); }
      case 'toolbarclip': css('.fr-dock,[data-dock]{bottom:-40px!important}'); return done('the dock pushed into the safe area', true);
      case 'pathcount': { const d = L.V('[data-danger]')[0]; if (d) { d.style.display = 'none'; return done('one confirmation path made unreachable', true); } return done('no destructive path to hide', false); }
      case 'capmissing': { const b = L.V('[data-tool][data-need]')[0]; if (!b) return done('no capability-gated control', false); delete b.dataset.need; b.classList.remove('locked'); return done('a capability restriction removed', !b.dataset.need); }
      /* DIR-D288: a different world's fingerprint, so S-02.matched sees a fixture hash the baseline never recorded.
         The product's own identity call is the one the check reads, so the plant replaces that call. */
      case 'wrongfixture': { if (!window.Saves || !Saves.fingerprint) return done('no fingerprint API', false);
        Saves.fingerprint = () => ({ hash: 'planted-wrong-fixture-0000' });
        return done('the save fingerprint naming a world that was not loaded', true); }
      /* DIR-D288: the Journal check reads the subject the row's click actually opens (Story.show / Story.whyById),
         never Story.whyForText, so the plant must redirect that path — or the sweep would credit a plant that
         cannot bite the new oracle. */
      case 'whywrong': { if (!window.Story || !Story.show) return done('no Story API', false);
        const first = (Story.candidates(window.__planet) || [])[0];
        if (!first) return done('no candidate subject to open instead', false);
        const realShow = Story.show, realById = Story.whyById;
        Story.show = function (sub, text) { return realShow.call(this, first, text); };
        if (realById) Story.whyById = function (lid, text) { return realShow.call(this, first, text); };
        return done('every Why? opening the same first subject', true); }
      /* DIR-D288: a Why? that swallows its click and opens nothing: the new check must fail a row whose answer is
         missing, not pass it on the strength of the previous row's card. */
      case 'whydead': { const list = document.getElementById('ls-journal-list');
        if (!list) return done('no Journal list to make inert', false);
        list.addEventListener('click', e => { const b = e.target.closest && e.target.closest('.ls-why');
          if (b) { e.stopImmediatePropagation(); e.preventDefault(); } }, true);
        return done('a Why? that opens nothing', true); }
      /* LS-H08: the minimap really flies to the centre, on the event the app uses (pointerdown AND click), in capture. */
      case 'minimapwrong': {
        const m = document.getElementById('minimap') || document.querySelector('.fr-atlas canvas');
        if (!m) return done('no minimap', false);
        const centre = ev => { ev.stopImmediatePropagation(); ev.preventDefault(); try { if (window.__cam) { window.__cam.cx = window.__planet.W / 2; window.__cam.cy = window.__planet.H / 2; } } catch (e) {} try { window.__camGo && window.__camGo(); } catch (e) {} };
        m.addEventListener('pointerdown', centre, true);
        m.addEventListener('click', centre, true);
        return done('the minimap always flying to the centre, on pointerdown and click', true);
      }
      case 'initmissing': { const host = document.querySelector('#mapui,[data-mapui]') || document.querySelector('#world'); if (!host) return done('no mapui host', false); host.innerHTML = ''; return done('the mapui panels emptied', !host.children.length); }
      case 'longpressdbl': { window.addEventListener('pointerup', e => { if (e.pointerType === 'mouse') return; const t = e.target.closest && e.target.closest('[data-dock] button, .fr-dock button, [role="tab"]'); if (t) setTimeout(() => t.click(), 30); }, true); return done('an extra click after a dock press', true); }
      case 'nopan': { window.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') e.stopImmediatePropagation(); }, true); return done('the pan taken out of the pointer stream', true); }
      case 'rewriteadvice': { setInterval(() => { const t = document.getElementById('advicetext'); if (t) t.textContent = t.textContent + '\u00a0'; }, 120); return done('the advice rewritten under a finger', true); }
      default: return done('unknown plant: ' + id, false);
    }
  };
  /* LS-H08: a plant lives in the page, so every real reload needs it re-installed or the defect silently disappears */
  const installPlant = () => (PLANT ? rq(plantFn, PLANT) : Promise.resolve(null));
  let plantResult = await installPlant();
  if (PLANT) { await page.waitForTimeout(400); await inject(); }

  const plantInfo = PLANT ? await rq(() => window.__lsPlantInfo || { id: null, installed: false, note: 'no plant info' }) : null;



  if (process.env.INSTALL_AUDIT === '1' && PLANT) {
    await installPlant();
    const info = await rq(() => window.__lsPlantInfo || { id: null, installed: false, note: 'no plant info' });
    log(`PLANT-INSTALL ${J({ plant: PLANT, info })}`);
    console.log(`INSTALL ${PLANT} ${info.installed ? 'installed' : 'NOT-INSTALLED'} ${info.note || ''}`);
    return { passed: 0, failed: 0, inconclusive: 0, notApplicable: 0, statuses: {}, assertions: A, plant: info, code: info.installed ? 0 : 2 };
  }

  /* ================= S-01 — permanent chrome is the top line and the dock only ================= */
  /* LS-Q4 (AUD-D210): the mandatory armed exercise is consolidated into S-03. S-01 keeps its mapping to that evidence;
     the aggregate is evaluated after S-03, and an eligible fixture can never answer N/A. */
  let armedEvidence = null;
  /* LS-Q2 (AUD-D210): a qualifying transient banner is exempt from the permanent-chrome list. Qualification is observed,
     not assumed: it must expire on its own, must not intercept outside its own box, and must be copied into the Journal
     exactly once. Only then is its element excluded (window.__lsBannerEl). Anything unqualified stays a violation. */
  const bannerQ = await rq(async () => {
    const L = window.__ls;
    const sleep = ms => new Promise(r => setTimeout(r, ms));
    const candidates = () => L.V('[role="status"],[aria-live]').filter(e => e !== L.dock && e !== L.topLine && !(L.topLine && L.topLine.contains(e)) && (e.textContent || '').trim());
    const host = candidates().sort((a, b) => (a.textContent || '').trim().length - (b.textContent || '').trim().length)[0] || null;
    if (!host) return { qualifies: false, why: 'no transient banner present' };
    /* a live region is often the host: the banner is the painted element inside it, and ONLY that element may be exempt.
       A host-wide exemption would cover every later banner as well, including one that never expires. */
    /* descend only through wrappers that carry no text of their own: a banner's own text is the message, and the Why?
       button inside it must never become the element under test (it did once, and matched every Journal row). */
    const leaf = e => { let n = e; for (;;) { const kids = [...n.children].filter(k => (k.textContent || '').trim()); const own = [...n.childNodes].some(x => x.nodeType === 3 && x.textContent.trim().length); if (kids.length === 1 && !own) { n = kids[0]; continue; } return n; } };
    const cand = leaf(host);
    const txt = (cand.textContent || '').replace(/\s+/g, ' ').trim();
    const r = cand.getBoundingClientRect();
    const at = (x, y) => { const t = document.elementFromPoint(Math.round(x), Math.round(y)); return { x: Math.round(x), y: Math.round(y), hit: t ? (t.tagName.toLowerCase() + (t.id ? '#' + t.id : '')) : null, mine: !!(t && (t === cand || cand.contains(t))) }; };
    const pts = [at(r.left + r.width / 2, r.top - 6), at(r.left + r.width / 2, r.bottom + 6), at(r.left - 6, r.top + r.height / 2), at(r.right + 6, r.top + r.height / 2)];
    const outside = pts.every(p => !p.mine);
    /* copied into the Journal exactly once */
    let copies = null;
    try {
      const j = document.querySelector('.ls-dockbtn[data-dock="journal"]');
      if (j) {
        j.click(); await sleep(280);
        const rows = [...document.querySelectorAll('#ls-journal-list li')].map(e => (e.textContent || '').replace(/\s+/g, ' '));
        copies = rows.filter(t => t.includes(txt)).length;
        const t = [...document.querySelectorAll('.ls-tray')].find(e => !e.hidden) || document.getElementById('sheet');
        const x = t && (t.querySelector('.ls-x') || t.querySelector('.fr-close'));
        if (x) x.click(); else document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        await sleep(220);
      }
    } catch (e) { copies = null; }
    /* expires automatically inside a bounded observation window */
    let expired = false, waited = 0;
    for (; waited < 8000; waited += 250) {
      await sleep(250);
      const again = candidates().find(e => (e.textContent || '').includes(txt)) || null;
      if (!again || !again.isConnected || again.getClientRects().length === 0) { expired = true; break; }
    }
    const qualifies = !!(outside && expired && copies === 1);
    /* LS-Q2: the exemption is by OBSERVED transience, not by a banner class. One banner of this kind (tag + first class,
       inside a live region) was seen to expire, so a banner of the same kind that is up when the chrome is read is exempt.
       A banner that never expires fails the observation above, so its class is never exempt — which is the ruling's bar. */
    const sig = cand.tagName + (cand.classList && cand.classList[0] ? '.' + cand.classList[0] : '');
    /* LS-Q2: the exemption is by this element, not by its class. A later banner is a different element and must pass the
       qualification on its own; otherwise a banner that never expires would be exempt for sharing a class. */
    window.__lsBannerEl = qualifies ? cand : null;
    return { qualifies, signature: sig, text: txt.slice(0, 60), why: qualifies ? 'expires, does not intercept outside its own box, copied once'
      : (!outside ? 'intercepts outside its own box' : !expired ? 'did not expire inside 8 s' : 'journal copies: ' + copies),
      rect: { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }, outside, expired, copies, waited, pts };
  });
  await rq(async () => {
    const L = window.__ls, sleep = ms => new Promise(r => setTimeout(r, ms));
    const pl = document.getElementById('play'); if (pl && pl.getAttribute('aria-pressed') === 'true') { pl.click(); await sleep(250); }
    for (let i = 0; i < 13; i++) {
      const up = L.V('[role="status"],[aria-live]').filter(e => e !== L.dock && e !== L.topLine && !(L.topLine && L.topLine.contains(e)) && (e.textContent || '').trim() && e.getClientRects().length);
      if (!up.length) return { cleared: true, waitedMs: i * 700 };
      await sleep(700);
    }
    return { cleared: false };
  });
  /* DIR-D239: a banner from the queue can surface AFTER the clearing wait, so the sample waits it out and reads again.
     The banner is never exempted by class: a banner that does not expire keeps the violation and fails the check. */
  /* DIR-D260: the census is taken at a moment this check controls — the game paused through the real Play control, and
     the banner queue drained — because on a mature world the queue keeps a message up almost continuously and a
     transient goal banner then reads as permanent chrome. Pausing stops new goals; the wait lets what is already queued
     expire. A banner that never expires is still in the census and still fails. */
  /* DIR-D262 A, corrected by DIR-D266 S01-R01: the drain bound is derived from the queue that actually exists, not a
     flat timeout. frame.js keeps at most three messages (`if (queue.length > 2) queue.shift()`) AND shows one, so four
     banners can be outstanding; each is held for at most 5.2 s (the Why? hold) plus a 260 ms fade, and each removal
     waits for the lift, so the bound is 4 × (hold + removal) + 1500 ms of headroom = 23,340 ms. */
  const QUEUE_CAP = 4, BANNER_HOLD_MS = 5200, BANNER_OUT_MS = 260;
  const DRAIN_BOUND_MS = QUEUE_CAP * (BANNER_HOLD_MS + BANNER_OUT_MS) + 1500;
  const pausedForCensus = await rq(() => { const b = document.getElementById('play'); if (!b) return { found: false };
    const was = b.getAttribute('aria-pressed') === 'true'; if (was) b.click();
    return { found: true, wasPlaying: was, nowPaused: b.getAttribute('aria-pressed') !== 'true' }; });
  const drainStart = Date.now();
  const drained = await rq(async bound => { const sleep = ms => new Promise(r => setTimeout(r, ms));
    const t0 = performance.now();
    while (performance.now() - t0 < bound) { if (![...document.querySelectorAll('.fr-banner')].filter(e => e.getClientRects().length).length) return { drained: true, waitedMs: Math.round(performance.now() - t0) };
      await sleep(250); }
    return { drained: false, waitedMs: Math.round(performance.now() - t0), stillUp: [...document.querySelectorAll('.fr-banner')].filter(e => e.getClientRects().length).map(e => (e.textContent || '').slice(0, 40)) }; }, DRAIN_BOUND_MS);
  /* every census read happens while paused, including the retries */
  let chrome = await rq(() => window.__ls.chromeViolations());
  const censusRounds = [{ round: 0, n: chrome.length }];
  for (let round = 1; round < 4 && chrome.some(v => /\bfr-banner\b/.test(v.tag)) /* DIR-D266 S01-R01: the old pattern carried a literal backspace, so this retry never ran */; round++) {
    await rq(async bound => { const sleep = ms => new Promise(r => setTimeout(r, ms)); const t0 = performance.now();
      while (performance.now() - t0 < bound) { if (![...document.querySelectorAll('.fr-banner')].filter(e => e.getClientRects().length).length) return true; await sleep(250); }
      return false; }, DRAIN_BOUND_MS);
    chrome = await rq(() => window.__ls.chromeViolations());
    censusRounds.push({ round, n: chrome.length });
  }
  /* put the play state back exactly as it was found, and prove it */
  const restored = await rq(was => { const b = document.getElementById('play'); if (!b) return { playing: null, want: was ? 'playing' : 'paused' };
    if (was && b.getAttribute('aria-pressed') !== 'true') b.click();
    return { playing: b.getAttribute('aria-pressed') === 'true', want: was ? 'playing' : 'paused' }; }, !!(pausedForCensus && pausedForCensus.wasPlaying));
  assert('S-01.censusPause', phone ? !!(pausedForCensus && pausedForCensus.found && pausedForCensus.nowPaused === true) : null,
    J({ pausedForCensus, note: 'the census is only meaningful if the pause through the real Play control actually took' }));
  assert('S-01.censusDrain', phone ? !!(drained && drained.drained === true) : null,
    J({ drained, boundMs: DRAIN_BOUND_MS, queueCap: QUEUE_CAP, holdMs: BANNER_HOLD_MS, waited: Date.now() - drainStart,
      note: 'a drain that times out leaves the setup invalid: the queue is capacity × hold + removal' }));
  assert('S-01.censusRestore', phone ? !!(restored.playing === (restored.want === 'playing')) : null,
    J({ restored, rounds: censusRounds, note: 'the play state is put back exactly as it was found' }));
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
  assert('S-01.chrome', phone ? (drained && drained.drained === true) && chrome.length === 0 : null, J({ violations: chrome.slice(0, 10), n: chrome.length, allowed: allowedNames, plant: PLANT || null }));
  assert('S-01.grid', phone ? grid1.n === 0 : null, J({ interceptors: grid1.bad, n: grid1.n, allowed: allowedNames }));

  /* ================= S-02 — usable viewport, all painted obstruction, floor and margin ================= */
  /* LS-Q2: S-02 measures the settled screen with no transient message present (Amendment A-1). The wait is bounded and
     its outcome is recorded rather than assumed. */
  const transient = await rq(async () => {
    const L = window.__ls, sleep = ms => new Promise(r => setTimeout(r, ms));
    const up = () => L.V('[role="status"],[aria-live]').filter(e => e !== L.dock && e !== L.topLine && (e.textContent || '').trim())[0] || null;
    for (let i = 0; i < 48; i++) { if (!up()) return { present: false, waitedMs: i * 150 }; await sleep(150); }
    return { present: true, waitedMs: 7200 };
  });
  /* LS-Q1: the park is re-asserted immediately before the measurement, so a smoothing loop cannot drift it */
  await parkSet(); await s(260); parked = await parkRead();
  /* DIR-D288: the fixture identity is read here, AFTER the plants installed, so a plant that changes the product's
     own fingerprint is seen by THIS row. (The world load happens before plants by design; the earlier reading is
     kept as worldHash for the detail.) */
  const liveFp = await rq(() => { try { return window.Saves && Saves.fingerprint ? Saves.fingerprint(window.__save.snapshotGame()).hash : null; } catch (e) { return null; } });
  const shots = [];
  for (let i = 0; i < 3; i++) { shots.push(await rq(() => window.__ls.area())); await s(300); }
  const a2 = shots.reduce((x, y) => (y.pct > x.pct ? y : x), shots[0]);
  const camOk = parkEq(parked) && !!(bv && bv.camera) && parked.cx === bv.camera.cx && parked.cy === bv.camera.cy && parked.z === bv.camera.z;
  /* a baseline captured before LS-H01 records no usable source, so that clause only bites on a re-captured baseline */
  const envOk = !!(bv && bv.browser === browser && bv.dpr === env.dpr && (!bv.usable || bv.usable.source === env.usable.source) && (!bv.fonts || bv.fonts.faces === env.fonts.faces));
  assert('S-02.matched', phone ? (baseWhy ? null : !!(world.applied && bv && bv.fixtureHash === liveFp && camOk && envOk)) : null,
    J({ applied: world.applied, baseWhy, fixtureHash: liveFp, worldHash: world.hash, baseFixtureHash: bv && bv.fixtureHash, park: PARK, parkOk: parkEq(parked), camera: parked, baseCamera: bv && bv.camera, camOk, transient,
      env: { browser, dpr: env.dpr, usable: env.usable.source, faces: env.fonts.faces }, baseEnv: bv ? { browser: bv.browser, dpr: bv.dpr, usable: bv.usable && bv.usable.source, faces: bv.fonts && bv.fonts.faces } : null, envOk }));
  assert('S-02.floor', phone ? a2.pct >= FLOOR : null, J({ pct: a2.pct, floor: FLOOR, usable: a2.usable, world: a2.world, covered: a2.covered, permitted: a2.permitted, plant: PLANT || null }));
  assert('S-02.delta', phone ? (baseWhy ? null : !!(bv && bv.area) && a2.pct >= bv.area.pct + MARGIN_PP) : null,
    J({ pct: a2.pct, baseWhy, baselinePct: bv && bv.area && bv.area.pct, marginPp: MARGIN_PP, plant: PLANT || null }));
  check('S-02 the usable viewport is ≥ 70 % unobstructed and ≥ 2 pp above the matched PHONE-FIT baseline', ['S-02.matched', 'S-02.floor', 'S-02.delta'], J({ area: a2, baseline: bv && bv.area || null }));
  if (!phone) notApplicable('S-01', 'S-01 is the phone contract (≤ 520 px); the desktop contract is S-11');
  if (!phone) notApplicable('S-02', 'phone contract');

  /* ================= S-03 — every ordered tray transition, 30 pairs (DIR-D175 §4) ================= */
  if (!phone) notApplicable('S-03', 'phone contract');
  else {
    const TRAYS = ['time', 'journal', 'atlas', 'world', 'place', 'experiment'];
    /* LS-Q3 (AUD-D210): Place has no dock button and must not get one. Each tray is reached the way a player reaches it:
       the dock for Time/Journal/Atlas/Experiment, the top line for World, and a REAL tap on the map for Place. All 30
       ordered transitions are kept, and a Place transition also has to show the place's own subject. */
    const L3 = await (async () => {
      const sleep = ms => page.waitForTimeout(ms);
      const open = async n => {
        if (n === 'place') {
          const pt = await rq(() => {
            const cv = document.getElementById('map') || document.getElementById('map3d');
            if (!cv) return null;
            const r = cv.getBoundingClientRect();
            for (let y = Math.round(r.top) + 70; y < r.bottom - 70; y += 29) for (let x = Math.round(r.left) + 24; x < r.right - 24; x += 37) {
              const t = document.elementFromPoint(x, y);
              if (t && (t === cv || cv.contains(t))) return { x, y };
            }
            return null;
          });
          if (!pt) return { ok: false, why: 'no clear map point to tap' };
          try { await page.touchscreen.tap(pt.x, pt.y); } catch (e) { await page.mouse.click(pt.x, pt.y); }
          await sleep(520);
          return { ok: true, route: 'map tap', point: pt };
        }
        const how = await rq(name => {
          const L = window.__ls;
          const b = name === 'world' ? document.querySelector('[data-topline]') : (L.dockBtns[name] || null);
          if (!b) return { ok: false, why: 'no opener for ' + name };
          b.click();
          return { ok: true, route: name === 'world' ? 'top line' : 'dock' };
        }, n);
        await sleep(300);
        return how;
      };
      const state = async n => rq(name => {
        const L = window.__ls;
        const els = L.V('[role="dialog"],[role="region"],[data-tray]').filter(e => L.vis(e) && !(L.dock && L.dock.contains(e)));
        const names = els.map(e => L.name(e).toLowerCase());
        const hit = els.find(e => (e.dataset && String(e.dataset.tray || '').toLowerCase() === name) || new RegExp('^' + name + '(\\b|$)', 'i').test(L.name(e))) || null;
        const body = hit ? (hit.querySelector('.ls-traybody, .fr-sheetbody') || hit) : null;
        const subject = body ? (body.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 90) : null;
        return { names, hit: !!hit, subject: subject || null };
      }, n);
      const anyTray = () => rq(() => { const L = window.__ls; return L.V('[role="dialog"],[role="region"],[data-tray]').filter(e => L.vis(e) && !(L.dock && L.dock.contains(e))).length; });
      const closeAll = async () => {
        for (let i = 0; i < 10; i++) {
          if (!(await anyTray())) break;
          await rq(() => {
            const L = window.__ls, t = L.V('[role="dialog"],[role="region"],[data-tray]').filter(e => L.vis(e) && !(L.dock && L.dock.contains(e)))[0];
            if (!t) return;
            const x = [...t.querySelectorAll('button')].find(e => /^(close|×|✕|done)/i.test(L.name(e)));
            if (x) x.click(); else document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
          });
          await sleep(180);
        }
      };
      await closeAll();
      const offered = await rq(() => {
        const L = window.__ls;
        return !!(L.dock && (L.dockBtns.time || document.querySelector('.ls-dockbtn[data-dock="time"]')));
      });
      if (!offered) return { offered: false, dock: await rq(() => !!document.querySelector('.ls-dock')), trays: [] };
      const results = [], closePaths = [];
      let multi = 0, bad = 0;
      for (const a of TRAYS) for (const b of TRAYS) {
        if (a === b) continue;
        await closeAll();
        const oa = await open(a);
        if (!oa.ok) { results.push({ a, b, why: oa.why || 'no opener for ' + a }); bad++; continue; }
        const v1 = await state(a);
        if (v1.names.length > 1) multi++;
        const subjA = a === 'place' ? !!(v1.subject && v1.subject.length > 3) : null;
        const ob = await open(b);
        if (!ob.ok) { results.push({ a, b, why: ob.why || 'no opener for ' + b, routeA: oa.route }); bad++; continue; }
        const v2 = await state(b);
        if (v2.names.length > 1) multi++;
        const subjB = b === 'place' ? !!(v2.subject && v2.subject.length > 3) : null;
        const gotA = v1.hit, gotB = v2.hit, aGone = !v2.names.some(s => s.includes(a));
        if (!(gotA && gotB && aGone && (subjA === null || subjA) && (subjB === null || subjB))) bad++;
        results.push({ a, b, routeA: oa.route, routeB: ob.route, gotA, gotB, aGone, subjA, subjB,
          subjectA: a === 'place' ? v1.subject : undefined, subjectB: b === 'place' ? v2.subject : undefined, v1: v1.names, v2: v2.names });
      }
      /* three close paths, each first establishing a visible tray */
      for (const how of ['x', 'escape', 'toggle']) {
        await closeAll();
        const o = await open('time');
        const established = !!(o.ok && (await state('time')).hit);
        if (how === 'x') await rq(() => { const t = [...document.querySelectorAll('.ls-tray')].find(e => !e.hidden); const x = t && t.querySelector('.ls-x'); if (x) x.click(); });
        else if (how === 'escape') await rq(() => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })));
        else await open('time');
        await sleep(340);
        closePaths.push({ how, established, closed: !(await anyTray()) });
      }
      /* focus in and back */
      await closeAll();
      const focus = await rq(async () => {
        const L = window.__ls, sleep = ms => new Promise(r => setTimeout(r, ms));
        const b = L.dockBtns.journal || L.dockBtns.time;
        if (!b) return { offered: false };
        b.focus(); b.click(); await sleep(320);
        const t = L.V('[role="dialog"],[role="region"],[data-tray]').filter(e => L.vis(e) && !(L.dock && L.dock.contains(e)))[0] || null;
        const inside = !!(t && t.contains(document.activeElement));
        const x = t && (t.querySelector('.ls-x') || t.querySelector('.fr-close'));
        if (x) x.click(); else document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        await sleep(340);
        const back = document.activeElement === b || (L.dock && L.dock.contains(document.activeElement));
        return { offered: true, inside, back };
      });
      await closeAll();   /* hand a resting screen to S-04/S-05: this walk ends on whatever tray its last pair opened */
      return { offered: true, results, bad, pairs: results.length, multi, closePaths, focus, dock: true, placeFocus: 'the map destination after a Place tap is the opener, recorded per row' };
    })();
    if (!L3.offered) {
      assert('S-03.pairs', false, J({ why: 'there is no dock to open a tray from', dock: L3.dock, plant: PLANT || null }));
      assert('S-03.one', false, J({ why: 'no dock' }));
      assert('S-03.close', false, J({ why: 'no dock' }));
      assert('S-03.focus', false, J({ why: 'no dock' }));
    } else {
      assert('S-03.pairs', L3.pairs === 30 && L3.bad === 0, J({ pairs: L3.pairs, bad: L3.bad, firstBad: (L3.results || []).filter(r => !(r.gotA && r.gotB && r.aGone)).slice(0, 4) }));
      assert('S-03.one', L3.multi === 0, J({ stepsOverOne: L3.multi, note: 'checked at every transition, not only at the end of the walk' }));
      assert('S-03.close', (L3.closePaths || []).length === 3 && L3.closePaths.every(c => c.established && c.closed), J(L3.closePaths));
      assert('S-03.focus', !!(L3.focus && L3.focus.offered && L3.focus.inside && L3.focus.back), J(L3.focus));
    }
    /* LS-F03 / freeze notes: armed exposure is MANDATORY on an eligible fixture — offering nothing is a failure.
       LS-Q4 (AUD-D210): this is the ONE armed exercise. It also closes every tray before the armed state is read, because
       the armed notice must be dock chrome, not tray content; S-01.armed maps to this same record. */
    const armed = await rq(async () => {
      const L = window.__ls;
      const sleep = ms => new Promise(r => setTimeout(r, ms));
      const tabs = L.V('[data-tab],.fr-icon');
      for (const t of tabs) { if (/tools/i.test(L.name(t))) { t.click(); await sleep(280); break; } }
      const armables = L.V('[data-tool][aria-pressed="false"], .fr-tool[aria-pressed="false"]').filter(b => b.dataset.tool && b.dataset.tool !== 'inspect');
      if (!armables.length) return { offered: false, why: 'no non-inspect tool to arm on this fixture' };
      const armBtn = armables[0];
      armBtn.click(); await sleep(340);
      /* every tray closed: the armed notice rides on the dock, so it has to survive the tray going away */
      const tray = [...document.querySelectorAll('.ls-tray')].find(e => !e.hidden) || null;
      const tx = tray && (tray.querySelector('.ls-x') || tray.querySelector('.fr-close'));
      if (tx) tx.click();
      else { const sh = document.getElementById('sheet'); const c = sh && !sh.hidden && sh.querySelector('.fr-close'); if (c) c.click(); }
      await sleep(340);
      const pressed = [...document.querySelectorAll('[data-tool][aria-pressed="true"], .fr-tool[aria-pressed="true"]')].filter(b => b.dataset.tool && b.dataset.tool !== 'inspect');
      const state = document.querySelector('.fr-arm, [data-armed], #armed');
      const shown = !!(state && !state.hidden && state.getClientRects().length > 0);
      const cancel = state && [...state.querySelectorAll('button')].find(b => /cancel|stop/i.test(L.name(b))) || L.btn().find(b => /^cancel$/i.test(L.name(b)));
      const r = cancel ? L.rect(cancel) : null;
      const named = state ? ((state.querySelector('.fr-arm-t') || state).textContent || '').replace(/\s+/g, ' ').trim().slice(0, 70) : null;
      const trayClosed = ![...document.querySelectorAll('.ls-tray')].some(e => !e.hidden) && !!(document.getElementById('sheet') || { hidden: true }).hidden;
      if (cancel) { cancel.click(); await sleep(220); }
      const after = [...document.querySelectorAll('[data-tool][aria-pressed="true"], .fr-tool[aria-pressed="true"]')].filter(b => b.dataset.tool && b.dataset.tool !== 'inspect');
      return { offered: true, tool: armBtn.dataset.tool, armedVisible: pressed.length > 0, state: shown, named, cancel: r, cancelWorks: after.length === 0, trayClosed };
    });
    armedEvidence = armed;
    assert('S-03.armed', !!(armed.offered && armed.armedVisible && armed.state && armed.named && armed.cancel && armed.cancel.w >= 44 && armed.cancel.h >= 44 && armed.cancelWorks && armed.trayClosed),
      J({ armed, note: 'A-3/freeze + LS-Q4: an armed non-inspect tool remains visible with every tray closed, names itself, and its Cancel disarms it' }));
    /* after disarming, ordinary pinch navigation works again (freeze notes) */
    const O3 = ORACLES(page, { source: 'game' });
    await O3.arm();
    const pa = await O3.collect();
    /* LS-Q4: the delivery recorder has to be installed before the gesture, or `delivered` is false while the pinch really
       did zoom (the recorder used to be installed only by S-05, which runs later). */
    const drv3 = GESTURES(page, { browser });
    await drv3.recordArrival();
    const pinch3 = await drv3.pinch({ cx: Math.round(vp.w / 2), cy: Math.round(vp.h / 2), fromGap: 60, toGap: 170, steps: 5, stepMs: 60 });
    await s(400);
    const pb = await O3.collect();
    await O3.disarm();
    assert('S-03.postdisarm', pinch3.delivered ? O3.cameraMoved(pa, pb, { axis: 'z' }) : null,
      J({ delivered: pinch3.delivered, z: [pa.camera && pa.camera.z, pb.camera && pb.camera.z], moved: O3.cameraMoved(pa, pb, { axis: 'z' }), note: 'with no tool armed, a two-finger pinch must zoom' }));
    check('S-03 every ordered tray transition, one at a time, three close paths, focus in and back, mandatory armed state', ['S-03.pairs', 'S-03.one', 'S-03.close', 'S-03.focus', 'S-03.armed', 'S-03.postdisarm'], J({ pairs: (L3.results || []).length, multi: L3.multi, armed: armed.offered, placeRoute: (L3.results || []).filter(r => r.routeB === 'map tap' || r.routeA === 'map tap').slice(0, 2) }));
  }

  /* LS-Q4: the S-01 mapping is kept, evaluated from the consolidated S-03 armed evidence (never N/A when offered). */
  assert('S-01.armed', phone ? !!(armedEvidence && armedEvidence.offered && armedEvidence.armedVisible && armedEvidence.state && armedEvidence.named && armedEvidence.cancel && armedEvidence.cancel.w >= 44 && armedEvidence.cancel.h >= 44 && armedEvidence.cancelWorks && armedEvidence.trayClosed) : null,
    J({ via: 'S-03.armed', armed: armedEvidence, note: 'A-3: an armed non-inspect tool stays visible with every tray closed, names itself and its Cancel disarms it' }));
  check('S-01 permanent chrome is the top line plus the dock, with no interceptors', ['S-01.censusPause', 'S-01.censusDrain', 'S-01.censusRestore', 'S-01.chrome', 'S-01.grid', 'S-01.armed'], J({ via, chrome: chrome.slice(0, 6), banner: bannerQ, grid: grid1.n, armed: armedEvidence }));

  /* ================= S-04 — A-4 functional oracles (DIR-D175 §4) ================= */
  if (!want('S-04')) { /* scoped out */ } else
  if (!phone) notApplicable('S-04', 'phone contract');
  else {
    const L4 = await rq(async fx => {
      const L = window.__ls;
      const sleep = ms => new Promise(r => setTimeout(r, ms));
      const J = JSON.stringify;
      const year = () => (window.__planet ? +window.__planet.year : null);
      const view = () => (window.__sys ? window.__sys().view : null);
      const out = {};
      const dockFor = n => L.dockBtns[n] || L.byName(new RegExp('^' + n + '$', 'i'));
      const openTray = async n => { const b = dockFor(n); if (!b) return null; b.click(); await sleep(300); return L.trayOf(n) || L.openTray(); };
      const closeAll = async () => { for (let i = 0; i < 8; i++) { if (!L.openTray()) break; document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await sleep(200); } };
      const play = () => document.getElementById('play');
      const paused = () => { const p = play(); return !p || p.getAttribute('aria-pressed') !== 'true'; };
      const setPlay = async on => { const p = play(); if (p && (p.getAttribute('aria-pressed') === 'true') !== on) { p.click(); await sleep(250); } };
      const advance = async (ms, atMost) => { const y0 = year(), t0 = Date.now(); while (Date.now() - t0 < (atMost || ms)) { await sleep(ms); if (year() > y0) break; } return year() - y0; };

      /* --- Time: play state, actual advancement, selected speed changes the rate, deep time REQUIRED --- */
      const t = await openTray('time');
      const setSpeed = async x => { const b = t && [...t.querySelectorAll('button,[role="button"]')].find(e => new RegExp('×?\\s*' + x + '\\b').test(L.name(e))); if (b) b.click(); else if (window.__setSpeed) window.__setSpeed(x); await sleep(400); };
      await setSpeed(64);
      await setPlay(true);
      const d1 = await advance(1400, 5200);
      await setPlay(false);
      const tOut = { opened: !!t, pausedProof: paused(), advanced: d1 > 0, d1 };
      if (t) {
        const speeds = [...t.querySelectorAll('button,[role="button"]')].filter(e => /\d\s*[x×]|speed|slow|fast/i.test(L.name(e)));
        const slow = speeds[0], fast = speeds[speeds.length - 1];
        if (slow && fast && slow !== fast) {
          /* DIR-D247: advance() stops at the FIRST year tick, so it reads 1 at every speed and could never show a pace
             difference. The pace is years over a fixed wall window instead. */
          const yearsIn = async ms => { const y0 = year(); await sleep(ms); return +(year() - y0); };
          await setSpeed(1); await setPlay(true); const ds = await yearsIn(3000);
          await setSpeed(64); const df = await yearsIn(3000); await setPlay(false);
          tOut.speeds = { ds, df, windowMs: 3000, changes: df > ds * 1.15 && df > 0 };
        } else tOut.speeds = { ds: null, df: null, changes: null, why: 'fewer than two speed controls' };
        const deep = [...t.querySelectorAll('button,[role="button"]')].find(e => /deep/i.test(L.name(e)));
        if (deep) {
          const before = view();
          deep.click(); await sleep(400);
          await setPlay(true); const dd = await advance(1400); await setPlay(false);
          deep.click(); await sleep(300);
          tOut.deep = { offered: true, years: dd, changes: dd !== null && Math.abs(dd - d1) > 0, view: [before, view()] };
        } else tOut.deep = { offered: false };
      }
      out.time = tOut;
      await closeAll();

      /* --- Journal: every Why? opens ITS OWN row's recorded subject ---
         LS-HARN-06 (AUD-D283 / DIR-D288): the expected subject is the one the producer recorded for the row,
         never a reading of the row's visible words. For a row with a ledger id it is the LEDGER's own record
         (Ledger.get(P, lid)); for a row without one it is the Journal's kept sub, keyed by the row's data-j.
         The Why? is re-found on the current row at click time, so a repaint cannot leave a dead button, and
         __lastWhy is cleared before each click, so the previous row's answer cannot stand in for this one. */
      const j = await openTray('journal');
      const journalRows = (() => {
        const list = document.getElementById('ls-journal-list');
        if (!list) return [];
        const recs = (window.__journal ? (window.__journal().entries || []) : []);
        return [...list.querySelectorAll('li[data-j]')].slice(0, 3).map(li => {
          const rec = recs.find(e => e.id === li.dataset.j) || null;
          const sub = (rec && rec.sub) || null;
          const lid = rec && rec.lid != null ? rec.lid : (li.dataset.jlid != null && li.dataset.jlid !== '' ? +li.dataset.jlid : null);
          let led = null;
          try { led = lid != null && window.Ledger && Ledger.get ? Ledger.get(window.__planet, lid) : null; } catch (e) {}
          const auth = led ? { kind: 'event', id: lid } : (sub ? { kind: sub.kind || sub.type, id: sub.id } : null);
          return { j: li.dataset.j, lid, hasLid: lid != null, ledgerFound: !!led, auth,
            sub: sub ? { kind: sub.kind || sub.type, id: sub.id } : null,
            rowText: (li.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 60) };
        });
      })();
      const rows = [];
      for (const rec of journalRows) {
        const got = ((id) => {
          const list = document.getElementById('ls-journal-list');
          const li = list && [...list.querySelectorAll('li[data-j]')].find(x => x.dataset.j === id);
          if (!li) return { found: false, why: false };
          const b = li.querySelector('.ls-why');
          if (!b) return { found: true, why: false };
          window.__lastWhy = null;                 /* no stale answer may pass for this row */
          b.click();
          const card = document.querySelector('.st-why');
          const open = !!(card && !card.hidden);
          const last = window.__lastWhy || null;
          const shown = last && last.sub ? { kind: last.sub.kind || last.sub.type, id: last.sub.id } : null;
          return { found: true, why: true, cardOpen: open, shown, none: !!(last && last.ex && last.ex.none) };
        })(rec.j);
        const same = !!(rec.auth && got.shown && String(rec.auth.id) === String(got.shown.id) && String(rec.auth.kind) === String(got.shown.kind));
        rows.push({ ...rec, shown: got.shown || null, found: got.found, why: got.why, cardOpen: got.cardOpen, same,
          source: rec.auth ? (rec.ledgerFound ? 'ledger' : 'journal sub') : 'none' });
        { const c = document.querySelector('.st-why'); if (c) c.hidden = true; }
        await sleep(220);
      }
      const judged = rows.filter(r => r.auth);
      out.journal = { opened: !!j, rows: rows.length, whys: rows.filter(r => r.why).length, judged: judged.length,
        matches: judged.length > 0 && judged.every(r => r.same), rowsDetail: rows };
      await closeAll();

      /* --- Atlas: exact view identity, exact layer identity, exact minimap destination, zoom --- */
      const a = await openTray('atlas');
      const aOut = { opened: !!a };
      if (a) {
        const views = [...a.querySelectorAll('button,[role="button"]')].filter(e => /solar|globe|^map$|close-up|close up|cells/i.test(L.name(e)));
        const idOf = e => /solar/i.test(L.name(e)) ? 'system' : /globe/i.test(L.name(e)) ? 'globe' : /^map$/i.test(L.name(e)) ? 'surface' : /close/i.test(L.name(e)) ? 'close' : 'cells';
        const seen = [];
        for (const b of views) { b.click(); await sleep(700); seen.push({ requested: idOf(b), got: view() }); }
        const back = views.find(e => /^map$/i.test(L.name(e))); if (back) { back.click(); await sleep(600); }
        aOut.views = { offered: views.length, seen, exact: seen.length >= 4 && seen.every(s => s.got === s.requested) };
        /* DIR-D238: a group button ("Land") is not a layer. Only a control that names a layer (data-l) or the
           single layer cycler can answer "the exact layer", or the check compares a group name with a layer id. */
        const layerBtns = [...document.querySelectorAll('#layers button[data-l], .fr-laybtn')].filter(e => !/^\s*(⤢|×)\s*$/.test(e.textContent || ''));
        let layerOk = null;
        if (layerBtns.length >= 2) {
          const cur = (window.__sys() || {}).layer;
          const want = layerBtns.find(b => b.dataset.l && b.dataset.l !== cur && b.getClientRects().length)
            || layerBtns.find(b => b.dataset.l && b.dataset.l !== cur) || layerBtns[1]; want.click(); await sleep(500);
          const gotLayer = (window.__sys() || {}).layer;
          layerOk = String(gotLayer).toLowerCase() === String(want.dataset.l || want.dataset.layer || want.textContent.trim()).toLowerCase();
          const key = document.querySelector('.fr-legbtn, #legend');
          aOut.layers = { requested: want.dataset.l || want.dataset.layer || want.textContent.trim(), got: gotLayer, key: !!key, exact: layerOk };
        } else if (layerBtns.length === 1) {
          const b = layerBtns[0], from = (window.__sys() || {}).layer;
          b.click(); await sleep(600);
          const to = (window.__sys() || {}).layer, label = (b.textContent || '').replace(/\s+/g, ' ').trim().toLowerCase();
          aOut.layers = { offered: 1, cycler: true, from, to, label, exact: String(from) !== String(to) && label.includes(String(to).toLowerCase()) };
        } else aOut.layers = { offered: layerBtns.length, exact: null };
        const mm = document.getElementById('minimap') || document.querySelector('.fr-atlas canvas');
        if (mm && window.__planet) {
          const W = window.__planet.W, H = window.__planet.H;
          const r = mm.getBoundingClientRect();
          const targets = [0.15, 0.85].map(fx => ({ x: Math.round(r.left + r.width * fx), y: Math.round(r.top + r.height * 0.5), want: { x: (fx < 0.5 ? 0.15 : 0.85) * W, y: 0.5 * H } }));
          const got = [];
          for (const p of targets) {
            mm.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, clientX: p.x, clientY: p.y, pointerId: 31, pointerType: 'touch', isPrimary: true, buttons: 1 }));
            mm.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, cancelable: true, clientX: p.x, clientY: p.y, pointerId: 31, pointerType: 'touch', isPrimary: true, buttons: 0 }));
            mm.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, clientX: p.x, clientY: p.y }));
            await sleep(900);
            const c = window.__cam || {};
            got.push({ want: p.want, cx: Math.round(c.cx), cy: Math.round(c.cy), z: +(+(c.tz == null ? c.z : c.tz)).toFixed(3) });
          }
          const tol = Math.max(3, W * 0.04);
          const near = got.every(g => Math.abs(g.cx - g.want.x) <= tol && Math.abs(g.cy - g.want.y) <= tol);
          const apart = Math.abs(got[1].cx - got[0].cx) > tol;
          aOut.minimap = { got, tol, exact: near && apart && isFinite(got[1].z) && got[1].z > 0 };
        } else aOut.minimap = { offered: false, exact: null };
        const z0 = window.__cam ? window.__cam.z : null;
        const zin = document.getElementById('zin') || [...a.querySelectorAll('button')].find(e => /\+|zoom in/i.test(L.name(e)));
        if (zin) { zin.click(); await sleep(500); }
        const z1 = window.__cam ? window.__cam.z : null;
        aOut.zoom = { z0, z1, changes: z0 !== null && z1 !== null && Math.abs(z1 - z0) > 1e-6 };
      }
      out.atlas = aOut;
      await closeAll();

      /* --- World: powers, energy, designer, settings and save actually reachable --- */
      const w = await openTray('world');
      const wOut = { opened: !!w };
      if (w) {
        const tabs = [...w.querySelectorAll('[data-tab],[role="tab"],button')].map(e => L.name(e)).filter(Boolean);
        const has = re => tabs.some(t => re.test(t));
        const designer = [...w.querySelectorAll('button')].find(e => /design|organism|evolve/i.test(L.name(e)));
        wOut.panels = { tabs: tabs.slice(0, 12), life: has(/life/i), peoples: has(/people/i), planet: has(/planet/i), powers: has(/power|energy/i), save: has(/save|load/i), settings: has(/setting|temperature|unit/i) };
        if (designer) { designer.click(); await sleep(600); wOut.designer = { opened: !!document.querySelector('#ed:not([hidden]), #designer .slider, #dparts > *') }; document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await sleep(300); }
        else wOut.designer = { opened: false };
        wOut.features = wOut.panels.life && wOut.panels.peoples && wOut.panels.planet && wOut.panels.save && (wOut.designer.opened || wOut.panels.settings);
      }
      out.world = wOut;
      await closeAll();

      /* --- Place: exact identity of a real tap, and "Experiment here" is context-only --- */
      const pOut = { offered: false };
      const map = document.getElementById('map');
      if (map) {
        const r = map.getBoundingClientRect();
        const x = Math.round(r.left + r.width * 0.42), y = Math.round(r.top + r.height * 0.55);
        const before = paused();
        const hash0 = (() => { try { return Saves.hash(Saves.snapshot()); } catch (e) { return null; } })();
        map.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, pointerId: 41, pointerType: 'touch', isPrimary: true, clientX: x, clientY: y, buttons: 1 }));
        map.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, cancelable: true, pointerId: 41, pointerType: 'touch', isPrimary: true, clientX: x, clientY: y, buttons: 0 }));
        map.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, clientX: x, clientY: y }));
        await sleep(700);
        const probe = document.getElementById('probe');
        const probeText = probe ? probe.textContent.replace(/\s+/g, ' ').trim() : '';
        const pick = (window.__sys() || {}).probe || null;
        pOut.offered = !!probeText && !/Tap the map/i.test(probeText);
        pOut.identity = pick ? { i: pick.i, j: pick.j } : null;
        pOut.text = probeText.slice(0, 90);
        out.place = pOut;
        const exp = [...document.querySelectorAll('button,[role="button"]')].find(e => /experiment here/i.test(L.name(e)));
        if (exp) {
          const armedBefore = [...document.querySelectorAll('[data-tool][aria-pressed="true"]')].map(e => e.dataset.tool);
          exp.click(); await sleep(600);
          const armedAfter = [...document.querySelectorAll('[data-tool][aria-pressed="true"]')].map(e => e.dataset.tool);
          const hash1 = (() => { try { return Saves.hash(Saves.snapshot()); } catch (e) { return null; } })();
          out.experiment = { offered: true, legacyOpen: !!document.querySelector('#tools, .fr-tools'), armedSame: J(armedBefore) === J(armedAfter), worldSame: hash0 !== null && hash0 === hash1, pausedStill: paused() === before };
          document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await sleep(300);
        } else out.experiment = { offered: false };
      }

      /* --- mapui initialisation, by function rather than by panel count --- */
      const init = {
        designer: !!document.querySelector('#dparts, #designer .slider, #ed-king'),
        lineages: !!document.querySelector('#lin, #lineages'),
        stats: !!document.querySelector('#stats > *'),
        powers: !!document.querySelector('#waterup, #waterdn, [data-need]'),
        settings: !!document.querySelector('#geoRow, #unitsel, #tempunit, [data-ptp]')
      };
      out.init = { ...init, byFunction: Object.values(init).filter(Boolean).length };

      /* --- capability gating on a world with no peoples/species (A-4) --- */
      try {
        const txt = await (await fetch(fx.barren)).text();
        const o = await Saves.open(txt);
        window.__save.restoreGame(o.g);
        if (typeof __runSteps === 'function') __runSteps(24);
        await sleep(900);
        /* creative mode owns every power, so gating can only be observed with it off */
        const cr = document.getElementById('creative');
        if (cr && cr.getAttribute('aria-pressed') === 'true') { cr.click(); await sleep(400); }
        const creativeOff = !(cr && cr.getAttribute('aria-pressed') === 'true');
        const gated = [...document.querySelectorAll('[data-tool][data-need]')].filter(b => true);
        const need = gated.length;
        /* capability gating is enforced on use: the page refuses an unowned control in a capture-phase click handler
           and says so in the probe line, and the tool must not become the active tool (powers.js:79-83) */
        const t = gated[0] || null;
        let refused = null, saidSo = null, toolSame = null, spend = null;
        if (t) {
          const a0 = L.authority();
          const tool0 = (window.__sys() || {}).tool;
          const probe = document.getElementById('probe');
          if (probe) probe.textContent = '';
          t.click(); await sleep(450);
          const txt = probe ? (probe.textContent || '') : '';
          const tool1 = (window.__sys() || {}).tool;
          const a1 = L.authority();
          saidSo = /is locked/i.test(txt);
          toolSame = tool0 !== undefined && tool0 === tool1;
          refused = saidSo && toolSame;
          spend = J(a0.bank) === J(a1.bank);
        }
        out.gating = { fixture: 'barren', creativeOff, gated: need, refused, saidSo, toolSame, spendUnchanged: spend,
          ok: need === 0 || creativeOff !== true ? null : (refused === true && spend === true) };
      } catch (e) { out.gating = { fixture: 'barren', ok: null, why: String((e && e.message) || e) }; }
      await sleep(700); closeAll(); try { document.querySelectorAll('.st-why').forEach(o => { o.hidden = true; }); } catch (e) {}
      if (window.__lsShell) window.__lsShell.setTray(null);
      return out;
    }, { barren: FIXTURES.barren.file });
    const t4 = L4.time || {}, j4 = L4.journal || {}, a4 = L4.atlas || {}, w4 = L4.world || {}, p4 = L4.place || {}, e4 = L4.experiment || {};
    assert('S-04.time', !!(t4.opened && t4.pausedProof && t4.advanced && t4.speeds && t4.speeds.changes), J(t4));
    assert('S-04.journal', !!(j4.opened && j4.judged >= 1 && j4.matches), J(j4));
    assert('S-04.atlas', !!(a4.opened && a4.views && a4.views.exact && a4.layers && a4.layers.exact && a4.minimap && a4.minimap.exact && a4.zoom && a4.zoom.changes), J(a4));
    assert('S-04.world', !!(w4.opened && w4.features), J(w4));
    assert('S-04.place', !!(p4.offered && p4.identity), J(p4));
    assert('S-04.experiment', e4.offered === false ? false : !!(e4.offered && e4.legacyOpen && e4.armedSame && e4.worldSame && e4.pausedStill), J(e4));
    assert('S-04.init', !!(L4.init && L4.init.byFunction >= 4 && L4.init.designer && L4.init.stats && L4.init.settings), J(L4.init));
    assert('S-04.gating', L4.gating && L4.gating.ok, J(L4.gating));
    assert('S-04.oracles', !!(t4.advanced && j4.matches && a4.views && a4.views.exact && a4.minimap && a4.minimap.exact && p4.identity), J({ fixture, fixtureKey, note: 'A-4: pace, subject identity, view/layer identity, exact minimap cells, zoom, World, Place identity, Experiment context-only' }));
    check('S-04 every tray reaches its contents, with the A-4 oracles', ['S-04.time', 'S-04.journal', 'S-04.atlas', 'S-04.world', 'S-04.place', 'S-04.experiment', 'S-04.init', 'S-04.gating', 'S-04.oracles'], J({ fixture, fixtureKey }));
  }

  /* ================= S-05 — gestures through the shared driver AND the shared oracles (DIR-D175 §3) ================= */
  if (!want('S-05')) { /* scoped out */ } else
  if (!phone) notApplicable('S-05', 'phone contract');
  else {
    const drv = GESTURES(page, { browser });
    await drv.recordArrival();
    const caps = drv.caps;
    const O = ORACLES(page, { source: 'game' });
    await O.arm();
    /* DIR-D250 §2: on request, every write to lastTap is recorded by the product itself (window.__lsTapLog, off otherwise) */
    if (process.env.LS_TAPLOG) await rq(() => { window.__lsTapLog = true; window.__lsTapLogData = []; });
    /* DIR-D244: this fixture save is in town, and the pinch matrix leaves the camera at the top of its range, which the
       product shows as town again — so S-05.tap was tapping canvas#map in a view where a tap opens the people on the
       tile and counts no activation. The drag, double-tap and tap asserts are about the surface map: put the page back
       on it through the app's own control before them, and again after the double-tap, which descends into a cell. */
    const views = [];
    const toSurface = async label => {
      const before = await rq(() => (window.__sys ? __sys().view : null));
      if (before !== 'surface') { await rq(() => { const b = document.querySelector('#views [data-v="surface"]'); if (b) b.click(); }); await s(800); }
      const now = await rq(() => (window.__sys ? __sys().view : null));
      const row = { label, before, now, ok: now === 'surface' }; views.push(row); return row;
    };
    const centre = await rq(() => { const r = window.__ls.activeWorld().rect; return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) }; });
    const unmiss = o => (o && o.missing ? o.missing : []);
    /* three-state AND: any false fails; otherwise an unobservable term makes the whole claim INCONCLUSIVE */
    const and3 = (...vals) => vals.some(v => v === false) ? false : vals.every(v => v === true) ? true : null;
    let pinchMatrix = [];
    const pinchAt = async (label, opt) => {
      const p = opt || {};
      if (!caps.multitouch) { pinchMatrix.push({ label, delivered: false, why: caps.why }); return { ok: null, before: null, after: null }; }
      /* DIR-D289: the pinch's own account. The page scale before and after, and the element under each finger, so a
         page zoom names its cause (.fr-closeplay on the candidate) instead of reading as a swallowed gesture. */
      const vv0 = await rq(() => +visualViewport.scale.toFixed(3));
      const under = await rq(o => [o.x1, o.x2].map(x => { const t = document.elementFromPoint(x, o.y);
        if (!t) return null; const cls = t.className ? '.' + String(t.className).split(' ')[0] : '';
        /* name the card that carries the finger, not only the label inside it: the page-zoom cause is the card */
        const card = t.closest('.fr-closeplay, .fr-startcard, .ls-tray, .fr-bottom, #map');
        const cardName = card && card.className ? ' in .' + String(card.className).split(' ')[0] : '';
        return t.tagName.toLowerCase() + (t.id ? '#' + t.id : '') + cls + ' [' + getComputedStyle(t).touchAction + ']' + cardName; }),
        { x1: centre.x - 90, x2: centre.x + 90, y: centre.y });
      const before = await O.collect();
      const r = await drv.pinch({ cx: centre.x, cy: centre.y, fromGap: p.fromGap, toGap: p.toGap, steps: 6, stepMs: 60 });
      await s(250);
      const vv1 = await rq(() => +visualViewport.scale.toFixed(3));
      const after = await O.collect();
      const moved = O.cameraMoved(before, after, { axis: 'z' });
      const delta = O.cameraDelta(before, after, 'z');
      const act = O.activationDelta(before, after);
      const noSel = O.noSelection(after);
      /* "a pinch must not select" is about the pinch, not about a selection that was already on screen: compare the
         selection digest across the gesture. An absolute "nothing is selected" would fail for ever on a page that had a
         tile selected before the pinch, and could never pass for the wrong reason either. */
      /* the digest embeds the subject's own text, and a Place subject's text carries the live temperature and year
         ("Now 83.5 °F. Year 1,544"), so it changes on every tick while the selection is the same one. Numbers are
         normalised out: the digest still separates two different subjects, and no longer reads the clock. */
      const stable = d2 => String(d2 == null ? '' : d2).replace(/\d+(\.\d+)?/g, '#');
      const selSame = before && after && before.selected && after.selected ? stable(before.selected.digest) === stable(after.selected.digest) : null;
      const trays = O.openTrays(after) || [];
      const row = { label, delivered: r.delivered, z: [before.camera && before.camera.z, after.camera && after.camera.z], delta, moved, noSel, selSame, act, trays, missing: unmiss(after),
        pageScale: [vv0, vv1], under };
      /* LS-R3-01: one row, one verdict, and the verdict stays ON the row so the aggregate can read it. false when a
         delivered gesture visibly did the wrong thing; null when the observation is missing. "A pinch must not select"
         is read from the selection itself, not from the activation proxy (LS-R3-02), which is null on this page. */
      row.ok = !r.delivered ? null
        : (moved !== true || selSame !== true) ? false
        : (p.tray ? trays.length !== 1 : trays.length !== 0) ? false
        : (p.dir && delta !== null && Math.sign(delta) !== p.dir) ? false
        : true;
      pinchMatrix.push(row);
      return { ok: row.ok, row, before, after };
    };
    /* A-2 matrix: in and out, both scale boundaries, and with the Atlas, Journal and Place trays open */
    const pinOut = await pinchAt('out', { fromGap: 60, toGap: 180, dir: 1 });
    const pinIn = await pinchAt('in', { fromGap: 180, toGap: 60, dir: -1 });
    /* scale boundaries: push the camera to its limits through the app's own zoom entry, then pinch into the stop */
    await rq(() => { if (window.__zoomStep) { for (let i = 0; i < 12; i++) window.__zoomStep(1.6); } });
    await s(400);
    const hi = await pinchAt('boundary-hi', { fromGap: 60, toGap: 180, dir: 1 });
    await rq(() => { if (window.__zoomStep) { for (let i = 0; i < 12; i++) window.__zoomStep(1 / 1.6); } });
    await s(400);
    const lo = await pinchAt('boundary-lo', { fromGap: 180, toGap: 60, dir: -1 });
    /* with each tray open: a pinch on the visible planet above the tray must still zoom, and must not select */
    for (const name of ['atlas', 'journal', 'place']) {
      let opened;
      if (name === 'place') {
        /* SPEC-PHONE-LAYOUT-003 line 30: the Place tray is opened by a tap on the map or globe, or by an organism —
           there is no Place dock button (line 18 names four: Time · Journal · Atlas · Experiment). */
        /* the tray comes up only when the product itself counted the tap as an activation (frame.js), so put the page
           back on the surface first and give the 350 ms guard plus the deferred open time to settle */
        await toSurface('before the Place pinch');
        /* a tap that lands on a settlement opens the close-up, and the matrix measures the surface below the tray, so the
           probe walks a few points until one raises Place and leaves the page on the surface */
        for (const [dx, dy] of [[0, 0], [70, 60], [-70, 60], [0, -80], [90, -40], [-90, -40]]) {
          await drv.tap(centre.x + dx, centre.y + dy); await s(1100);
          const st = await rq(() => { const t = document.querySelector('[data-tray="place"]');
            return { tray: !!(t && !t.hidden), view: window.__sys ? __sys().view : null }; });
          if (st.tray && st.view === 'surface') { opened = true; break; }
          await rq(() => { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); }); await s(350);
          if (st.view !== 'surface') await toSurface('reset after a Place probe');
        }
      } else {
        opened = await rq(n => { const L = window.__ls; const b = L.dockBtns[n] || L.byName(new RegExp('^' + n + '$', 'i')); if (!b) return null; b.click(); return true; }, name);
      }
      if (!opened) { pinchMatrix.push({ label: name, skipped: name === 'place' ? 'a tap on the map opened no Place tray' : 'no dock button' }); continue; }
      await s(400);
      /* put the camera in the middle of its range first: earlier rows leave it at a limit, where a pinch in one
         direction has nowhere to go, and the row would read "swallowed" for a reason that has nothing to do with the tray */
      await rq(() => { const z = window.__cam && window.__cam.z; if (window.__zoomStep && z) window.__zoomStep(6 / z); }); await s(400);
      /* the tray rows pinch INWARD, and each row's own verdict still requires a real change. */
      await pinchAt(name, { fromGap: 180, toGap: 60, dir: -1, tray: true });
      await rq(() => { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); });
      await s(350);
    }
    /* aggregate the verdicts as recorded, never recomputed: one false fails the matrix; any row that is unobservable,
       undelivered or skipped (a tray whose dock button this build does not have) leaves it INCONCLUSIVE, because the
       matrix was not fully measured. The old test read r.ok, which no row ever carried, so this assertion could only
       ever be null. */
    const pinchVerdicts = pinchMatrix.map(r => (r.ok === undefined ? null : r.ok));
    const pinchAggregate = pinchVerdicts.some(v => v === false) ? false : pinchVerdicts.every(v => v === true) ? true : null;
    assert('S-05.pinch', pinchMatrix.length >= 6 ? pinchAggregate : false,
      J({ matrix: pinchMatrix, note: 'A-2: in and out, both boundaries, and with the Atlas, Journal and Place trays open; a tray may not swallow the pinch and a pinch may not select' }));
    assert('S-05.pinchIn', pinIn.ok, J(pinIn.row || null));
    assert('S-05.pinchBoundary', hi.ok === null && lo.ok === null ? (caps.multitouch ? false : null) : !!(hi.ok || lo.ok), J({ hi: hi.row || null, lo: lo.row || null }));
    /* DIR-D289: a page zoom during the pinch is the LS-ZOOM-01 defect (a pinch on the paused close-up card,
       .fr-closeplay, which carries no touch-action). Backlogging that defect does not turn it into a pass: this row
       fails while the page zooms, and no map-gesture row is credited from a gesture the browser took. */
    const deliveredPinches = pinchMatrix.filter(r => r.delivered && r.pageScale);
    const pageZooms = deliveredPinches.filter(r => r.pageScale[1] > r.pageScale[0] + 0.001);
    assert('S-05.pageZoom', deliveredPinches.length ? pageZooms.length === 0 : null,
      J({ zooms: pageZooms.map(r => ({ label: r.label, from: r.pageScale[0], to: r.pageScale[1], under: r.under })),
        note: 'a page zoom during a pinch is the backlogged LS-ZOOM-01 defect; it leaves the gesture rows failed and is never read as a passed map gesture' }));

    await toSurface('before the drag');
    /* drag: the camera really moves; nothing is selected (the fixture's FX.drag predicate) */
    let dragRow = { delivered: false };
    if (caps.multitouch) {
      const b0 = await O.collect();
      await drv.touch('start', [{ x: centre.x, y: centre.y, id: 61 }]);
      for (let i = 1; i <= 5; i++) await drv.touch('move', [{ x: centre.x + i * 24, y: centre.y + i * 10, id: 61 }]);
      const bMid = await O.collect();
      for (let i = 5; i >= 0; i--) await drv.touch('move', [{ x: centre.x + i * 24, y: centre.y + i * 10, id: 61 }]);
      await drv.touch('end', []);
      await s(400);
      const b1 = await O.collect();
      const camMoved = O.cameraMoved(b0, b1, { axis: 'cx' }) === true || O.cameraMoved(b0, b1, { axis: 'cy' }) === true;
      /* LS-R3-03: a drag that comes back to where it started is still a drag, so the measurement is the movement at the
         far end of the gesture (bMid), not the change in the final position. */
      const midMoved = O.cameraMoved(b0, bMid, { axis: 'cx' }) === true || O.cameraMoved(b0, bMid, { axis: 'cy' }) === true;
      dragRow = { delivered: true, camMoved, midMoved, noSel: O.noSelection(b1), missing: unmiss(b1) };
    }
    /* DIR-D249 §3: a failed surface setup is a failed assert, not a quiet tap in town */
    assert('S-05.surfaceSetup', views.length ? views.every(v => v.ok === true) : null, J({ views }));
    assert('S-05.drag', caps.multitouch ? (dragRow.delivered ? and3(dragRow.midMoved, dragRow.noSel) : null) : null, J(dragRow));

    /* double tap: exactly one descent, to the FIRST tapped cell — measured by where the camera actually lands */
    let dtRow = { delivered: false };
    if (caps.multitouch) {
      /* DIR-D251 §3: the intended cell comes from the PRODUCT's own mapping (cellFromPx / cellAt on the dispatched
         pixels), not from a camera projection the product never uses; the old wp() divided by cam.z and asked for a
         cell twelve times away from the one the product answers. The pair is then placed so the two taps fall in
         DIFFERENT cells, which is the only way the case can prove it dived to the first and not the second. */
      /* the product dives on a double-tap only at the top of the surface zoom range (zoomStep(2.2) with the scale already
         at its limit), and earlier rows leave the camera at the bottom of it — so the case sets its own starting point
         instead of inheriting one. */
      await toSurface('before the double-tap');
      /* ONE computed step, just short of the limit: zoomStep past the top of the surface range DIVES (it is the same
         entry the double-tap itself uses), so a loop of ×1.6 steps lands in town before the taps are dispatched. */
      await rq(() => { const z = window.__cam && window.__cam.z; if (window.__zoomStep && z) window.__zoomStep(11.9 / z); }); await s(500);
      const geo = await rq(() => {
        const el = document.getElementById('map'), r = el.getBoundingClientRect();
        const productCell = (x, y) => {
          const px = (x - r.left) / r.width * el.width, py = (y - r.top) / r.height * el.height;
          try { if (typeof cellFromPx === 'function') { const c = cellFromPx(px, py); if (c) return c; } } catch (e) {}
          const k = cellAt({ clientX: x, clientY: y });
          return k >= 0 ? { i: k % planet.W, j: (k / planet.W) | 0 } : null;
        };
        const y = Math.round(r.top + r.height * 0.45), mid = Math.round(r.left + r.width * 0.34);
        let a = null, b = null, ca = null, cb = null;
        for (let d = -110; d <= 110 && !a; d++) {
          const x1 = mid + d, x2 = x1 + 24;
          if (x1 < r.left + 6 || x2 > r.right - 6) continue;
          const c1 = productCell(x1, y), c2 = productCell(x2, y);
          if (!c1 || !c2) continue;
          if (c1.i !== c2.i || c1.j !== c2.j) { a = { x: x1, y }; b = { x: x2, y }; ca = c1; cb = c2; }
        }
        return { a, b, cellA: ca, cellB: cb, z: window.__cam.z, gap: a ? Math.hypot(b.x - a.x, b.y - a.y) : null };
      });
      const intended = geo.cellA;
      const before = await O.collect();
      const r = await drv.doubleTap({ x1: geo.a.x, y1: geo.a.y, x2: geo.b.x, y2: geo.b.y, gapMs: 300 });
      await s(700);
      const after = await O.collect();
      const act = O.activationDelta(before, after);
      const descended = O.descendedTo(after, intended);
      dtRow = { delivered: r.delivered, intended, z: [geo.z, after.camera && after.camera.z], cam: after.camera,
        descent: after.selected && after.selected.descent, descentObservable: !!(after.selected && after.selected.descentObservable),
        descendedTo: descended, timing: { gapMs: 300, windowMs: 400, belowWindow: 300 < 400 },
        toFirstCellCentre: after.camera ? Math.hypot(after.camera.cx - (intended ? intended.i + 0.5 : NaN), after.camera.cy - (intended ? intended.j + 0.5 : NaN)) : null,
        act };
      /* DIR-D250 §2c: the harness's intended cell is the camera-projection inverse (wp); the product's own answer is
         cellFromPx on the dispatched pixels, which is what 'cell' carries on each logged pointerup. Both are recorded. */
      const tapRows = process.env.LS_TAPLOG ? await rq(() => (window.__lsTapLogData || [])) : [];
      const near = (c, p) => Math.abs(c[0] - p.x) <= 3 && Math.abs(c[1] - p.y) <= 3;
      const firstEnd = tapRows.find(t => t.where === 'end' && near(t.client, geo.a)) || null;
      const secondEnd = tapRows.find(t => t.where === 'end' && near(t.client, geo.b)) || null;
      dtRow.productFirst = firstEnd ? firstEnd.cell : null;
      dtRow.productSecond = secondEnd ? secondEnd.cell : null;
      dtRow.mapDiffers = !!(firstEnd && (firstEnd.cell.i !== intended.i || firstEnd.cell.j !== intended.j));
      dtRow.cellsDiffer = !!(geo.cellA && geo.cellB && (geo.cellA.i !== geo.cellB.i || geo.cellA.j !== geo.cellB.j));
      dtRow.gapPx = geo.gap;
      dtRow.view = await rq(() => (window.__sys ? __sys().view : null));
      dtRow.toSecondNowFurther = after.camera ? Math.hypot(after.camera.cx - geo.cellB.i, after.camera.cy - geo.cellB.j) : null;
      dtRow.taps = tapRows.length;
      if (process.env.LS_TAPLOG) { for (const t of tapRows) log('TAPLOG ' + JSON.stringify(t)); }
      /* DIR-D251 §3: three separate things — one descent, to the FIRST tap's product cell, with the pair really
         straddling a boundary (otherwise first and second are indistinguishable and the case proves nothing). */
      /* a descent is a change of VIEW, not of surface zoom: `z` belongs to the surface camera and stays put when the
         dive lands in town (the old third term demanded a zoom a descent never performs, so the case could not pass). */
      const viewChanged = !!(after.selected && after.selected.descent && after.selected.descent.view && after.selected.descent.view !== 'surface');
      dtRow.ok = r.delivered ? and3(descended, dtRow.cellsDiffer ? true : false, viewChanged) : null;
    }
    assert('S-05.doubletap', caps.multitouch ? (dtRow.delivered ? dtRow.ok === true : null) : null,
      J({ ...dtRow, note: 'the descent must land on the FIRST tapped cell, not the second, and must actually zoom; a changed year or hash is never accepted here' }));
    await toSurface('after the double-tap');

    /* guard: one finger released while the other is held past 350 ms — no activation, and the guard holds */
    let guardRow = { delivered: false };
    if (caps.multitouch) {
      const b0 = await O.collect();
      /* LS-R3-03: scope the transition log to THIS gesture, and measure from this gesture's final release. 450 ms after
         the dispatch is past the 350 ms bar, so the clearing transition has happened by the time it is read. */
      const startT = await rq(() => performance.now());
      const r = await drv.releaseFirstThenHold(520);
      await s(450);
      const b1 = await O.collect();
      const scoped = O.guardForGesture(b1, startT, r.finalReleaseAt, 350);
      const act = O.activationDelta(b0, b1);
      guardRow = { delivered: r.delivered, scoped, firstReleaseAt: r.firstReleaseAt, finalReleaseAt: r.finalReleaseAt,
        transitions: b1.guard ? b1.guard.transitions : null, act, missing: unmiss(b1) };
      guardRow.ok = scoped ? and3(scoped.ok, act === null ? null : act === 0) : null;
    }
    assert('S-05.guard', caps.multitouch ? (guardRow.delivered ? guardRow.ok : null) : null, J({ ...guardRow, note: 'the guard must still be raised 350 ms after the first release, with no activation' }));

    /* cancel: zero activations, then a fresh tap is honoured exactly once */
    let cancelRow = { delivered: false };
    if (caps.cancel) {
      const c0 = await O.collect();
      const r = await drv.cancel(centre.x, centre.y);
      await s(200);
      const c1 = await O.collect();
      const fresh = await drv.tap(centre.x + 24, centre.y + 12);
      await s(400);
      const c2 = await O.collect();
      cancelRow = { delivered: r.delivered, afterCancel: O.activationDelta(c0, c1), freshOnce: O.exactlyOnce(c1, c2) };
      cancelRow.ok = and3(cancelRow.afterCancel === null ? null : cancelRow.afterCancel === 0, cancelRow.freshOnce);
    }
    assert('S-05.cancel', caps.cancel ? (cancelRow.delivered ? cancelRow.ok : null) : null, J(cancelRow));

    /* exactly-once tap, by ACTIVATION COUNT (shared predicate), not by counting visible trays */
    let tapRow = { delivered: false };
    const t0 = await O.collect();
    const tap = await drv.tap(centre.x, centre.y);
    await s(500);
    const t1 = await O.collect();
    tapRow = { delivered: tap.delivered, delta: O.activationDelta(t0, t1), once: O.exactlyOnce(t0, t1), missing: unmiss(t1), view: views };
    assert('S-05.tap', tap.delivered ? tapRow.once : null, J({ ...tapRow, note: 'exactly one activation for one tap, counted, not inferred from trays left visible' }));

    /* no DOM rewrite under a finger */
    const rewrite = await rq(async () => {
      const L = window.__ls;
      const targets = [document.getElementById('advicetext'), document.querySelector('.fr-advice'), document.querySelector('.fr-story'), document.querySelector('.fr-atlas'), document.getElementById('minimap')].filter(Boolean);
      if (!targets.length) return { measured: false };
      /* DIR-D247: each mutation is stamped from the hold's start, so a render left over from the previous tap can be told
         apart from one that happens under the finger. */
      let muts = 0, holdAt = 0; const times = [];
      const mo = new MutationObserver(m => { muts += m.length; times.push(Math.round(performance.now() - holdAt)); }); for (const t of targets) mo.observe(t, { childList: true, characterData: true, subtree: true, attributes: true });
      const c = L.activeWorld().rect;
      const x = Math.round(c.left + c.width / 2), y = Math.round(c.top + c.height / 2);
      const map = document.getElementById('map') || document.body;
      holdAt = performance.now();
      map.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 71, pointerType: 'touch', isPrimary: true, bubbles: true, cancelable: true, clientX: x, clientY: y, buttons: 1 }));
      await new Promise(r => setTimeout(r, 900));
      map.dispatchEvent(new PointerEvent('pointerup', { pointerId: 71, pointerType: 'touch', isPrimary: true, bubbles: true, cancelable: true, clientX: x, clientY: y, buttons: 0 }));
      await new Promise(r => setTimeout(r, 500));
      mo.disconnect();
      return { measured: true, muts, times: times.slice(0, 8), surfaces: targets.length };
    });
    assert('S-05.norewrite', rewrite.measured ? rewrite.muts === 0 : null, J(rewrite));

    /* the surface tap above selects a place and the tray that opens belongs to it, not to the long press: clear it
       first, so the long press is judged on its own (DIR-D244 setup hygiene, not a relaxation of the assert) */
    await rq(() => { window.__lsShell.setTray(null); });
    await s(400);
    /* long press on the Time dock button toggles play exactly once and opens no tray */
    const lpRow = await rq(async () => {
      const L = window.__ls;
      const b = L.dockBtns.time || L.byName(/^time$/i);
      if (!b) return { offered: false };
      const p = document.getElementById('play');
      const was = p && p.getAttribute('aria-pressed');
      const r = b.getBoundingClientRect();
      const cx = Math.round(r.left + r.width / 2), cy = Math.round(r.top + r.height / 2);
      b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, clientX: cx, clientY: cy, pointerId: 81, pointerType: 'touch', isPrimary: true, buttons: 1 }));
      await new Promise(r2 => setTimeout(r2, 700));
      b.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, cancelable: true, clientX: cx, clientY: cy, pointerId: 81, pointerType: 'touch', isPrimary: true, buttons: 0 }));
      await new Promise(r2 => setTimeout(r2, 500));
      const now = p && p.getAttribute('aria-pressed');
      return { offered: true, before: was, after: now, toggledOnce: was !== now, tray: !!L.openTray() };
    });
    assert('S-05.longpress', lpRow.offered ? !!(lpRow.toggledOnce && !lpRow.tray) : false, J({ ...lpRow, note: 'the Time long press toggles play exactly once and opens no tray' }));
    await O.disarm();
    check('S-05 pinch matrix, drag, double-tap, guard, cancel, tap, no-rewrite and long press through the shared oracles',       ['S-05.surfaceSetup', 'S-05.pinch', 'S-05.pinchIn', 'S-05.pinchBoundary', 'S-05.pageZoom', 'S-05.drag', 'S-05.doubletap', 'S-05.guard', 'S-05.cancel', 'S-05.tap', 'S-05.norewrite', 'S-05.longpress'],
      J({ transport: caps, matrix: pinchMatrix, note: caps.multitouch ? null : 'this engine cannot deliver the events: INCONCLUSIVE, native iPhone retained' }));
  }

  /* S-06 — dock targets (LS-H05: the plant moves BETWEEN samples) */
  if (!want('S-06')) { /* scoped out */ } else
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
  if (!want('S-07')) { /* scoped out */ } else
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

  /* ================= S-08 — L-10 over real advice-refresh cycles, two independent recoveries (DIR-D175 §6) ================= */
  if (!want('S-08')) { /* scoped out */ } else
  if (!phone) notApplicable('S-08', 'phone contract');
  else {
    /* aggregate without overwriting: any failure wins, then any unobservable, else true */
    const merge = (id, ok, detail) => {
      const states = (A[id] && A[id].states) || [];
      states.push(ok === true ? true : ok === false ? false : null);
      const merged = states.includes(false) ? false : states.includes(null) ? null : true;
      assert(id, merged, detail);
      A[id].states = states;
    };
    const saved = await rq(async slot => {
      try { await window.__save.saveGame(slot); const rec = await window.__save.idb('readonly', st => st.get(slot)); if (!rec || !rec.bytes) return { ok: false, why: 'no slot record' }; const reopened = await Saves.open(rec.bytes); return { ok: !!(reopened && reopened.g), bytes: rec.bytes.length }; }
      catch (e) { return { ok: false, why: String((e && e.message) || e) }; }
    }, 'slot1');
    if (!saved.ok) { assert('S-08.refreshes', null, J({ saved })); assert('S-08.clear', null, J({ saved })); }
    else {
      /* the Journal's own top entry and the dock dot, read from the tray */
      const journalTop = () => rq(async () => {
        const L = window.__ls;
        const jb = L.dockBtns.journal;
        const dot = jb ? (jb.querySelector('[data-dot],.dot,[data-badge]') || /•/.test(L.name(jb)) || jb.getAttribute('data-dot') === '1') : false;
        let top = null;
        if (jb && L.openTray() !== 'journal') { jb.click(); await new Promise(r => setTimeout(r, 300)); }
        const t = L.trayOf('journal') || L.openTray();
        if (t) { const first = t.querySelector('#ls-journal-list li') || t.querySelector('li,[data-entry],.fr-jrow'); top = first ? (first.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 120) : null; document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); }
        return { top, dot: !!dot };
      });
      const adviceText = () => rq(() => { const t = document.getElementById('advicetext'); return t ? t.textContent.trim().slice(0, 80) : null; });
      const reload = async () => { await page.reload(); await inject(); await installPlant(); await page.waitForTimeout(900); await page.evaluate(() => { const w = document.getElementById('welcomeok'); if (w && !document.getElementById('welcome').hidden) w.click(); }); await page.waitForTimeout(400); };
      const guidanceOk = s => !!(s && s.top && /load/i.test(s.top) && s.dot === true);
      /* scenario 1: guidance survives at least three real advice-refresh cycles */
      await reload();
      const timeline = [];
      let refreshes = 0, last = await adviceText();
      for (let i = 0; i < 40 && refreshes < 3; i++) {
        await page.waitForTimeout(250);
        const now = await adviceText();
        if (now !== last) { refreshes++; last = now; timeline.push(await journalTop()); }
      }
      const established1 = timeline.length >= 3 && timeline.every(guidanceOk);
      assert('S-08.refreshes', timeline.length >= 3 && timeline.every(guidanceOk),
        J({ refreshes, samples: timeline.length, timeline, note: 'the guidance must hold across real advice-refresh cycles, not three page reloads' }));
      /* clearing scenario A: a successful Load */
      const loadRes = await rq(async slot => { try { const r = await window.__save.loadGame(slot); return { ok: r !== false }; } catch (e) { return { ok: false, why: String((e && e.message) || e) }; } }, 'slot1');
      await s(2200);
      const afterLoad = await journalTop();
      assert('S-08.clearedByLoad', !!(established1 && loadRes.ok && !/load/i.test(afterLoad.top || '') && !afterLoad.dot), J({ established: established1, load: loadRes, afterLoad }));
      /* clearing scenario B: re-establish the guidance independently, then start a new world — the action must exist AND succeed */
      await page.reload(); await inject(); await installPlant(); await page.waitForTimeout(1000);
      await page.evaluate(() => { const w = document.getElementById('welcomeok'); if (w && !document.getElementById('welcome').hidden) w.click(); });
      await page.waitForTimeout(600);
      const established2 = guidanceOk(await journalTop());
      await rq(() => { const tl = document.querySelector('[data-topline]'); if (tl && !window.__ls.openTray()) tl.click(); }); await s(450);
      const newWorld = await rq(async () => {
        const L = window.__ls;
        const b = L.byName(/^new planet$/i) || L.byName(/new world/i) || L.byName(/new solar system/i);
        if (!b) return { offered: false };
        const p0 = window.__planet;
        b.click(); await new Promise(r => setTimeout(r, 500));
        const y = document.querySelector('[data-cf="yes"]'); if (y) y.click();
        await new Promise(r => setTimeout(r, 1400));
        return { offered: true, confirmed: !!y, replaced: !!window.__planet && window.__planet !== p0 };
      });
      await s(1200);
      const afterNew = await journalTop();
      assert('S-08.clearedByNewWorld', !!(established2 && newWorld.offered && newWorld.confirmed && newWorld.replaced && !/load/i.test(afterNew.top || '') && !afterNew.dot),
        J({ established: established2, newWorld, afterNew, note: 'the new-world action must exist, be confirmed, replace the world, and clear the guidance' }));
      check('S-08 guidance holds over real refreshes and clears on both independent paths', ['S-08.refreshes', 'S-08.clearedByLoad', 'S-08.clearedByNewWorld'], J({ saved, refreshes }));
    }
  }

  /* ================= S-09 — every destructive path, real keyboard, aggregated (DIR-D175 §6) ================= */
  if (!want('S-09')) { /* scoped out */ } else
  if (!phone) notApplicable('S-09', 'phone contract');
  else {
    const merge = (id, ok, detail) => { const states = (A[id] && A[id].states) || []; states.push(ok === true ? true : ok === false ? false : null); assert(id, states.includes(false) ? false : states.includes(null) ? null : true, detail); A[id].states = states; };
    /* every destructive path is exercised on its own fresh page: no modal, overlay or focus from the last one */
    const fresh = async () => {
      await page.reload(); await inject(); await installPlant();
      await page.waitForTimeout(1100);
      await page.evaluate(() => { const w = document.getElementById('welcomeok'); if (w && !document.getElementById('welcome').hidden) w.click(); });
      await page.waitForTimeout(500);
      const txt = fs.readFileSync(FIXTURES.mature.file, 'utf8');
      await page.evaluate(async t => { const o = await Saves.open(t); window.__save.restoreGame(o.g); }, txt);
      await page.waitForTimeout(800);
      await page.evaluate(() => { const p = document.getElementById('play'); if (p && p.getAttribute('aria-pressed') === 'true') p.click(); });
      await page.waitForTimeout(300);
    };
    await fresh();
    const inv = await rq(() => {
      const L = window.__ls;
      const tabs = L.V('[data-tab],.fr-icon');
      return { count: document.querySelectorAll('[data-danger]').length, tabs: tabs.length, names: [...document.querySelectorAll('[data-danger]')].map(e => e.dataset.danger) };
    });
    /* LS-R3-06: a FROZEN inventory of the destructive actions this build must protect, taken from main 2fa2022, so
       removing a marker cannot remove its own test case. A required control that is present but no longer carries its
       marker FAILS; one this build does not have at all is INCONCLUSIVE (there is nothing here to protect). */
    const REQUIRED = [
      { key: 'kill-species', name: 'Kill species', kind: 'danger' },
      { key: 'wipe-life', name: 'Wipe out all life', kind: 'danger' },
      { key: 'new-planet', name: 'New planet', kind: 'danger' },
      { key: 'new-system', name: 'New solar system', kind: 'danger' },
      { key: 'seedall', name: 'Earth-like plants', kind: 'confirm' },
      { key: 'primordial', name: 'First cells only', kind: 'confirm' },
      { key: 'reset-earth', name: 'Reset to Earth-like', kind: 'confirm' },
      { key: 'new-barren', name: 'New barren planet', kind: 'confirm' }
    ];
    const frozen = await rq(req => {
      const btns = [...document.querySelectorAll('button')];
      const norm = e => String((e.textContent || '') + ' ' + (e.getAttribute('aria-label') || '') + ' ' + (e.dataset.danger || '')).replace(/\s+/g, ' ').trim().toLowerCase();
      return req.map(r => {
        const named = btns.filter(b => norm(b).includes(r.name.toLowerCase()) || (b.dataset.danger || '') === r.name);
        return { key: r.key, name: r.name, kind: r.kind, present: named.length > 0,
          marked: named.some(b => b.hasAttribute(r.kind === 'danger' ? 'data-danger' : 'data-confirm')) };
      });
    }, REQUIRED);
    const unmarked = frozen.filter(f => f.present && !f.marked), absent = frozen.filter(f => !f.present);
    merge('S-09.inventory', unmarked.length ? false : absent.length ? null : true, J({ frozen, unmarked, absent, discovered: inv.names }));
    const tabTo = async (test, max) => {
      for (let k = 0; k < max; k++) {
        await page.keyboard.press('Tab');
        const hit = await rq(() => { const a = document.activeElement; if (!a) return {}; const d = a.dataset || {};
          return { danger: d.danger || null, dock: d.dock || null, tab: d.tab || null, top: a.hasAttribute('data-topline'), text: (a.textContent || '').trim().slice(0, 24) }; });
        if (test(hit)) return { found: true, steps: k + 1, hit };
      }
      return { found: false };
    };
    /* DIR-D244: the two retiring actions (DIR-D179) get no keyboard route onto the map. They are reached with real
       Tab/Enter, exactly the walk S-09.reachKeys measures, never by focusing them from script. */
    const keyWalk = async nm => {
      await page.evaluate(() => { const a = document.activeElement; if (a && a.blur) a.blur(); });
      if (/^kill species$/i.test(nm)) {
        const d = await tabTo(h => h.dock === 'experiment', 100);
        if (!d.found) return { ok: false, why: 'no Experiment dock entry on the Tab path' };
        await page.keyboard.press('Enter'); await page.waitForTimeout(500);
        const k = await tabTo(h => h.danger === nm, 90);
        return { ok: k.found, steps: k.steps, via: 'dock Experiment' };
      }
      const t = await tabTo(h => h.top, 80);
      if (!t.found) return { ok: false, why: 'no topline on the Tab path' };
      await page.keyboard.press('Enter'); await page.waitForTimeout(500);
      const p = await tabTo(h => h.tab === 'planet', 60);
      if (!p.found) return { ok: false, why: 'no Planet section on the Tab path' };
      await page.keyboard.press('Enter'); await page.waitForTimeout(400);
      const w = await tabTo(h => h.danger === nm, 90);
      return { ok: w.found, steps: w.steps, via: 'topline and Planet' };
    };
    const paths = [];
    /* DIR-D245 F04: the purity baseline is taken before ANY navigation, with the game paused and settled, and the
       comparison is the full snapshot, the RNG, the clock, the energy and the intervention records. */
    const snapBase = async () => {
      await rq(() => { const p = document.getElementById('play'); if (p && p.getAttribute('aria-pressed') === 'true') p.click(); });
      await s(900);
      return rq(() => { const a = window.__ls.authority(); const P = window.__planet;
        return { a, acts: window.__activations ? window.__activations.count : null, year: P ? Math.round(P.year) : null,
          energy: a && a.bank != null ? a.bank : null, rs: a ? a.rs : null, tool: window.__sys ? __sys().tool : null,
          probe: window.__sys ? __sys().probe : null }; });
    };
    /* DIR-D262 F11: every field has to be a real reading before it is compared. Two missing readings used to compare
       equal and read as purity, so a snapshot with no hash, no RNG or no bank can no longer pass. */
    const validSnap = v => !!v && !!v.a && typeof v.a.hash === 'string' && v.a.hash.length >= 8 && v.a.hash !== 'null'
      && v.rs != null && v.rs !== 'null' && Number.isFinite(v.year) && Number.isFinite(v.energy) && Number.isFinite(v.acts)
      && v.tool != null && v.probe !== undefined;
    const purityOk = (b, c) => validSnap(b) && validSnap(c) && J(b.a.hash) === J(c.a.hash) && J(b.rs) === J(c.rs) && b.year === c.year
      && b.energy === c.energy && b.acts === c.acts && J(b.tool) === J(c.tool) && J(b.probe) === J(c.probe);
    const dialogNow = () => rq(() => { const L = window.__ls;
      const m = L.V('[role="dialog"][aria-modal="true"]')[0] || L.V('.fr-confirm').filter(L.vis)[0] || null; window.__lsModal = m;
      return { modal: !!m, label: m ? String(m.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 60) : null }; });
    const armedNow = () => rq(() => { const d = document.querySelector('[data-danger="Kill species"]'); return d ? d.getAttribute('aria-pressed') : null; });
    const rectOf = sel => rq(sl => { const L = window.__ls; const e = document.querySelector(sl);
      if (!e || !L.vis(e)) return null; e.scrollIntoView({ block: 'center' });
      const r = e.getBoundingClientRect(), t = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
      return { x: r.x + r.width / 2, y: r.y + r.height / 2, hit: !!(t && (t === e || e.contains(t))) }; }, sel);
    /* DIR-D288 (AUD-D285): a tap on a zoomed page. The point is computed from the visual viewport, the DELIVERED
       target is asserted, and the incoming page scale is reported. Nothing resets the scale: a scale the player
       set is a finding to report, never a state this harness may overrule. A dock that is outside the visual
       viewport at that scale is reported as exactly that, not tapped at an unreachable layout point. */
    const tapAt = async (pt, sel) => {
      const vv = await rq(() => ({ s: +visualViewport.scale.toFixed(4), ox: +visualViewport.offsetLeft.toFixed(1), oy: +visualViewport.offsetTop.toFixed(1),
        w: +visualViewport.width.toFixed(1), h: +visualViewport.height.toFixed(1) }));
      const inside = pt.x >= vv.ox && pt.x <= vv.ox + vv.w && pt.y >= vv.oy && pt.y <= vv.oy + vv.h;
      if (!inside) return { transport: 'offviewport', vv, sent: null, delivered: null, why: 'outside the visual viewport at scale ' + vv.s };
      const sent = { x: Math.round(pt.x - vv.ox), y: Math.round(pt.y - vv.oy) };
      await rq(sl => { window.__lastTapTarget = null;
        const rec = e => { const t = e.target; window.__lastTapTarget = { tag: t && t.tagName, id: t && t.id,
          cls: t && String(t.className || '').slice(0, 40), inTarget: !!(sl && t && t.closest && t.closest(sl)) }; };
        document.addEventListener('pointerdown', rec, { capture: true, once: true });
        document.addEventListener('touchstart', rec, { capture: true, once: true }); }, sel);
      let transport;
      try { await page.touchscreen.tap(sent.x, sent.y); transport = 'touch'; }
      catch (e) { await page.mouse.click(sent.x, sent.y); transport = 'mouse'; }
      await s(120);
      const delivered = await rq(() => window.__lastTapTarget || null);
      return { transport, vv, sent, delivered, inTarget: !!(delivered && delivered.inTarget) }; };
    const blurAll = () => page.evaluate(() => { const a = document.activeElement; if (a && a.blur) a.blur(); });

    /* DIR-D245 F01/F02/F03: each retiring control is measured on its own, with a result for touch, keyboard,
       activation, cancel/disarm and purity. Enter is pressed from a real Tab walk; the front door asks once on any
       [data-danger] activation (frontdoor.js:203), so where that dialog is up the confirmed activation is the next
       Enter — the required end state is measured, never a scripted click. */
    const retiringCase = async (nm, key) => {
      paths.push({ case: key, nm });
      await fresh();
      const base = await snapBase();
      /* keyboard: Tab from a known start focus (body), Shift+Tab away and back, Enter, Escape */
      await blurAll();
      const walk = await keyWalk(nm);
      const focused = await rq(() => { const a = document.activeElement; return a && a.dataset ? a.dataset.danger || null : null; });
      merge('S-09.' + key + '.reachKeys', !!(walk.ok && focused === nm), J({ nm, walk, focused, note: 'real Tab from the page body, no focus() or click()' }));
      await page.keyboard.press('Shift+Tab'); await page.waitForTimeout(100);
      const left = await rq(() => { const a = document.activeElement; return a && a.dataset ? a.dataset.danger || null : null; });
      await page.keyboard.press('Tab'); await page.waitForTimeout(100);
      const backTo = await rq(() => { const a = document.activeElement; return a && a.dataset ? a.dataset.danger || null : null; });
      merge('S-09.' + key + '.shiftTab', left !== nm && backTo === nm, J({ left, backTo }));
      await page.keyboard.press('Enter'); await page.waitForTimeout(500);
      const d1 = await dialogNow();
      /* the product asks once on any [data-danger] activation (frontdoor.js:203): this is a confirmation control,
         the same as Wipe out all life. Named, focus-trapped, then Escape and Cancel each on its own. */
      const named = !!(d1.modal && d1.label && d1.label.toLowerCase().includes(nm.toLowerCase()));
      const trapped = await rq(() => !!(window.__lsModal && window.__lsModal.contains(document.activeElement)));
      const unarmedNow = () => rq(() => ({ anyDanger: [...document.querySelectorAll('[data-danger]')].some(d => d.getAttribute('aria-pressed') === 'true'),
        notice: !!window.__atlasArm, tool: window.__sys ? __sys().tool : null }));
      const keyArm = await unarmedNow();
      const keyUnarmed = !keyArm.anyDanger && !keyArm.notice;
      /* DIR-D266 S09: the armed TOOL is not merely "not this action": it is the same unarmed selection the baseline holds */
      const keyToolSame = keyArm.tool === base.tool;
      /* DIR-D262 F09: a confirmation control is open WITH nothing armed — the old acceptance took either one. */
      merge('S-09.' + key + '.activation', !!(named && trapped && keyUnarmed && keyToolSame),
        J({ nm, dialog: d1, named, trapped, armed: keyArm, unarmed: keyUnarmed, toolSame: keyToolSame, baselineTool: base.tool,
          note: 'the confirmation must open, be named for this action, hold focus, leave the tool unarmed, and leave the tool as the baseline found it' }));
      /* DIR-D249 F07: the dialog needs an accessible name of its own, asserted rather than recorded */
      const accName = await rq(() => { const m = window.__lsModal; if (!m) return null;
        const lb = m.getAttribute('aria-labelledby');
        const n1 = (m.getAttribute('aria-label') || '').trim();
        const n2 = lb ? String((document.getElementById(lb) || {}).textContent || '').trim() : '';
        return { ariaLabel: n1, labelledby: n2, name: n1 || n2 }; });
      merge('S-09.' + key + '.name', !!(accName && accName.name && accName.name.length > 3), J({ accName, note: 'a dialog without its own accessible name fails here' }));
      /* F06: the original focus trap, on this control's own dialog */
      let trapped2 = true; const tabLog = [];
      for (let k = 0; k < 3; k++) { await page.keyboard.press('Tab'); await page.waitForTimeout(70);
        const inside = await rq(() => !!(window.__lsModal && window.__lsModal.contains(document.activeElement))); tabLog.push(inside); trapped2 = trapped2 && inside; }
      for (let k = 0; k < 2; k++) { await page.keyboard.press('Shift+Tab'); await page.waitForTimeout(70);
        const inside = await rq(() => !!(window.__lsModal && window.__lsModal.contains(document.activeElement))); tabLog.push(inside); trapped2 = trapped2 && inside; }
      merge('S-09.' + key + '.trap', trapped2, J({ tabLog, note: 'real Tab/Shift+Tab, containment checked after every press' }));
      await page.keyboard.press('Escape'); await page.waitForTimeout(480);
      const esc = await rq(n => { const L = window.__ls; const d = document.querySelector('[data-danger="' + n + '"]');
        return { closed: !(window.__lsModal && L.vis(window.__lsModal)), armed: d ? d.getAttribute('aria-pressed') : null,
          focusBack: !!(document.activeElement && document.activeElement === d) }; }, nm);
      merge('S-09.' + key + '.escapePath', !!(esc.closed && !/true/.test(String(esc.armed)) && esc.focusBack),
        J({ esc, note: 'Escape closes it, nothing is armed, and focus returns to the control' }));
      /* Cancel, reached and pressed on its own, after reopening with Enter */
      await page.keyboard.press('Enter'); await page.waitForTimeout(500);
      const d2 = await dialogNow();
      /* DIR-D262 F10: Cancel is reached with real Tab / Shift+Tab, never focus() — the button that focus() lands on is
         not the same claim as a control a keyboard can walk to. */
      await page.keyboard.press('Tab'); await page.waitForTimeout(90);
      await page.keyboard.press('Shift+Tab'); await page.waitForTimeout(90);
      const cancelAt = await rq(() => { const L = window.__ls; const m = window.__lsModal; if (!m) return null;
        const a = document.activeElement; if (!a || !m.contains(a)) return false;
        return /cancel|stay|no/i.test(L.name(a)); });
      await page.keyboard.press('Enter'); await page.waitForTimeout(500);
      const afterCancel = await rq(n => { const L = window.__ls; const d = document.querySelector('[data-danger="' + n + '"]');
        return { closed: !(window.__lsModal && L.vis(window.__lsModal)), armed: d ? d.getAttribute('aria-pressed') : null,
          focusBack: !!(document.activeElement && document.activeElement === d) }; }, nm);
      merge('S-09.' + key + '.cancel', !!(d2.modal && cancelAt && afterCancel.closed && !/true/.test(String(afterCancel.armed)) && afterCancel.focusBack),
        J({ d2, cancelAt, afterCancel, note: 'Cancel closes it, arms nothing, and returns focus to the control exactly as Escape does' }));
      const afterKeys = await snapBase();
      merge('S-09.' + key + '.purity', purityOk(base, afterKeys), J({ base, afterKeys, note: 'hash, RNG, year, energy, activations, armed tool and probe compared across the whole key path' }));
      /* touch: a real tap on the dock entry and on the control; a mouse fallback is reported apart and never counted */
      /* each transport is measured on its own fresh page, so the key path cannot leave an armed tool on the touch path */
      await fresh();
      const baseT = await snapBase();
      await blurAll();
      await rq(() => window.__lsShell.setTray(null)); await s(400);
      /* the tray is only tapped open when it is really closed: tapping the dock while it is open would close it */
      if (await rq(() => window.__lsShell.openName())) { await page.keyboard.press('Escape'); await s(450); }
      const trayAtStart = await rq(() => window.__lsShell.openName());
      const dockSel = key === 'kill' ? '[data-dock="experiment"]' : '[data-topline]';
      const dock = await rectOf(dockSel);
      const dockTap = dock ? await tapAt(dock, dockSel) : null;
      let transport = dockTap ? dockTap.transport : null;
      let tapInfo = null;
      await s(650);
      if (key === 'wipe') { const tab = await rectOf('[data-tab="planet"]'); if (tab) { const t2 = await tapAt(tab, '[data-tab="planet"]'); if (t2 && t2.transport === 'mouse') transport = 'mouse'; await s(550); } }
      const ctrl = await rectOf('[data-danger="' + nm + '"]');
      let activated = false;
      if (ctrl) { tapInfo = await tapAt(ctrl, '[data-danger="' + nm + '"]');
        if (tapInfo && tapInfo.transport === 'mouse') transport = 'mouse'; else if (tapInfo && tapInfo.transport !== 'touch') transport = tapInfo.transport; await s(550);
        const d2 = await dialogNow(); const a2 = await armedNow(); const tArm = await unarmedNow();
        /* DIR-D262 F09: both transports, one contract — the confirmation is open and nothing is armed. */
        activated = !!(d2.modal && !/true/.test(String(a2)) && !tArm.anyDanger && !tArm.notice); }
      merge('S-09.' + key + '.reachTouch', transport === 'touch' && !!(ctrl && ctrl.hit) && activated && !!(tapInfo && tapInfo.inTarget),
        J({ nm, key, transport, trayAtStart, dock: !!dock, ctrl, activated, tap: tapInfo, scale: tapInfo && tapInfo.vv && tapInfo.vv.s,
          note: 'a real tap at the visual-viewport point, with the delivered target asserted; a mouse fallback or an unreachable point is reported here and never counted as touch' }));
      for (let k = 0; k < 3; k++) { const down = await rq(() => { const d = document.querySelector('[data-danger="Kill species"]'); return d ? d.getAttribute('aria-pressed') : null; });
        if (!/true/.test(String(down))) break; await page.keyboard.press('Escape'); await page.waitForTimeout(420); }
      await page.keyboard.press('Escape'); await page.waitForTimeout(420);
      /* DIR-D266 S09: the confirmation the real tap opened is actually gone before the purity reading is taken */
      const touchClosed = await rq(() => { const L = window.__ls; const m = document.querySelector('.fr-confirm');
        return { modal: !!(m && L.vis(m)) || !!(window.__lsModal && L.vis(window.__lsModal)) }; });
      merge('S-09.' + key + '.touchDismiss', transport === 'touch' && touchClosed.modal === false,
        J({ touchClosed, note: 'the confirmation opened by the real tap is dismissed, not left behind for the next page' }));
      const afterTouch = await snapBase();
      /* DIR-D262 F09: the tap no longer arms anything, so the tool is part of the comparison like every other field */
      merge('S-09.' + key + '.touchPurity', transport === 'touch' && purityOk(baseT, afterTouch), J({ transport, base: baseT, afterTouch, note: 'hash, RNG, year, energy, activations, armed tool and probe compared across the whole touch path' }));
    };
    const CASES = process.env.CASE ? process.env.CASE.split(',') : null;
    for (const [nm, key] of [['Kill species', 'kill'], ['Wipe out all life', 'wipe']]) if (!CASES || CASES.includes(key)) await retiringCase(nm, key);

    /* the rest of the destructive paths keep the full dialog contract, reached with a real keyboard */
    for (let i = 0; i < inv.count; i++) {
      const nm = await rq(idx => { const d = document.querySelectorAll('[data-danger]')[idx]; return d ? (d.dataset.danger || '') : ''; }, i);
      if (/^(kill species|wipe out all life)$/i.test(nm)) continue;
      if (i > 0) await fresh();
      const reach = await rq(async idx => {
        const L = window.__ls;
        const tabs = L.V('[data-tab],.fr-icon');
        if (!L.openTray()) { const tl = document.querySelector('[data-topline]'); if (tl) { tl.click(); await new Promise(r => setTimeout(r, 350)); } }
        let d = document.querySelectorAll('[data-danger]')[idx];
        if (!d) return { ok: false };
        if (!L.vis(d)) { for (const t of tabs) { t.click(); await new Promise(r => setTimeout(r, 260)); if (L.vis(d)) break; } }
        d.scrollIntoView({ block: 'center' });
        if (!L.vis(d)) return { ok: false, why: 'not reachable' };
        d.dataset.lsOpener = '1'; d.focus();
        return { ok: document.activeElement === d, name: L.name(d).slice(0, 30) };
      }, i);
      if (!reach.ok) { paths.push({ i, reached: false, why: reach.why || 'could not focus the path' }); merge('S-09.paths', false, J({ i, reach })); continue; }
      await page.keyboard.press('Enter');
      await page.waitForTimeout(500);
      const open = await rq(() => {
        const L = window.__ls;
        const m = L.V('[role="dialog"][aria-modal="true"]')[0] || L.V('.fr-confirm').filter(L.vis)[0] || null;
        window.__lsModal = m;
        const label = m ? (m.getAttribute('aria-label') || (m.getAttribute('aria-labelledby') && (document.getElementById(m.getAttribute('aria-labelledby')) || {}).textContent) || (m.querySelector('b,h1,h2,h3') || {}).textContent || (m.querySelector('p') || {}).textContent || '') : '';
        return { modal: !!m, focusInside: !!(m && m.contains(document.activeElement)), label: String(label).replace(/\s+/g, ' ').trim().slice(0, 60) };
      });
      const row = { i, reached: true, name: reach.name, ...open, tabs: [] };
      if (!open.modal) { paths.push(row); merge('S-09.paths', false, J({ i, note: 'Enter on the destructive path opened no confirmation' })); continue; }
      merge('S-09.paths', true, J({ i, name: reach.name }));
      merge('S-09.name', !!(open.label && open.label.length > 3), J({ i, label: open.label }));
      merge('S-09.trap', open.focusInside === true, J({ i, focusInside: open.focusInside }));
      let trapped = true;
      for (let k = 0; k < 4; k++) { await page.keyboard.press('Tab'); await page.waitForTimeout(60); const inside = await rq(() => !!(window.__lsModal && window.__lsModal.contains(document.activeElement))); row.tabs.push(inside); trapped = trapped && inside; }
      for (let k = 0; k < 2; k++) { await page.keyboard.press('Shift+Tab'); await page.waitForTimeout(60); const inside = await rq(() => !!(window.__lsModal && window.__lsModal.contains(document.activeElement))); row.tabs.push(inside); trapped = trapped && inside; }
      merge('S-09.trap', trapped, J({ i, tabs: row.tabs, note: 'real Tab/Shift+Tab, checked after every press' }));
      await page.keyboard.press('Escape'); await page.waitForTimeout(400);
      const esc = await rq(() => ({ closed: !(window.__lsModal && window.__ls.vis(window.__lsModal)), returned: !!(document.activeElement && document.activeElement.dataset && document.activeElement.dataset.lsOpener === '1') }));
      merge('S-09.escape', !!(esc.closed && esc.returned), J({ i, esc }));
      /* reopen with the real keyboard, focus Cancel with Tab and press Enter: nothing may commit */
      const reopened = await (async () => {
        for (let attempt = 0; attempt < 2; attempt++) {
          await rq(name => { const d = [...document.querySelectorAll('[data-danger]')].find(e => (e.dataset.danger || '') === name); if (d) { d.scrollIntoView({ block: 'center' }); d.focus(); } }, reach.name);
          await page.keyboard.press('Enter'); await page.waitForTimeout(600);
          const seen = await rq(() => { const L = window.__ls; const m = L.V('[role="dialog"][aria-modal="true"]')[0] || L.V('.fr-confirm').filter(L.vis)[0] || null; window.__lsModal = m; return !!m; });
          if (seen) return true;
        }
        return false;
      })();
      const kc = await rq(async () => {
        const L = window.__ls;
        const m = L.V('[role="dialog"][aria-modal="true"]')[0] || L.V('.fr-confirm').filter(L.vis)[0] || null;
        if (!m) return { modal: false };
        const cancel = [...m.querySelectorAll('button')].find(e => /cancel|stay|no/i.test(L.name(e)));
        if (!cancel) return { modal: true, cancel: false };
        cancel.focus();
        return { modal: true, cancel: true, focused: document.activeElement === cancel, a0: L.authority() };
      });
      if (!kc.cancel) { merge('S-09.cancel', false, J({ i, kc, note: 'the dialog must offer a cancel' })); continue; }
      await page.keyboard.press('Enter'); await page.waitForTimeout(500);
      const after = await rq(() => ({ a: window.__ls.authority(), closed: !(window.__lsModal && window.__ls.vis(window.__lsModal)) }));
      const committed = J(after.a) !== J(kc.a0);
      merge('S-09.cancel', !(committed) && after.closed, J({ i, focused: kc.focused, committed, closed: after.closed }));
      paths.push(row);
    }
    /* S-09.paths stands on the two retiring paths plus the dialog sweep above */
    /* only the cases this run actually measured: a filtered run (CASE=...) must not be judged on a control it skipped */
    const measured = ['kill', 'wipe'].filter(k => A['S-09.' + k + '.activation']);
    const retireOk = measured.length > 0 && measured.every(k => ['activation', 'escapePath', 'cancel', 'purity'].every(x => A['S-09.' + k + '.' + x] && A['S-09.' + k + '.' + x].ok === true));
    merge('S-09.paths', retireOk ? true : null, J({ note: 'per-control results below; this row no longer stands alone for the retiring tools' }));
    check('S-09 every destructive path is keyboard-first, named, trapped, cancellable and reversible',
      ['S-09.paths', 'S-09.name', 'S-09.trap', 'S-09.cancel', 'S-09.escape',
       'S-09.kill.reachKeys', 'S-09.kill.shiftTab', 'S-09.kill.reachTouch', 'S-09.kill.activation', 'S-09.kill.name', 'S-09.kill.trap', 'S-09.kill.escapePath', 'S-09.kill.cancel', 'S-09.kill.purity', 'S-09.kill.touchPurity', 'S-09.kill.touchDismiss',
       'S-09.wipe.reachKeys', 'S-09.wipe.shiftTab', 'S-09.wipe.reachTouch', 'S-09.wipe.activation', 'S-09.wipe.name', 'S-09.wipe.trap', 'S-09.wipe.escapePath', 'S-09.wipe.cancel', 'S-09.wipe.purity', 'S-09.wipe.touchPurity', 'S-09.wipe.touchDismiss'],
      J({ inventory: inv, paths }));
  }

  /* ================= S-12 — one in-page phone → desktop → phone resize (DIR-D245 P01–P07) ================= */
  if (!want('S-12')) { /* scoped out */ } else
  if (!phone) notApplicable('S-12', 'phone contract');
  else {
    const vp0 = page.viewportSize() || { width: 430, height: 932 };
    await page.reload(); await inject(); await installPlant();
    await page.waitForTimeout(1200);
    await page.evaluate(() => { const w = document.getElementById('welcomeok'); if (w && !document.getElementById('welcome').hidden) w.click(); });
    await page.waitForTimeout(700);
    /* the world's own readings (energy, year, seed, census), kept beside the shared oracle and used by P06 */
    const world = () => rq(() => { const a = window.__ls.authority(); const P = window.__planet;
      let elev = 0; if (P && P.elev) for (let i = 0; i < P.elev.length; i += 512) elev = (elev + P.elev[i]) % 1000003;
      return { rs: a ? a.rs : null, bank: a && a.bank, year: P ? Math.round(P.year) : null, seed: P ? P.seed : null,
        species: P ? (P.species || []).length + (P.animals || []).length + (P.fungi || []).length : null, elev }; });
    const armedList = () => rq(() => [...document.querySelectorAll('[data-tool][aria-pressed="true"]')].map(e => e.dataset.tool).filter(t => t !== 'inspect'));
    const dangerList = () => rq(() => [...document.querySelectorAll('[data-danger]')].filter(d => d.getAttribute('aria-pressed') === 'true').map(d => d.dataset.danger));
    /* DIR-D266 C/F02 + S12-R01: the ONE authority oracle (ls-authority.js), the same one VISUAL-005 r3 uses. It hashes
       the whole save picture — every field, `hash` included — normalizes only the named camera/viewport fields (each
       justified in that file), and carries the bank, the year, the RNG digest and the census beside it. The world is
       paused for the whole round trip, because a running world changes between two reads and then nothing is comparable. */
    const snapAll = () => rq(AUTH.SNAP, { settleMs: 260 });
    /* S12-R03: a populated fixture, asserted before anything is sampled. An empty world makes every boundary trivially
       equal, so species and settlements must both be non-zero first. */
    const populated = await rq(async fx => {
      const txt = await (await fetch(fx)).text();
      const o = await Saves.open(txt);
      window.__save.restoreGame(o.g);
      await new Promise(r => setTimeout(r, 900));
      const P = window.__planet;
      return { applied: true, year: Math.round(P.year), seed: P.seed,
        species: (P.species || []).length + (P.animals || []).length + (P.fungi || []).length, towns: (P.settlements || []).length };
    }, fixture);
    const snap0 = await rq(AUTH.SNAP, { pause: true, leave: true, settleMs: 1100 });
    const nodes0 = await rq(AUTH.NODE_SAMPLE, 'phone');
    /* DIR-D269 S12-R02: a second phone sample, so phone→phone is compared too — same element, parent and siblings */
    const nodes0b = await rq(AUTH.NODE_SAMPLE, 'phone2');
    const armed0 = await armedList(); const dangerArmed0 = await dangerList();
    await rq(() => window.__lsShell.setTray('experiment')); await s(800);
    const base = await world();
    const armedOnOpen = await armedList();
    /* P01: opening AND closing the tray arms nothing and opens no confirmation */
    await rq(() => window.__lsShell.setTray(null)); await s(650);
    const armedOnClose = await armedList();
    const dialogOnClose = await rq(() => { const L = window.__ls; const m = document.querySelector('.fr-confirm'); return !!(m && L.vis(m)) || !!(window.__lsModal && L.vis(window.__lsModal)); });
    /* P02: World -> Planet must trigger nothing destructive */
    await rq(() => window.__lsShell.setTray('world')); await s(750);
    const planetTab = await rq(() => { const b = document.querySelector('[data-tab="planet"]'); if (!b) return null; b.click(); return true; });
    await s(750);
    const afterPlanetArmed = await armedList();
    const afterPlanetDialog = await rq(() => { const L = window.__ls; const m = document.querySelector('.fr-confirm'); return !!(m && L.vis(m)) || !!(window.__lsModal && L.vis(window.__lsModal)); });
    await rq(() => window.__lsShell.setTray(null)); await s(450);
    await rq(() => window.__lsShell.setTray('experiment')); await s(800);
    assert('S-12.p1', armedOnOpen.length === 0 && armedOnClose.length === 0 && dialogOnClose === false,
      J({ armedOnOpen, armedOnClose, dialogOnClose, note: 'opening and closing the Experiment tray arms nothing, applies nothing and opens no confirmation' }));
    assert('S-12.p2', !!planetTab && afterPlanetArmed.length === 0 && afterPlanetDialog === false,
      J({ planetTab, afterPlanetArmed, afterPlanetDialog, note: 'World → Planet triggers nothing destructive' }));
    const before = await rq(() => { const t = document.getElementById('tools'); window.__tn = t; window.__dn = document.querySelector('.fr-danger');
      const par = t.parentElement, idx = [...par.children].indexOf(t);
      return { id: t.id, count: document.querySelectorAll('[id="tools"], [id="tools-dup"], .row[aria-label="What a tap on the map does"]').length, idx, parent: par.className,
        tray: !!(t.closest('.ls-tray') && t.closest('.ls-tray').dataset.tray) }; });
    await page.setViewportSize({ width: 1400, height: 900 }); await s(1000);
    const desktop = await rq(() => { const t = window.__tn, cur = document.getElementById('tools');
      return { same: !!t && t === cur, inToolsPanel: !!(t && t.closest('[data-tabpanel="tools"]')),
        parent: t && t.parentElement ? t.parentElement.className : null, idx: t && t.parentElement ? [...t.parentElement.children].indexOf(t) : -1, count: document.querySelectorAll('[id="tools"], [id="tools-dup"], .row[aria-label="What a tap on the map does"]').length }; });
    const deskArmed = await armedList();
    const deskWorld = await world();
    const snapDesktop = await snapAll();
    const nodesDesktop = await rq(AUTH.NODE_SAMPLE, 'desk');
    const dangerArmedDesk = await dangerList();
    await page.setViewportSize({ width: vp0.width, height: vp0.height }); await s(1000);
    const back = await rq(() => { const t = window.__tn, cur = document.getElementById('tools');
      const par = t && t.parentElement;
      return { same: !!t && t === cur, inTray: !!(t && t.closest('.ls-tray[data-tray="experiment"]')),
        parent: par ? par.className : null, count: document.querySelectorAll('[id="tools"], [id="tools-dup"], .row[aria-label="What a tap on the map does"]').length,
        last: !!(par && par.lastElementChild === t), idx: par ? [...par.children].indexOf(t) : -1 }; });
    const backArmed = await armedList();
    const after = await world();
    const snapBack = await snapAll();
    const nodesBack = await rq(AUTH.NODE_SAMPLE, 'back');
    const dangerArmedBack = await dangerList();
    /* S12-R02: one identity oracle for BOTH hosted nodes — the element, its parent and its whole sibling list, by
       node reference, between the two phone boundaries */
    const nodeCmp = await rq(AUTH.NODE_COMPARE, ['phone', 'back']);
    /* DIR-D269 S12-R02: the DESKTOP boundary is compared as well: phone→desktop and desktop→phone, by node reference */
    /* the cross-layout boundaries keep the same NODE: they move it into the other layout's own home on purpose, so their
       parent and siblings are not expected to match (place:false); phone→phone compares the place as well */
    const cmpPhoneDesk = await rq(AUTH.NODE_COMPARE, ['phone', 'desk', { place: false }]);
    const cmpDeskBack = await rq(AUTH.NODE_COMPARE, ['desk', 'back', { place: false }]);
    const cmpPhonePhone = await rq(AUTH.NODE_COMPARE, ['phone', 'phone2']);
    /* P07: another tool still works after the round trip */
    await rq(() => window.__lsShell.setTray('experiment')); await s(800);
    const raise = await rq(() => { const b = document.querySelector('[data-tool="raise"]'); if (!b || !window.__ls.vis(b)) return { offered: false };
      b.scrollIntoView({ block: 'center' }); b.click(); return { offered: true, armed: b.getAttribute('aria-pressed') }; });
    await page.keyboard.press('Escape'); await s(450);
    await page.keyboard.press('Escape'); await s(450);
    const raisedOff = await armedList();
    assert('S-12.p3', before.count === 1 && desktop.same === true && back.same === true && desktop.count === 1 && back.count === 1,
      J({ before, desktop, back, note: 'the same node across both resizes, never a copy' }));
    assert('S-12.p4', desktop.inToolsPanel === true && back.inTray === true && back.last === true, J({ desktop, back, note: 'each mode owns it again: the Tools panel on a wide screen, the Experiment tray on a phone' }));
    assert('S-12.p5', desktop.count === 1 && back.count === 1, J({ before, back, note: 'one node carries the id at every boundary, never a copy (the parent and sibling REFERENCES are compared in P08)' }));
        assert('S-12.p6', J(base) === J(deskWorld) && J(base) === J(after),
      J({ base, deskWorld, after, note: 'world hash, energy and year are identical across the whole round trip' }));
    assert('S-12.p7', !!(raise.offered && raise.armed === 'true') && raisedOff.length === 0,
      J({ raise, raisedOff, note: 'another tool still arms after the round trip, and goes down again' }));
    /* C/F01 + S12-R02: BOTH hosted nodes through the same resize, read by one oracle. Each boundary queries the element
       mounted at that moment, requires it to be unique and connected, and keeps the element, its parent and its whole
       sibling list as NODE REFERENCES. The verdict compares those references; class names never decide it. */
    const deskIdentity = !!(nodesDesktop.tools.unique && nodesDesktop.danger.unique && nodesDesktop.tools.connected
      && nodesDesktop.danger.connected && nodesDesktop.tools.found === 1 && nodesDesktop.danger.found === 1);
    const dangerOk = !!(nodeCmp.ok === true && cmpPhoneDesk.ok === true && cmpDeskBack.ok === true && cmpPhonePhone.ok === true && deskIdentity
      && populated.species > 0 && populated.towns > 0
      && nodes0.tools.unique && nodes0.danger.unique && nodesBack.tools.unique && nodesBack.danger.unique
      && nodes0.tools.connected && nodes0.danger.connected && nodesBack.tools.connected && nodesBack.danger.connected
      && nodes0.tools.tray === 'experiment' && nodesBack.tools.tray === 'experiment' && nodesDesktop.tools.tray === null && nodesDesktop.tools.panel === 'tools'
      && nodes0.danger.panel === 'planet' && nodesBack.danger.panel === 'planet' && nodesDesktop.danger.tray === null && nodesDesktop.danger.panel === 'life');
    assert('S-12.p8', dangerOk,
      J({ verdict: { phoneBack: nodeCmp.ok, phoneDesk: cmpPhoneDesk.ok, deskBack: cmpDeskBack.ok, phonePhone: cmpPhonePhone.ok,
          sameNodeAcrossDesktop: { tools: [cmpPhoneDesk.keys.tools.sameNode, cmpDeskBack.keys.tools.sameNode],
            danger: [cmpPhoneDesk.keys.danger.sameNode, cmpDeskBack.keys.danger.sameNode] } },
        compare: { phoneBack: nodeCmp, phoneDesk: cmpPhoneDesk, deskBack: cmpDeskBack, phonePhone: cmpPhonePhone },
        phone: { tools: nodes0.tools, danger: nodes0.danger }, phone2: { tools: nodes0b.tools, danger: nodes0b.danger },
        desktop: { tools: nodesDesktop.tools, danger: nodesDesktop.danger }, back: { tools: nodesBack.tools, danger: nodesBack.danger },
        populated: { species: populated.species, towns: populated.towns },
        note: 'one node per boundary for both #tools and the Danger box: unique and connected at every boundary, the same element across desktop, and back in the SAME parent at the same index among the same siblings by node reference (phone→back and phone→phone)' }));
    /* C/F02 + S12-R01: the shared authoritative digest at every boundary, the hash kept, only the named camera/viewport
       fields normalized, with the armed state asserted at every boundary as well. */
    /* DIR-D269 AUTH-R01: the play state the readings paused is restored before the verdict, and its own verdict is part of
       the claim: a picture compared over a world that was left running proves nothing. */
    const resumed = await rq(AUTH.RESUME, snap0.wasPlaying);
    const p9a = AUTH.compare(snap0, snapDesktop), p9b = AUTH.compare(snap0, snapBack);
    const snapOk = !!(snap0.ok && snapDesktop.ok && snapBack.ok && p9a.ok && p9b.ok
      && snap0.paused === true && snapDesktop.paused === true && snapBack.paused === true && resumed.ok === true
      && populated.species > 0 && populated.towns > 0 && snap0.species > 0 && snap0.towns > 0
      && armed0.length === 0 && deskArmed.length === 0 && backArmed.length === 0
      && dangerArmed0.length === 0 && dangerArmedDesk.length === 0 && dangerArmedBack.length === 0);
    assert('S-12.p9', snapOk,
      J({ verdict: { diffs: { desktop: p9a.diffs, back: p9b.diffs },
          why: { desktop: p9a.why || [], back: p9b.why || [] },
          pausedAt: { phone: snap0.paused, desk: snapDesktop.paused, back: snapBack.paused }, resumed, ok: [p9a.ok, p9b.ok] },
        before: snap0, desktop: snapDesktop, back: snapBack, diffs: { desktop: p9a.diffs, back: p9b.diffs }, oracle: AUTH.VERSION,
        identity: { world: [snap0.world, snapDesktop.world, snapBack.world], settings: [snap0.settings, snapDesktop.settings, snapBack.settings],
          keptSettings: snap0.settingsKept, excludedSettings: snap0.excluded },
        pausedAt: { phone: snap0.paused, desk: snapDesktop.paused, back: snapBack.paused }, resumed,
        populated: { species: populated.species, towns: populated.towns },
        armedAt: { phone: armed0, desk: deskArmed, back: backArmed },
        dangerArmedAt: { phone: dangerArmed0, desk: dangerArmedDesk, back: dangerArmedBack },
        note: 'the whole save picture hashed (hash kept), only the named camera/viewport fields normalized, plus bank, year, RNG and census — identical at every boundary, nothing armed' }));
    assert('S-12.populated', phone ? populated.species > 0 && populated.towns > 0 : null,
      J({ populated, resumed, note: 'a populated fixture is asserted before anything is measured: an empty world makes every boundary trivially equal' }));
    check('S-12 placement survives one in-page phone → desktop → phone resize', ['S-12.populated', 'S-12.p1', 'S-12.p2', 'S-12.p3', 'S-12.p4', 'S-12.p5', 'S-12.p6', 'S-12.p7', 'S-12.p8', 'S-12.p9'],
      J({ base, before, desktop, back, resumed }));
  }

  const ca3 = (() => { try { return JSON.parse(fs.readFileSync(CA3, 'utf8')); } catch (e) { return null; } })();
  if (want('S-10')) {
  /* ================= S-10 — containment, legacy parity, allowlist modes, mapping vs inventory (DIR-D175 §5, §7) ================= */
  const mapping = (() => { try { return JSON.parse(fs.readFileSync(MAPPING, 'utf8')); } catch (e) { return null; } })();
  const inventory = (() => { try { return JSON.parse(fs.readFileSync(INVENTORY, 'utf8')); } catch (e) { return null; } })();
  const suiteRuns = {};
  for (const [n, p] of Object.entries(SUITES)) {
    if (process.env.SUITES === '0') { suiteRuns[n] = 'skipped'; continue; }
    if (!fs.existsSync(p)) { suiteRuns[n] = 'missing'; continue; }
    try { cp.execFileSync(process.execPath, [path.join(ROOT, 'tests/serve.js'), p], { cwd: ROOT, encoding: 'utf8', timeout: 300000, env: Object.assign({}, process.env, { W: String(vp.w), H: String(vp.h) }) }); suiteRuns[n] = 'green'; }
    catch (e) { suiteRuns[n] = 'fail(' + (e.status === undefined ? 'timeout' : e.status) + ')'; }
  }
  /* containment: every tray reached and browsed, authority compared after open, browse and close, paused proven */
  const containment = await rq(async () => {
    const J = JSON.stringify;
    const L = window.__ls;
    if (!L.dock) return { dock: false };
    const sleep = ms => new Promise(r => setTimeout(r, ms));
    const order = ['time', 'journal', 'atlas', 'world', 'place', 'experiment'];
    const p = document.getElementById('play');
    if (p && p.getAttribute('aria-pressed') === 'true') p.click();
    await sleep(300);
    { const A0 = window.__planet ? +window.__planet.year : null, R0 = window.__planet && window.__planet.rs ? J(Array.from(window.__planet.rs)) : null; await sleep(400);
      const A1 = window.__planet ? +window.__planet.year : null, R1 = window.__planet && window.__planet.rs ? J(Array.from(window.__planet.rs)) : null;
      if (A0 !== A1 || R0 !== R1) { if (p && p.getAttribute('aria-pressed') === 'true') p.click(); await sleep(500); } }
    /* paused proof: the control says paused AND the year does not move over a real interval */
    const y0 = window.__planet ? window.__planet.year : null;
    const rng0 = window.__planet && window.__planet.rs ? Array.from(window.__planet.rs) : null;
    await sleep(900);
    const y1 = window.__planet ? window.__planet.year : null;
    const rng1 = window.__planet && window.__planet.rs ? Array.from(window.__planet.rs) : null;
    const paused = { pinned: !!(p && p.getAttribute('aria-pressed') === 'true'), years: [y0, y1], yearStill: y0 !== null && y0 === y1, rngStill: J(rng0) === J(rng1) };
    if (window.__lsArmRng) window.__lsArmRng();
    const start = L.authority();
    const rows = [];
    const diffs = [];
    let reached = 0;
    for (const n of order) {
      const before = L.authority();
      const b = L.dockBtns[n] || L.byName(new RegExp('^' + n + '$', 'i'));
      let route = 'dock';
      if (b) { b.click(); await sleep(340); }
      else if (n === 'place') {
        /* LS-R3-04: Place is the subject's tray, opened by choosing something on the map — reach it that way rather
           than assuming a Place dock button exists. */
        route = 'subject';
        const c = L.activeWorld().rect, map = document.getElementById('map');
        const x = Math.round(c.left + c.width / 2), y = Math.round(c.top + c.height / 2);
        map.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, clientX: x, clientY: y, pointerId: 71, pointerType: 'touch', isPrimary: true, buttons: 1 }));
        map.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, cancelable: true, clientX: x, clientY: y, pointerId: 71, pointerType: 'touch', isPrimary: true, buttons: 0 }));
        await sleep(450);
      } else { rows.push({ name: n, reached: false, route }); continue; }
      /* the tray must be THIS tray: no fallback to whatever happened to be open */
      const t = L.trayOf(n);
      const afterOpen = L.authority();
      if (t) reached++;
      /* browse: only passive controls — a destructive or confirming button is not a browsing action */
      let browsed = 0, passive = 0;
      if (t) {
        const btns = [...t.querySelectorAll('button,[role="button"]')]
          .filter(x => !x.hasAttribute('data-danger') && !x.hasAttribute('data-confirm')).slice(0, 3);
        passive = btns.length;
        for (const x of btns) { x.click(); browsed++; await sleep(160); }
      }
      const afterBrowse = L.authority();
      for (let k = 0; k < 6; k++) { const open2 = L.openTray(); if (!open2) break; document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await sleep(180); }
      const afterClose = L.authority();
      const same = J(before) === J(afterOpen) && J(before) === J(afterBrowse) && J(before) === J(afterClose);
      const closed = !L.openTray();
      if (!same) diffs.push({ tray: n, before, afterOpen, afterBrowse, afterClose });
      rows.push({ name: n, route, reached: !!t, browsed, passive, same, closed, rngFired: !!window.__lsRngFired });
    }
    const end = L.authority();
    const y2 = window.__planet ? window.__planet.year : null;
    return { dock: true, rows, reached, trays: order.length, diffs, unchanged: diffs.length === 0, paused,
      stillPaused: y2 === y1, start, end, fields: { hash: start.hash !== null, bank: start.bank !== null, rs: Array.isArray(start.rs), year: start.year !== null, view: start.view !== null } };
  });
  /* LS-R3-04: the paused control's own value is part of the pass, and every reached tray must have been browsed through
     passive controls only and actually closed. */
  const browseOk = !!(containment.dock && containment.rows.every(r => !r.reached || (r.passive > 0 && r.browsed > 0 && r.closed === true)));
  assert('S-10.containment', !containment.dock && !phone ? null : containment.dock ? !!(containment.reached === containment.trays && containment.unchanged && browseOk && containment.paused.pinned === true && containment.paused.yearStill && containment.paused.rngStill && containment.stillPaused && containment.fields.hash && containment.fields.bank && containment.fields.rs && containment.fields.view) : false,
    J({ ...containment, note: 'every tray must be REACHED and browsed, authority compared after open/browse/close, and the world proven paused' }));

  /* legacy-action parity: the same intervention, from the same fixture, compared with the recorded main result */
  /* LS-R3-04: the run uses the SAME probe the baseline capture uses — one code path, so a parity row cannot compare two
     slightly different measurements of the same action. */
  const legacy = await legacyProbe(FIXTURES[fixtureKey] ? FIXTURES[fixtureKey].file : FIXTURES.mature.file);
  const baseLegacy = bv && bv.legacy ? bv.legacy : null;
  const diffOf = (a, b) => {
    if (!a || !b) return null;
    const d = {}; for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) if (J(a[k]) !== J(b[k])) d[k] = { now: a[k], base: b[k] };
    return d;
  };
  const parity = baseLegacy ? (legacy || []).map(x => {
    const b = baseLegacy.find(y => y.id === x.id);
    const diff = diffOf(x.after, b && b.after), beforeDiff = diffOf(x.before, b && b.before);
    return { id: x.id, ran: x.ran, effect: x.effect, marker: [x.markerBefore, x.markerAfter], changed: x.changed,
      compared: !!b, beforeSame: beforeDiff ? Object.keys(beforeDiff).length === 0 : null,
      same: diff ? Object.keys(diff).length === 0 : null, diff, beforeDiff };
  }) : null;
  /* LS-R3-04: parity needs a legitimate intervention (ran AND its own quantity moved), a state that actually changed, the
     SAME starting authority as main, and the SAME resulting authority. Two no-ops can no longer compare equal. */
  assert('S-10.legacy', phone ? !!(parity && parity.length >= 3 && parity.every(p => p.compared && p.ran === true && p.effect === true && p.changed === true && p.beforeSame === true && p.same === true)) : null,
    J({ parity, note: 'the same intervention from the same starting state must reach the SAME authority state as recorded on main — and it must have had its effect' }));

  /* allowlist: two modes — tests-only against the step-2 base, production candidate against it with the declared surface */
  /* LS-R3-05: the allowlist is executable, in two modes. Both resolve the base commit, require it to be an ancestor of
     HEAD and read the real diff; the prod mode additionally requires the base to be the production commit the build
     starts from (bad45ff), so "production allowlist" is a measured claim about this branch, not a second name for the
     tests-only one. In both modes one changed path outside the preflight directory fails the row, a diff that changed
     nothing is not a pass, and a check that cannot run (no git, bad ref) is INCONCLUSIVE rather than green. */
  const allow = (() => {
    const mode = process.env.ALLOW_MODE || 'tests';
    if (mode !== 'tests' && mode !== 'prod') return { mode, executable: false, ok: null, why: 'ALLOW_MODE must be tests or prod' };
    const baseSha = process.env.ALLOW_BASE || '6e59313';
    const run = cmd => cp.execSync(cmd, { cwd: ROOT, encoding: 'utf8' }).trim();
    try {
      /* no rev-parse `^{commit}` here: on Windows a shell may eat the caret (measured: "fatal: Needed a single revision") */
      const base = run(`git rev-parse --verify ${baseSha}`);
      const head = run('git rev-parse HEAD');
      const prodBase = run(`git rev-parse --verify ${baseSha}`);
      let ancestor = true;
      try { cp.execSync(`git merge-base --is-ancestor ${base} HEAD`, { cwd: ROOT, stdio: 'ignore' }); } catch (e) { ancestor = false; }
      const files = run(`git diff --name-only ${base} HEAD`).split('\n').map(x => x.trim()).filter(Boolean);
      const allowed = f => f.startsWith('AI-COLLABORATION/') || f.startsWith('tests/') || DECLARED_PROD.includes(f);
      const outside = files.filter(f => !allowed(f));
      const production = files.filter(f => !f.startsWith('AI-COLLABORATION/') && !f.startsWith('tests/'));
      const undeclared = production.filter(f => !DECLARED_PROD.includes(f));
      const isProdBase = base === prodBase;
      const ok = ancestor && files.length > 0 && outside.length === 0 && undeclared.length === 0 && production.length > 0
        && (mode !== 'prod' || isProdBase);
      return { mode, executable: true, baseSha, base, head, prodBase, isProdBase, ancestor, files: files.length,
        changed: files, productionFiles: production, declaredProd: production.filter(f => DECLARED_PROD.includes(f)),
        undeclared, outside, ok };
    } catch (e) { return { mode, baseSha, executable: false, ok: null, why: String((e && e.message) || e) }; }
  })();
  assert('S-10.allowlist', phone ? allow.ok : null, J(allow));

  /* mapping checked against the independent inventory, not only against itself */
  const known = new Set(Object.keys(A).concat(['S-11.recentException']));
  const CHECKS = new Set(['S-01', 'S-02', 'S-03', 'S-04', 'S-05', 'S-06', 'S-07', 'S-08', 'S-09', 'S-10', 'S-11', 'S-12']);
  const resolves = v => {
    const m = String(v || '').match(/S-(0[1-9]|1[01])(\.[A-Za-z0-9]+)?/);
    if (!m) return false;
    const full = 'S-' + m[1] + (m[2] || '');
    if (CHECKS.has(full) || known.has(full)) return true;
    /* S-11.<key> in the inventory resolves to whichever S-11 group carries that key in this run */
    if (m[2]) { const key = m[2].replace(/^\./, ''); return Object.keys(A).some(k => k.startsWith('S-11.') && k.endsWith('.' + key)); }
    return false;
  };
  const mapRows = mapping ? [...Object.entries(mapping.superseded || {}), ...Object.entries(mapping.unchanged || {})].map(([from, to]) => ({ from, to: String(to) })) : [];
  const unresolved = mapRows.filter(r => r.to && !/native|retired/i.test(r.to) && !resolves(r.to));
  const invRows = inventory && inventory.requirements ? inventory.requirements : [];
  const invCarried = invRows.filter(r => r.carriedBy && r.carriedBy !== 'native' && r.carriedBy !== 'TBD' && r.carriedBy !== 'runner.pageErrors');
  /* desktop rows are carried by the desktop run, which does not exist at phone widths; report, do not fail, there */
  const invDesktop = invCarried.filter(r => /^desktop/.test(String(r.kind || '')));
  const invUnresolved = invCarried.filter(r => !invDesktop.includes(r) && !resolves(r.carriedBy));
  const invMissing = invRows.filter(r => !r.carriedBy || r.carriedBy === 'TBD');
  const mappedIds = new Set(mapRows.map(r => r.from));
  const notInMapping = invRows.filter(r => r.id && !mappedIds.has(r.id) && !/^S-\d\d/.test(r.id)).map(r => r.id);
  assert('S-10.mapping', phone ? !!(mapping && inventory && unresolved.length === 0 && invUnresolved.length === 0 && invRows.length >= 90) : null,
    J({ rows: mapRows.length, unresolved: unresolved.slice(0, 6), inventoryRows: invRows.length, invUnresolved: invUnresolved.slice(0, 6), desktopRowsDeferred: phone ? invDesktop.length : 0, missing: invMissing.map(r => r.id).slice(0, 12), notInMapping: notInMapping.slice(0, 12) }));
  assert('S-10.suites', !phone || process.env.SUITES === '0' ? null : Object.values(suiteRuns).every(v => v === 'green'), J(suiteRuns));
  check('S-10 mapping, suites, containment, legacy parity and the allowlist', ['S-10.mapping', 'S-10.suites', 'S-10.containment', 'S-10.legacy', 'S-10.allowlist'], J({ suiteRuns, allow: { mode: allow.mode, ok: allow.ok, productionFiles: allow.productionFiles } }));

  }

  /* ================= S-11 — desktop: required functionality separated from unchanged baseline (DIR-D175 §7) ================= */
  if (!want('S-11')) { /* scoped out */ } else if (phone) notApplicable('S-11', 'desktop contract (> 520 px)');
  else {
    const k3 = await rq(() => window.__ls.c3);
    const b3 = bv && bv.c3;
    const geom = ['clockRowH', 'play', 'deep', 'speeds', 'rate', 'recentPresent'];
    for (const k of geom) assert('S-11.baseline.' + k, b3 ? J(b3[k]) === J(k3[k]) : null, J({ now: k3[k], base: b3 && b3[k], group: 'unchanged desktop geometry' }));
    assert('S-11.baseline.recentException', b3 ? k3.recentOnScreen === true : null, J({ now: k3.recentOnScreen, note: 'present and on screen; position not compared' }));
    const c3 = await rq(() => {
      const L = window.__ls;
      const unclipped = e => { if (!e) return false; const r = e.getBoundingClientRect(); return r.width > 8 && r.height > 8 && r.left >= -0.5 && r.top >= -0.5 && r.right <= innerWidth + 0.5 && r.bottom <= innerHeight + 0.5; };
      const view = n => L.btn().find(e => new RegExp('^' + n + '$', 'i').test(L.name(e))) || null;
      const body = document.body.textContent || '';
      return {
        welcomeTitle: !!(window.__c3welcome && window.__c3welcome.title), welcomeStep4: !!(window.__c3welcome && window.__c3welcome.step4),
        welcomeNext: !!(window.__c3welcome && window.__c3welcome.nextMillion), startWatching: !!(window.__c3welcome && window.__c3welcome.start && window.__c3welcome.start.reachable),
        viewSolar: unclipped(view('Solar system') || view('System')), viewGlobe: unclipped(view('Globe')), viewMap: unclipped(view('Map')),
        viewCloseup: unclipped(view('Close-up') || view('Close up')), viewCells: unclipped(view('Cells')),
        copyStoragePits: !/Built a storage pits/.test(body), copyTownPrefix: !/\b[A-Z][a-z]+ \(land [a-z]+\) [A-Z][a-z]+ grew into/.test(body), techWithinReach: !/Within reach at 100%/.test(body)
      };
    });
    const c3b = bv && bv.ca3;
    /* DIR-D289 / AUD-D288: viewCells is a SPECIFICATION-APPLICABILITY correction, not a candidate deliverable.
       SPEC-PHONE-LAYOUT-003 line 28 puts Cells in the Atlas tray (a phone view), line 36 makes the desktop
       structure allowed but not required, and line 51 keeps the C-A3 rows unchanged; requirements-inventory.json:147
       marks C-A3.3-05 as desktop-unchanged. The row stays measured, keeps its comparison with main, and is disclosed
       as INCONCLUSIVE: it is never counted as passed, and it is not a required row any more. */
    const APPLICABILITY = {
      viewCells: { inventory: 'requirements-inventory.json:147 (C-A3.3-05, desktop-unchanged)',
        spec: 'SPEC-PHONE-LAYOUT-003 lines 28 (Cells is an Atlas-tray view), 36 (desktop structure allowed but not required) and 51 (individual C-A3 rows unchanged)' }
    };
    /* REQUIRED rows are positive claims: they must be true now, whatever the baseline said */
    const required = ['welcomeTitle', 'welcomeNext', 'startWatching', 'viewSolar', 'viewGlobe', 'viewMap', 'viewCloseup', 'copyStoragePits', 'copyTownPrefix', 'techWithinReach'];
    for (const k of required) assert('S-11.required.' + k, c3[k] === true, J({ now: c3[k], base: c3b && c3b[k], note: 'mandatory functionality: true is required; a false baseline cannot make this pass' }));
    /* a row moved here by a specification-applicability correction: measured, compared with main, disclosed, never a pass */
    for (const k of Object.keys(APPLICABILITY)) assert('S-11.disclosed.' + k, null,
      J({ now: c3[k], base: c3b && c3b[k], applicability: APPLICABILITY[k], label: 'specification-applicability correction',
        note: 'measured and compared with the main baseline; disclosed, never counted as passed' }));
    /* rows whose BASELINE is false are known failures, disclosed, never converted into a pass */
    const knownFalse = Object.keys(c3).filter(k => c3b && c3b[k] === false && !APPLICABILITY[k]);
    for (const k of knownFalse) assert('S-11.known.' + k, null, J({ now: c3[k], base: false, note: 'the main baseline already fails this row; disclosed as a known failure, not accepted' }));
    /* the remaining baseline rows are unchanged-geometry comparisons */
    const unchanged = Object.keys(c3).filter(k => !required.includes(k) && !knownFalse.includes(k) && !APPLICABILITY[k]);
    for (const k of unchanged) assert('S-11.ca3.' + k, c3b ? J(c3b[k]) === J(c3[k]) : null, J({ now: c3[k], base: c3b && c3b[k], note: 'unchanged baseline row' }));
    check('S-11 required functionality, known baseline failures disclosed, unchanged rows compared', Object.keys(A).filter(k => k.startsWith('S-11.')), J({ now: k3, base: b3 || null, ca3: c3, ca3base: c3b || null, knownFalse, applicability: APPLICABILITY, inventory: ca3 ? (ca3.assertions || []).length : null }));
  }

  /* ================= S-13 — a pause, a deep zoom to Ground and back (DIR-D287/DIR-D288) ================= */
  if (!want('S-13')) { /* scoped out */ } else
  if (!phone) notApplicable('S-13', 'phone contract');
  else {
    const snap13 = () => rq(() => ({ scale: +visualViewport.scale.toFixed(3), text: (document.getElementById('scalebar') || {}).textContent || '',
      year: window.__planet ? Math.round(window.__planet.year) : null, tray: (window.__lsShell && __lsShell.openName && __lsShell.openName()) || null,
      top: (() => { const e = document.getElementById('lstopl'); if (!e) return null; const r = e.getBoundingClientRect();
        const t = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
        return { vis: window.__ls.vis(e), hit: !!(t && (t === e || e.contains(t))), text: (e.textContent || '').replace(/\s+/g, ' ').trim() }; })(),
      dock: (() => { const d = document.querySelector('.ls-dock'); if (!d) return null; const bs = [...d.querySelectorAll('.ls-dockbtn')];
        return { vis: window.__ls.vis(d), n: bs.length, min: bs.length ? Math.min(...bs.map(b => { const r = b.getBoundingClientRect(); return Math.min(r.width, r.height); })) : 0 }; })(),
      play: (() => { const p = document.getElementById('play'); return p ? { vis: window.__ls.vis(p), name: (p.textContent || '').trim(), pressed: p.getAttribute('aria-pressed') } : null; })() }));
    const pause13 = async () => { await rq(() => { const p = document.getElementById('play'); if (p && p.getAttribute('aria-pressed') === 'true') p.click(); }); await s(500); };
    const esc13 = async () => { await page.keyboard.press('Escape'); await s(350); };
    const openDock13 = async n => { await rq(name => { const b = document.querySelector('.ls-dockbtn[data-dock="' + name + '"]'); if (b) b.click(); }, n); await s(450); return snap13(); };
    const zoom13 = async (k, f) => { await rq(a => { for (let i = 0; i < a[0]; i++) { if (window.__zoomStep) window.__zoomStep(a[1]); } }, [k, f]); await s(900); };
    /* the label is painted on a draw beat, so a fixed wait can read the previous stop: wait for the stop itself */
    const waitScale = async (re, ms) => { const t0 = Date.now(); let t = '';
      while (Date.now() - t0 < ms) { t = await rq(() => (document.getElementById('scalebar') || {}).textContent || ''); if (re.test(t)) return t; await s(200); } return t; };
    await pause13();
    /* start from the map, whatever the group before left open: the scale names Ground and Region only in the map view */
    await rq(() => { const b = document.querySelector('#views [data-v="surface"]'); if (b) b.click();
      else { const c = [...document.querySelectorAll('button')].find(e => /^Map$/i.test((e.textContent || '').trim())); if (c) c.click(); } });
    await s(900);
    /* a view switch restores that view's own camera, so the start is set too: 1.8 × 1.6^4 = 11.8, which is Ground and
       still under the 12 stop where a town can open. Without this the scoped run started at 5.1 and overshot. */
    await rq(() => { const c = window.__cam; if (!c) return; c.z = 1.8; c.tz = 1.8; if (window.__draw) window.__draw(); });
    await s(400);
    log('S-13 state ' + J(await rq(() => ({ view: window.__sys ? __sys().view : null, z: window.__cam ? +(+__cam.z).toFixed(3) : null,
      tz: window.__cam ? +(+__cam.tz).toFixed(3) : null, text: (document.getElementById('scalebar') || {}).textContent || '' }))));
    const p13 = await snap13();
    const y0 = p13.year; await s(1300); const y1 = (await snap13()).year;
    assert('S-13.paused', !!(p13.play && p13.play.name === 'Play' && y0 === y1), J({ y0, y1, play: p13.play }));
    const h0 = await rq(() => { try { return Saves.hash(Saves.snapshot()); } catch (e) { return null; } });
    await zoom13(4, 1.6);
    await waitScale(/^Ground/, 6000);
    const g = await snap13();
    assert('S-13.ground.scale', /^Ground/.test(g.text), J({ text: g.text, scale: g.scale }));
    assert('S-13.ground.status', !!(g.top && g.top.vis && g.top.hit && /Year\s+[\d,]+/i.test(g.top.text)), J({ top: g.top }));
    assert('S-13.ground.clock', !!(g.year != null && g.top && new RegExp('Year\\s+' + String(g.year).replace(/\B(?=(\d{3})+(?!\d))/g, ',') + '\\b').test(g.top.text)),
      J({ want: g.year, top: g.top && g.top.text, note: 'the phone clock face is the top line; #clock itself rides in the hidden .fr-top' }));
    assert('S-13.ground.dock', !!(g.dock && g.dock.vis && g.dock.n >= 4 && g.dock.min >= 44), J({ dock: g.dock }));
    const gt = await openDock13('time');
    assert('S-13.ground.play', !!(gt.play && gt.play.vis && gt.play.name === 'Play'), J({ tray: gt.tray, play: gt.play }));
    await esc13();
    const ga = await openDock13('atlas');
    assert('S-13.ground.tray', ga.tray === 'atlas', J({ tray: ga.tray }));
    await esc13();
    await zoom13(4, 1 / 1.6);
    await waitScale(/^Region/, 6000);
    const r = await snap13();
    assert('S-13.region.scale', /^Region/.test(r.text), J({ text: r.text, scale: r.scale }));
    assert('S-13.region.status', !!(r.top && r.top.vis && r.top.hit), J({ top: r.top, note: 'planted row: n09 hides this line on the return to Region' }));
    assert('S-13.region.dock', !!(r.dock && r.dock.vis && r.dock.n >= 4 && r.dock.min >= 44), J({ dock: r.dock }));
    const rt = await openDock13('time');
    assert('S-13.region.clock', !!(rt.play && rt.play.vis && rt.play.name === 'Play'), J({ tray: rt.tray, play: rt.play }));
    await esc13();
    const ra = await openDock13('journal');
    assert('S-13.region.tray', ra.tray === 'journal', J({ tray: ra.tray }));
    await esc13();
    const h1 = await rq(() => { try { return Saves.hash(Saves.snapshot()); } catch (e) { return null; } });
    assert('S-13.hash', !!(h0 && h1 && h0 === h1), J({ h0, h1, note: 'the zoom and the trays must not change the world' }));
    /* Play responds, after the hash: this moves the clock on purpose */
    await openDock13('time');
    await rq(() => { const p = document.getElementById('play'); if (p) p.click(); });
    /* ×1 is 12 s a year, so the wait is a bounded poll, not a fixed 1.6 s */
    let pa = await snap13(); const t13 = Date.now();
    while (Date.now() - t13 < 9000 && (pa.year === r.year || pa.play.name !== 'Pause')) { await s(500); pa = await snap13(); }
    assert('S-13.play', !!(pa.play && pa.play.name === 'Pause' && pa.year !== r.year), J({ before: r.year, after: pa.year, play: pa.play }));
    await pause13();
    await esc13();
    check('S-13 a pause, Ground and back keep the chrome and the world',
      ['S-13.paused', 'S-13.ground.scale', 'S-13.ground.status', 'S-13.ground.clock', 'S-13.ground.dock', 'S-13.ground.play', 'S-13.ground.tray',
       'S-13.region.scale', 'S-13.region.status', 'S-13.region.dock', 'S-13.region.clock', 'S-13.region.tray', 'S-13.hash', 'S-13.play'],
      J({ h0, h1, ground: g.text, region: r.text }));
  }

  /* ---------------- disposition ---------------- */
  const statuses = {};
  for (const k of ['S-01', 'S-02', 'S-03', 'S-04', 'S-05', 'S-06', 'S-07', 'S-08', 'S-09', 'S-10', 'S-11', 'S-12', 'S-13']) {
    /* DIR-D288: S-10 runs some assertions at a desktop width (legacy parity, the allowlist) and printed them while
       the group still said N/A: the group now reads what it measured. Only a group with nothing measured is N/A. */
    if (!phone && k !== 'S-11' && k !== 'S-10') { statuses[k] = 'N/A'; continue; }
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
