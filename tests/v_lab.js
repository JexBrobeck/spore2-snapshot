const { artifactPath } = require('./browser-artifacts');
// Build 54: the in-game Lab — reachable from the Game panel and by ?lab, passes on this device in under a minute, and changes nothing.
const FP = require('./fp.js');
module.exports = async (page, log) => {
  const s = ms => new Promise(r => setTimeout(r, ms)); let pass = 0, fail = 0; const check = (n, ok, x) => { ok ? pass++ : fail++; log((ok ? 'PASS ' : 'FAIL ') + n + (x !== undefined ? ' — ' + x : '')); };
  await s(6000); await page.evaluate(() => { const w = document.getElementById('welcomeok'); if (w && !document.getElementById('welcome').hidden) w.click(); const pl = document.getElementById('play'); if (pl.getAttribute('aria-pressed') === 'true') pl.click(); });
  const straight = await page.evaluate(src => { __restart(Object.assign({}, PlanetSim.DEFAULTS, { seed: 4242 })); __runSteps(48 * 3 + 10); __runSteps(48 * 2); return eval(src).hash; }, FP);
  await page.evaluate(() => { __restart(Object.assign({}, PlanetSim.DEFAULTS, { seed: 4242 })); __runSteps(48 * 3 + 10); const t = document.querySelector('#tabs [data-tab="game"]'); if (t.getAttribute('aria-selected') !== 'true') t.click(); document.getElementById('devsec').open = true; document.getElementById('openlab').click(); });
  await s(1500);
  check('Game › Developer › Open the Lab opens it', await page.evaluate(() => !!document.querySelector('.lab') && !document.querySelector('.lab').hidden));
  const t0 = Date.now(); await page.evaluate(() => document.getElementById('labrun').click());
  for (let i = 0; i < 120 && !(await page.evaluate(() => window.__labResults)); i++) await s(500);
  const r = await page.evaluate(() => window.__labResults), secs = (Date.now() - t0) / 1000;
  check('Every Lab check passes', r && r.failed === 0, r ? r.results.map(x => (x.ok ? '' : 'FAIL ') + x.name + ': ' + x.measured).join(' | ') : 'no result');
  check('The Lab finishes in under a minute', secs < 60, secs.toFixed(1) + ' s');
  await page.screenshot({ path: artifactPath('b54_lab' + (process.env.W ? '_desk' : '') + '.png') });
  await page.evaluate(() => document.getElementById('labrep').click()); await s(400);
  const rep = await page.evaluate(() => ({ r: window.__labReport, cv: document.querySelectorAll('#labclimate canvas').length, txt: document.getElementById('labclimate').textContent }));
  check('Climate report: temperature and rain by latitude for 9 bands, with the ice line and sea level', rep.r && rep.r.T.length === 9 && rep.r.T.every(Number.isFinite) && rep.r.rain.every(Number.isFinite) && rep.cv === 2 && /Ice line/.test(rep.txt) && /Sea level/.test(rep.txt), rep.r ? 'T ' + rep.r.T.map(Math.round).join(',') + ' · ice ' + rep.r.iceN + '/' + rep.r.iceS : 'none');
  await page.evaluate(() => document.getElementById('labclimate').scrollIntoView({ block: 'start' })); await s(200);
  await page.screenshot({ path: artifactPath('b55_report' + (process.env.W ? '_desk' : '') + '.png') });
  const after = await page.evaluate(src => { document.getElementById('labclose').click(); __runSteps(48 * 2); return eval(src).hash; }, FP);
  check('Running the Lab does not change the future', after === straight, after + ' vs ' + straight);
  check('The Lab results table has a row per check', await page.evaluate(() => document.querySelectorAll('#labrows tr').length === Lab.CHECKS.length));
  log(pass + ' passed, ' + fail + ' failed');
};
