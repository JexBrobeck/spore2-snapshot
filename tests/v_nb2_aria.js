'use strict';
/* NB2-ARIA-F1 (CLAUDE-R392 item 4, duet-R42 P3): after a phone view change, every dock button's aria-expanded must
   agree with the tray it names — a button that says "expanded" over a hidden tray lies to a screen reader — and the
   shell's own record, window.__lsTray, must name the tray that is actually open, or none.
   The check reads only product state: the dock buttons, the tray elements' own hidden flag and box, and __lsTray.
   It opens each tray from its dock button, opens the World tray from the top line, makes a real view change from inside
   the World tray (the product's own setView closes the sheet, input.js:102), and rotates the phone from 430x932 to
   932x430 and back. One run per pin, failures kept.
   Run: Q= W=390 H=844 node tests/serve.js tests/v_nb2_aria.js */
module.exports = async (page, log) => {
  let pass = 0, fail = 0;
  const check = (n, ok, d) => { ok ? pass++ : fail++; log((ok ? 'PASS ' : 'FAIL ') + n + (d === undefined ? '' : ' ' + JSON.stringify(d))); };
  const wait = ms => page.waitForTimeout(ms);
  const errs = []; page.on('pageerror', e => errs.push(e.message));

  await page.waitForFunction(() => window.__lsShell && window.__lsx && window.__planet && document.querySelector('.ls-dockbtn[data-dock]'), null, { timeout: 90000 });
  await page.evaluate(() => {
    if (window.__startScreen) __startScreen.close();
    const w = document.getElementById('welcomeok'); if (w && !document.getElementById('welcome').hidden) w.click();
    const vis = el => { if (!el || el.hidden) return false; const r = el.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) return false; const cs = getComputedStyle(el);
      return cs.display !== 'none' && cs.visibility !== 'hidden'; };
    window.__ariaProbe = {
      snap() {
        const stage = document.getElementById('stage');
        const trays = [...document.querySelectorAll('.ls-tray')];
        const sheet = document.getElementById('sheet');
        const btns = [...document.querySelectorAll('.ls-dockbtn[data-dock]')];
        return {
          phone: !!stage && stage.classList.contains('ls-phone'),
          lsTray: window.__lsTray === undefined ? 'undefined' : window.__lsTray,
          open: trays.filter(vis).map(t => t.dataset.tray),
          world: vis(sheet),
          btns: btns.map(b => ({ id: b.dataset.dock, exp: b.getAttribute('aria-expanded'), shown: vis(b),
            trayVisible: vis(document.querySelector('.ls-tray[data-tray="' + b.dataset.dock + '"]')) }))
        };
      },
      click(sel) { const el = document.querySelector(sel); if (!el) return false; el.click(); return true; }
    };
  });

  /* one state, one verdict: __lsTray names the open tray, and each dock button agrees with its tray */
  async function state(label) {
    const s = await page.evaluate(() => window.__ariaProbe.snap());
    const expect = s.world ? 'world' : (s.open[0] || null);
    check(label + ': window.__lsTray names the open tray', s.lsTray === expect, { lsTray: s.lsTray, expect, open: s.open, world: s.world });
    check(label + ': at most one tray is open', s.open.length <= 1 && !(s.open.length && s.world), s.open);
    const bad = s.btns.filter(b => b.exp !== String(b.trayVisible));
    check(label + ': every dock button aria-expanded matches its tray', bad.length === 0, bad);
    return s;
  }

  const boot = await state('boot');
  check('the boot page is the phone shell with four dock buttons', boot.phone === true && boot.btns.length === 4, { phone: boot.phone, ids: boot.btns.map(b => b.id) });

  for (const id of ['time', 'journal', 'atlas', 'experiment']) {
    const opened = await page.evaluate(i => window.__ariaProbe.click('.ls-dockbtn[data-dock="' + i + '"]'), id);
    await wait(250);
    const open = await state(id + ' open');
    check(id + ': its own button is expanded over a visible tray', open.btns.some(b => b.id === id && b.exp === 'true' && b.trayVisible), open.btns);
    await page.evaluate(i => window.__ariaProbe.click('.ls-dockbtn[data-dock="' + i + '"]'), id);
    await wait(250);
    const shut = await state(id + ' closed');
    check(id + ': closing it leaves every button collapsed over a hidden tray', shut.btns.every(b => b.exp === 'false' && !b.trayVisible), shut.btns);
    if (!opened) { check(id + ': the dock button exists', false); break; }
  }

  /* the shell's own close, called while a dock tray is open: this is the call the sheet makes when a view change shuts it
     (input.js:102 → __sheet(null) → __lsx(null)), and the one NB2-ARIA-F1 repaired */
  await page.evaluate(() => window.__ariaProbe.click('.ls-dockbtn[data-dock="atlas"]'));
  await wait(250);
  const viaL = await page.evaluate(() => { window.__lsx(null); return window.__lsTray; });
  await wait(150);
  await state('__lsx(null) called with the Atlas tray open');
  check('__lsx(null) names no tray and opens nothing', viaL === null, viaL);

  /* the World tray from the top line, then the product's own view change that closes it (input.js:102 closes the sheet
     for the close-up, the cells and the ground view, and that is the path the dock button used to keep expanded over) */
  const top = await page.evaluate(() => window.__ariaProbe.click('#lstopl'));
  await wait(350);
  const world = await state('world tray open');
  check('the top line opens the World tray', top && world.world === true && world.lsTray === 'world', { top, world: world.world, lsTray: world.lsTray });
  const view = await page.evaluate(() => window.__ariaProbe.click('#views button[data-v="close"]'));
  await wait(1200);
  const afterView = await state('after a view change that closes the World tray');
  check('the view change shut the World tray', view && afterView.world === false && afterView.lsTray === null, { view, world: afterView.world, lsTray: afterView.lsTray });

  /* a rotation keeps the shell (PHONE_MQ: 520 px or less is a phone held sideways) and must keep the two in step */
  await page.evaluate(() => window.__ariaProbe.click('.ls-dockbtn[data-dock="journal"]'));
  await wait(300);
  await page.setViewportSize({ width: 844, height: 390 });
  await wait(900);
  const land = await state('landscape with the Journal open');
  check('the sideways phone keeps the shell', land.phone === true, land.phone);
  await page.setViewportSize({ width: 390, height: 844 });
  await wait(900);
  await state('back to portrait with the Journal open');
  await page.evaluate(() => window.__ariaProbe.click('.ls-dockbtn[data-dock="journal"]'));
  await wait(300);
  await page.setViewportSize({ width: 844, height: 390 });
  await wait(700);
  await page.setViewportSize({ width: 390, height: 844 });
  await wait(700);
  const bare = await state('a rotation with every tray shut');
  check('a rotation with every tray shut opens nothing', bare.open.length === 0 && bare.world === false && bare.lsTray === null, { open: bare.open, world: bare.world, lsTray: bare.lsTray });

  log(pass + ' passed, ' + fail + ' failed');
  if (errs.length) log('page errors seen by the probe: ' + errs.length + ' — ' + errs.slice(0, 3).join(' | '));
  return { passed: pass, failed: fail };
};
