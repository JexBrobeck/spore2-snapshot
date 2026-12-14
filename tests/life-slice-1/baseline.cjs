// Standalone baseline diagnostic. Run at the checkout root with git available.
'use strict';
const {chromium}=require('playwright');
const {execFileSync}=require('node:child_process');
const assert=require('node:assert/strict');
const start='d8cb02caff1150e03de35b54731f97945cc10f29';
const files=['tests/life-slice-1/study.html','tests/life-slice-1/fixture.mjs',
  'life/body.mjs','life-growth.js','vendor/three/three.module.min.js'];
const sources=new Map(files.map(name=>[name,execFileSync('git',['show',start+':'+name])]));
(async()=>{
  const {browserConfig,verifyGPU}=require('./browser.cjs');
  const {options,descriptor}=browserConfig();
  const browser=await chromium.launch(options);
  try {
    const page=await browser.newPage({viewport:{width:1400,height:850},deviceScaleFactor:1});
    const errors=[];
    page.on('pageerror',e=>errors.push(String(e)));
    await page.route('**/*',r=>{
      const url=new URL(r.request().url()),key=url.pathname.slice(1);
      return url.origin==='http://localhost'&&sources.has(key)?r.fulfill({body:sources.get(key),
        contentType:key.endsWith('.html')?'text/html':'text/javascript'}):r.abort();
    });
    const time=new Date().toISOString();
    await page.goto('http://localhost/'+files[0]+'?profile');
    const report=await page.evaluate(()=>window.profile(120,true));
    console.log(JSON.stringify({start,time,browser:browser.version(),...descriptor,report,errors},null,2));
    verifyGPU(report.gpu);
    assert.deepEqual(errors,[]);
    assert.equal(report.triangles,30684);
    assert.equal(report.maxCalls,42);
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
