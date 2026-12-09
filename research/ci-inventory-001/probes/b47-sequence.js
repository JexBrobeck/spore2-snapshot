/* CI-INVENTORY-001 — CI-B47-001 instrumented pre-first-assertion sequence.
 *
 * Run through the registered runner, which is not modified:
 *   W=400 H=850 node tests/serve.js research/ci-inventory-001/probes/b47-sequence.js
 *   W=1400 H=850 node tests/serve.js research/ci-inventory-001/probes/b47-sequence.js
 *   (add CHROME_PATH / CHROME_ARGS as the tier does; Q defaults to ?nostart)
 *
 * The probe makes no assertion. It prints one JSON line per step: what exists, what is visible, what
 * covers what, and whether the click was delivered. The click uses a 5 s timeout only so the probe
 * does not sit for 30 s; the tier's own timeout is untouched.
 */
'use strict';

const SEL = '.fr-tool[data-ftool="artifact"]';

function pageDump(selector) {
  const chain = el => {
    const out = [];
    for (let e = el; e && e !== document.documentElement; e = e.parentElement) {
      const cs = getComputedStyle(e), r = e.getBoundingClientRect();
      out.push({ tag: e.tagName.toLowerCase(), id: e.id || null, cls: (e.className || '').toString().slice(0, 80), display: cs.display, visibility: cs.visibility, overflow: cs.overflow, rect: [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)], hidden: !!e.hidden });
    }
    return out;
  };
  const describe = el => {
    const cs = getComputedStyle(el), r = el.getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    const at = (cx > 0 && cy > 0 && cx < innerWidth && cy < innerHeight) ? document.elementFromPoint(cx, cy) : null;
    return {
      ftool: el.dataset ? el.dataset.ftool || null : null,
      hidden: !!el.hidden,
      rects: el.getClientRects().length,
      rect: [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)],
      display: cs.display, visibility: cs.visibility, opacity: cs.opacity, pointerEvents: cs.pointerEvents,
      deliveredTo: at ? (at.tagName.toLowerCase() + (at.dataset && at.dataset.ftool ? '[data-ftool=' + at.dataset.ftool + ']' : '') + (at === el || el.contains(at) ? ' (the target)' : ' (NOT the target)')) : null
    };
  };
  const tools = document.querySelector('.fr-tools');
  const dock = document.querySelector('.ls-dock');
  const dockBtn = document.querySelector('.ls-dockbtn[data-dock="experiment"]');
  const matches = Array.from(document.querySelectorAll(selector));
  const trays = Array.from(document.querySelectorAll('.ls-tray')).map(t => ({ tray: t.dataset.tray, hidden: !!t.hidden, rect: (r => [Math.round(r.width), Math.round(r.height)])(t.getBoundingClientRect()) }));
  return {
    selector,
    stage: (document.getElementById('stage') || {}).className || null,
    viewport: [innerWidth, innerHeight],
    play: (document.getElementById('play') || {}).getAttribute ? document.getElementById('play').getAttribute('aria-pressed') : null,
    lsTray: window.__lsTray === undefined ? null : window.__lsTray,
    toolCount: tools ? tools.querySelectorAll('.fr-tool').length : 0,
    toolsVisible: tools ? Array.from(tools.querySelectorAll('.fr-tool')).filter(b => b.getClientRects().length).length : 0,
    toolsBox: tools ? (r => [Math.round(r.width), Math.round(r.height), Math.round(r.top), Math.round(r.bottom)])(tools.getBoundingClientRect()) : null,
    toolsChain: tools ? chain(tools) : null,
    dock: dock ? { display: getComputedStyle(dock).display } : null,
    dockBtn: dockBtn ? { exists: true, expanded: dockBtn.getAttribute('aria-expanded'), rects: dockBtn.getClientRects().length } : { exists: false },
    trays,
    matches: matches.map(describe),
    railToggle: (t => (t ? { display: getComputedStyle(t).display, rects: t.getClientRects().length } : null))(document.querySelector('.fr-railtoggle'))
  };
}

module.exports = async (page, log) => {
  const s = ms => new Promise(r => setTimeout(r, ms));
  const step = async (label) => {
    const dump = await page.evaluate(pageDump, SEL);
    log('STEP ' + label + ' ' + JSON.stringify(dump));
    return dump;
  };

  await s(6000);
  await step('after-goto');
  await page.evaluate(() => { const w = document.getElementById('welcomeok'); if (w && !document.getElementById('welcome').hidden) w.click(); play.click(); });
  await s(900);
  await step('after-welcome-and-play');
  await page.evaluate(() => { __zoomStep(2.2); });
  await s(900);
  await step('after-zoom');

  /* the same two calls the test makes, but recorded instead of swallowed */
  const openTools = async () => page.evaluate(() => {
    const out = { threw: null, clicked: false, toggleDisplay: null };
    try {
      const tools = document.querySelector('.fr-tools');
      out.before = tools ? tools.getClientRects().length : -1;
      if (!tools || tools.getClientRects().length === 0) {
        const dock = document.querySelector('.ls-dock');
        const btn = document.querySelector('.ls-dockbtn[data-dock="experiment"]');
        out.dock = dock ? getComputedStyle(dock).display : 'absent';
        out.btn = btn ? 'present' : 'absent';
        if (btn && btn.getAttribute('aria-expanded') !== 'true') { btn.click(); out.clicked = true; }
      }
      const toggle = document.querySelector('.fr-railtoggle');
      out.toggleDisplay = toggle ? getComputedStyle(toggle).display : 'absent';
      if (toggle && getComputedStyle(toggle).display !== 'none') toggle.click();
      out.after = tools ? tools.getClientRects().length : -1;
    } catch (e) { out.threw = String(e && e.message || e); }
    return out;
  });
  log('OPENTOOLS ' + JSON.stringify(await openTools()));
  await s(250);
  await step('after-openTools');

  let clicked = 'not attempted';
  try { await page.click(SEL, { timeout: 5000 }); clicked = 'delivered'; }
  catch (e) { clicked = 'FAILED: ' + String(e && e.message || e).split('\n')[0]; }
  log('CLICK ' + JSON.stringify({ selector: SEL, result: clicked }));
  await step('after-click');
  await page.screenshot({ path: '/tmp/ci-b47-sequence.png' });
  log('NOTE the tier uses the default 30 s timeout; this probe uses 5 s so it can continue');
  return { passed: 0, failed: 0 };
};
