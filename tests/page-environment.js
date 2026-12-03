'use strict';

const hardwareArgs=['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist','--disable-gpu-driver-bug-workarounds'];
const softwareArgs=['--use-angle=swiftshader','--enable-unsafe-swiftshader'];
const isSoftware=text=>/swiftshader|llvmpipe|software|microsoft basic render/i.test(text);

function config(env) {
  const profile=env.PAGE_PROFILE || 'legacy';
  if (!['legacy','native','formal','software'].includes(profile)) throw Error('Invalid PAGE_PROFILE');
  const width=Number(env.W || 400), height=Number(env.H || 850), dpr=Number(env.DPR || 2);
  if (![width,height].every(v=>Number.isInteger(v)&&v>0) || !Number.isFinite(dpr) || dpr<=0) throw Error('Invalid viewport or DPR');
  const rate=Number(env.CPU || (profile==='formal'?4:1));
  if (!Number.isInteger(rate)||rate<1||rate>20) throw Error('Invalid CPU rate');
  if (profile==='formal'&&(rate!==4||env.RAF)) throw Error('Formal profile requires CPU ×4 and native animation frames');
  if (profile==='native'&&(rate!==1||env.RAF)) throw Error('Native diagnostics require CPU ×1 and native animation frames');
  if (profile!=='legacy'&&env.CHROME_ARGS) throw Error('Explicit profiles own their launch arguments');
  const args=profile==='software'?softwareArgs:profile==='legacy'?(env.CHROME_ARGS||'').split(/\s+/).filter(Boolean):hardwareArgs;
  const launch={args,...(env.CHROME_PATH?{executablePath:env.CHROME_PATH}:profile!=='legacy'?{channel:'chrome'}:{})};
  return {profile,width,height,dpr,rate,raf:env.RAF||null,launch};
}

async function prepare(browser,page,cfg) {
  const cdp=await page.context().newCDPSession(page);
  try {
    await cdp.send('Emulation.setCPUThrottlingRate',{rate:cfg.rate});
  } catch(error) {
    await cdp.detach().catch(()=>{});
    throw error;
  }
  return {
    applied:cfg.rate,
    reset:async()=>{
      try { await cdp.send('Emulation.setCPUThrottlingRate',{rate:1}); }
      finally { await cdp.detach(); }
    }
  };
}

async function identify(browser,page,cfg) {
  const {renderer,viewport,screenViewport,dpr}=await page.evaluate(()=>{
    const gl=document.createElement('canvas').getContext('webgl2');
    const ext=gl?.getExtension('WEBGL_debug_renderer_info');
    return {renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):null,viewport:[innerWidth,innerHeight],screenViewport:[screen.width,screen.height],dpr:devicePixelRatio};
  });
  const cdp=await browser.newBrowserCDPSession();
  try {
    const {gpu}=await cdp.send('SystemInfo.getInfo');
    let commandLine=null;
    try { commandLine=(await cdp.send('Browser.getBrowserCommandLine')).arguments; }
    catch {
      if(cfg.profile!=='legacy'){
        const version=await page.context().newPage();
        try {
          await version.goto('chrome://version');
          commandLine=await version.locator('#command_line').textContent({timeout:5000});
        } finally { await version.close(); await page.bringToFront(); }
      }
    }
    return {commandLine,renderer,viewport,screenViewport,configuredViewport:page.viewportSize(),dpr,backend:gpu.auxAttributes.displayType,compositing:gpu.featureStatus.gpu_compositing};
  } finally { await cdp.detach(); }
}

function verify(identity,cfg) {
  if (cfg.profile==='legacy') return;
  const configured=identity.configuredViewport;
  if (configured?.width!==cfg.width || configured?.height!==cfg.height ||
      identity.screenViewport?.[0]!==cfg.width || identity.screenViewport?.[1]!==cfg.height ||
      identity.dpr!==cfg.dpr) throw Error('Actual viewport or DPR differs from requested profile');
  if (!identity.renderer) throw Error('Unidentified WebGL renderer');
  if (cfg.profile==='software') {
    if (!isSoftware(identity.renderer)) throw Error('Expected deliberate software renderer');
  } else if (isSoftware(identity.renderer)||identity.backend!=='ANGLE_D3D11'||identity.compositing!=='enabled') {
    throw Error('Unexpected software renderer or non-D3D11 backend');
  }
}

module.exports={config,prepare,identify,verify};
