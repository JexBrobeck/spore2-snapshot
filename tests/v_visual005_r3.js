// VISUAL-005 r3 page checks (Chromium via tests/serve.js).
//   W=430 H=932  node tests/serve.js tests/v_visual005_r3.js
//   W=1400 H=850 node tests/serve.js tests/v_visual005_r3.js
//
// r3 kept the rail/crumb clearance as a real two-dimensional rectangle test with a positive and a negative
// arithmetic control. LAYOUT-SHELL-001 step 2 / LS-Q5 (DIR-D227) adds the part the arithmetic alone could not
// show: the geometry is now measured on the surfaces the phone shell really rests on — the top line, the dock,
// the map band between them, and the breadcrumb inside the Place tray — and the same detector is driven against
// deliberately introduced overlap and clipping defects on the real chrome, then restored and required clean
// again. A plant that does not change the verdict is a FAILED control, not a pass.
//
// The desktop geometry requirement is unchanged: at 1400 px the rail, the clock and the trail are the resting
// furniture and are measured exactly as r3 measured them.
const AUTH = require('../AI-COLLABORATION/preflight/layout-shell-001/ls-authority.js'); /* DIR-D266: the one authority oracle, shared with the harness (S-12.p9) */
module.exports = async (page, log) => {
  const s = ms => new Promise(r => setTimeout(r, ms));
  let pass = 0, fail = 0;
  const check = (n, ok, x) => { ok ? pass++ : fail++; log((ok ? 'PASS ' : 'FAIL ') + n + (x !== undefined ? ' — ' + x : '')); };

  /* the one detector, used by the clean case, the plants and the re-measure after restore */
  const PHONE = () => page.evaluate(() => {
    const rect = el => { if (!el) return null; const r = el.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height }; };
    const hit = (a, b) => !!a && !!b && a.l < b.r - 0.5 && b.l < a.r - 0.5 && a.t < b.b - 0.5 && b.t < a.b - 0.5;
    const inside = r => !!r && r.l >= -0.5 && r.t >= -0.5 && r.r <= innerWidth + 0.5 && r.b <= innerHeight + 0.5;
    const tl = document.querySelector('[data-topline]'), dk = document.querySelector('footer.ls-dock'), mp = document.getElementById('map');
    const T = rect(tl), D = rect(dk), M = rect(mp);
    return {
      shell: !!(document.getElementById('stage') && document.getElementById('stage').classList.contains('ls-phone')),
      topDock: hit(T, D),
      positive: hit(T, T),                                    // a rectangle always intersects itself
      negative: hit(T, { l: 0, t: 0, r: 0, b: 0 }),           // a zero-size rectangle never intersects
      inside: { top: inside(T), dock: inside(D) },
      clip: { top: tl ? tl.scrollWidth > tl.clientWidth + 1 : null, dock: dk ? dk.scrollWidth > dk.clientWidth + 1 : null },
      band: T && D ? Math.round(D.t - T.b) : null,
      w: innerWidth, h: innerHeight, rects: { T, D, M }
    };
  });

  const DESKTOP = () => page.evaluate(() => {
    const rect = el => { if (!el) return null; const r = el.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom }; };
    const hit = (a, b) => !!a && !!b && a.l < b.r - 0.5 && b.l < a.r - 0.5 && a.t < b.b - 0.5 && b.t < a.b - 0.5;
    const rail = document.querySelector('.fr-atlas'), time = document.querySelector('.fr-time'), crumbs = document.getElementById('crumbs');
    const R = rect(rail), T = rect(time), C = rect(crumbs);
    const zero = { l: 0, t: 0, r: 0, b: 0 };
    /* DIR-D266 R2-R03: the rail's own leaf children are exposed to the desktop clipping check, not just the rail's box */
    const leafClip = el => { if (!el) return null; const bad = [];
      for (const e of el.querySelectorAll('*')) { if (!e.getClientRects().length || !(e.textContent || '').trim() || e.children.length) continue;
        if (e.closest('.ls-sr') || e.clientWidth <= 4) continue;
        if (e.scrollWidth > e.clientWidth + 1) bad.push({ cls: String(e.className || e.tagName), sw: e.scrollWidth, cw: e.clientWidth }); }
      return { n: bad.length, bad: bad.slice(0, 6) }; };
    return {
      railTime: hit(R, T), railCrumbs: hit(R, C), crumbsTime: hit(C, T),
      positive: hit(R, R), negative: hit(R, zero),
      clip: [rail ? rail.scrollWidth > rail.clientWidth + 1 : null, crumbs ? crumbs.scrollWidth > crumbs.clientWidth + 1 : null],
      railChildren: leafClip(rail), w: innerWidth, rects: { R, T, C }
    };
  });

  await s(4000);
  await page.evaluate(() => { const w = document.getElementById('welcomeok'); if (w && !document.getElementById('welcome').hidden) w.click(); });
  await s(700);

  /* ---------------- armed notice (not geometry; kept from r3) ---------------- */
  const two = await page.evaluate(async () => {
    window.__setTool('moveland'); await new Promise(r => setTimeout(r, 900));
    const a = window.__atlasArm, t = document.querySelector('.fr-arm-t'), x = document.querySelector('.fr-arm-x');
    const out = { text: t && t.textContent, cancel: x && x.getAttribute('aria-label'), stage: a && a.twoStage };
    window.__setTool('inspect'); return out;
  });
  check('A two-stage tool says cancelling cannot undo an effect already made',
    two.stage === true && /cannot undo a land move already made/.test(two.text || '') && /stops the remaining tap/.test(two.cancel || ''), two.text);

  /* ---------------- the phone shell's resting surfaces ---------------- */
  for (const width of [430, 400, 360]) {
    await page.setViewportSize({ width, height: 850 });
    await s(800);
    const m = await PHONE();
    check(`The phone shell is on at ${width}px`, m.shell === true, JSON.stringify({ w: m.w, shell: m.shell }));
    check(`No 2-D overlap between the top line and the dock at ${width}px`, !m.topDock, JSON.stringify(m.rects));
    check(`Rect intersection detects an overlap at ${width}px (positive control)`, m.positive === true);
    check(`Rect intersection ignores a separated pair at ${width}px (negative control)`, m.negative === false);
    check(`The top line and the dock are fully inside the viewport at ${width}px`, m.inside.top === true && m.inside.dock === true, JSON.stringify(m.inside));
    check(`Neither resting surface clips its content at ${width}px`, m.clip.top === false && m.clip.dock === false, JSON.stringify(m.clip));
    check(`The map keeps a clear band between the top line and the dock at ${width}px`, typeof m.band === 'number' && m.band > 0, JSON.stringify({ band: m.band, map: m.rects.M }));
    if (width === 360) log('NOTE 360px resting geometry: ' + (m.clip.top || m.clip.dock ? 'CLIPPED (disclosed known failure)' : 'top line and dock both fit') + ' ' + JSON.stringify(m.clip));
  }

  /* ---------------- live plants on the real chrome (LS-Q5) ---------------- */
  await page.setViewportSize({ width: 430, height: 850 });
  await s(800);
  const clean = await PHONE();
  check('Clean case before the plants: the resting surfaces are clear', clean.shell && !clean.topDock && clean.clip.top === false && clean.clip.dock === false, JSON.stringify(clean.rects));

  const overlapPlant = await page.evaluate(() => {
    const dk = document.querySelector('footer.ls-dock'), tl = document.querySelector('[data-topline]');
    if (!dk || !tl) return { err: 'no dock or top line' };
    const rect = el => { const r = el.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom }; };
    const hit = (a, b) => !!a && !!b && a.l < b.r - 0.5 && b.l < a.r - 0.5 && a.t < b.b - 0.5 && b.t < a.b - 0.5;
    const before = hit(rect(tl), rect(dk));                   /* the verdict the plant must change */
    const saved = dk.getAttribute('style');
    dk.style.position = 'fixed'; dk.style.left = '0'; dk.style.right = '0'; dk.style.bottom = 'auto'; dk.style.top = '20px';
    const T = rect(tl), D = rect(dk), detected = hit(T, D);
    if (saved === null) dk.removeAttribute('style'); else dk.setAttribute('style', saved);
    return { introduced: true, before, detected, rects: { T, D } };
  });
  check('Planted overlap: the dock forced up over the top line is detected by the same detector',
    overlapPlant.before === false && overlapPlant.detected === true, JSON.stringify(overlapPlant));
  const afterOverlap = await PHONE();
  check('Planted overlap: restoring the dock brings the clean verdict back', afterOverlap.topDock === false, JSON.stringify(afterOverlap.rects));

  const clipPlant = await page.evaluate(() => {
    const dk = document.querySelector('footer.ls-dock'), row = dk && dk.querySelector('.ls-dockrow');
    if (!dk || !row) return { err: 'no dock row' };
    const before = dk.scrollWidth > dk.clientWidth + 1;         /* the verdict the plant must change */
    const savedDk = dk.getAttribute('style'), savedRow = row.getAttribute('style');
    dk.style.overflow = 'hidden'; dk.style.width = '180px'; dk.style.maxWidth = '180px'; dk.style.flex = '0 0 180px';
    row.style.width = '720px'; row.style.flex = '0 0 720px';
    const detected = dk.scrollWidth > dk.clientWidth + 1;
    const m = { scrollWidth: dk.scrollWidth, clientWidth: dk.clientWidth };
    if (savedDk === null) dk.removeAttribute('style'); else dk.setAttribute('style', savedDk);
    if (savedRow === null) row.removeAttribute('style'); else row.setAttribute('style', savedRow);
    return { introduced: true, before, detected, m };
  });
  check('Planted clipping: a dock squeezed under its own content is detected by the same detector',
    clipPlant.before === false && clipPlant.detected === true, JSON.stringify(clipPlant));
  const afterClip = await PHONE();
  check('Planted clipping: restoring the dock brings the clean verdict back', afterClip.clip.dock === false, JSON.stringify(afterClip.clip));

  /* ---------------- the breadcrumb in the Place tray ---------------- */
  const crumb = await page.evaluate(async () => {
    const w = ms => new Promise(r => setTimeout(r, ms));
    if (!window.__lsShell) return { offered: false, why: 'no shell' };
    /* DIR-D238: the breadcrumb is required once a place is selected, so select one the way a player does. An empty
       trail with no selection is not a pass; a trail missing after a real tap is a setup failure, not a note. */
    const map = document.getElementById('map');
    if (map) { const r = map.getBoundingClientRect(), x = Math.round(r.left + r.width * 0.42), y = Math.round(r.top + r.height * 0.55);
      map.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, pointerId: 61, pointerType: 'touch', isPrimary: true, clientX: x, clientY: y, buttons: 1 }));
      map.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, cancelable: true, pointerId: 61, pointerType: 'touch', isPrimary: true, clientX: x, clientY: y, buttons: 0 }));
      map.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, clientX: x, clientY: y })); await w(900); }
    if (window.__lsShell.openName() !== 'place') { window.__lsShell.setTray('place'); await w(300); }
    const tray = document.querySelector('.ls-tray[data-tray="place"]'), c = document.getElementById('crumbs');
    if (!tray || tray.hidden) return { offered: false, why: 'the place tray did not open' };
    if (!c || !c.getClientRects().length) { window.__lsShell.setTray(null); return { offered: false, why: 'the trail is missing after a real place tap' }; }
    const x = tray.querySelector('.ls-x');
    const rc = c.getBoundingClientRect(), rx = x ? x.getBoundingClientRect() : null;
    const overlaps = !!rx && rc.left < rx.right - 0.5 && rx.left < rc.right - 0.5 && rc.top < rx.bottom - 0.5 && rx.top < rc.bottom - 0.5;
    const clip = c.scrollWidth > c.clientWidth + 1;
    window.__lsShell.setTray(null);
    return { offered: true, overlaps, clip, rect: { l: rc.left, t: rc.top, r: rc.right, b: rc.bottom } };
  });
  if (crumb.offered) {
    check('The breadcrumb in the Place tray does not cover the tray close target', crumb.overlaps === false, JSON.stringify(crumb));
    check('The breadcrumb in the Place tray is not clipped', crumb.clip === false, JSON.stringify(crumb));
  } else check('Breadcrumb setup: a selected place offers a trail in the Place tray', false, JSON.stringify(crumb));

  /* ---------------- r2 homes (DIR-D252): the trail is a real keyboard path ----------------
     r2 claimed four things about the breadcrumb that no assertion bound: a crumb is a button with an accessible name,
     it can hold keyboard focus, Enter travels to that scale, and focus stays on the trail afterwards. They are read
     here from real Tab and Enter presses, not from the markup alone. */
  const trail = await page.evaluate(async () => {
    const w = ms => new Promise(r => setTimeout(r, ms));
    const map = document.getElementById('map');
    if (map) { const r = map.getBoundingClientRect(), x = Math.round(r.left + r.width * 0.42), y = Math.round(r.top + r.height * 0.55);
      map.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, pointerId: 71, pointerType: 'touch', isPrimary: true, clientX: x, clientY: y, buttons: 1 }));
      map.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, cancelable: true, pointerId: 71, pointerType: 'touch', isPrimary: true, clientX: x, clientY: y, buttons: 0 }));
      map.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, clientX: x, clientY: y })); await w(900); }
    const bar = document.getElementById('crumbs'), cr = bar ? [...bar.querySelectorAll('[data-cr]')] : [];
    return { n: cr.length,
      all: cr.length > 0 && cr.every(b => b.tagName === 'BUTTON' && /^Travel to .+/.test(b.getAttribute('aria-label') || '')),
      last: cr.length ? { cr: cr[cr.length - 1].dataset.cr, name: cr[cr.length - 1].getAttribute('aria-label') } : null };
  });
  check('A travel crumb is a button with an accessible name', trail.all === true, JSON.stringify(trail));
  let reached = false, presses = 0;
  for (let i = 0; i < 40 && !reached; i++) { await page.keyboard.press('Tab'); presses++; await s(30);
    reached = await page.evaluate(() => { const a = document.activeElement; return !!(a && a.closest && a.closest('#crumbs') && a.dataset && a.dataset.cr); }); }
  check('A crumb can hold keyboard focus', reached, JSON.stringify({ presses }));
  const beforeTravel = await page.evaluate(() => ({ view: __sys().view, cr: (document.activeElement && document.activeElement.dataset) ? document.activeElement.dataset.cr : null }));
  await page.keyboard.press('Enter'); await s(900);
  const afterTravel = await page.evaluate(() => { const a = document.activeElement, bar = document.getElementById('crumbs');
    return { view: __sys().view, onTrail: !!(a && a.closest && a.closest('#crumbs')), insideBar: !!(bar && a && bar.contains(a)) }; });
  const wantView = { system: ['system'], planet: ['globe'], realm: ['surface', 'town'], town: ['town'] }[beforeTravel.cr] || [];
  check('Enter on a crumb travels to that scale', wantView.includes(afterTravel.view), JSON.stringify({ crumb: beforeTravel.cr, want: wantView, ...afterTravel }));
  check('Focus stays on the trail after travelling', afterTravel.onTrail === true, JSON.stringify(afterTravel));

  /* ---------------- desktop geometry (unchanged requirement) ---------------- */
  await page.setViewportSize({ width: 1400, height: 850 });
  await s(900);
  const d = await DESKTOP();
  check('No 2-D overlap at 1400px (rail/time, rail/crumbs, crumbs/time)',
    !d.railTime && !d.railCrumbs && !d.crumbsTime, JSON.stringify(d.rects));
  check('Rect intersection detects an overlap at 1400px (positive control)', d.positive === true);
  check('Rect intersection ignores a separated pair at 1400px (negative control)', d.negative === false);
  check('The rail and the trail are not clipped at 1400px', d.clip[0] === false && d.clip[1] === false, JSON.stringify(d.clip));
  check("The rail's own children do not clip their text at 1400px", !!(d.railChildren && d.railChildren.n === 0), JSON.stringify(d.railChildren));

  const nav = await page.evaluate(() => { const el = document.getElementById('crumbs'); return { role: el && el.getAttribute('role'), name: el && el.getAttribute('aria-label') }; });
  check('The trail is a named navigation landmark', nav.role === 'navigation' && /Location trail/.test(nav.name || ''), JSON.stringify(nav));

  /* ---------------- r2 homes (DIR-D260): the rail, the armed notice, the panel ----------------
     The nine claims r2 made that nothing bound. Each is read from the product's own state where one exists, and a
     surface that is not in the build is recorded as such rather than assumed. */
  await page.setViewportSize({ width: 430, height: 932 }); await s(700);
  await page.evaluate(() => { const b = document.querySelector('#views [data-v="surface"]'); if (b) b.click(); });
  await s(900);

  const rail = await page.evaluate(async () => {
    const w = ms => new Promise(r => setTimeout(r, ms));
    const play = document.getElementById('play');
    const text = () => (document.querySelector('.fr-atlas-state') || {}).textContent || '';
    const meta = () => (document.querySelector('.fr-atlas-mm') || {}).textContent || '';
    const out = {};
    if (play.getAttribute('aria-pressed') !== 'true') { play.click(); await w(1200); }
    out.running = { text: text(), st: window.__atlasState };
    play.click(); await w(1200);
    out.byYou = { text: text(), st: window.__atlasState };
    window.__saveHold = true; await w(500);
    out.hold = { text: text(), st: window.__atlasState };
    /* DIR-D262 E/R2-F03: both reasons in ONE reading, not one at a time */
    out.both = { text: text(), reasons: [...((window.__atlasState || {}).reasons || [])], st: window.__atlasState };
    delete window.__saveHold; await w(500);
    const on = [...document.querySelectorAll('#geoRow button[data-g]')].find(b => (+b.dataset.g || 0) > 0);
    if (on) { on.click(); await w(1000); }
    out.deep = { text: text(), meta: meta(), st: window.__atlasState, selected: on ? +on.dataset.g : null };
    const off = [...document.querySelectorAll('#geoRow button[data-g]')].find(b => (+b.dataset.g || 0) === 0);
    if (off) { off.click(); await w(500); }
    if (play.getAttribute('aria-pressed') !== 'true') { play.click(); await w(800); }
    return out;
  });
  check('The atlas rail states the world is running', /World running/.test(rail.running.text) && rail.running.st && rail.running.st.paused === false, JSON.stringify(rail.running));
  /* DIR-D266 R2-R03: the EXACT reason set, not "includes one of them" */
  check('Manual pause is attributed to the player, with that as the only reason',
    /World paused/.test(rail.byYou.text) && JSON.stringify((rail.byYou.st && rail.byYou.st.reasons) || []) === JSON.stringify(['by you']),
    JSON.stringify(rail.byYou));
  check('A save hold is reported alongside the manual pause', (rail.hold.st && (rail.hold.st.reasons || []).join(' ').includes('while a save is written')) === true, JSON.stringify(rail.hold));
  check('Deep time is named in the rail', /deep time .+yr a step/.test(rail.deep.meta || '') && (rail.deep.st && rail.deep.st.deepTime > 0), JSON.stringify(rail.deep));

  const arm = await page.evaluate(async () => {
    const w = ms => new Promise(r => setTimeout(r, ms));
    const el = document.querySelector('.fr-arm'), t = el && el.querySelector('.fr-arm-t');
    const res = { present: !!(el && t) };
    if (!res.present) return res;
    window.__setTool('raise'); await w(1200);
    res.raise = { hidden: el.hidden, text: t.textContent, info: window.__atlasArm, sysBank: window.__sys().bank };
    const bank0 = window.__sys().bank;
    const x = el.querySelector('.fr-arm-x'); if (x) x.click(); await w(1000);
    res.cancel = { bank0: bank0, bank1: window.__sys().bank, hidden: el.hidden, tool: window.__sys().tool };
    window.__setTool('moveland'); await w(1200);
    res.two = { hidden: el.hidden, text: t.textContent, info: window.__atlasArm };
    window.__setTool('inspect'); await w(800);
    /* a tool control that is not inside #tools, if this build has one */
    const toolsBox = document.getElementById('tools');
    const outside = [...document.querySelectorAll('[data-tool]')].filter(b => !(toolsBox && toolsBox.contains(b)));
    res.outside = { n: outside.length, ids: outside.slice(0, 4).map(b => (b.id || '') + ':' + b.dataset.tool) };
    return res;
  });
  check('An armed tool is announced with its target', !!(arm.raise && !arm.raise.hidden && /is armed: the next tap changes the world/.test(arm.raise.text || '') && /tap the land|tap the map|changes the world/.test(arm.raise.text || '')), JSON.stringify(arm.raise));
  check('Cancelling spends nothing', !!(arm.cancel && arm.cancel.bank1 === arm.cancel.bank0 && arm.cancel.hidden === true), JSON.stringify(arm.cancel));
  check('A two-stage tool describes both taps', !!(arm.two && /next tap/.test(arm.two.text || '') && /remaining tap/.test(arm.two.text || '')), JSON.stringify(arm.two));
  check('A tool outside #tools (Set it down) is detected', arm.outside ? (arm.outside.n > 0 ? true : null) : null, JSON.stringify(arm.outside));

  /* the panel strip is furniture on the wide layout; on the phone it lives in a tray that is closed by default, so the
     panel's own naming is measured where a panel is simply open */
  await page.setViewportSize({ width: 1400, height: 850 }); await s(800);
  const panel = await page.evaluate(async () => {
    const w = ms => new Promise(r => setTimeout(r, ms));
    /* the panel strip lives in the top bar on this build, and on a phone it can be folded: the control is used whether
       or not it is painted, because the panel's own naming is what is being measured, not the strip's layout */
    const strips = [...document.querySelectorAll('[role="tablist"]')];
    const btns = [...document.querySelectorAll('[data-tab]')];
    const b = btns.find(x => x.getClientRects().length) || btns[0] || null;
    if (!b) return { opened: false, why: 'no panel control', strips: strips.map(x => x.getAttribute('aria-label')), btns: btns.length };
    const tabName = (b.textContent || '').trim() || b.dataset.tab || b.getAttribute('aria-label');
    b.click(); await w(900);
    const sheet = document.querySelector('.fr-sheet') || document.querySelector('#sheet');
    const title = document.getElementById('sheet-title');
    const lb = sheet && sheet.getAttribute('aria-labelledby');
    /* the panel's own title is the name it carries: the sheet's own aria-label is built from it in frame.js */
    return { tabName: tabName, label: sheet && sheet.getAttribute('aria-label'), lbId: lb, labelledby: lb ? (document.getElementById(lb) || {}).textContent : null,
      title: title ? title.textContent : null, hidden: sheet ? sheet.hidden : null };
  });
  const panelName = String(panel.labelledby || panel.label || '').trim();
  const ownTitle = String(panel.title || panel.tabName || '').trim();
  check('The panel is named by its own title', panel.hidden === false && !!ownTitle && panel.lbId === 'sheet-title'
    && panel.labelledby === panel.title && panelName.includes(ownTitle), JSON.stringify(panel));

  /* ---------------- DIR-D262 E: the r2 claims r3 did not yet bind ----------------
     Each reading comes from the product's own authoritative state — window.__sys() for the bank, the saved world's hash
     for the world, window.__atlasArm for the armed notice — and the ones that can be displaced are paired with a plant,
     so a detector that always says "fine" cannot pass. */
  check('R2-F03 both pause reasons are reported together in one reading',
    !!(rail.both && rail.both.reasons.includes('by you') && rail.both.reasons.some(r => /while a save is written/.test(r)) && /World paused/.test(rail.both.text)),
    JSON.stringify(rail.both));
  check('R2-F03 deep time in the rail matches the amount selected',
    !!(rail.deep && rail.deep.selected > 0 && rail.deep.st && rail.deep.st.deepTime === rail.deep.selected),
    JSON.stringify({ selected: rail.deep && rail.deep.selected, state: rail.deep && rail.deep.st }));
  check('R2-F03 the armed notice names the right tool and the right target',
    !!(arm.raise && arm.raise.info && arm.raise.info.tool === 'raise' && /raise/i.test(arm.raise.info.label || '')
      && /land/.test(arm.raise.info.target || '') && /is armed: the next tap changes the world/.test(arm.raise.info.text || '')),
    JSON.stringify(arm.raise && arm.raise.info));

  /* ---------------- DIR-D266: the shared authoritative oracle, on a POPULATED world ----------------
     R2's cancel and Escape claims are judged by the same oracle the harness uses for S-12.p9 (ls-authority.js): the whole
     save picture hashed — `hash` kept — with only the named camera/viewport fields normalized, each justified there. A
     populated fixture is loaded first and its census asserted, because an empty world makes any two readings equal. The
     world is paused for the readings: a running world changes year and RNG between two reads. */
  await page.setViewportSize({ width: 430, height: 932 }); await s(600);
  const seeded = await page.evaluate(async () => {
    const txt = await (await fetch('/tests/fixtures/realms.s2w.txt')).text();
    const o = await Saves.open(txt);
    window.__save.restoreGame(o.g);
    await new Promise(r => setTimeout(r, 1300));
    const P = window.__planet;
    return { species: (P.species || []).length + (P.animals || []).length + (P.fungi || []).length,
      towns: (P.settlements || []).length, year: Math.round(P.year) };
  });
  check('R2 readings rest on a populated world', seeded.species > 0 && seeded.towns > 0, JSON.stringify(seeded));
  const s0 = await page.evaluate(AUTH.SNAP, { pause: true, leave: true, settleMs: 900 });
  check('R2 the paused world reads clean through the shared oracle',
    s0.ok === true && s0.paused === true && Number.isFinite(s0.bank) && s0.species > 0 && s0.towns > 0 && AUTH.compare(s0, s0).ok === true,
    JSON.stringify(s0));
  /* the one acceptance predicate for a cancel: the bank is a real, finite reading and it did not move, the tool is down
     again, the notice is gone, and the whole save picture is identical */
  const cancelClean = v => !!(v && v.bankOk === true && v.armed0 === 'raise' && v.armed1 === 'inspect'
    && v.visible0 === true && v.visible1 === false && v.same && v.same.ok === true);

  /* R2-F01: armed, then cancelled through the product's own Cancel control, judged by the oracle */
  const f01a = await page.evaluate(async () => {
    window.__setTool('raise'); await new Promise(r => setTimeout(r, 1200));
    const notice = document.querySelector('.fr-arm');
    return { armed: window.__sys().tool, visible: !notice.hidden };
  });
  const f01Before = await page.evaluate(AUTH.SNAP, { settleMs: 300 });
  await page.evaluate(() => { const x = document.querySelector('.fr-arm .fr-arm-x'); if (x) x.click(); });
  await s(1100);
  const f01After = await page.evaluate(AUTH.SNAP, { settleMs: 300 });
  const f01b = await page.evaluate(() => ({ tool: window.__sys().tool, hidden: document.querySelector('.fr-arm').hidden }));
  const f01v = { bankOk: Number.isFinite(f01Before.bank) && Number.isFinite(f01After.bank) && f01Before.bank === f01After.bank,
    armed0: f01a.armed, armed1: f01b.tool, visible0: f01a.visible, visible1: !f01b.hidden, same: AUTH.compare(f01Before, f01After) };
  check('R2-F01 an armed tool cancels from the authoritative bank: finite, unarmed again, world unchanged', cancelClean(f01v),
    JSON.stringify({ verdict: f01v, before: f01Before, after: f01After }));

  /* the plant: a cancel that spends 250. No product API spends on a cancel, so the spend is introduced on the
     authoritative snapshot the oracle reads, and the detector must reject exactly what a spending cancel looks like. */
  await page.evaluate(async () => { window.__setTool('raise'); await new Promise(r => setTimeout(r, 1200)); });
  const plantBefore = await page.evaluate(AUTH.SNAP, { settleMs: 300 });
  const planted = await page.evaluate(() => {
    const real = window.__save.snapshotGame; let spent = false;
    const x = document.querySelector('.fr-arm .fr-arm-x');
    x.addEventListener('click', () => { spent = true; }, { capture: true, once: true });
    window.__lsPlantSnap = real;
    window.__save.snapshotGame = () => { const g = real(); if (spent) g.bank = g.bank - 250; return g; };
    x.click();
    return { clicked: true };
  });
  await s(1000);
  const plantAfter = await page.evaluate(AUTH.SNAP, { settleMs: 300 });
  const plantState = await page.evaluate(() => { window.__save.snapshotGame = window.__lsPlantSnap; delete window.__lsPlantSnap;
    return { tool: window.__sys().tool, hidden: document.querySelector('.fr-arm').hidden }; });
  const plantVerdict = { bankOk: plantBefore.bank === plantAfter.bank, armed0: 'raise', armed1: plantState.tool,
    visible0: true, visible1: !plantState.hidden, same: AUTH.compare(plantBefore, plantAfter) };
  check('R2-F01 plant: a cancel that spends energy is caught by the same detector',
    planted.clicked === true && cancelClean(plantVerdict) === false && plantVerdict.same.diffs.includes('bank'),
    JSON.stringify({ verdict: plantVerdict, diffs: plantVerdict.same.diffs }));
  await page.evaluate(() => window.__setTool('inspect')); await s(500);
  /* R2-F02: behaviourally — the editor's own Set it down control arms the design tool, named, with its target */
  const f02 = await page.evaluate(async () => {
    const w = ms => new Promise(r => setTimeout(r, ms));
    if (!window.__editor) return { offered: false, why: 'no editor in this build' };
    window.__editor.open(); await w(700);
    const go = document.querySelector('.ed-foot [data-act="go"]');
    if (!go) return { offered: false, why: 'the editor has no Set it down control' };
    const notice = document.querySelector('.fr-arm');
    const bank0 = window.__sys().bank;
    go.click(); await w(1200);
    const out = { offered: true, tool: window.__sys().tool, hidden: notice.hidden, info: window.__atlasArm,
      text: (notice.querySelector('.fr-arm-t') || {}).textContent };
    const x = notice.querySelector('.fr-arm-x'); if (x) x.click(); await w(1100);
    out.after = { tool: window.__sys().tool, hidden: notice.hidden, bank0, bank1: window.__sys().bank };
    return out;
  });
  check('R2-F02 Set it down arms the design tool, named, with its target, and cancels cleanly',
    !!(f02.offered && f02.tool === 'design' && f02.hidden === false && f02.info && f02.info.tool === 'design'
      && /design|set it down/i.test(f02.info.label || '') && /set the new species down|set it down|tap the land/i.test(f02.info.target || '')
      && f02.after && f02.after.tool === 'inspect' && f02.after.hidden === true && f02.after.bank1 === f02.after.bank0),
    JSON.stringify(f02));

  /* R2-F04 (DIR-D266 R2-R02): both targeting stages, driven by a REAL tap, with the instruction read before it, the
     transition proven by the world itself (the first tap scoops land, so the save picture must move), the remaining-stage
     instruction read after it, and the cancel judged by the shared oracle. moveland is the two-stage tool. */
  const f04a = await page.evaluate(async () => {
    window.__setTool('moveland'); await new Promise(r => setTimeout(r, 1200));
    const notice = document.querySelector('.fr-arm'), map = document.getElementById('map'), r = map.getBoundingClientRect();
    return { tool: window.__sys().tool, stage: !!(window.__atlasArm && window.__atlasArm.twoStage),
      target: (window.__atlasArm || {}).target,
      text: (notice.querySelector('.fr-arm-t') || {}).textContent, hidden: notice.hidden,
      x: Math.round(r.left + r.width * 0.5), y: Math.round(r.top + r.height * 0.5) };
  });
  const f04BeforeTap = await page.evaluate(AUTH.SNAP, { settleMs: 300 });
  await page.touchscreen.tap(f04a.x, f04a.y);
  await s(1200);
  const f04b = await page.evaluate(() => { const notice = document.querySelector('.fr-arm');
    return { tool: window.__sys().tool, stage: !!(window.__atlasArm && window.__atlasArm.twoStage),
      target: (window.__atlasArm || {}).target,
      text: (notice.querySelector('.fr-arm-t') || {}).textContent, hidden: notice.hidden,
      label: (notice.querySelector('.fr-arm-x') || { getAttribute: () => null }).getAttribute('aria-label') }; });
  /* DIR-D269 R2 plant: the SAME predicate, run against a notice that states another instruction. The live notice's words
     are replaced for one reading and put straight back, so the verdict — not a copy of it — is what is tested. */
  const f04Plant = await page.evaluate(() => {
    const t = document.querySelector('.fr-arm-t'), a = window.__atlasArm, keep = t.textContent;
    t.textContent = 'Move land is armed: tap the map.';
    const planted = { tool: a.tool, stage: a.twoStage, target: 'tap the map', text: t.textContent, hidden: document.querySelector('.fr-arm').hidden };
    t.textContent = keep;
    return planted;
  });
  const f04AfterTap = await page.evaluate(AUTH.SNAP, { settleMs: 300 });
  const tapCmp = AUTH.compare(f04BeforeTap, f04AfterTap);
  await page.click('.fr-arm .fr-arm-x');
  await s(1100);
  const f04c = await page.evaluate(() => ({ tool: window.__sys().tool, hidden: document.querySelector('.fr-arm').hidden }));
  const f04After = await page.evaluate(AUTH.SNAP, { settleMs: 300 });
  const cancelCmp = AUTH.compare(f04AfterTap, f04After);
  /* DIR-D269 R2: the instruction itself, not just a word of it — the product's own string for the first stage, and the
     same target restated after the tap alongside the remaining-stage warning */
  const FIRST_TARGET = 'pick a tile, then tap where it goes';
  /* the one first-stage predicate: the real reading, the plant and the restore all go through it */
  const stageOne = a => !!(a && a.tool === 'moveland' && a.stage === true && a.target === FIRST_TARGET
    && /Move land is armed: the next tap changes the world/.test(a.text || '') && a.hidden === false);
  check('R2-F04 plant: the same predicate rejects a notice that states another instruction',
    stageOne(f04Plant) === false && stageOne(f04b) === true,
    JSON.stringify({ planted: f04Plant, real: { target: f04b.target, text: f04b.text } }));
  check('R2-F04 a two-stage tool keeps both stages and states that the first cannot be undone',
    !!(stageOne(f04a)
      && f04b.tool === 'moveland' && f04b.stage === true && f04b.target === FIRST_TARGET
      && /remaining tap/.test(f04b.text || '')
      && /cannot undo a land move/.test(f04b.text || '') && /stops the remaining tap/.test(f04b.label || '')
      && tapCmp.ok === false && tapCmp.diffs.includes('world')
      && f04c.tool === 'inspect' && f04c.hidden === true && cancelCmp.ok === true),
    JSON.stringify({ armed: f04a, afterFirstTap: f04b, firstTap: { diffs: tapCmp.diffs }, cancel: { ...f04c, same: cancelCmp } }));
  /* R2-F05: runtime Escape puts a non-destructive armed tool down with the trays closed, spends nothing, and leaves the
     whole save picture untouched — read by the shared oracle while the world is paused */
  const f05Before = await page.evaluate(AUTH.SNAP, { settleMs: 300 });
  const f05 = await page.evaluate(async () => { const w = ms => new Promise(r => setTimeout(r, ms));
    if (window.__lsShell) window.__lsShell.setTray(null);
    await w(500);
    window.__setTool('quake'); await w(1200);
    return { armed: window.__sys().tool, tray: window.__lsShell ? window.__lsShell.openName() : null, bank: window.__sys().bank }; });
  await page.keyboard.press('Escape'); await s(900);
  const f05b = await page.evaluate(() => ({ tool: window.__sys().tool, hidden: document.querySelector('.fr-arm').hidden,
    bank: window.__sys().bank, dialog: !!window.__lsModal }));
  const f05After = await page.evaluate(AUTH.SNAP, { settleMs: 300 });
  const f05Cmp = AUTH.compare(f05Before, f05After);
  check('R2-F05 Escape at runtime puts a non-destructive armed tool down with the trays closed',
    f05.armed === 'quake' && f05b.tool === 'inspect' && f05b.hidden === true && f05b.bank === f05.bank && f05b.dialog === false
    && f05After.bank === f05Before.bank && f05Cmp.ok === true,
    JSON.stringify({ before: f05, after: f05b, oracle: { diffs: f05Cmp.diffs } }));
  const resumed = await page.evaluate(AUTH.RESUME, s0.wasPlaying);
  check('R2 the play state the readings paused is put back', resumed.ok === true, JSON.stringify(resumed));
  /* strengthened readings: a leaf child of the resting surfaces that clips its own text, and Enter crossing a view */
  const childClip = await page.evaluate(() => {
    const boxes = [document.querySelector('[data-topline]'), document.querySelector('footer.ls-dock'), document.querySelector('.fr-atlas')].filter(Boolean);
    const clipped = [];
    for (const b of boxes) for (const e of b.querySelectorAll('*')) {
      if (!e.getClientRects().length || !(e.textContent || '').trim() || e.children.length) continue;
      if (e.closest('.ls-sr') || e.clientWidth <= 4) continue;   /* visually-hidden text is clipped on purpose */
      if (e.scrollWidth > e.clientWidth + 1) clipped.push({ cls: String(e.className || e.tagName), sw: e.scrollWidth, cw: e.clientWidth });
    }
    return { clipped: clipped.slice(0, 6), n: clipped.length };
  });
  check('No leaf child of the resting surfaces clips its own text', childClip.n === 0, JSON.stringify(childClip));

  await page.evaluate(async () => { const w = ms => new Promise(r => setTimeout(r, ms));
    const map = document.getElementById('map'); if (!map) return;
    const r = map.getBoundingClientRect(), x = Math.round(r.left + r.width * 0.42), y = Math.round(r.top + r.height * 0.55);
    for (const type of ['pointerdown', 'pointerup']) map.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 77, pointerType: 'touch', isPrimary: true, clientX: x, clientY: y, buttons: type === 'pointerdown' ? 1 : 0 }));
    map.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, clientX: x, clientY: y })); await w(900); });
  await s(500);
  let crossed = null;
  for (let i = 0; i < 26 && !crossed; i++) {
    await page.keyboard.press('Tab'); await s(40);
    const cur = await page.evaluate(() => { const a = document.activeElement, bar = document.getElementById('crumbs');
      if (!a || !bar || !bar.contains(a) || !a.dataset || !a.dataset.cr) return null;
      const want = ({ system: ['system'], planet: ['globe'], realm: ['surface', 'town'], town: ['town'] })[a.dataset.cr] || [];
      return { cr: a.dataset.cr, want, view: window.__sys().view, label: a.getAttribute('aria-label') }; });
    if (cur && cur.want.length && !cur.want.includes(cur.view)) crossed = cur;
  }
  if (crossed) {
    await page.keyboard.press('Enter'); await s(900);
    const afterEnter = await page.evaluate(() => window.__sys().view);
    check('Enter on a crumb travels to a different view', crossed.want.includes(afterEnter) && afterEnter !== crossed.view,
      JSON.stringify({ crumb: crossed, after: afterEnter }));
  } else check('Enter on a crumb travels to a different view', false, JSON.stringify({ why: 'no crumb pointed at another view' }));

  log(pass + ' passed, ' + fail + ' failed');
  return { passed: pass, failed: fail };
};
