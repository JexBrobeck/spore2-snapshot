const fs = require('node:fs');
const path = require('node:path');
const { artifactPath } = require(path.resolve('tests/browser-artifacts.js'));

module.exports = async (page, log) => {
  await page.waitForFunction(() => window.Saves && Number.isFinite(window.__sys?.()?.frame));
  const welcome = page.locator('#welcomeok');
  if (await welcome.isVisible()) await welcome.click();
  const fixture = fs.readFileSync(path.resolve('tests/fixtures/settled.s2w.txt'), 'utf8');
  await page.evaluate(async text => {
    if (playing) document.getElementById('play').click();
    Saves.apply(await Saves.open(text), 'QA observation fixture');
    setView('globe');
  }, fixture);
  await page.click('#btn3d');
  await page.waitForFunction(() => __vis3d.active() && __vis3d.info()?.triangles > 0);
  const narrow = await page.evaluate(() => {
    const story = document.querySelector('.fr-story:not([hidden])')?.getBoundingClientRect();
    const button = document.getElementById('btn3d').getBoundingClientRect();
    return { width: innerWidth, scroll: document.documentElement.scrollWidth, storyRight: story?.right, buttonLeft: button.left };
  });
  const entry = await page.evaluate(() => new Promise(resolve => {
    const k = 4615;
    probeAt = { i: k % __planet.W, j: Math.floor(k / __planet.W) };
    diveExact = true;
    try { setView('close'); } finally { diveExact = false; }
    const samples = [], start = performance.now();
    const frame = () => {
      const info = __vis3d.surfaceInfo();
      if (info && Number.isFinite(info.entryWash)) samples.push({ at: performance.now() - start, wash: info.entryWash, entering: info.entering });
      if (performance.now() - start < 2200) requestAnimationFrame(frame);
      else resolve(samples);
    };
    requestAnimationFrame(frame);
  }));
  await page.waitForFunction(() => __vis3d.surfaceInfo()?.triangles > 0 || __vis3d.surfaceDebug()?.frame?.instances > 0);
  const kh = await page.waitForFunction(() => {
    const c = document.getElementById('map3d'), r = c.getBoundingClientRect();
    for (let y = Math.max(0, r.top); y < Math.min(innerHeight, r.bottom); y += 8) {
      for (let x = Math.max(0, r.left); x < Math.min(innerWidth, r.right); x += 8) {
        if (document.elementFromPoint(x, y) !== c) continue;
        if (__vis3d.pick(x, y)?.organism) return { x, y };
      }
    }
    return false;
  });
  const { x, y } = await kh.jsonValue();
  await kh.dispose();
  await page.mouse.click(x, y);
  const chip = page.locator('.fr-observe');
  await chip.waitFor({ state: 'visible' });
  const readFocus = () => page.evaluate(() => {
    const toolbar = document.querySelector('.fr-tools');
    const tool = toolbar.querySelector('button');
    tool?.focus();
    return { visibility: getComputedStyle(toolbar).visibility, pointer: getComputedStyle(toolbar).pointerEvents,
      toolFocused: document.activeElement === tool, selected: __vis3d.selection() };
  });
  const focused = await readFocus();
  await page.waitForTimeout(240);
  const settled = await readFocus();
  await page.screenshot({ path: artifactPath('narrow-observation.png') });
  await chip.locator('.ob-close').click();
  await chip.waitFor({ state: 'hidden' });
  const restored = await page.evaluate(() => getComputedStyle(document.querySelector('.fr-tools')).visibility === 'visible' && !__vis3d.selection());
  console.log('QA_OBSERVE', JSON.stringify({ narrow, focused, settled, restored }));
  let pass = 0, fail = 0;
  const check = (label, ok) => { if (ok) pass++; else fail++; log((ok ? 'PASS ' : 'FAIL ') + label); };
  check('Narrow document has no horizontal overflow', narrow.scroll === narrow.width);
  console.log('QA_ENTRY', JSON.stringify(entry));
  check('Entry wash appears and clears', entry.some(x => x.wash > 0.1) && entry.at(-1)?.wash === 0);
  check('A real pointer click selects an organism', !!focused.selected);
  check('Toolbar is immediately excluded from pointer and keyboard focus', focused.pointer === 'none' && !focused.toolFocused);
  check('Settled hidden toolbar cannot take pointer or keyboard focus', settled.visibility === 'hidden' && settled.pointer === 'none' && !settled.toolFocused);
  check('Close clears observation and restores toolbar', restored);
  log(pass + ' passed, ' + fail + ' failed');
};
