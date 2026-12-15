'use strict';
// node tests/life-slice-1/guide.cjs [touch|fallback|steps]
const assert=require('node:assert/strict');
const {runGame,snapshot}=require('./game-fixture.cjs');
const {verifyGPU}=require('./browser.cjs');
const mode=process.argv[2]||'desktop',touch=mode==='touch';
const ready=async(p,key)=>p.waitForFunction(key=>{
  const info=__wildlife.info();
  return info?.visible&&info.displayed===key&&info.frame?.record===key;
},key,{timeout:12000});
const info=p=>p.evaluate(()=>__wildlife.info());
async function test(p){
  p.setDefaultTimeout(6000);
  const act=s=>touch?p.tap(s):p.click(s);
  const before=await p.evaluate(snapshot);
  assert.equal(before.clock,0);
  if(touch)await act('[data-dock=atlas]');
  await act('#watchLife');
  await ready(p,'guide/0/32');
  const first=await info(p);
  verifyGPU(first.gpu);
  assert.equal(first.workerFailed,mode==='fallback');
  assert.equal(first.site,18);
  assert.equal(first.reservation.calls,first.frame.calls);
  assert.equal(first.reservation.triangles,first.frame.triangles);
  assert.equal(first.reservation.pixels,first.frame.pixels);
  assert(first.reservation.total<=(touch?88:240)*1024**2);
  assert.equal(first.frame.sites,36);
  assert.equal(first.frame.supports,4);
  assert.equal(first.frame.tier,mode==='fallback'?'branches':'focus');
  assert(first.frame.calls<=(touch?75:120)&&first.frame.triangles<=(touch?90000:240000));
  assert.equal(await p.textContent('#wl-rule'),'Rule 21');
  assert.equal(await p.textContent('#wl-heat'),'31.9');
  assert.equal(await p.textContent('#wl-noheat'),'355');
  assert.match(await p.textContent('#wl-build'),/4,806/);
  if(touch)assert.equal(await p.evaluate(()=>!!__lsShell.openName()),false,'tray stayed open');
  if(first.animating)await act('#wl-motion');
  await act('#wl-trace');
  assert((await info(p)).trace);
  await act('#wl-related button:nth-child(2)');
  assert.equal((await info(p)).site,19);
  await act('#wl-prev');
  assert.equal((await info(p)).site,18);
  const box=await p.locator('#wl-canvas').boundingBox();
  const x=box.x+box.width/2,y=box.y+box.height/2;
  if(touch)await p.touchscreen.tap(x,y);else await p.mouse.click(x,y);
  assert.notEqual((await info(p)).site,18,'pick on real geometry');
  await act('#wl-plus');
  const scale=(await info(p)).view.zoom;assert(scale>1);
  if(touch){
    const c=await p.context().newCDPSession(p);
    const pair=d=>[1,-1].map((s,i)=>({id:i+1,x:x+s*d,y}));
    const send=(type,touchPoints)=>c.send('Input.dispatchTouchEvent',{type,touchPoints});
    await send('touchStart',pair(30));await send('touchMove',pair(50));await send('touchEnd',[]);
    await p.waitForFunction(z=>__wildlife.info().view.zoom>z,scale);
  }else{
    await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+110,y+15,{steps:4});await p.mouse.up();
    assert.notEqual((await info(p)).view.yaw,first.view.yaw);
  }
  await act('#wl-reset');assert.deepEqual((await info(p)).view,first.view);
  const layouts=[];
  for(const [width,height] of touch?[[400,820],[820,400],[375,667],[320,568],[667,375],[400,820]]:[[1400,850],[1080,720],[780,720],[768,1024],[1280,530],[1400,850]]){
    await p.setViewportSize({width,height});
    await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(r)))));
    const data=await p.evaluate(()=>{
      const root=document.querySelector('#wildlife'),canvas=document.querySelector('#wl-canvas');
      const rect=canvas.getBoundingClientRect(),info=root.querySelector('.wl-info').getBoundingClientRect();
      const clipped=[...root.querySelectorAll('button,select,input')].filter(b=>{
        const r=b.getBoundingClientRect();return r.width&&(r.left<-.5||r.right>innerWidth+.5||
          (r.bottom>innerHeight+.5&&!b.closest('.wl-info'))||b.scrollWidth>b.clientWidth+1);
      }).map(b=>b.id);
      return {w:innerWidth,h:innerHeight,pixels:canvas.width*canvas.height,clipped,
        overlap:rect.right>info.left+1&&rect.bottom>info.top+1,height:rect.height};
    });
    assert.deepEqual(data.clipped,[],'controls at '+width+'x'+height);
    assert(!data.overlap&&data.height>140,'canvas at '+width);
    assert(data.pixels<=(Math.min(data.w,data.h)<=540?360000:900000),'pixel cap');
    layouts.push([data.w,data.h,data.pixels]);
  }
  const forms=[];
  for(const form of [1,2,0]){
    await act('[data-form="'+form+'"]');await ready(p,'guide/'+form+'/32');
    const f=await info(p);
    assert.equal(f.frame.sites,form===1?44:36);
    assert.equal(f.reservation.triangles,f.frame.triangles);
    assert.equal(f.reservation.calls,f.frame.calls);
    assert(f.frame.uploadBytes<=1048576);
    forms.push([f.frame.sites,f.frame.triangles,f.frame.calls]);
  }
  await p.locator('#wl-age').fill('0');await ready(p,'guide/0/0');
  assert.equal((await info(p)).frame.sites,1);
  assert(await p.isDisabled('#wl-next'));
  await p.locator('#wl-age').fill('13');await ready(p,'guide/0/13');
  assert((await info(p)).frame.sites>=19);
  if(mode==='steps'){
    await p.locator('#wl-age').fill('0');await ready(p,'guide/0/0');
    await act('#wl-grow');
    for(let age=1;age<=32;age++)await ready(p,'guide/0/'+age);
    assert.equal((await info(p)).growing,false);
  }
  await p.evaluate(()=>{
    const slider=document.getElementById('wl-age');
    for(const age of [5,23,11,28,6,30,32]){slider.value=age;slider.dispatchEvent(new Event('input'));}
  });
  await ready(p,'guide/0/32');
  const after=await p.evaluate(snapshot);
  assert.deepEqual(after,before,'camera changed the world');
  if(touch)await act('#wl-back');else await p.keyboard.press('Escape');
  await p.waitForFunction(()=>!__wildlife.active());
  const off=await info(p);
  assert.equal(off.memory.geometries+off.memory.textures+off.memory.programs,0,'live scene after exit');
  assert.equal(off.builds,off.releases);
  assert.deepEqual(await p.evaluate(snapshot),before,'exit changed the world');
  assert.equal(off.bank.queued,0);
  assert.equal(off.bank.entries,mode==='fallback'?0:1);
  return {mode,gpu:first.gpu,before,layouts,forms,reservation:first.reservation,after,builds:off.builds,releases:off.releases,bank:off.bank};
}
const setup=mode==='fallback'?p=>p.addInitScript(()=>{window.Worker=class{constructor(){throw Error('test worker disabled');}};}):null;
runGame(test,{width:touch?400:1400,height:touch?820:850,touch,setup,motion:touch?'reduce':'no-preference'})
  .then(r=>console.log(JSON.stringify(r,null,2))).catch(e=>{console.error(e);process.exitCode=1;});
