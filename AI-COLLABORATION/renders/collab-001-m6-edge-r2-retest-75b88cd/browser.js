const { chromium } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');
const capture = require('./capture');
(async () => {
  const browser = await chromium.launch({executablePath: process.env.CHROME_PATH});
  const log = [];
  try {
    const cdp = await browser.newBrowserCDPSession();
    const {gpu} = await cdp.send('SystemInfo.getInfo');
    const config = { browser:browser.version(), playwright:require('playwright/package.json').version, renderer:gpu.auxAttributes.glRenderer,
      gpuStatus:gpu.featureStatus, viewport:[1400,850], dpr:2, headed:false, cpuThrottle:1 };
    fs.writeFileSync(path.join(__dirname,'environment.json'), JSON.stringify(config,null,2));
    for (const site of (process.env.M6_SITES || 'forest').split(',')) {
      const context = await browser.newContext({ viewport:{width:1400,height:850},deviceScaleFactor:2 });
      const errors = [];
      let row;
      try {
        await context.route('**/*', route => route.continue());
        const page = await context.newPage();
        page.on('pageerror', e => errors.push(String(e)));
        page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
        await page.goto('http://127.0.0.1:8000/spike2/live/index.html?site=' + site);
        await page.waitForFunction(() => window.__live?.listTileKeys({limit:1}).keys.length > 0,null,{timeout:60000});
        row = await page.evaluate(capture);
        await page.screenshot({path:path.join(__dirname,site + '.png')});
        row.shutdown = await page.evaluate(() => {
          const first = __live.disposeRenderer();
          return { first, second:__live.disposeRenderer(), after:__live.live(),
            disposal:__live.disposalEvents(), postAdvance:__live.advance(1) };
        });
        fs.writeFileSync(path.join(__dirname,site + '.json'),JSON.stringify(row));
        log.push({site, keys:row.keys.length, errors});
      } catch (error) {
        log.push({site,error:String(error.stack || error),errors});
        process.exitCode = 1;
      } finally { await context.close(); }
      fs.writeFileSync(path.join(__dirname,'capture-log.json'), JSON.stringify(log,null,2));
    }
  } finally {await browser.close();}
})().catch(error => {console.error(error);process.exitCode=1;});
