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
  const reports = await page.evaluate(() => {
    const P = __planet, h = P.hist, w = Story.worldOf(P);
    const id = Ledger.add(P,'famine',{text:'Control event',c:[Ledger.W('Control cause')]});
    const out = [];
    function read(name, match, target = false) {
      const card = document.querySelector('.st-card'), text = card.innerText;
      const footer = card.querySelector('.st-foot')?.textContent || '';
      card.querySelector('.st-journal').click();
      const focused = document.activeElement.closest('[data-jlid]')?.dataset.jlid;
      const ok = match(text,footer) && __lsShell.openName() === 'journal' &&
        (target ? focused === String(id) : focused === undefined);
      out.push([name,ok,{footer,focused}]);
    }
    Story.show({type:'event',id,w});
    read('recorded event returns to its own row',(t,f) => t.includes('Control cause') && f.startsWith('Recorded'),true);
    Story.show({type:'event',id,w:w+'-other'},'Other world');
    read('wrong world',(t,f) => !f && t.includes('another world') && !t.includes('Control cause'));
    Story.show({type:'event',id:-1,w},'Expired');
    read('stale',(t,f) => !f && t.includes('no longer available'));
    P.hist = [];
    Story.showUnrecorded('No entry');
    read('unrecorded',(t,f) => !f && t.includes('cause not recorded'));
    Story.show({type:'climate',what:'T'});
    read('empty history',(t,f) => !f && t.includes('Not enough years'));
    P.hist = [{y:1,T:12,co2:250},{y:11,T:15,co2:400}];
    Story.show({type:'climate',what:'T'});
    read('inference',(t,f) => f.startsWith('Inferred') && t.includes('CO2'));
    P.hist = h;
    __lsShell.setTray('time');
    P.geoYears = 1234567890;
    document.querySelector('[data-g="1000000"]').click();
    return out;
  });
  reports.forEach(r => check(...r));
  for (const [width,height] of [[430,932],[932,430]]) {
    await page.setViewportSize({width,height});
    await page.waitForTimeout(1100);
    const r = await page.evaluate(() => {
      const totals = document.querySelector('.ls-clock-totals');
      const strip = document.querySelector('.fr-story');
      strip.hidden = false;
      strip.textContent = 'Long story in the annual record. '.repeat(6);
      strip.style.fontSize = '18px';
      return {text:totals.innerText, speed:document.querySelector('#frdt').textContent,
        fits:strip.clientHeight > 0 && strip.scrollHeight <= strip.clientHeight+1 &&
          strip.scrollWidth <= strip.clientWidth+1 && totals.scrollWidth <= totals.clientWidth+1};
    });
    check('clock and enlarged story '+width, r.text.includes('World year') &&
      r.text.includes('Geological time elapsed') && r.text.includes((1234567890).toLocaleString()) &&
      r.speed.includes('per step') && r.fits,r);
  }
  await page.evaluate(() => document.querySelector('#views [data-v="cells"]').click());
  for (const on of [false,true]) {
    await page.evaluate(run => { if (playing !== run) document.querySelector('#play').click(); },on);
    await page.waitForTimeout(1100);
    const label = await page.locator('.fr-pausebadge').textContent();
    check('Cells '+on,label === 'Planet paused · Cells '+(on?'running':'paused'),label);
  }
  return {passed,failed};
};
