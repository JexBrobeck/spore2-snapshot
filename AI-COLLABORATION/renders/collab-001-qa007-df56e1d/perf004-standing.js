// Same paused fixture and measurement procedure on each pinned checkout.
const fs = require('node:fs');
const path = require('node:path');

module.exports = async (page, log) => {
  await page.waitForFunction(() => window.Saves && Number.isFinite(window.__sys?.()?.frame));
  const fixture = fs.readFileSync(path.resolve('tests/fixtures/settled.s2w.txt'), 'utf8');
  const tile = await page.evaluate(async text => {
    const welcome = document.getElementById('welcomeok');
    if (welcome && !document.getElementById('welcome').hidden) welcome.click();
    if (document.getElementById('play').getAttribute('aria-pressed') === 'true') document.getElementById('play').click();
    Saves.apply(await Saves.open(text), 'PERF-004 fixture');
    const world = window.__planet;
    let best = -1, count = -1;
    for (let k = 0; k < world.N; k++) {
      if (!(world.elev[k] > 0)) continue;
      const local = world.animals.filter(a => a.land && a.cover[k] > 0.01).length;
      if (local > count) { best = k; count = local; }
    }
    setView('globe');
    return { k: best, count };
  }, fixture);
  if (tile.count < 2) throw Error('Missing living surface fixture');

  const measure = async name => {
    await page.waitForTimeout(2500);
    for (let trial = 1; trial <= 3; trial++) {
      const data = await page.evaluate(() => new Promise(resolve => {
        const intervals = [];
        let start, previous;
        const frame = now => {
          if (start === undefined) start = now;
          if (previous !== undefined) intervals.push(now - previous);
          previous = now;
          if (now - start < 5000) return requestAnimationFrame(frame);
          const sorted = [...intervals].sort((a, b) => a - b);
          const pct = p => sorted[Math.ceil(sorted.length * p) - 1];
          const canvas = document.querySelector('canvas#cv3d') || [...document.querySelectorAll('canvas')].find(c => c.id.includes('3d'));
          resolve({
            intervals, median: pct(0.5), p95: pct(0.95), p99: pct(0.99), max: sorted.at(-1),
            view: __sys().view, playing: document.getElementById('play').getAttribute('aria-pressed'),
            active: window.__vis3d?.active(), render: window.__vis3d?.info(),
            surface: window.__vis3d?.surfaceInfo(), buffer: canvas && [canvas.width, canvas.height],
            viewport: [innerWidth, innerHeight], dpr: devicePixelRatio, userAgent: navigator.userAgent
          });
        };
        requestAnimationFrame(frame);
      }));
      if (data.playing !== 'false' || (name !== 'idle' && !data.active)) throw Error('Unexpected playback or render state in ' + name);
      console.log('PERF004', JSON.stringify({ name, trial, tile, ...data }));
    }
  };

  await measure('idle');
  await page.click('#btn3d');
  await measure('globe');
  await page.evaluate(() => setView('system'));
  await measure('system');
  await page.evaluate(k => {
    probeAt = { i: k % planet.W, j: Math.floor(k / planet.W) };
    diveExact = true;
    setView('close');
  }, tile.k);
  await measure('surface');
  log('1 passed, 0 failed');
};
