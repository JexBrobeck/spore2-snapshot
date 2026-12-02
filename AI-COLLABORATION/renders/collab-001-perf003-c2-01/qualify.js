const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {createHash}=require('node:crypto');
const {applyCpuThrottle,cpuThrottleStatus}=require(path.join(process.env.ISOLATION_TOOLS,'lib/cpu-throttle'));
const settings={
  chrome:'158.0.8127.89',
  playwright:'1.65.1',
  viewport:[400,850],
  dpr:2,
  rate:4
};
async function verifyBrowser(page) {
  const browser=page.context().browser();
  assert.equal(browser.version(),settings.chrome);
  assert.equal(require('playwright/package.json').version,settings.playwright);
  const executable=fs.realpathSync(process.env.CHROME_PATH);
  const cdp=await browser.newBrowserCDPSession();
  const {gpu}=await cdp.send('SystemInfo.getInfo');
  const versionPage=await page.context().newPage();
  let argv;
  try {
    await versionPage.goto('chrome://version');
    argv=await versionPage.locator('#command_line').textContent({timeout:5000});
    assert.match(argv,/--headless/);
    assert.doesNotMatch(argv,/--disable-gpu(?:\s|$)|--use-angle=swiftshader/);
  } finally {await versionPage.close();}
  await page.bringToFront();
  await cdp.detach();
  assert.equal(gpu.featureStatus.gpu_compositing,'enabled');
  assert.equal(gpu.auxAttributes.displayType,'ANGLE_D3D11');
  const runtime=await page.evaluate(()=>{
    const g=document.createElement('canvas').getContext('webgl2');
    const ext=g?.getExtension('WEBGL_debug_renderer_info');
    return {viewport:[innerWidth,innerHeight],dpr:devicePixelRatio,
      renderer:ext&&g.getParameter(ext.UNMASKED_RENDERER_WEBGL),vendor:ext&&g.getParameter(ext.UNMASKED_VENDOR_WEBGL)};
  });
  assert.deepEqual(runtime.viewport,settings.viewport);
  assert.equal(runtime.dpr,settings.dpr);
  assert.match(runtime.renderer,/Intel\(R\) UHD Graphics 630.*Direct3D11/);
  return {settings,executable,sha256:createHash('sha256').update(fs.readFileSync(executable)).digest('hex'),
    node:process.version,argv,runtime,gpu};
}
async function qualify(page,log){
  const evidence=await verifyBrowser(page);
  const reset=await applyCpuThrottle(page,settings.rate);
  try {
    evidence.throttle=cpuThrottleStatus(page);
    assert.equal(evidence.throttle.applied,settings.rate);
    evidence.stamps=await page.evaluate(()=>new Promise(resolve=>{
      const stamps=[];
      function tick(ts){stamps.push(ts);if(stamps.length===55)resolve(stamps);else requestAnimationFrame(tick);}
      requestAnimationFrame(tick);
    }));
    assert.equal(new Set(evidence.stamps).size,55);
  } finally {await reset();}
  evidence.resetCommandCompleted=true;

  fs.writeFileSync(path.join(__dirname,'qualification.json'),JSON.stringify(evidence,null,2));
  log('PASS native executable, runtime, hardware WebGL, viewport, DPR, CDP apply and reset, distinct rAF timestamps');
  return {passed:1,failed:0};
}
module.exports=qualify;
module.exports.verifyBrowser=verifyBrowser;
