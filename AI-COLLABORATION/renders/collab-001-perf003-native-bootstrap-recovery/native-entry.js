const path = require('node:path');
const root = path.resolve('AI-COLLABORATION/reference/audit-tools');
const attribution = require(path.join(root, 'descent-attribution'));
const run = require(path.join(root, 'cpu-throttle-run'));
const { cpuThrottleStatus } = require(path.join(root, 'lib/cpu-throttle'));

module.exports = async (page, log) => {
  await require('./bootstrap-readiness').waitForBootstrap(page);
  const context = page.context();
  const browser = context.browser();
  if (browser.version() !== '158.0.8127.38') throw Error('Unexpected Chrome version: ' + browser.version());
  const cdp = await browser.newBrowserCDPSession();
  const { gpu } = await cdp.send('SystemInfo.getInfo');
  await cdp.detach();
  if (!gpu.auxAttributes.glRenderer.includes('Intel(R) UHD Graphics 630') ||
      gpu.auxAttributes.displayType !== 'ANGLE_D3D11' || gpu.featureStatus.gpu_compositing !== 'enabled') {
    throw Error('GPU configuration mismatch: ' + JSON.stringify(gpu));
  }
  log('Verified browser GPU ' + JSON.stringify({
    browser: browser.version(), renderer: gpu.auxAttributes.glRenderer, features: gpu.featureStatus
  }));

  function verifyBeforeInstall(target, label) {
    const original = target.evaluate;
    target.evaluate = async function (fn, arg) {
      if (fn === attribution.probes.probeInstall && arg?.apply === true) {
        target.evaluate = original;
        const observed = await original.call(target, () => {
          const gl = document.querySelector('#map3d')?.getContext('webgl2');
          const ext = gl?.getExtension('WEBGL_debug_renderer_info');
          return { active: window.__vis3d?.active(), viewport: [innerWidth, innerHeight],
            dpr: devicePixelRatio, vendor: ext && gl.getParameter(ext.UNMASKED_VENDOR_WEBGL),
            renderer: ext && gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) };
        });
        const throttle = cpuThrottleStatus(target);
        log('Native target ' + label + ' ' + JSON.stringify({ observed, throttle }));
        if (!observed.active || observed.viewport.join('x') !== '400x850' || observed.dpr !== 2 ||
            !observed.renderer?.includes('Intel(R) UHD Graphics 630') ||
            !observed.renderer.includes('Direct3D11') || throttle.applied !== 4) {
          throw Error(label + ' renderer, viewport or throttle did not match authorization');
        }
      }
      return original.call(target, fn, arg);
    };
  }
  verifyBeforeInstall(page, 'session');
  const newPage = context.newPage;
  context.newPage = async function () {
    const fresh = await newPage.call(context);
    verifyBeforeInstall(fresh, 'fresh');
    return fresh;
  };
  try { return await run(page, log); }
  finally { context.newPage = newPage; }
};

