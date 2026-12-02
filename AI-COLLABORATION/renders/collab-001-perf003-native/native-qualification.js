const fs = require('node:fs');
const path = require('node:path');
const { setTimeout: wait } = require('node:timers/promises');
const lib = path.resolve('AI-COLLABORATION/reference/audit-tools/lib');
const P = require(path.join(lib, 'page'));
const { applyCpuThrottle, cpuThrottleStatus } = require(path.join(lib, 'cpu-throttle'));

function webgl(game) {
  const canvas = game ? document.querySelector('#map3d') : document.createElement('canvas');
  const gl = canvas.getContext('webgl2', { powerPreference: 'high-performance' });
  const ext = gl?.getExtension('WEBGL_debug_renderer_info');
  return ext ? {
    vendor: gl.getParameter(ext.UNMASKED_VENDOR_WEBGL),
    renderer: gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)
  } : null;
}

function sample(ms) {
  return new Promise(resolve => {
    const start = performance.now();
    const callbacks = [];
    function frame(stamp) {
      const observed = performance.now();
      callbacks.push({ stamp, observed });
      if (observed - start < ms) requestAnimationFrame(frame);
      else resolve({ requestedMs: ms, elapsedMs: observed - start, callbacks });
    }
    requestAnimationFrame(frame);
  });
}

module.exports = async function qualify(page) {
  const context = page.context();
  const browser = context.browser();
  const cdp = await browser.newBrowserCDPSession();
  const result = { browser: browser.version(), headed: false, system: await cdp.send('SystemInfo.getInfo'), samples: [] };
  await cdp.detach();
  function save() { fs.writeFileSync(process.env.NATIVE_QUALIFICATION_RESULT, JSON.stringify(result, null, 2)); }
  async function measure(name, target) {
    await target.bringToFront();
    for (const rate of [1, 4]) {
      const reset = await applyCpuThrottle(target, rate);
      try {
        await wait(850);
        const viewport = await target.evaluate(() => ({
          width: innerWidth, height: innerHeight, dpr: devicePixelRatio, visibility: document.visibilityState
        }));
        const observation = await target.evaluate(sample, 2600);
        const stamps = [...new Set(observation.callbacks.map(row => row.stamp))];
        result.samples.push({ name, viewport, throttle: cpuThrottleStatus(target), ...observation,
          callbackCount: observation.callbacks.length, distinctTimestamps: stamps.length,
          intervals: stamps.slice(1).map((stamp, i) => stamp - stamps[i]) });
        save();
      } finally { await reset(); }
    }
  }
  try {
    if (process.env.NATIVE_IDLE_ONLY === '1') {
      await page.goto('about:blank');
      await page.setContent('<meta name="viewport" content="width=device-width,initial-scale=1">');
      await measure('idle-matched', page);
      result.idleRenderer = await page.evaluate(webgl, false);
      return { passed: result.samples.length, failed: 0 };
    }
    const idle = await context.newPage();
    await measure('idle', idle);
    result.idleRenderer = await idle.evaluate(webgl, false);
    await idle.close();
    await page.bringToFront();
    await page.waitForFunction(() => window.__sys && window.__planet && window.__vis3d);
    result.initial = await page.evaluate(P.probeState);
    await measure('initial', page);
    const text = fs.readFileSync('tests/fixtures/settled.s2w.txt', 'utf8');
    const loaded = await page.evaluate(P.loadFixture, { text, label: 'Native qualification' });
    if (!loaded.ok) throw Error(JSON.stringify(loaded));
    result.tile = await page.evaluate(P.findTile);
    if (!result.tile.ok) throw Error(JSON.stringify(result.tile));
    await page.evaluate(P.pause);
    const globe = await page.evaluate(P.goView, { view: 'globe' });
    const on = await page.evaluate(P.set3d, { on: true });
    if (!globe.ok || !on.active) throw Error(JSON.stringify({ globe, on }));
    await wait(1725);
    result.globe = await page.evaluate(P.globeNow);
    if (!(result.globe.triangles > 0)) throw Error('Globe drew no geometry');
    result.gameRenderer = await page.evaluate(webgl, true);
    await measure('globe-paused', page);
    const { i, j } = result.tile;
    const close = await page.evaluate(P.enterClose, { i, j });
    if (!close.ok) throw Error(JSON.stringify(close));
    await wait(1725);
    result.close = await page.evaluate(P.surfaceNow);
    if (!(result.close.triangles > 0)) throw Error('CloseUp drew no geometry');
    await measure('close-paused', page);
    result.playing = await page.evaluate(P.startPlaying);
    if (!result.playing.ok) throw Error(JSON.stringify(result.playing));
    await measure('close-playing', page);
    return { passed: result.samples.length, failed: 0 };
  } finally { save(); }
};
