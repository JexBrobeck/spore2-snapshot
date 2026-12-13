// W=430 H=932 node tests/serve.js tests/v_design_001_inspect.js
module.exports = async (page, log) => {
  let passed = 0, failed = 0;
  const check = (name, ok, data) => {
    if (ok) passed++; else failed++;
    log(ok ? 'PASS' : 'FAIL', name, JSON.stringify(data));
  };
  await page.waitForFunction(() => window.__startScreen && window.__sys && window.__lsShell);
  await page.evaluate(async () => {
    __startScreen.close();
    if (!document.querySelector('#welcome').hidden) document.querySelector('#welcomeok').click();
    document.querySelector('#views [data-v="surface"]').click();
    Saves.apply(await Saves.open(await (await fetch('/tests/fixtures/living.s2w.txt')).text()), 'Inspect control');
    document.querySelector('#views [data-v="surface"]').click();
    if (!__sys().creative) document.querySelector('#creative').click();
    if (playing) document.querySelector('#play').click();
    __lsShell.setTray(null);
    const p = __planet, original = p.terraform;
    let writes = 0, before = p.elev.slice();
    p.terraform = function (...args) { writes++; return original.apply(this, args); };
    window.readChanges = () => {
      const changed = p.elev.reduce((n, v, i) => n + Number(v !== before[i]), 0);
      const report = { writes, changed, tool: __sys().tool, paused: !playing, same: p === __planet };
      writes = 0;
      before = p.elev.slice();
      return report;
    };
  });
  const measure = async (name, positive = false) => {
    const r = await page.evaluate(() => readChanges());
    check(name, r.paused && r.same && (positive ?
      r.tool === 'raise' && r.writes === 1 && r.changed > 0 :
      r.tool === 'inspect' && !r.writes && !r.changed), r);
  };
  const arm = async name => {
    await page.evaluate(() => {
      __lsShell.setTray(null);
      __lsShell.setTray('experiment');
      document.querySelector('[data-ftool="raise"]').click();
      __lsShell.setTray(null);
    });
    const t = await page.evaluate(() => __sys().tool);
    check(name + ' armed after closing Experiment', t === 'raise', t);
  };
  const cdp = await page.context().newCDPSession(page);
  async function gesture(kind) {
    await page.waitForTimeout(550);
    await page.evaluate(() => __lsShell.setTray(null));
    const {x,y} = await page.evaluate(() => {
      const map = document.querySelector('#map'), r = map.getBoundingClientRect();
      for (const f of [.5,.4,.6,.3,.7]) {
        const x = Math.round(r.left + r.width / 2), y = Math.round(r.top + r.height * f);
        if ([-55,0,55].every(d => document.elementFromPoint(x+d,y) === map)) return {x,y};
      }
      throw Error('No exposed map for gesture');
    });
    const send = (type, offsets) => cdp.send('Input.dispatchTouchEvent',
      { type, touchPoints: offsets.map((d,id) => ({x:x+d,y,id})) });
    await send('touchStart', kind === 'pinch' ? [-20,20] : [0]);
    if (kind !== 'tap') for (const d of [30,40,55]) await send('touchMove', kind === 'pinch' ? [-d,d] : [d]);
    await send('touchEnd', []);
    await page.waitForTimeout(400);
  }
  await page.waitForTimeout(1200);
  await measure('rest');
  for (const name of ['time','journal','atlas','world','sheet','why','cancel']) {
    await arm(name);
    const panel = await page.evaluate(n => {
      let opened;
      if (n === 'cancel') {
        document.querySelector('.fr-arm-x').click();
        opened = !window.__atlasArm;
      } else if (n === 'why') {
        Story.showUnrecorded('Control');
        const close = document.querySelector('.st-close');
        opened = !!close?.getClientRects().length;
        close?.click();
      } else {
        if (n === 'sheet') __sheet('game',true);
        else __lsShell.setTray(n);
        opened = __lsShell.openName() === (n === 'sheet' ? 'world' : n);
      }
      const notice = document.querySelector('.fr-rest-notice').textContent;
      return {opened,notice,tool:__sys().tool};
    }, name);
    check(name, panel.opened && panel.tool === 'inspect' &&
      (name === 'cancel' || panel.notice === 'Raise land put away'), panel);
    await gesture('tap');
    await measure(name + ' then tap');
  }
  await page.setViewportSize({width:932,height:430});
  await gesture('tap');
  await measure('rotate and tap');
  await page.setViewportSize({width:430,height:932});
  await arm('deliberate');
  await gesture('tap');
  await measure('deliberate raise', true);
  await page.evaluate(() => __lsShell.setTray('time'));
  for (const kind of ['pinch','pan']) {
    await gesture(kind);
    await measure(kind);
  }
  return {passed,failed};
};
