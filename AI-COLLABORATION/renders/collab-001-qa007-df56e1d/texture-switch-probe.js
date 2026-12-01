// Isolated diagnostic. Programmatic transitions permit a cache check even
// when a separate player-input gate cannot complete the same route.
module.exports = async (page, log) => {
  await page.waitForFunction(() => Number.isFinite(window.__sys?.()?.frame));
  const home = await page.evaluate(() => {
    if (playing) document.getElementById('play').click();
    setView('globe');
    return __sys().cur;
  });
  await page.click('#btn3d');
  await page.waitForFunction(() => __vis3d.active() && __vis3d.geo()?.texture);
  const report = await page.evaluate(async home => {
    const target = (home + 1) % __sys().system.bodies.length;
    const gl = document.getElementById('map3d').getContext('webgl2');
    if (!gl) throw Error('Expected the active WebGL2 context');
    const calls = [], reversals = [], periods = [];
    let phase = 'setup';
    for (const name of ['createTexture', 'deleteTexture', 'texImage2D', 'texSubImage2D',
      'texStorage2D', 'generateMipmap', 'compileShader', 'linkProgram']) {
      const fn = gl[name];
      const own = Object.hasOwn(gl, name);
      gl[name] = function (...args) {
        const start = performance.now();
        try { return fn.apply(this, args); }
        finally { calls.push({ phase, name, start, ms: performance.now() - start }); }
      };
      reversals.push(() => { if (own) gl[name] = fn; else delete gl[name]; });
    }
    const record = () => ({
      seed: __planet.p.seed, step: __planet.step_, index: __sys().cur, active: __vis3d.active(),
      view: __sys().view, key: __vis3d.geo()?.texture, info: __vis3d.info()
    });
    const initial = record();
    const action = (name, fn) => new Promise(resolve => {
      requestAnimationFrame(start => {
        phase = name;
        let last = start;
        const intervals = [];
        fn();
        const tick = now => {
          intervals.push(now - last);
          last = now;
          if (now - start < 1100) requestAnimationFrame(tick);
          else { periods.push({ name, start, intervals, state: record() }); resolve(); }
        };
        requestAnimationFrame(tick);
      });
    });
    try {
      for (let i = 0; i < 3; i++) {
        await action('system-' + i, () => setView('system'));
        await action('alternate-' + i, () => { switchTo(target); setView('globe'); });
        await action('return-' + i, () => { switchTo(home); setView('globe'); });
      }
    } finally { for (const reverse of reversals) reverse(); }
    return { initial, periods, calls };
  }, home);
  console.log('QA_TEXTURE', JSON.stringify(report));
  let pass = 0, fail = 0;
  for (const row of report.periods.filter(row => !row.name.startsWith('system'))) {
    const s = row.state, initial = report.initial;
    const sameHome = row.name.startsWith('return');
    const ok = s.active && s.view === 'globe' && s.key?.startsWith(s.seed + ':') &&
      (sameHome ? s.seed === initial.seed && s.step === initial.step && s.key === initial.key : s.seed !== initial.seed);
    if (ok) pass++; else fail++;
    log((ok ? 'PASS ' : 'FAIL ') + row.name + ' texture identity and world state');
  }
  log(pass + ' passed, ' + fail + ' failed');
};
