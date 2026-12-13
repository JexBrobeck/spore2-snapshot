module.exports = async (page, log) => {
  let passed = 0, failed = 0;
  const check = (key, ok, info) => {
    if (ok) passed++; else failed++;
    log(ok ? 'PASS' : 'FAIL', key, JSON.stringify(info));
  };
  await page.waitForFunction(() => window.__startScreen && window.__sys && window.__lsShell);
  await page.evaluate(async () => {
    __startScreen.close();
    if (!document.querySelector('#welcome').hidden) document.querySelector('#welcomeok').click();
    document.querySelector('#views [data-v="surface"]').click();
    Saves.apply(await Saves.open(await (await fetch('/tests/fixtures/living.s2w.txt')).text()), 'Design controls');
    if (playing) document.querySelector('#play').click();
    __lsShell.setTray(null);
  });
  await page.waitForTimeout(1500);
  const planted = process.env.RESET_ANCHOR === '1';
  log('planted reset',planted);
  await page.locator('[data-dock="experiment"]').click();
  await page.evaluate(async () => {
    const body = __lsShell.TRAY.experiment.body;
    window.readAnchor = () => {
      const top = body.getBoundingClientRect().top;
      const first = [...body.querySelectorAll('[data-ftool]')].find(b => b.offsetHeight && b.getBoundingClientRect().bottom > top);
      return {tray:__lsShell.openName(),tool:__sys().tool,y:body.scrollTop,
        key:first?.dataset.ftool,offset:first?.getBoundingClientRect().top-top};
    };
    // Simulate a browser clamping the offset during viewport changes in BOTH arms.
    window.addEventListener('resize', () => { body.scrollTop = 0; });
    body.scrollTop = 80;
  });
  await page.waitForTimeout(500);
  const start = await page.evaluate(() => readAnchor());
  check('nonzero start', start.key && start.y === 80 && start.tray === 'experiment', start);
  for (const [width,height] of [[932,430],[430,932]]) {
    await page.setViewportSize({width,height});
    await page.waitForTimeout(650);
    if (planted) await page.evaluate(() => { __lsShell.TRAY.experiment.body.scrollTop = 0; });
    const end = await page.evaluate(() => readAnchor());
    check('tray and selection '+width, end.tray === start.tray && end.tool === start.tool, end);
    check('visible tool and offset '+width, end.y > 0 && end.key === start.key && Math.abs(end.offset-start.offset) <= 1, end);
  }
  await page.evaluate(() => { __lsShell.setTray(null); __lsShell.setTray('experiment'); });
  const fresh = await page.evaluate(() => readAnchor());
  check('fresh open starts at top',fresh.y === 0,fresh);
  return {passed,failed};
};
