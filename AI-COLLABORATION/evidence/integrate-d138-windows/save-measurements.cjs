'use strict';

const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { chromium } = require('playwright');
const root = path.resolve(__dirname, '../../..');
const contentTypes = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css' };
const server = http.createServer((request, response) => {
  const url = new URL(request.url, 'http://127.0.0.1');
  const file = path.resolve(root, '.' + url.pathname);
  if (!file.startsWith(root + path.sep)) return response.writeHead(404).end();
  fs.readFile(file, (error, bytes) => {
    if (error) return response.writeHead(404).end();
    response.writeHead(200, {'Content-Type':contentTypes[path.extname(file)] || 'application/octet-stream'}).end(bytes);
  });
});
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
const fixture = name => fs.readFileSync(path.join(root,'tests','fixtures',name+'.s2w.txt'));
const sha = bytes => createHash('sha256').update(bytes).digest('hex');

async function boot(context, rate, errors) {
  const page = await context.newPage();
  page.on('pageerror', error => errors.push(error.message));
  if (rate) {
    const cdp = await context.newCDPSession(page);
    await cdp.send('Emulation.setCPUThrottlingRate',{rate});
  }
  await page.goto('http://127.0.0.1:'+server.address().port+'/index.html?nostart');
  await page.waitForFunction(() => window.Saves && document.getElementById('svimport'));
  await page.evaluate(() => {
    const welcome=document.getElementById('welcome');
    if (welcome && !welcome.hidden) document.getElementById('welcomeok')?.click();
    const play=document.getElementById('play');
    if (play?.getAttribute('aria-pressed')==='true') play.click();
  });
  return page;
}

function summarize(values) {
  const sorted = [...values].sort((a,b)=>a-b);
  if (!sorted.length) return {n:0,medianMs:null,maxMs:null};
  const at = (sorted.length-1)/2;
  return {n:sorted.length,medianMs:(sorted[Math.floor(at)]+sorted[Math.ceil(at)])/2,maxMs:sorted.at(-1)};
}

async function timing(browser, errors, onTrial) {
  const context=await browser.newContext({ viewport:{width:400,height:850},deviceScaleFactor:2,isMobile:true,hasTouch:true });
  await context.route(/fonts\.(googleapis|gstatic)/, route=>route.abort());
  try {
    const page=await boot(context,4,errors);
    const trials=[];
    for (let trial=1; trial<=10; trial++) {
      const row=await page.evaluate(async trial=>{
        const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
        const id=name=>document.getElementById(name);
        const text=await (await fetch('tests/fixtures/realms.s2w.txt')).text();
        const incoming=await Saves.open(text), source=await Saves.open(text);
        const marker='Recovery sample '+trial;
        source.g.system.bodies[source.g.cur].name=marker;
        Saves.apply(source,'timing setup');
        id('svimport').click();
        const previewStarted=performance.now();
        await Saves.check(text,'realms fixture');
        const previewMs=performance.now()-previewStarted;
        const before=Saves.hash(Saves.snapshot());
        const started=performance.now();
        id('svload').click();
        let confirmed=null;
        while (performance.now()-started<45000) {
          if (id('svimp').hidden) {confirmed=performance.now()-started;break;}
          if (id('svloadunbacked') || /world changed during the backup|Refused:/.test(id('svprev').textContent)) break;
          await delay(10);
        }
        const after=__sys().system.bodies[__sys().cur].name;
        const status=id('savemsg').textContent;
        if (confirmed===null) return {trial,previewMs,confirmMs:null,restoreMs:null,status,previewStatus:id('svprev').textContent};
        // Let the real 400 ms follow-up autosave finish taking its snapshot of the imported world.
        await delay(800);
        const startRestore=performance.now();
        const restored=await Saves.loadFrom('import-backup');
        const restoreMs=performance.now()-startRestore;
        return {trial,previewMs,confirmMs:confirmed,restoreMs,restored,restoreHashMatch:Saves.hash(Saves.snapshot())===before,
          restoreMarkerMatch:__sys().system.bodies[__sys().cur].name===marker,
          importMarkerMatch:after===incoming.preview.planet,status};
      },trial);
      trials.push(row);
      onTrial(row);
    }
    return {trials,preview:summarize(trials.map(row=>row.previewMs)),
      confirm:summarize(trials.filter(row=>row.importMarkerMatch).map(row=>row.confirmMs)),
      restore:summarize(trials.filter(row=>row.restored&&row.restoreMarkerMatch).map(row=>row.restoreMs))};
  } finally { await context.close(); }
}

async function twoTabs(browser, errors) {
  const context=await browser.newContext({ viewport:{width:400,height:850},deviceScaleFactor:2,isMobile:true,hasTouch:true });
  await context.route(/fonts\.(googleapis|gstatic)/, route=>route.abort());
  try {
    const a=await boot(context,0,errors), b=await boot(context,0,errors);
    async function openMarker(page, name, fixture) {
      return page.evaluate(async ([name,fixture])=>{
        const opened=await Saves.open(await (await fetch('tests/fixtures/'+fixture+'.s2w.txt')).text());
        opened.g.system.bodies[opened.g.cur].name=name;
        Saves.apply(opened,'tab test setup');
        return Saves.hash(Saves.snapshot());
      },[name,fixture]);
    }
    const expectedA=await openMarker(a,'Tab A before import','realms');
    const expectedB=await openMarker(b,'Tab B manual and auto','ancient');
    await a.evaluate(async ()=>{
      const id=name=>document.getElementById(name), idb=__save.idb;
      window.testStageRead=null;
      __save.idb=async (mode,operation)=>{
        if (mode==='readonly') {
          const key=operation({get:k=>k});
          if (typeof key==='string' && key.startsWith('import-backup-stage-') && !window.testStageRead) {
            const value=await idb(mode,operation);
            await new Promise(done=>{window.testStageRead={key,done};});
            return value;
          }
        }
        return idb(mode,operation);
      };
      id('svimport').click();
      await Saves.check(await (await fetch('tests/fixtures/realms.s2w.txt')).text(),'Tab A replacement');
      id('svload').click();
    });
    await a.waitForFunction(()=>window.testStageRead?.key, {timeout:45000});
    async function stored(page) {
      return page.evaluate(async ()=>{
        const result={};
        for(const key of ['slot1','auto','import-backup']){
          const row=await __save.idb('readonly',store=>store.get(key));
          result[key]=row?.bytes?{...row.meta,digest:Saves.hash(await Saves.decode(row.bytes))}:null;
        }
        return {stored:result,live:{name:__sys().system.bodies[__sys().cur].name,digest:Saves.hash(Saves.snapshot())}};
      });
    }
    const whileBlocked=await b.evaluate(async ()=>{
      const manual=await Saves.saveTo('slot1');
      const auto=await Saves.autosave('two-tab control',true);
      return {manual,auto};
    });
    const afterB=await stored(b);
    const aDuring=await a.evaluate(()=>({stage:window.testStageRead.key,hold:window.__saveHold,open:!document.getElementById('svimp').hidden}));
    await a.evaluate(()=>window.testStageRead.done());
    await a.waitForFunction(()=>document.getElementById('svimp').hidden || !!document.getElementById('svloadunbacked') ||
      /world changed during the backup/.test(document.getElementById('svprev').textContent), {timeout:45000});
    await pause(2000);
    const finalA=await stored(a),finalB=await stored(b);
    return {expectedA,expectedB,whileBlocked,aDuring,afterB,finalA,finalB,
      statusA:await a.evaluate(()=>document.getElementById('savemsg').textContent)};
  } finally { await context.close(); }
}

(async()=>{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const browser=await chromium.launch({ executablePath:process.env.CHROME_PATH });
  const errors=[];
  const output=process.argv[2];
  if(!output)throw Error('Provide an evidence JSON filename');
  try {
    const realms=fixture('realms'),ancient=fixture('ancient');
    const id={node:process.version,platform:process.platform,chrome:browser.version(),playwright:require('playwright/package.json').version,
      fixtures:{realms:{bytes:realms.length,sha256:sha(realms)},ancient:{bytes:ancient.length,sha256:sha(ancient)}}};
    const write=payload=>fs.writeFileSync(output,JSON.stringify({...id,...payload},null,2)+'\n');
    let timingResult;
    const partial=[];
    timingResult=await timing(browser, errors, row=>{
      partial.push(row);
      console.log(JSON.stringify(row));
      write({timingInProgress:partial,errors});
    });
    write({timing:timingResult,errors});
    const twoTabResult=await twoTabs(browser,errors);
    write({timing:timingResult,twoTabs:twoTabResult,errors});
    console.log(JSON.stringify({timing:timingResult,twoTabs:twoTabResult,errors}));
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;}).finally(()=>server.close());
