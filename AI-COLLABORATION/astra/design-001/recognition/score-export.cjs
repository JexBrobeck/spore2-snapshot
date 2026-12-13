// Synthetic integration test. Never open a participant file.
const {chromium}=require('playwright');
const score=require('./score.cjs'), assert=require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try {
    const page=await browser.newPage();
    await page.goto(require('node:url').pathToFileURL(process.argv[2]).href);
    await page.waitForSelector('fieldset',{timeout:5000});
    const text=await page.evaluate(async()=>{
      for(let n=0;n<36;n++){
        for(const f of document.querySelectorAll('fieldset')) f.querySelector('input').click();
        document.querySelector('form').requestSubmit();
      }
      return (await fetch(document.querySelector('a').href)).text();
    });
    const r=score(text);
    assert.equal(r.pairs.length,18);
    for(const variant of ['baseline','candidate']){
      assert.equal(r.totals.movement[variant].correct,9);
      assert.equal(r.totals.feature[variant].wrong,9);
    }
    console.log('PASS synthetic browser export to scorer, 18 paired conditions, fixed first-option responses');
  } finally {await browser.close()}
})();
