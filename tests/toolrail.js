// PH-03 (frontdoor.css): on a phone the tool column is display:none until the rail is opened with
// .fr-railtoggle, and pressing Play folds it away again. A test that taps .fr-tool therefore has to open
// the rail first, the way a player does. On a wide screen the column is always visible and this does nothing.
// LAYOUT-SHELL-001 (SPEC-PHONE-LAYOUT-003 A2): on a phone the rail's home is the Experiment tray now, so a test
// opens that tray first — the same two steps a player takes (dock target, then the tool).
const { openTray } = require('./trays.js');
/* DIR-D338 RST-R3-F3: this helper used to swallow every exception in an empty catch, so a phone click that timed out 30 s later
   left no record of whether the rail was ever opened. It now reports entry, its decision, its exit and any caught error (with
   the page state then), and still never throws: opening the rail is a convenience, and a test that can click without it must not
   fail here. The log is optional, so every existing caller keeps working. */
async function openTools(page, log) {
  const say = (s, extra) => { try { if (log) log('RAIL ' + s + (extra === undefined ? '' : ' ' + JSON.stringify(extra))); } catch (e) {} };
  const state = () => page.evaluate(() => {
    const t = document.querySelector('.fr-tools'), tg = document.querySelector('.fr-railtoggle'), s = document.getElementById('stage');
    const vv = window.visualViewport;
    return { tools: !!t, boxes: t ? t.getClientRects().length : 0, display: t ? getComputedStyle(t).display : null,
      toggle: !!tg, sysview: !!(s && s.classList.contains('sysview')),
      trays: [...document.querySelectorAll('[data-tray]')].filter(x => !x.hidden).map(x => x.dataset.tray),
      vv: vv ? { w: Math.round(vv.width), h: Math.round(vv.height), scale: +vv.scale.toFixed(3), ox: Math.round(vv.offsetLeft), oy: Math.round(vv.offsetTop) } : null };
  }).catch(e => ({ stateThrew: String(e && e.message || e) }));
  say('enter', await state());
  try {
    const gone = await page.evaluate(() => { const t = document.querySelector('.fr-tools'); return !t || t.getClientRects().length === 0; });
    if (gone) { say('the tool column is not shown; opening the experiment tray'); await openTray(page, 'experiment'); }
    const acted = await page.evaluate(() => {
      const tools = document.querySelector('.fr-tools'), stage = document.getElementById('stage');
      const toggle = document.querySelector('.fr-railtoggle');
      if (!tools || !stage || !toggle || stage.classList.contains('sysview')) return 'left alone: no tools, stage, toggle, or in the system view';
      if (getComputedStyle(tools).display === 'none') { toggle.click(); return 'clicked the rail toggle'; }
      return 'already open';
    });
    say('exit', { acted, state: await state() });
  } catch (e) { say('error', { message: String(e && e.message || e), state: await state() }); }
}

module.exports = { openTools };
