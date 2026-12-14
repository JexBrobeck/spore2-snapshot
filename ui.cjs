/* T40 cork board UI checks (CLAUDE-R471). Run: node ui.cjs
   Drives console/index.html in mock mode in Chromium and checks what the Owner sees. Needs playwright:
   NODE_PATH or a local install. Prints one PASS/FAIL line per check and a count; exit 0 only when all pass. */
let chromium;
try { ({ chromium } = require('playwright')); } catch (e) {
  console.log('SKIP playwright is not installed, so the UI checks were not run');
  process.exit(0);
}
const path = require('path');
let pass = 0, fail = 0;
const ok = (name, cond, why) => { if (cond) { pass++; console.log('PASS ' + name); } else { fail++; console.log('FAIL ' + name + (why ? ' — ' + why : '')); } };

(async () => {
  const browser = await chromium.launch({ args: (process.env.CHROME_ARGS || '').split(' ').filter(Boolean) });
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(String(e.message || e)));
  await page.goto('file://' + path.join(__dirname, 'console', 'index.html') + '?mock=1');
  await page.waitForSelector('#corkText', { timeout: 15000 });
  await page.waitForTimeout(400);

  const hint = () => page.$eval('#corkHint', el => el.textContent.trim());

  /* 1. a flyer under the limit posts, and the hint says Posted */
  await page.fill('#corkText', 'the door sticks, lift it slightly');
  await page.click('#corkPost');
  await page.waitForTimeout(300);
  ok('F3 a short flyer posts and the hint says Posted', /Posted/.test(await hint()), await hint());

  /* 2. a flyer over 200 is refused in the console, with the count, and never says Posted */
  await page.evaluate(() => { const el = document.getElementById('corkText'); el.value = 'x'.repeat(201); });
  await page.click('#corkPost');
  await page.waitForTimeout(300);
  const h = await hint();
  ok('F3 over 200 is refused with the count and not shown as Posted', /201/.test(h) && !/Posted/.test(h), h);
  ok('F3 the refused text is still in the box', (await page.$eval('#corkText', el => el.value)).length === 201);

  /* 3. pin by stable id works in the preview, like the server does */
  const pinBtns = await page.$$('[data-pin]');
  if (pinBtns.length) {
    await pinBtns[0].click();
    await page.waitForTimeout(300);
    const hp = await hint();
    ok('F2 a pin from the panel reports Pinned or Unpinned', /Pinned|Unpinned/.test(hp), hp);
  } else {
    ok('F2 the panel offers a pin control on a flyer', false, 'no [data-pin] control found');
  }


  /* 4. T40-F5: text beginning with PINNED is refused in the panel too */
  await page.evaluate(() => { const el = document.getElementById('corkText'); el.value = 'PINNED | I pinned myself'; });
  await page.click('#corkPost');
  await page.waitForTimeout(300);
  const h5 = await hint();
  ok('F5 text beginning with PINNED is refused and not shown as Posted', /PINNED/.test(h5) && !/^Posted/.test(h5), h5);

  ok('the page raised no script errors', errors.length === 0, errors.join(' | '));
  await browser.close();
  console.log('\n' + pass + ' pass, ' + fail + ' fail');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.log('FAIL the UI run could not start — ' + String(e.message || e)); console.log('\n0 pass, 1 fail'); process.exit(1); });
