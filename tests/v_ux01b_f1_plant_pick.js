// UX01B-F1 P2: in the side view of the close-up (the ground view), a tap on a fruit tree's crown, trunk or fruit opens
// that plant's card, as a tap on a small plant already did. Run at W=430 H=932:
//   Q= W=430 H=932 node tests/serve.js tests/v_ux01b_f1_plant_pick.js    (Q unset and Q empty both work)
module.exports = async (page, log) => {
  let pass = 0, fail = 0;
  const check = (n, ok, d) => { ok ? pass++ : fail++; log((ok ? 'PASS ' : 'FAIL ') + n + (d === undefined ? '' : ' ' + JSON.stringify(d))); };
  const wait = ms => page.waitForTimeout(ms);
  await page.waitForFunction(() => window.__planet && window.Ground && window.__sys, null, { timeout: 60000 });
  await page.evaluate(async () => {
    if (window.__startScreen) __startScreen.close();
    const w = document.getElementById('welcomeok'); if (w && !document.getElementById('welcome').hidden) w.click();
    Saves.apply(await Saves.open(await (await fetch('/tests/fixtures/mature.s2w.txt')).text()), 'plant pick');
  });
  await wait(1500);
  const tile = await page.evaluate(() => {
    const P = __planet; let best = null;
    for (let k = 0; k < P.N; k++) {
      if (!(P.elev[k] > 0)) continue;
      const here = P.species.filter(sp => sp.cover[k] > 0.04).map(sp => [sp, sp.cover[k]]).sort((a, b) => b[1] - a[1]).slice(0, 5);
      const f = here.find(([sp]) => sp.parts && sp.parts.fruit);
      if (f && (!best || f[1] > best.c)) best = { k, c: f[1], id: f[0].id, name: f[0].name, stem: f[0].L.stem, spp: here.map(([sp, c]) => sp.name + ' ' + c.toFixed(2)).join(' | ') };
    }
    return best;
  });
  log('tile with a fruiting plant:', JSON.stringify(tile));
  check('a land tile draws a plant that bears fruit', !!(tile && tile.k >= 0), tile);
  if (!tile) { log(pass + ' passed, ' + fail + ' failed'); return { passed: pass, failed: fail }; }
  await page.evaluate(k => window.__ground(k), tile.k);
  await wait(900);
  const shell = () => page.evaluate(() => ({
    view: __sys().view, phone: document.getElementById('stage').classList.contains('ls-phone'),
    tray: window.__lsTray || null, traysShown: [...document.querySelectorAll('#stage .ls-tray')].filter(t => !t.hidden).length,
    sheet: !document.getElementById('sheet').hidden, cardHidden: document.getElementById('orgcard').hidden,
    plants: Ground.hits().filter(h => h.kind === 'plant').length, all: Ground.hits().length,
    canvas: [document.getElementById('map').width, document.getElementById('map').height]
  }));
  const st0 = await shell();
  log('side view at the start:', JSON.stringify(st0));
  check('the side view is on and draws plants', st0.view === 'ground' && st0.plants > 0, st0);
  check('no tray and no sheet sit over the side view at the start', st0.traysShown === 0 && !st0.sheet, st0);
  /* the point of each part of the tree, measured fresh each time: the tap list's centre is 0.9 of a size unit above the
     ground line, so the ground line and that unit are read back from it */
  const points = await page.evaluate(id => {
    const h = Ground.hits().find(q => q.kind === 'plant' && q.id === id); if (!h) return null;
    const sz = h.r / 0.9, foot = h.y + h.r;
    return { hit: h, sz: +sz.toFixed(1), crown: [h.x, foot - 0.72 * sz], trunk: [h.x, foot - 0.3 * sz], fruit: [h.x + 0.22 * sz, foot - 0.95 * sz] };
  }, tile.id);
  log('the tree:', JSON.stringify(points));
  check('the fruiting plant is in the tap list', !!points, points && points.hit);
  if (!points) { log(pass + ' passed, ' + fail + ' failed'); return { passed: pass, failed: fail }; }
  const clearCard = async () => { await page.evaluate(() => { if (window.__openOrg) __openOrg(0); const c = document.getElementById('orgcard'); if (c) c.hidden = true; }); await wait(300); };
  for (const [where, at] of [['crown centre', points.crown], ['trunk', points.trunk], ['fruit', points.fruit]]) {
    await clearCard();
    const atCss = await page.evaluate(pt => { const cv = document.getElementById('map'), r = cv.getBoundingClientRect(); const x = r.left + pt[0] / cv.width * r.width, y = r.top + pt[1] / cv.height * r.height; const el = document.elementFromPoint(x, y); return { x: Math.round(x), y: Math.round(y), onTop: el ? (el.id || el.className || el.tagName) : null }; }, at);
    await page.evaluate(() => { window.__lastGroundTap = undefined; });
    await page.touchscreen.tap(atCss.x, atCss.y);
    await wait(800);
    const r = await page.evaluate(() => { const c = document.getElementById('orgcard'), b = c.getBoundingClientRect(), h = document.getElementById('ochead');
      return { pick: window.__lastGroundTap || null, open: !c.hidden && b.height > 0 && b.top < innerHeight && b.bottom > 0, name: (h && h.querySelector('h3') ? h.querySelector('h3').textContent : ''), box: [Math.round(b.left), Math.round(b.top), Math.round(b.width), Math.round(b.height)], tray: window.__lsTray || null, traysShown: [...document.querySelectorAll('#stage .ls-tray')].filter(t => !t.hidden).length }; });
    log('tap on the ' + where + ' (finger at ' + JSON.stringify(atCss) + '):', JSON.stringify(r));
    check('the map is under the finger at the ' + where, atCss.onTop === 'map', atCss.onTop);
    check('a tap on the ' + where + ' picks this plant', !!(r.pick && r.pick.kind === 'plant' && r.pick.id === tile.id), r.pick);
    check('a tap on the ' + where + ' opens its card on screen', r.open && r.name === tile.name, r);
    check('the card does not bring a tray over the field (' + where + ')', r.traysShown === 0, r);
  }
  /* the card is up now: the next plant at the foot of the screen must still be reachable, and its card must replace the one
     that is open. This is the case the owner hit, where the panel sat over the trees and the taps stopped answering. */
  const again = await page.evaluate(id => { const cv = document.getElementById('map'), r = cv.getBoundingClientRect(), h = Ground.hits().find(q => q.kind === 'plant' && q.id === id); const sz = h.r / 0.9, foot = h.y + h.r, p = [h.x, foot - 0.3 * sz]; const x = r.left + p[0] / cv.width * r.width, y = r.top + p[1] / cv.height * r.height; const el = document.elementFromPoint(x, y); const c = document.getElementById('orgcard').getBoundingClientRect(); return { x: Math.round(x), y: Math.round(y), onTop: el ? (el.id || el.className || el.tagName) : null, card: [Math.round(c.top), Math.round(c.bottom)] }; }, tile.id);
  log('with the card open, the trunk is under:', JSON.stringify(again));
  await page.evaluate(() => { window.__lastGroundTap = undefined; });
  await page.touchscreen.tap(again.x, again.y); await wait(800);
  const againR = await page.evaluate(() => { const c = document.getElementById('orgcard'), b = c.getBoundingClientRect(); return { pick: window.__lastGroundTap || null, open: !c.hidden && b.height > 0, box: [Math.round(b.top), Math.round(b.height)], traysShown: [...document.querySelectorAll('#stage .ls-tray')].filter(t => !t.hidden).length }; });
  log('second tap with the card open:', JSON.stringify(againR));
  check('the card leaves the plants at the foot of the screen free', again.onTop === 'map', again);
  check('a second tap while a card is open still picks the plant', !!(againR.pick && againR.pick.kind === 'plant' && againR.pick.id === tile.id), againR.pick);
  check('no tray has come up over the field', againR.traysShown === 0, againR);
  await clearCard();
  const skyAt = await page.evaluate(() => { const cv = document.getElementById('map'), r = cv.getBoundingClientRect(); return { x: Math.round(r.left + 0.9 * r.width), y: Math.round(r.top + 0.06 * r.height) }; });
  await page.touchscreen.tap(skyAt.x, skyAt.y); await wait(700);
  const skyR = await page.evaluate(() => ({ pick: window.__lastGroundTap || null, open: !document.getElementById('orgcard').hidden }));
  log('tap on empty sky:', JSON.stringify(skyR));
  check('a tap on empty sky opens nothing', !skyR.open && !skyR.pick, skyR);
  /* the two limits the tap has today, recorded so a phone report can be read against them */
  await clearCard();
  const trunkCss = await page.evaluate(pt => { const cv = document.getElementById('map'), r = cv.getBoundingClientRect(); return { x: Math.round(r.left + pt[0] / cv.width * r.width), y: Math.round(r.top + pt[1] / cv.height * r.height) }; }, points.trunk);
  await page.mouse.move(trunkCss.x, trunkCss.y); await page.mouse.down(); await wait(700); await page.mouse.up(); await wait(600);
  const held = await page.evaluate(() => ({ pick: window.__lastGroundTap || null, open: !document.getElementById('orgcard').hidden }));
  log('a 700 ms press on the trunk:', JSON.stringify(held));
  check('a press held 700 ms is not a tap (recorded limit)', !held.open && !held.pick, held);
  await clearCard();
  await page.mouse.move(trunkCss.x, trunkCss.y); await page.mouse.down(); await page.mouse.move(trunkCss.x + 12, trunkCss.y); await page.mouse.up(); await wait(600);
  const dragged = await page.evaluate(() => ({ pick: window.__lastGroundTap || null, open: !document.getElementById('orgcard').hidden }));
  log('a tap that moves 12 px:', JSON.stringify(dragged));
  check('a tap that moves 12 px is not a tap (recorded limit)', !dragged.open && !dragged.pick, dragged);
  await page.screenshot({ path: require('os').tmpdir() + '/v_ux01b_f1_plant_pick.png' });
  log(pass + ' passed, ' + fail + ' failed');
  return { passed: pass, failed: fail };
}
