const fs = require('node:fs');
const path = require('node:path');

module.exports = async (page, log) => {
  await page.waitForFunction(() => window.Saves && Number.isFinite(window.__sys?.()?.frame));
  const fixture = fs.readFileSync(path.resolve('tests/fixtures/settled.s2w.txt'), 'utf8');
  await page.evaluate(async text => {
    const welcome = document.getElementById('welcomeok');
    if (welcome && !document.getElementById('welcome').hidden) welcome.click();
    if (playing) document.getElementById('play').click();
    Saves.apply(await Saves.open(text), 'PERF-004 dynamic fixture');
    setView('globe');
  }, fixture);
  await page.click('#btn3d');
  await page.waitForFunction(() => window.__vis3d?.active() && window.__vis3d.info()?.triangles > 0);
  const cdp = await page.context().browser().newBrowserCDPSession();
  const { gpu } = await cdp.send('SystemInfo.getInfo');
  console.log('GPU', JSON.stringify({ devices: gpu.devices, status: gpu.featureStatus }));
  await cdp.detach();
  const results = await page.evaluate(async () => {
    const canvas = document.getElementById('map3d');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    const ext = gl?.getExtension('WEBGL_debug_renderer_info');
    const renderer = ext && gl.getParameter(ext.UNMASKED_RENDERER_WEBGL);
    const state = () => ({
      view: __sys().view, cur: __sys().cur, playing, active: __vis3d.active(),
      buffer: [canvas.width, canvas.height], info: __vis3d.info(), surface: __vis3d.surfaceInfo(),
      transition: __vis3d.transition?.() ?? null
    });
    const samples = [];
    const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
    const sample = (name, action) => new Promise(resolve => {
      requestAnimationFrame(start => {
        const before = state(), intervals = [];
        let last = start;
        action();
        const frame = now => {
          intervals.push(now - last);
          last = now;
          if (now - start < 2500) return requestAnimationFrame(frame);
          samples.push({ name, before, after: state(), intervals });
          resolve();
        };
        requestAnimationFrame(frame);
      });
    });
    const home = __sys().cur;
    const alternate = __sys().system.bodies.findIndex((body, index) => index !== home && body.planet);
    for (let cycle = 0; cycle < 3; cycle++) {
      await wait(1500);
      await sample('enter-system', () => setView('system'));
      if (alternate >= 0) await sample('focus-alternate', () => __vis3d.focus(alternate));
      if (alternate >= 0) await sample('switch-world', () => { switchTo(alternate); setView('globe'); });
      await sample('return-home', () => { if (__sys().cur !== home) switchTo(home); setView('globe'); });
      await sample('descent', () => {
        const tile = 4615;
        if (!(planet.elev[tile] > 0)) throw Error('Expected fixture land tile');
        probeAt = { i: tile % planet.W, j: Math.floor(tile / planet.W) };
        diveExact = true;
        try { setView('close'); } finally { diveExact = false; }
      });
      await sample('playing-surface', () => document.getElementById('play').click());
      if (playing) document.getElementById('play').click();
      await sample('return-globe', () => setView('globe'));
    }
    return { renderer, alternate, viewport: [innerWidth, innerHeight], dpr: devicePixelRatio, samples };
  });
  console.log('PERF004_DYNAMIC', JSON.stringify(results));
  if (results.samples.some(sample => !sample.after.active)) throw Error('3D fallback during dynamic sample');
  log('1 passed, 0 failed');
};
