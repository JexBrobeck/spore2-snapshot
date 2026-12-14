'use strict';
// node tests/life-slice-1/atlas.cjs [offline-file.html] [--inline]
// A local HTTP fixture by default. The exported study must work from file:.
const {chromium}=require('playwright');
const {browserConfig,verifyGPU,offline,identity}=require('./browser.cjs');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {createHash}=require('node:crypto');
const path=require('node:path');
const base='tests/life-slice-1/';
const files=[base+'atlas.html','life-growth.js','vis3d-models.js','vendor/three/three.module.min.js',
  ...['atlas-stage','atlas-ui','atlas-builder','atlas-worker','atlas-bay','descent'].map(f=>base+f+'.mjs'),
  ...['programs','origins','body','shape','skin','coat','pack','shadow'].map(f=>'life/'+f+'.mjs')];
const file=process.argv.slice(2).find(x=>!x.startsWith('--'));
const inline=process.argv.includes('--inline');
const url=(file?pathToFileURL(path.resolve(file)).href:'http://localhost/'+files[0])+(inline?'?inline':'');
const hash=x=>createHash('sha256').update(x).digest('hex');
const snap=process.env.T36_CAPTURE;
const timings=[];
async function layout(p,w,h){
  await p.setViewportSize({width:w,height:h});
  await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  const out=await p.evaluate(()=>{
    const canvas=document.getElementById('view');
    const controls=Array.from(document.querySelectorAll('button,input,select'));
    return {pixels:canvas.width*canvas.height,overflow:document.documentElement.scrollWidth-innerWidth,
      clipped:controls.filter(b=>{
        const r=b.getBoundingClientRect();
        return r.width&&(r.left<-1||r.right>innerWidth+1);
      }).map(b=>b.id||b.textContent)};
  });
  assert(out.overflow<=1,'page overflow at '+w);
  assert.deepEqual(out.clipped,[],'clipped at '+w);
  assert(out.pixels>10000&&out.pixels<=(Math.min(w,h)<=540?360000:900000));
}
(async()=>{
 const {options,descriptor}=browserConfig();
 const browser=await chromium.launch(options);
 try{
   const p=await browser.newPage({viewport:{width:1400,height:850},deviceScaleFactor:1,reducedMotion:'reduce'});
   const errors=await offline(p,files);
   if(file)await p.route('file:**',r=>r.request().url()===url?r.continue():r.abort());
   const network=[];
   p.on('request',r=>{if(file&&/^https?:/.test(r.url()))network.push(r.url());});
   const view=p.locator('#view');
   const states=()=>view.evaluate(c=>({...c.dataset,
     measured:JSON.parse(c.dataset.metrics||'{}'),cost:JSON.parse(c.dataset.timing||'{}')}));
   const ready=async(id=-1)=>{
     await p.waitForFunction(old=>{
       const v=document.querySelector('#view');
       return v.dataset.error||(+v.dataset.id>old&&v.getAttribute('aria-busy')==='false');
     },id,{timeout:13000});
     const s=await states();
     assert(!s.error,s.error);
     assert.deepEqual(errors,[]);
     assert(s.measured.triangles<90000&&s.measured.calls<75);
     assert(s.measured.textures<=1&&s.measured.geometries<=5);
     timings.push({id:s.id,age:s.age,generation:s.generation,...s.cost});
     return s;
   };
   const next=async action=>{
     const id=+(await states()).id;
     await action();
     return ready(id);
   };
   const click=selector=>next(()=>p.click(selector));
   const set=(id,x)=>next(()=>p.selectOption('#'+id,String(x)));
   const seek=n=>next(()=>p.locator('#age').evaluate((el,x)=>{el.value=x;el.dispatchEvent(new Event('input'));},n));
   const capture=async tag=>{
     if(snap)await p.screenshot({path:path.join(snap,'atlas-'+tag+'.png')});
   };
   // Compare the full rendered canvas without the HTML hover state of
   // the control that triggered the change. Keep the camera and scene intact.
   const digest=async()=>hash(await view.screenshot({
     animations:'disabled',style:'figure > :not(#view){visibility:hidden!important}'
   }));
   await p.goto(url);
   const first=await ready();
   verifyGPU(first.gpu);
   assert.equal(first.backend,inline?'inline':'worker');
   assert.equal(first.sites,'36');
   assert.equal(first.site,'18');
   assert.equal(first.tier,'focus');
   await capture('opening');
   const original=await digest();
   const changed=await click('#extend');
   assert.equal(changed.site,'18');
   assert.match(await p.innerText('#explain'),/5 to 8.*2 sites/);
   assert.equal(await p.locator('#links circle').count(),38);
   await capture('paired');
   const oldPair=await digest();
   assert.notEqual(oldPair,original);
   await click('#cut');
   assert.match(await p.innerText('#explain'),/5 units of sense/);
   assert.equal(await p.innerText('#units'),'5 units');
   await capture('wound');
   assert.notEqual(await digest(),oldPair);
   await click('#restore');
   await p.click('#trace');
   assert.equal(await digest(),original,'restore must reproduce original body and camera');
   await p.click('#trace');
   const target=await p.locator('#links circle[r="9"]').first().boundingBox();
   await p.mouse.click(target.x+target.width/2,target.y+target.height/2);
   assert.equal((await states()).site,'19');
   await p.click('#trace');
   const box=await view.boundingBox();
   await p.mouse.click(box.x+box.width*.733,box.y+box.height*.474);
   assert.equal((await states()).site,'18','pick visible surface by ray');
   await p.mouse.move(box.x+210,box.y+260);
   await p.mouse.down();await p.mouse.move(box.x+414,box.y+242,{steps:12});await p.mouse.up();
   const rotated=await states();
   assert.notEqual(first.measured.yaw,rotated.measured.yaw);
   await view.press('ArrowUp');await p.click('#in');
   assert((await states()).measured.zoom>1);
   await p.click('#reset');
   assert.equal((await states()).measured.zoom,1);
   assert.equal((await seek(0)).sites,'1');
   assert(await p.isDisabled('#extend'));
   await seek(13);
   assert.equal((await states()).site,'18');
   await next(()=>p.locator('#age').evaluate(el=>{
     for(const value of [3,14,0,11,26,6,32]){el.value=value;el.dispatchEvent(new Event('input'));}
   }));
   assert.equal((await states()).sites,'36');
   await p.click('#play');
   await p.waitForFunction(()=>document.querySelector('#view').dataset.age==='2',null,{timeout:9000});
   await p.click('#play');
   await ready();assert(+(await states()).age<32);
   await seek(32);
   const blue=await click('[data-variant="1"]');
   assert.equal(blue.sites,'44');
   const orange=await click('[data-variant="2"]');
   assert.equal(orange.sites,'36');
   assert.equal(orange.site,'28');
   await click('[data-variant="0"]');
   await click('#inheritance');
   assert.equal(await p.innerText('#survived'),'7 of 8 survived');
   const last=await click('#brood button:nth-child(8)');
   assert.equal(last.subject,'8');
   assert.match(await p.innerText('#chance'),/Died at step 64/);
   assert.equal((await click('#parent')).subject,'0');
   assert.equal((await click('#child')).subject,'8');
   await p.click('#focus-rule');await capture('inheritance');
   await p.click('#focus-rule');
   assert.equal((await click('#next')).generation,'2');
   await p.click('#pedigree summary');
   assert.equal(await p.locator('#chain button').count(),3);
   assert.equal((await click('#chain button:nth-child(2)')).generation,'1');
   assert.equal((await click('#chain button:last-of-type')).subject,'0');
   await set('gap',255);
   assert.equal(await p.innerText('#survived'),'0 of 8 survived');
   assert(await p.isDisabled('#next'));
   await set('gap',0);
   assert.equal(await p.innerText('#survived'),'8 of 8 survived');
   await set('seed',3);
   await set('seed',1);
   await click('[data-variant="1"]');
   await click('#next');await click('#next');
   const fallback=await click('#brood button:nth-child(4)');
   assert.equal(fallback.subject,'20');
   assert.equal(fallback.tier,'near');
   assert(await p.isVisible('#quality'));
   assert.equal((await click('#parent')).subject,'14');
   await click('#child');
   const before=await digest();
   await p.evaluate(()=>{
     const c=document.querySelector('#view'),gl=c.getContext('webgl2')||c.getContext('webgl');
     const ext=gl.getExtension('WEBGL_lose_context');
     c.addEventListener('webglcontextlost',()=>setTimeout(()=>ext.restoreContext(),180),{once:true});
     ext.loseContext();
   });
   await p.waitForFunction(()=>JSON.parse(document.querySelector('#view').dataset.metrics).restores===1);
   assert.equal((await states()).subject,'20');
   assert.equal(before,await digest(),'restore after graphics loss');
   const sizes=[[1400,850],[1280,720],[880,660],[800,400],[844,390],[400,820],[375,667],[320,640]];
   for(const [w,h] of sizes)await layout(p,w,h);
   await layout(p,400,820);await capture('trial-phone');
   await click('#development');
   await click('[data-variant="0"]');
   for(const [w,h] of sizes)await layout(p,w,h);
   await layout(p,400,820);
   await p.evaluate(()=>scrollTo(0,0));await capture('phone');
   await click('#cut');
   assert((await view.boundingBox()).y>=-1);
   await p.click('#help');assert(await p.isVisible('#notes'));
   await p.keyboard.press('Escape');assert(!await p.isVisible('#notes'));
   await layout(p,1400,850);
   await click('#restore');
   assert.deepEqual(errors,[]);assert.deepEqual(network,[]);
   const end=await states();
   const apply=timings.slice(1).map(x=>x.apply).sort((a,b)=>a-b);
   console.log(JSON.stringify({source:file?'export':'server',...identity(),browser:browser.version(),...descriptor,
     gpu:first.gpu,backend:first.backend,first:first.cost,final:end.measured,checks:timings.length,
     apply95:apply[Math.ceil(.95*apply.length)-1],applyMax:apply.at(-1),sizes,original,restored:before}));
   console.log('PASS interaction, site provenance, selection, extinction, pedigree, camera, latest scrub, GPU recovery, eight layouts');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
