module.exports = async (page, log) => {
  await page.waitForFunction(() => Number.isFinite(window.__sys?.()?.frame));
  const welcome = page.locator('#welcomeok');
  if (await welcome.isVisible()) await welcome.click();
  const play = page.locator('#play');
  if (await play.getAttribute('aria-pressed') === 'true') await play.click();
  const state = () => page.evaluate(() => ({
    index: __sys().cur, selected: __sys().sel, seed: __planet.p.seed, step: __planet.step_, view: __sys().view,
    active: __vis3d.active(), info: __vis3d.info(), geo: __vis3d.geo?.()
  }));
  const system = () => page.locator('#crumbs [data-cr="system"]').click();
  const start = await state(), target = (start.index + 1) % await page.evaluate(() => __sys().system.bodies.length);
  await system();
  await page.locator('#btn3d').click();
  await page.waitForFunction(() => __vis3d.active() && __vis3d.info()?.triangles > 0);
  if (process.env.QA_WARM_TARGET === '1') {
    await page.locator('[data-sys="next"]').filter({ visible: true }).click();
    await page.locator('[data-sys="prev"]').filter({ visible: true }).click();
    await page.waitForFunction(index => !!__sys().system.bodies[index].planet, target);
  }
  page.on('console', message => { if (message.text().startsWith('QA_POINTER ')) console.log(message.text()); });
  await page.evaluate(() => {
    for (const name of ['pointerdown', 'pointerup']) document.addEventListener(name, event => {
      console.info('QA_POINTER ' + JSON.stringify({
        name, element: event.target.id, pick: __vis3d.pick(event.clientX, event.clientY),
        x: event.clientX, y: event.clientY, time: performance.now()
      }));
    }, true);
    if (typeof ensurePlanet === 'function') {
      const original = ensurePlanet;
      ensurePlanet = function (body) {
        const cold = !body.planet, start = performance.now();
        try { return original(body); }
        finally {
          if (cold) console.info('QA_POINTER ' + JSON.stringify({
            name: 'world-initialization', body: body.name, time: start, ms: performance.now() - start
          }));
        }
      };
    }
  });
  let pass = 0, fail = 0;
  const check = (name, ok) => { if (ok) pass++; else fail++; log((ok ? 'PASS ' : 'FAIL ') + name); };
  const records = [];
  for (let i = 0; i < 6; i++) {
    const index = i % 2 ? start.index : target;
    const point = await page.waitForFunction(index => {
      const c = document.getElementById('map3d'), r = c.getBoundingClientRect();
      for (let y = Math.max(0, r.top); y < Math.min(innerHeight, r.bottom); y += 4) {
        for (let x = Math.max(0, r.left); x < Math.min(innerWidth, r.right); x += 4) {
          if (__vis3d.pick(x, y)?.body === index && document.elementFromPoint(x, y) === c &&
              [[-3, 0], [3, 0], [0, -3], [0, 3]].every(([dx, dy]) => __vis3d.pick(x + dx, y + dy)?.body === index)) return { x, y };
        }
      }
      return false;
    }, index, { timeout: 6000 }).catch(() => null);
    if (!point) { check('Visible interior pick target for switch ' + i, false); break; }
    const { x, y } = await point.jsonValue();
    await point.dispose();
    await page.mouse.dblclick(x, y);
    const reached = await page.waitForFunction(index => __sys().cur === index && __sys().view === 'globe', index, { timeout: 6000 }).then(() => true, () => false);
    if (reached) await page.waitForFunction(() => __vis3d.geo()?.texture?.startsWith(__planet.p.seed + ':'), null, { timeout: 6000 });
    const after = await state();
    records.push({ i, target: index, reached, x, y, after });
    check('3D globe and world identity for switch ' + i, reached && after.active &&
      (index === start.index ? after.seed === start.seed && after.step === start.step : after.seed !== start.seed));
    console.log('QA_SWITCH', JSON.stringify(records.at(-1)));
    if (!reached) break;
    if (i < 5) await system();
  }
  log(pass + ' passed, ' + fail + ' failed');
};
