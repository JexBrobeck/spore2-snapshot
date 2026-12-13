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
  async function tools() {
    const result = await page.evaluate(() => {
      const list = [...document.querySelectorAll('.ls-tray .fr-tool')].filter(b => b.offsetWidth);
      const misses = list.filter(b => {
        b.scrollIntoView({block:'center',behavior:'instant'});
        const r = b.getBoundingClientRect();
        return !b.ariaLabel || r.width < 44 || r.height < 44 || b.scrollWidth > b.clientWidth + 1 ||
          !b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
      }).map(b => b.ariaLabel);
      return {count:list.length,misses};
    });
    check('tool targets ' + page.viewportSize().width, result.count >= 15 && !result.misses.length, result);
  }
  await page.locator('[data-dock="experiment"]').click();
  await tools();
  function readAnchor(setStart) {
    const body = __lsShell.TRAY.experiment.body;
    if (setStart) body.scrollTop = 80;
    const bounds = body.getBoundingClientRect();
    const first = [...body.querySelectorAll('[data-ftool]')].find(b => {
      const r = b.getBoundingClientRect();
      return b.offsetHeight && r.bottom > bounds.top && r.top < bounds.bottom;
    });
    return {open:__lsShell.openName(),scrollTop:body.scrollTop,
      key:first?.dataset.ftool ?? null,offset:first ? first.getBoundingClientRect().top - bounds.top : null};
  }
  const before = await page.evaluate(readAnchor,true);
  await page.setViewportSize({width:932,height:430});
  await page.waitForTimeout(700);
  const after = await page.evaluate(readAnchor,false);
  check('rotation', before.open === 'experiment' && after.open === 'experiment' &&
    before.scrollTop > 0 && !!before.key && before.key === after.key &&
    Math.abs(before.offset - after.offset) <= 1, {before,after});
  for (const name of ['experiment','time','journal','atlas','world','place']) {
    await page.evaluate(n => { if (__lsShell.openName() !== n) __lsShell.setTray(n); },name);
    await page.waitForTimeout(350);
    const data = await page.evaluate(n => {
      let count = 0, total = 0, square = 0, prev = [];
      for (let y=5; y<innerHeight; y+=10) {
        const row = [0];
        for (let x=5,i=1; x<innerWidth; x+=10,i++) {
          const hit = document.elementFromPoint(x,y)?.id === 'map';
          total++; if (hit) count++;
          row[i] = hit ? 1 + Math.min(prev[i] || 0, prev[i-1] || 0, row[i-1]) : 0;
          square = Math.max(square,row[i]);
        }
        prev = row;
      }
      const el = n === 'world' ? document.querySelector('.fr-sheet') : __lsShell.TRAY[n].el;
      const r = el.getBoundingClientRect();
      return {open:__lsShell.openName(),left:r.left,width:r.width,count,total,pct:100*count/total,square};
    },name);
    check(name, data.open === name && data.left >= 466 && data.pct >= 40 && data.square >= 15, data);
    if (name === 'experiment') {
      await tools();
      const wide = await page.evaluate(() => {
        const t = __lsShell.TRAY.experiment;
        t.grow.click(); const w = t.el.offsetWidth; t.grow.click(); return w;
      });
      check('expand',wide > data.width,wide);
    }
  }
  return {passed,failed};
};
