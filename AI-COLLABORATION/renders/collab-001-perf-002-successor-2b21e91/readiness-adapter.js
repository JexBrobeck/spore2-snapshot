'use strict';

const path = require('path');

module.exports = async function readinessAdapter(page, log) {
  const started = Date.now();
  await page.waitForFunction(() => {
    try {
      const sys = typeof window.__sys === 'function' ? window.__sys() : null;
      const splash = document.getElementById('splash');
      return !!(
        window.Saves && typeof window.Saves.esc === 'function' &&
        sys && Number.isFinite(sys.frame) &&
        window.__planet && window.__vis3d &&
        typeof setView === 'function' && typeof climbOut === 'function' &&
        (!splash || splash.hidden) &&
        window.__startScreen &&
        typeof window.__startScreen.open === 'function' &&
        typeof window.__startScreen.close === 'function'
      );
    } catch (_) {
      return false;
    }
  }, null, { timeout: 30000 });

  const elapsedMs = Date.now() - started;
  const state = await page.evaluate(() => {
    let sys = null;
    let sysError = null;
    try { sys = window.__sys(); } catch (error) { sysError = String(error); }
    const splash = document.getElementById('splash');
    return {
      savesEsc: !!(window.Saves && typeof window.Saves.esc === 'function'),
      sysFrame: sys && sys.frame,
      sysError,
      planet: !!window.__planet,
      vis3d: !!window.__vis3d,
      setView: typeof setView,
      climbOut: typeof climbOut,
      splashCleared: !splash || splash.hidden,
      startScreen: !!(window.__startScreen &&
        typeof window.__startScreen.open === 'function' &&
        typeof window.__startScreen.close === 'function'),
    };
  });
  log(`READINESS elapsedMs=${elapsedMs} state=${JSON.stringify(state)}`);

  const requested = process.env.AUDIT_MODULE;
  if (!requested) throw new Error('AUDIT_MODULE is required');
  const modulePath = path.resolve(requested);
  const auditTool = require(modulePath);
  if (typeof auditTool !== 'function') throw new Error(`audit module does not export a function: ${modulePath}`);
  return auditTool(page, log);
};

