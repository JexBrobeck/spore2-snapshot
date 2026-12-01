module.exports = async (page, log) => {
  await page.waitForFunction(() => window.Saves && Number.isFinite(window.__sys?.()?.frame));
  const dismiss = page.locator('#welcomeok');
  if (await dismiss.isVisible()) await dismiss.click();
  const play = page.locator('#play');
  if (await play.getAttribute('aria-pressed') === 'true') await play.click();
  const read = () => page.evaluate(() => {
    const s = __sys(), body = s.system.bodies[s.cur];
    return { cur: s.cur, sel: s.sel, view: s.view, name: body.name, seed: __planet.p.seed,
      year: __planet.year, step: __planet.step_, resources: window.__vis3d?.info() };
  });
  const systemView = () => page.locator('#crumbs [data-cr="system"]').click();
  const home = await read();
  const records = [{ action: 'home', ...home }];
  let pass = 0, fail = 0;
  const check = (label, ok) => { if (ok) pass++; else fail++; log((ok ? 'PASS ' : 'FAIL ') + label); };
  for (let cycle = 1; cycle <= 3; cycle++) {
    await systemView();
    const next = page.locator('[data-sys="next"]').filter({ visible: true });
    await next.click();
    const selection = await read();
    await page.locator('[data-sys="go"]').filter({ visible: true }).click();
    const other = await read();
    check('Alternate world opened for cycle ' + cycle,
      selection.sel !== home.cur && other.cur === selection.sel && other.seed !== home.seed);
    records.push({ action: 'alternate', cycle, ...other });
    await systemView();
    await page.locator('[data-sys="prev"]').filter({ visible: true }).click();
    await page.locator('[data-sys="go"]').filter({ visible: true }).click();
    const back = await read();
    check('Home identity and clock retained for cycle ' + cycle,
      back.cur === home.cur && back.seed === home.seed && back.year === home.year && back.step === home.step);
    records.push({ action: 'return', cycle, ...back });
  }
  await page.locator('#crumbs [data-cr="planet"]').click();
  await page.locator('#btn3d').click();
  await page.waitForFunction(() => window.__vis3d.active() && window.__vis3d.info()?.triangles > 0);
  const globe = await read();
  check('Home globe renders in 3D after repeated switches', globe.cur === home.cur && globe.view === 'globe' && globe.resources.triangles > 0);
  records.push({ action: 'home-globe', ...globe });
  console.log('QA_WORLD_SWITCH', JSON.stringify(records));
  log(pass + ' passed, ' + fail + ' failed');
};
