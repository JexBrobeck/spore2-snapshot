// VISUAL-005 r2 page checks (Chromium via tests/serve.js): time authority, intervention, panel and crumbs.
//   node tests/serve.js tests/v_visual005_r2.js
const { openTray } = require('./trays.js');
module.exports = async (page, log) => {
  const s = ms => new Promise(r => setTimeout(r, ms));
  let pass = 0, fail = 0;
  const check = (n, ok, x) => { ok ? pass++ : fail++; log((ok ? 'PASS ' : 'FAIL ') + n + (x !== undefined ? ' — ' + x : '')); };
  await s(4000);
  await page.evaluate(() => { const w = document.getElementById('welcomeok'); if (w && !document.getElementById('welcome').hidden) w.click(); });
  await s(800);

  const base = await page.evaluate(() => ({ state: window.__atlasState, text: document.querySelector('.fr-atlas-state').textContent }));
  check('The atlas rail states the world is running', base.state && base.state.state === 'World running' && !base.state.paused, JSON.stringify(base.text));

  await page.evaluate(() => document.getElementById('play').click()); await s(1000);
  const paused = await page.evaluate(() => window.__atlasState);
  check('Manual pause is attributed to the player', paused.paused && paused.reasons.length === 1 && paused.reasons[0] === 'by you', JSON.stringify(paused.reasons));

  const combo = await page.evaluate(async () => { window.__saveHold = true; await new Promise(r => setTimeout(r, 1000)); const a = window.__atlasState; window.__saveHold = false; return a; });
  check('A save hold is reported alongside the manual pause', combo.reasons.includes('while a save is written') && combo.reasons.includes('by you'), JSON.stringify(combo.reasons));

  await page.evaluate(() => document.getElementById('frdt').click()); await s(1000);
  const deep = await page.evaluate(() => ({ st: window.__atlasState, meta: document.querySelector('.fr-atlas-mm').textContent }));
  check('Deep time is named in the rail', deep.st.deepTime === 10 && /deep time 10/.test(deep.meta), deep.meta);

  const arm = await page.evaluate(async () => {
    const before = { energy: document.getElementById('hudamt').textContent, year: window.__planet.year };
    window.__setTool('quake'); await new Promise(r => setTimeout(r, 1000));
    const a = window.__atlasArm, txt = document.querySelector('.fr-arm-t').textContent, vis = !document.querySelector('.fr-arm').hidden;
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await new Promise(r => setTimeout(r, 500));
    return { before, a: a, txt: txt, vis: vis, after: window.__atlasArm,
      pressed: document.querySelector('#tools [data-tool="quake"]').getAttribute('aria-pressed'),
      energy: document.getElementById('hudamt').textContent, year: window.__planet.year };
  });
  check('An armed tool is announced with its target', arm.vis && arm.a && arm.a.tool === 'quake' && /tap the map/.test(arm.txt), arm.txt);
  check('Escape disarms without applying an effect', arm.after === null && arm.pressed === 'false' && arm.year === arm.before.year, 'pressed=' + arm.pressed);
  check('Cancelling spends nothing', arm.energy === arm.before.energy, arm.before.energy + ' → ' + arm.energy);

  const design = await page.evaluate(async () => {
    window.__setTool('design'); await new Promise(r => setTimeout(r, 1000));
    const a = window.__atlasArm; window.__setTool('inspect'); return a;
  });
  check('A tool outside #tools (Set it down) is detected', design && design.tool === 'design' && /new species/.test(design.text), JSON.stringify(design && design.tool));

  const twoStep = await page.evaluate(async () => {
    window.__setTool('moveland'); await new Promise(r => setTimeout(r, 1000));
    const a = window.__atlasArm; window.__setTool('inspect'); return a;
  });
  check('A two-stage tool describes both taps', twoStep && /pick a tile, then tap where it goes/.test(twoStep.text), twoStep && twoStep.target);

  await page.evaluate(() => document.querySelector('.fr-icon[data-tab="game"]').click()); await s(500);
  const panel = await page.evaluate(() => ({ by: sheet.getAttribute('aria-labelledby'), title: document.getElementById('sheet-title').textContent,
    tab: sheet.dataset.tab, focus: document.activeElement === sheet, role: sheet.getAttribute('role'), modal: sheet.getAttribute('aria-modal') }));
  check('The panel is named by its own title', panel.by === 'sheet-title' && panel.title === 'Game', panel.title);
  check('Opening moves focus into the panel', panel.focus && panel.role === 'dialog' && panel.modal === 'false', panel.role);
  await page.evaluate(() => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))); await s(400);
  const closed = await page.evaluate(() => ({ hidden: sheet.hidden, focus: (document.activeElement.getAttribute('data-tab') || document.activeElement.id || document.activeElement.tagName) }));
  /* LAYOUT-SHELL-001: on a phone the panel strip is inside the World tray, so the opener that takes focus back is
     that tray's opener — the top line — instead of an icon that is hidden with the tray (L-09: a connected, visible opener) */
  check('Escape closes the panel and returns focus to its opener', closed.hidden && (closed.focus === 'game' || closed.focus === 'lstopl'), closed.focus);

  /* LAYOUT-SHELL-001 (SPEC-PHONE-LAYOUT-003 A2): the travel trail is the Place tray's on a phone, so a player opens
     that tray to use it; on a wide screen nothing moved and this does nothing. */
  if (typeof openTray === 'function') await openTray(page, 'place');
  const crumbs = await page.evaluate(() => { const el = document.getElementById('crumbs'); const b = el.querySelector('[data-cr="system"]');
    b.focus(); return { tag: b.tagName, name: b.getAttribute('aria-label'), focus: document.activeElement === b, role: el.getAttribute('role') }; });
  check('A travel crumb is a button with an accessible name', crumbs.tag === 'BUTTON' && /Travel to the solar system/.test(crumbs.name) && crumbs.role === 'navigation', crumbs.name);
  check('A crumb can hold keyboard focus', crumbs.focus === true);
  await page.keyboard.press('Enter'); await s(1200);
  const travelled = await page.evaluate(() => ({ view: __sys().view, focus: document.activeElement.getAttribute('aria-label') || document.activeElement.tagName }));
  check('Enter on a crumb travels to that scale', travelled.view === 'system', travelled.view);
  check('Focus stays on the trail after travelling', /Travel to/.test(travelled.focus || ''), travelled.focus);

  const fit = await page.evaluate(() => { const a = document.querySelector('.fr-atlas-state'), m = document.querySelector('.fr-atlas-mm');
    const t = document.querySelector('.fr-time').getBoundingClientRect();
    return { aClip: a.scrollWidth > a.clientWidth + 1, mClip: m.scrollWidth > m.clientWidth + 1, overlap: a.getBoundingClientRect().bottom > t.top + 1 }; });
  check('The rail is not truncated and does not overlap the clock', !fit.aClip && !fit.mClip && !fit.overlap, JSON.stringify(fit));

  log(pass + ' passed, ' + fail + ' failed');
  return { passed: pass, failed: fail };
};
