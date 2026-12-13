// UX01B-F1 P2 (CLAUDE-R351, GPT-ASTRA-R29): in the side view of the close-up (the ground view) every visible plant opens
// its own lineage panel from its crown, its trunk or its fruit, the frontmost painted shape wins, a transparent gap lets
// the plant behind be hit, and a small plant opens too. Run at W=430 H=932:
//   Q= W=430 H=932 node tests/serve.js tests/v_ux01b_f1_plant_pick.js     (Q unset and Q empty both work)
module.exports = async (page, log) => {
  let pass = 0, fail = 0, skip = 0;
  const check = (n, ok, d) => { ok ? pass++ : fail++; log((ok ? 'PASS ' : 'FAIL ') + n + (d === undefined ? '' : ' ' + JSON.stringify(d))); };
  const skipCase = (n, why) => { skip++; log('SKIP ' + n + ': ' + why); };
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
  if (!tile) { log(pass + ' passed, ' + fail + ' failed, ' + skip + ' skipped'); return { passed: pass, failed: fail }; }
  await page.evaluate(k => window.__ground(k), tile.k);
  await wait(900);
  /* page-side helpers: one drawn picture, read at the sway the frame drew it with */
  await page.evaluate(() => {
    window.__pk = {
      name: h => { const P = __planet, L = h.kind === 'fungus' ? P.fungi : h.kind === 'animal' ? P.animals : h.kind === 'town' ? P.settlements : P.species, s = L.find(q => q.id === h.id); return s ? s.name : ''; },
      hit: i => Ground.hits()[i] || null,
      ink: (h, px, py) => { const p = h && h.pic; if (!p || !p.cv) return false; const X = px - p.x, Y = py - p.y, k = p.k || 0, lx = Math.floor(X - k * Y + p.ox), ly = Math.floor(Y + p.oy); if (lx < 0 || ly < 0 || lx >= p.cv.width || ly >= p.cv.height) return false; try { return p.cv.getContext('2d').getImageData(lx, ly, 1, 1).data[3] > 8; } catch (e) { return false; } },
      front: (px, py) => { const hs = Ground.hits(); for (let i = hs.length - 1; i >= 0; i--) if (__pk.ink(hs[i], px, py)) return i; return -1; },
      box: h => ({ l: h.pic.x - h.pic.ox, r: h.pic.x - h.pic.ox + h.pic.cv.width, t: h.pic.y - h.pic.oy, b: h.pic.y - h.pic.oy + h.pic.cv.height }),
      css: q => { const cv = document.getElementById('map'), r = cv.getBoundingClientRect(); return { x: Math.round(r.left + q[0] / cv.width * r.width), y: Math.round(r.top + q[1] / cv.height * r.height) }; }
    };
  });
  const shell = await page.evaluate(() => ({ view: __sys().view, phone: document.getElementById('stage').classList.contains('ls-phone'), traysShown: [...document.querySelectorAll('#stage .ls-tray')].filter(t => !t.hidden).length, sheet: !document.getElementById('sheet').hidden, plants: Ground.hits().filter(h => h.kind === 'plant').length, all: Ground.hits().length, canvas: [document.getElementById('map').width, document.getElementById('map').height] }));
  log('side view at the start:', JSON.stringify(shell));
  check('the side view is on and draws plants', shell.view === 'ground' && shell.plants > 0, shell);
  check('no tray and no sheet sit over the side view at the start', shell.traysShown === 0 && !shell.sheet, shell);
  /* one fruiting tree, named by its own place in the drawn list */
  const tree = await page.evaluate(id => {
    const hs = Ground.hits(); const i = hs.findIndex(h => h.kind === 'plant' && h.id === id);
    if (i < 0) return null; const h = hs[i], sz = h.r / 0.9, foot = h.y + h.r;
    return { i, id: h.id, name: __pk.name(h), picture: !!(h.pic && h.pic.cv), sway: h.pic ? +(h.pic.k || 0).toFixed(4) : null, crown: [h.x, foot - 0.72 * sz], trunk: [h.x, foot - 0.3 * sz], fruit: [h.x + 0.22 * sz, foot - 0.95 * sz] };
  }, tile.id);
  log('the tree:', JSON.stringify(tree));
  check('the fruiting plant is in the tap list', !!tree, tree);
  if (tree && !tree.picture) log('NOTE this pin records no picture with a plant, so the painted-shape cases cannot run here');
  if (!tree) { log(pass + ' passed, ' + fail + ' failed, ' + skip + ' skipped'); return { passed: pass, failed: fail }; }
  const clearCard = async () => { await page.evaluate(() => { if (window.__openOrg) __openOrg(0); const c = document.getElementById('orgcard'); if (c) c.hidden = true; }); await wait(300); };
  const tap = async (q) => {
    const at = await page.evaluate(x => { const c = __pk.css(x), el = document.elementFromPoint(c.x, c.y); return { x: c.x, y: c.y, onTop: el ? (el.id || el.className || el.tagName) : null }; }, q);
    await page.evaluate(() => { window.__lastGroundTap = undefined; });
    await page.touchscreen.tap(at.x, at.y); await wait(800);
    const r = await page.evaluate(() => { const c = document.getElementById('orgcard'), b = c.getBoundingClientRect(), h = document.getElementById('ochead'); return { pick: window.__lastGroundTap ? { kind: window.__lastGroundTap.kind, id: window.__lastGroundTap.id } : null, open: !c.hidden && b.height > 0 && b.top < innerHeight && b.bottom > 0, name: (h && h.querySelector('h3') ? h.querySelector('h3').textContent : ''), box: [Math.round(b.left), Math.round(b.top), Math.round(b.width), Math.round(b.height)], traysShown: [...document.querySelectorAll('#stage .ls-tray')].filter(t => !t.hidden).length }; });
    return { at, r };
  };
  for (const [where, at] of [['crown centre', tree.crown], ['trunk', tree.trunk], ['fruit', tree.fruit]]) {
    await clearCard();
    const { at: c, r } = await tap(at);
    log('tap on the ' + where + ' (finger at ' + JSON.stringify(c) + '):', JSON.stringify(r));
    check('the map is under the finger at the ' + where, c.onTop === 'map', c.onTop);
    check('a tap on the ' + where + ' picks this plant (' + tree.name + ')', !!(r.pick && r.pick.kind === 'plant' && r.pick.id === tree.id), r.pick);
    check('a tap on the ' + where + ' shows that plant\'s card', !!r.open && r.name === tree.name, { card: r.name, want: tree.name, box: r.box });
    check('the card brings no tray over the field (' + where + ')', r.traysShown === 0, r.traysShown);
  }
  /* with the card up the field must still answer: this is the case the owner hit */
  await page.evaluate(() => { const c = document.getElementById('orgcard'); if (c) c.hidden = false; });
  await (async () => {
    /* at this point the frontmost painted plant is the one that must answer, whatever it is: the tree itself is covered
       there by the plant drawn in front of it, and that plant is the one the eye sees */
    const h = await page.evaluate(i => { const x = Ground.hits()[i], sz = x.r / 0.9, foot = x.y + x.r, p = [x.x, foot - 0.3 * sz]; const f = __pk.front(p[0], p[1]), fh = f >= 0 ? Ground.hits()[f] : null; return { p, front: fh ? { kind: fh.kind, id: fh.id, name: __pk.name(fh) } : null }; }, tree.i);
    const { at: c, r } = await tap(h.p);
    log('second tap on the trunk with a card up (finger at ' + JSON.stringify(c) + '; painted there: ' + JSON.stringify(h.front) + '):', JSON.stringify(r));
    check('the card leaves the foot of the screen free', c.onTop === 'map', c);
    check('a second tap with a card up still picks the frontmost painted plant', !!(r.pick && h.front && r.pick.kind === h.front.kind && r.pick.id === h.front.id), { want: h.front, got: r.pick });
    check('and shows that plant\'s card', !!r.open && r.name === (h.front && h.front.name), { card: r.name, want: h.front && h.front.name });
    return r;
  })();
  /* empty sky */
  await clearCard();
  const sky = await tap([shell.canvas[0] * 0.9, shell.canvas[1] * 0.06]);
  log('tap on empty sky:', JSON.stringify(sky.r));
  check('a tap on empty sky opens nothing', !sky.r.open && !sky.r.pick, sky.r);
  /* the limits the tap has today, recorded and left alone */
  await clearCard();
  const trunkCss = await page.evaluate(q => __pk.css(q), tree.trunk);
  await page.mouse.move(trunkCss.x, trunkCss.y); await page.mouse.down(); await wait(700); await page.mouse.up(); await wait(600);
  const held = await page.evaluate(() => ({ pick: window.__lastGroundTap || null, open: !document.getElementById('orgcard').hidden }));
  log('a 700 ms press on the trunk:', JSON.stringify(held));
  check('a press held 700 ms is not a tap (recorded limit)', !held.open && !held.pick, held);
  await clearCard();
  await page.mouse.move(trunkCss.x, trunkCss.y); await page.mouse.down(); await page.mouse.move(trunkCss.x + 12, trunkCss.y); await page.mouse.up(); await wait(600);
  const dragged = await page.evaluate(() => ({ pick: window.__lastGroundTap || null, open: !document.getElementById('orgcard').hidden }));
  log('a tap that moves 12 px:', JSON.stringify(dragged));
  check('a tap that moves 12 px is not a tap (recorded limit)', !dragged.open && !dragged.pick, dragged);
  /* GPT-ASTRA-R29: cover overlap and a transparent gap, measured on the painted pictures themselves */
  const cover = await page.evaluate(() => {
    const hs = Ground.hits(); let i = -1; for (let j = hs.length - 1; j >= 0; j--) if (hs[j].kind === 'plant' && hs[j].pic) { i = j; break; }
    if (i < 0) return { front: null, gap: null, target: null };
    const target = hs[i], B = __pk.box(target), cv = document.getElementById('map');
    /* only points a finger can reach: the picture may run off the edge of the stage */
    const l = Math.max(1, Math.ceil(B.l) + 1), r = Math.min(cv.width - 1, B.r - 1), t = Math.max(1, Math.ceil(B.t) + 1), b = Math.min(cv.height - 1, B.b - 1);
    const res = { front: null, gap: null, targetBehind: 0, targetCovered: 0 };
    for (let y = t; y < b; y += 3) for (let x = l; x < r; x += 3) {
      if (!__pk.ink(target, x, y)) continue;
      const f = __pk.front(x, y);
      if (f === i) { const behind = (() => { for (let j = i - 1; j >= 0; j--) if (__pk.ink(hs[j], x, y)) return j; return -1; })(); if (behind >= 0 && !res.front) res.front = [x, y]; }
      else if (f > i) res.targetCovered++; else res.targetBehind++;
      if (res.front) break;
    }
    /* a gap in the target with a plant behind it, and nothing in front of the target there */
    for (let y = t; y < b && !res.gap; y += 3) for (let x = l; x < r; x += 3) {
      if (__pk.ink(target, x, y)) continue;
      if ((() => { for (let j = hs.length - 1; j >= i; j--) if (__pk.ink(hs[j], x, y)) return true; return false; })()) continue;
      const back = (() => { for (let j = i - 1; j >= 0; j--) if (__pk.ink(hs[j], x, y)) return j; return -1; })();
      if (back >= 0) { res.gap = { p: [x, y], back: { kind: hs[back].kind, id: hs[back].id, name: __pk.name(hs[back]) } }; break; }
    }
    return Object.assign(res, { target: { i, id: target.id, name: __pk.name(target) } });
  });
  log('cover and gap around the frontmost plant (points in canvas pixels):', JSON.stringify(cover));
  if (cover.front) {
    await clearCard();
    const { at: c, r } = await tap(cover.front);
    log('tap where the frontmost plant covers another:', JSON.stringify(r));
    check('where a plant is painted in front, that plant wins', !!(r.pick && r.pick.kind === 'plant' && r.pick.id === cover.target.id && r.open && r.name === cover.target.name), { at: c, want: cover.target, card: r.name, pick: r.pick });
  } else skipCase('a plant painted in front of another', 'no such point on this tile');
  if (cover.gap) {
    await clearCard();
    const { at: c, r } = await tap(cover.gap.p);
    log('tap through a gap in the tree, over the ' + cover.gap.back.name + ':', JSON.stringify(r));
    check('a transparent gap lets the plant behind be hit', !!(r.pick && r.pick.kind === cover.gap.back.kind && r.pick.id === cover.gap.back.id), { want: cover.gap.back, got: r.pick, card: r.name });
    check('the card shown is the plant behind the gap', !!r.open && r.name === cover.gap.back.name, { card: r.name, want: cover.gap.back.name });
  } else skipCase('a transparent gap over another plant', 'no such point around this tree');
  /* a small plant that nothing in front covers */
  const small = await page.evaluate(() => {
    const hs = Ground.hits(); let best = null;
    for (let i = 0; i < hs.length; i++) { const h = hs[i]; if (h.kind !== 'plant' || !h.pic) continue; const sz = h.r / 0.9, foot = h.y + h.r, p = [h.x, foot - 0.5 * sz];
      if (__pk.front(p[0], p[1]) !== i) continue;               /* only one nothing else is painted over */
      if (!best || h.r < best.r) best = { i, id: h.id, name: __pk.name(h), r: +h.r.toFixed(1), p, sway: +(h.pic.k || 0).toFixed(4) }; }
    return best;
  });
  log('the smallest plant that nothing covers:', JSON.stringify(small));
  if (!small) skipCase('a small plant opens its own card', 'every plant on this tile has another painted over it');
  else {
    await clearCard();
    const { at: c, r } = await tap(small.p);
    log('tap on the small ' + small.name + ' (sway ' + small.sway + '):', JSON.stringify(r));
    check('a tap on the small plant picks it', !!(r.pick && r.pick.kind === 'plant' && r.pick.id === small.id), r.pick);
    check('a tap on the small plant shows its card', !!r.open && r.name === small.name, { card: r.name, want: small.name, at: c });
  }
  await page.screenshot({ path: require('os').tmpdir() + '/v_ux01b_f1_plant_pick.png' });
  log(pass + ' passed, ' + fail + ' failed, ' + skip + ' skipped');
  return { passed: pass, failed: fail };
}
