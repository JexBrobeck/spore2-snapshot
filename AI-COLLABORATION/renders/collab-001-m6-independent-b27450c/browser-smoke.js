const { chromium } = require('playwright');
const fs = require('node:fs');
const {createHash} = require('node:crypto');
const hash = data => createHash('sha256').update(data).digest('hex');
(async () => {
 const result = {target:'b27450c9613821fc864092cb756d354a7c83bf27', headed:false,
  viewport:[1400,850],dpr:2,cpuThrottle:1,errors:[],scripts:[]};
 const pending = [];
 const browser = await chromium.launch({executablePath:process.env.CHROME_PATH});
 try {
  result.chrome=browser.version();
  result.playwright=require('playwright/package.json').version;
  const cdp=await browser.newBrowserCDPSession();
  result.gpu=(await cdp.send('SystemInfo.getInfo')).gpu;
  const context=await browser.newContext({viewport:{width:1400,height:850},deviceScaleFactor:2});
  await context.route('**/*',route=>route.continue());
  const page=await context.newPage();
  page.on('pageerror',e=>result.errors.push(String(e)));
  page.on('console',m=>{if(m.type()==='error')result.errors.push(m.text());});
  page.on('response',response=>{
   const url=new URL(response.url());
   if(url.origin!=='http://127.0.0.1:8000'||!url.pathname.endsWith('.js'))return;
   pending.push(response.body().then(body=>{const disk=fs.readFileSync('.'+url.pathname);result.scripts.push({path:url.pathname,sha256:hash(body),matchesCheckout:body.equals(disk)});}));
  });
  await page.goto('http://127.0.0.1:8000/spike2/live/index.html?site=forest&codex=b27450c');
  await page.waitForFunction(()=>window.__live?.listTileKeys({limit:1})?.keys?.length>0,null,{timeout:60000});
  result.api=await page.evaluate(()=>({fixtures:__live.fixtures(),keyPage:__live.listTileKeys({limit:3}),dpr:devicePixelRatio}));
  await page.screenshot({path:process.env.M6_EVIDENCE+'/forest-smoke.png'});
  await Promise.all(pending);
  if(!result.scripts.some(x=>x.path==='/spike2/live/main.js')||result.scripts.some(x=>!x.matchesCheckout)||result.errors.length)process.exitCode=1;
 } catch(error){result.failure=String(error);process.exitCode=1;}
 finally {await Promise.allSettled(pending);fs.writeFileSync(process.env.M6_EVIDENCE+'/browser-smoke.json',JSON.stringify(result,null,2)); await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
