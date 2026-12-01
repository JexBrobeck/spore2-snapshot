const fs = require('node:fs');
const path = require('node:path');

module.exports = async (page, log) => {
  await page.waitForFunction(() => Number.isFinite(window.__sys?.()?.frame));
  const source = fs.readFileSync(path.resolve('vis3d.js'), 'utf8');
  const marker = 'renderer.render(globeScene, globeCam);';
  if (source.split(marker).length !== 2) throw Error('Expected exactly one globe render site');
  const diagnostic = source.replace(marker, `
    const qaLayers = window.__qaLayers || {};
    for (const cloud of cloudMeshes) cloud.visible = !qaLayers.noClouds;
    globeScene.traverse(node => { if (node.material === atmoMat) node.visible = !qaLayers.noAtmosphere; });
    ${marker}
  `);
  await page.route('**/vis3d.js', route => route.fulfill({ contentType: 'text/javascript', body: diagnostic }));
  await page.evaluate(() => {
    if (playing) document.getElementById('play').click();
    setView('globe');
  });
  await page.click('#btn3d');
  await page.waitForFunction(() => __vis3d.active() && __vis3d.geo()?.build.mode === 'worker');
  const rows = [];
  for (const round of [
    ['full', 'clouds-off', 'atmosphere-off', 'both-off'],
    ['both-off', 'atmosphere-off', 'clouds-off', 'full'],
    ['clouds-off', 'full', 'both-off', 'atmosphere-off']
  ]) {
    for (const mode of round) {
      await page.evaluate(mode => {
        window.__qaLayers = { noClouds: mode === 'clouds-off' || mode === 'both-off',
          noAtmosphere: mode === 'atmosphere-off' || mode === 'both-off' };
      }, mode);
      await page.waitForTimeout(1000);
      const row = await page.evaluate(() => new Promise(resolve => {
        const times = [];
        let start, last;
        const tick = t => {
          if (start === undefined) start = t;
          if (last !== undefined) times.push(t - last);
          last = t;
          if (t - start < 3000) requestAnimationFrame(tick);
          else resolve({ times, info: __vis3d.info(), playing, view: __sys().view });
        };
        requestAnimationFrame(tick);
      }));
      rows.push({ mode, ...row });
      console.log('QA_LAYERS', JSON.stringify(rows.at(-1)));
    }
  }
  await page.evaluate(() => { delete window.__qaLayers; });
  const full = rows.find(row => row.mode === 'full');
  const off = rows.find(row => row.mode === 'both-off');
  if (!rows.every(row => row.view === 'globe' && !row.playing) || !(off.info.calls < full.info.calls)) throw Error('Invalid comparison state');
  log('1 passed, 0 failed');
};
