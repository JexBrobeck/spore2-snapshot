// T77 (duet-R138, ABACUS-R103 rest of T54-F3): at 390x844 the page's own #zin/#zout sit at the end of the atlas
// tray and measured 48x48 with centres below the screen (y 845) while the tray was open, which also hid the 3D zoom
// pad. With the tray open the page's own zoom and 3D buttons must be on screen and hit-test to themselves; with the
// tray closed they measure 0x0 and the unchanged 3D pad (#zoom3d / #zin3d / #zout3d) must be the zoom control.
const fs = require('fs'), path = require('path');
const { openTray, closeTray } = require('./trays.js');
const FIXTURE = 'mature.s2w.txt';
module.exports = async (page, log) => {
  const s = ms => new Promise(r => setTimeout(r, ms));
  let pass = 0, fail = 0;
  const check = (n, ok, x) => { ok ? pass++ : fail++; log((ok ? 'PASS ' : 'FAIL ') + n + (x !== undefined ? ' — ' + x : '')); };
  const info = id => page.evaluate(id => {
    const e = document.getElementById(id); if (!e) return null;
    const r = e.getBoundingClientRect(), st = getComputedStyle(e);
    const hit = r.width > 0 && r.height > 0 ? document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2) : null;
    return { id, x: +r.x.toFixed(1), y: +r.y.toFixed(1), left: +r.left.toFixed(1), w: +r.width.toFixed(1), h: +r.height.toFixed(1), top: +r.top.toFixed(1), bottom: +r.bottom.toFixed(1),
      cy: +(r.y + r.height / 2).toFixed(1), vh: innerHeight, vw: innerWidth, display: st.display, visibility: st.visibility,
      hit: hit ? (hit.id || hit.className || hit.tagName) : null };
  }, id);
  const onScreen = r => !!r && r.w >= 44 && r.h >= 44 && r.display !== 'none' && r.visibility !== 'hidden' && r.top >= 0 && r.left >= 0 && r.left + r.w <= r.vw + 0.5 && r.bottom <= r.vh + 0.5 && r.hit === r.id;
  const padVisible = () => page.evaluate(() => { const p = document.getElementById('zoom3d'); return !!p && getComputedStyle(p).display !== 'none' && getComputedStyle(p).visibility !== 'hidden'; });
  await s(6000);
  await page.evaluate(async (text) => {
    const w = document.getElementById('welcomeok'); if (w && !document.getElementById('welcome').hidden) w.click();
    const o = await Saves.open(text); Saves.apply(o, 'T77 tray zoom check');
  }, fs.readFileSync(path.join(__dirname, 'fixtures', FIXTURE), 'utf8'));
  await page.evaluate(() => { const b = document.querySelector('#views [data-v="globe"]'); if (b) b.click(); });
  await s(600);

  await openTray(page, 'atlas'); await s(400);
  const btn = await info('btn3d'), zin0 = await info('zin'), zout0 = await info('zout');
  check('390x844: with the atlas tray open the page 3D and zoom buttons are on screen and reachable', onScreen(btn) && onScreen(zin0) && onScreen(zout0),
    'all on screen and hit-testing to themselves — ' + JSON.stringify({ btn3d: { x: btn && btn.x, y: btn && btn.y, w: btn && btn.w, h: btn && btn.h, hit: btn && btn.hit }, zin: { x: zin0 && zin0.x, y: zin0 && zin0.y, w: zin0 && zin0.w, h: zin0 && zin0.h, hit: zin0 && zin0.hit }, zout: { x: zout0 && zout0.x, y: zout0 && zout0.y, w: zout0 && zout0.w, h: zout0 && zout0.h, hit: zout0 && zout0.hit } }));

  await page.click('#btn3d'); await s(4500);
  const act = await page.evaluate(() => ({ active: window.__vis3d.active(), tray: window.__lsShell.openName(), z: window.__vis3d.zoomState() }));
  const zin1 = await info('zin'), zout1 = await info('zout');
  check('390x844: 3D turns on from the open atlas tray and the page zoom buttons stay reachable', act.active && act.tray === 'atlas' && onScreen(zin1) && onScreen(zout1) && !(await padVisible()),
    '3D active, page buttons reachable, 3D pad hidden — ' + JSON.stringify({ active: act.active, tray: act.tray, zin: { y: zin1 && zin1.y, cy: zin1 && zin1.cy, hit: zin1 && zin1.hit }, zout: { y: zout1 && zout1.y, hit: zout1 && zout1.hit } }));

  await page.click('#zin'); await s(400);
  const afterIn = await page.evaluate(() => window.__vis3d.zoomState());
  check('390x844: the page + button zooms the 3D globe while the atlas tray is open', !!afterIn && afterIn.level === 'globe' && !!act.z && afterIn.h < act.z.h - 0.01,
    'height fell — ' + JSON.stringify({ before: act.z, after: afterIn }));

  await openTray(page, 'atlas'); // no-op if still open
  await closeTray(page); await s(500);
  const zin2 = await info('zin'), zout2 = await info('zout'), pad = await info('zoom3d'), padIn = await info('zin3d');
  check('390x844: with the tray closed the page zoom buttons measure 0x0 and the 3D zoom pad shows', zin2 && zin2.w === 0 && zin2.h === 0 && zout2 && zout2.w === 0 && zout2.h === 0 && await padVisible() && onScreen(pad) && onScreen(padIn),
    'page buttons 0x0, 3D pad visible and reachable — ' + JSON.stringify({ zin: { w: zin2 && zin2.w, h: zin2 && zin2.h }, pad: { x: pad && pad.x, y: pad && pad.y, w: pad && pad.w, h: pad && pad.h, hit: pad && pad.hit }, padIn: { w: padIn && padIn.w, h: padIn && padIn.h, hit: padIn && padIn.hit } }));

  await page.click('#zin3d'); await s(400);
  const afterPad = await page.evaluate(() => window.__vis3d.zoomState());
  check('390x844: the unchanged 3D pad still zooms the globe when the tray is closed', !!afterPad && afterPad.level === 'globe' && !!afterIn && afterPad.h < afterIn.h - 0.01,
    'height fell with #zin3d — ' + JSON.stringify({ before: afterIn, after: afterPad }));

  await openTray(page, 'atlas'); await s(400);
  const zin3 = await info('zin'), zout3 = await info('zout');
  check('390x844: reopening the atlas tray brings the page zoom buttons back and hides the pad again', onScreen(zin3) && onScreen(zout3) && !(await padVisible()),
    'page buttons reachable, pad hidden — ' + JSON.stringify({ zin: { y: zin3 && zin3.y, hit: zin3 && zin3.hit }, zout: { y: zout3 && zout3.y, hit: zout3 && zout3.hit } }));

  log(pass + ' passed, ' + fail + ' failed');
  return { passed: pass, failed: fail };
};
