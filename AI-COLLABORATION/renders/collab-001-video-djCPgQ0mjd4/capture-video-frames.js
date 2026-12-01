'use strict';

const path = require('path');
const { chromium } = require('playwright');

const videoId = 'djCPgQ0mjd4';
const frames = [
  [84, '01-first-cell-globe.jpg'],
  [100, '02-hydrothermal-vents.jpg'],
  [382, '03-microscopic-bodies.jpg'],
  [750, '04-terrestrial-organisms.jpg'],
  [855, '05-freeze-globe.jpg'],
  [1005, '06-after-the-ice.jpg'],
  [1202, '07-asteroid.jpg'],
  [1323, '08-year-four-billion.jpg'],
];

(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH,
    headless: true,
    args: ['--disable-gpu'],
  });
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1 });
  await page.goto(`https://www.youtube.com/watch?v=${videoId}`, { waitUntil: 'domcontentloaded' });
  const video = page.locator('video').first();
  await video.waitFor({ state: 'attached', timeout: 30000 });

  const deadline = Date.now() + 90000;
  while (Date.now() < deadline) {
    const duration = await video.evaluate(v => Number.isFinite(v.duration) ? v.duration : 0);
    if (duration > 1200) break;
    const skip = page.getByRole('button', { name: /skip/i }).first();
    if (await skip.isVisible().catch(() => false)) await skip.click().catch(() => {});
    await page.waitForTimeout(1000);
  }

  const duration = await video.evaluate(v => v.duration);
  if (!(duration > 1200)) throw new Error(`main video unavailable; observed duration ${duration}`);

  const player = page.locator('#movie_player');
  for (const [seconds, filename] of frames) {
    await video.evaluate(async (v, t) => { v.currentTime = t; await v.play(); }, seconds);
    await page.waitForTimeout(900);
    await video.evaluate(v => v.pause());
    await player.screenshot({ path: path.join(__dirname, filename), type: 'jpeg', quality: 92 });
    console.log(`CAPTURED ${seconds}s ${filename}`);
  }
  console.log(`VIDEO_DURATION=${duration}`);
  await browser.close();
})().catch(error => {
  console.error(error && error.stack || error);
  process.exit(1);
});

