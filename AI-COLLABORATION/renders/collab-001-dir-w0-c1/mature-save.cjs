'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {createHash}=require('node:crypto');

module.exports=async function qualify(page,log){
  const fixture=process.env.SAVE_FIXTURE;
  const raw=fs.readFileSync(fixture);
  const basename=fixture.split(/[\\/]/).at(-1);
  log('FIXTURE',basename,createHash('sha256').update(raw).digest('hex'));
  const awaitReady=()=>page.waitForFunction(()=>window.Saves&&window.__planet&&document.getElementById('splash')?.hidden,{}, {timeout:30000});
  const pause=()=>page.evaluate(()=>{
    if(document.getElementById('play').getAttribute('aria-pressed')==='true')document.getElementById('play').click();
  });
  const panel=()=>page.evaluate(()=>document.querySelector('#tabs [data-tab="game"]').click());
  const capture=()=>page.evaluate(()=>{
    const game=Saves.snapshot();
    const p=__planet.snapshot();
    const streams=Object.fromEntries(Object.entries(p).filter(([key])=>/^(rs|_rs|_ws)$|rng|rand/i.test(key)));
    return {world:Saves.hash(game),planet:Saves.hash({x:p}),rng:Saves.hash(streams),rngKeys:Object.keys(streams),
      year:p.year,step:p.step_,lineages:Object.fromEntries(['species','fungi','animals'].map(k=>[k,(p[k]||[]).map(v=>v.id)])),
      towns:(p.settlements||[]).map(x=>[x.id,x.sp,x.name,x.size])};
  });
  let passed=0,failed=0;
  const same=(label,actual,expected)=>{
    try {assert.deepEqual(actual,expected);passed++;log('PASS '+label);}
    catch {failed++;log('FAIL '+label+' '+JSON.stringify({actual,expected}));}
  };
  const choose=async(buffer,name)=>{
    await page.evaluate(()=>document.querySelector('#svimport').click());
    await page.locator('#svfile').setInputFiles({name,mimeType:'application/octet-stream',buffer});
    await page.waitForFunction(()=>document.querySelector('#svprev .sv-bad, #svload'));
    return page.locator('#svprev').innerText();
  };
  const apply=async()=>{
    await page.locator('#svload').click({force:true});
    await page.waitForFunction(()=>document.getElementById('svimp').hidden);
    await pause();
  };
  await awaitReady();
  await pause();
  await panel();
  const original=await capture();
  const refusal=await choose(raw,basename.replace(/\.txt$/,''));
  log('CHOOSE_TEXT',refusal);
  same('file route reproduces text fixture refusal',/Refused: this is not a Spore 2 world file/.test(refusal),true);
  same('file refusal preserves authoritative state',await capture(),original);
  await page.evaluate(text=>{
    document.getElementById('svpaste').value=text;
    document.getElementById('svcheck').click();
  },raw.toString('utf8'));
  await page.locator('#svload').waitFor({state:'attached',timeout:30000});
  log('PASTE_PREVIEW',await page.locator('#svprev').innerText());
  await apply();
  const imported=await capture();
  log('IMPORTED',JSON.stringify(imported));
  same('fixture restores living lineages',Object.values(imported.lineages).flat().length>0,true);
  same('saved RNG fields observed',imported.rngKeys.includes('rs'),true);
  if(basename!=='living.s2w.txt')same('fixture restores settlements',imported.towns.length>0,true);
  const saved=await page.evaluate(async()=>{
    const empty=!(await Saves.loadFrom('slot3'));
    return {empty,written:await Saves.saveTo('slot3'),roundTrip:window.__lastRoundTrip?.ok};
  });
  log('SAVE',JSON.stringify(saved));
  same('slot initially empty and stored bytes read back',saved,{empty:true,written:true,roundTrip:true});
  await page.evaluate(()=>__runSteps(2));
  const direct=await capture();
  await page.reload();
  await awaitReady();
  await pause();
  same('manual slot persists across page reload',await page.evaluate(()=>Saves.loadFrom('slot3')),true);
  await pause();
  same('slot preserves authoritative state, lineages, towns and RNG',await capture(),imported);
  await page.evaluate(()=>__runSteps(2));
  same('restored continuation matches direct steps',await capture(),direct);
  await panel();
  const download=page.waitForEvent('download');
  await page.evaluate(()=>document.querySelector('#svexport').click());
  const file=await download;
  const stream=await file.createReadStream();
  const chunks=[];
  for await(const chunk of stream)chunks.push(chunk);
  const bytes=Buffer.concat(chunks);
  log('EXPORT',file.suggestedFilename(),bytes.length,createHash('sha256').update(bytes).digest('hex'));
  same('browser download is gzip',bytes.subarray(0,2).toString('hex'),'1f8b');
  const exported=await capture();
  await page.reload();
  await awaitReady();
  await pause();
  await panel();
  const preview=await choose(bytes,file.suggestedFilename());
  log('CHOOSE_GZIP',preview);
  same('file route accepts downloaded gzip',!/Refused:/.test(preview),true);
  await apply();
  same('gzip import preserves authoritative state',await capture(),exported);
  const blank=new URL('/__codex007_disposable_delete',page.url()).href;
  await page.route(blank,r=>r.fulfill({contentType:'text/html',body:'<!doctype html><title>Disposable delete check</title>'}));
  await page.goto(blank);
  const deletion=await page.evaluate(()=>new Promise(resolve=>{
    const events=[];
    const request=indexedDB.deleteDatabase('spore2');
    const timer=setTimeout(()=>resolve({events,terminal:'timeout'}),8000);
    request.onsuccess=()=>{clearTimeout(timer);resolve({events,terminal:'success'});};
    request.onerror=()=>{clearTimeout(timer);resolve({events,terminal:'error',error:request.error?.name});};
    request.onblocked=()=>events.push('blocked');
  }));
  log('DELETE',JSON.stringify(deletion));
  same('IndexedDB deletion reports success',deletion.terminal,'success');
  if(deletion.terminal==='success'){
    await page.goto(new URL('/index.html?nostart',blank).href);
    await awaitReady();
    await pause();
    same('manual slot absent after database deletion and navigation',await page.evaluate(()=>Saves.loadFrom('slot3')),false);
  }
  return {passed,failed};
};
