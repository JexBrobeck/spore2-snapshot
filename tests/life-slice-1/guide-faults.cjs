'use strict';
// node tests/life-slice-1/guide-faults.cjs [touch]
// Hold or reject specific packets. Every successful build is a real module
// worker in the running game. No arbitrary timers for the close races.
const assert=require('node:assert/strict');
const {runGame,snapshot}=require('./game-fixture.cjs');
const {verifyGPU}=require('./browser.cjs');
const touch=process.argv[2]==='touch';

function faults(){
  const Worker0=window.Worker;
  const probe=globalThis.__portraitProbe={mode:'reject',started:0,terminated:0,held:[],packets:[]};
  window.Worker=function(url,args){
    if(!String(url).endsWith('/portrait-worker.mjs'))return new Worker0(url,args);
    const w=new Worker0(url,args);
    probe.started++;
    const post=w.postMessage.bind(w),stop=w.terminate.bind(w);
    w.terminate=()=>{probe.terminated++;stop();};
    w.addEventListener('message',({data})=>{
      const m=data.mesh;
      if(!m)return;
      const bytes=Object.values(m).filter(ArrayBuffer.isView).reduce((n,a)=>n+a.buffer.byteLength,0);
      probe.packets.push({bytes,shade:m.shade?.byteLength,nonzero:m.shade?.some(x=>x>0),
        counted:bytes+2*(m.key.length*2+'focus'.length)});
    });
    w.postMessage=message=>{
      const mode=probe.mode;probe.mode='ok';
      const error=()=>w.onmessage({data:{serial:message.serial,error:'injected packet rejection'}});
      if(mode==='reject')queueMicrotask(error);
      else if(mode==='hold')probe.held.push(error);
      else if(mode==='crash')queueMicrotask(()=>w.onerror({message:'injected worker exit'}));
      else post(message);
    };
    return w;
  };
}

async function test(p){
  p.setDefaultTimeout(12000);
  const action=id=>touch?p.tap(id):p.click(id);
  const view=()=>p.evaluate(()=>__wildlife.info());
  const stable=key=>p.waitForFunction(key=>{
    const i=__wildlife.info();
    return i?.visible&&!i.working&&i.displayed===key&&i.frame?.record===key;
  },key);
  const state=()=>p.evaluate(snapshot);
  const before=await state();
  const stats=[];
  const open=async()=>{
    if(touch)await action('[data-dock=atlas]');
    await action('#watchLife');
  };
  const detail=p.locator('#wl-detail');
  async function check(key,failed){
    await stable(key);
    const i=await view();
    const f=i.frame;
    assert.equal(i.workerFailed,failed);
    assert.equal(f.tier,failed?'branches':'focus');
    assert.equal(f.shadowBytes,65536);
    assert(f.uploadBytes>f.shadowBytes&&f.uploadBytes<=1048576);
    assert(f.pixels<=(touch?360000:900000));
    assert(f.triangles<=(touch?90000:240000));
    assert.equal(await detail.isVisible(),failed);
    if(failed){
      assert.match(await detail.textContent(),/Branches.*Retry/);
      const box=await detail.boundingBox(),zoom=await p.locator('#wl-minus').boundingBox();
      assert(box.width>0&&box.x>=0&&box.x+box.width<=zoom.x,'retry obstructs zoom');
      assert.equal(await detail.isEnabled(),true);
      assert.equal(await p.locator('#wl-canvas').getAttribute('data-record'),key);
    }
    stats.push({key,failed,failures:i.failures,shadow:f.shadowBytes,upload:f.uploadBytes,tier:f.tier,sites:f.sites});
    return i;
  }
  const shore='guide/0/32',current='guide/1/32',reef='guide/2/32';
  await open();
  const a=await check(shore,true);
  verifyGPU(a.gpu);
  assert.equal(a.frame.sites,36);
  assert.equal(a.failures,1);
  await action('#wl-trace');await action('#wl-next');
  await action('#wl-detail');
  const b=await check(shore,false);
  assert(b.trace&&b.site===19,'retry changed selection');
  assert.equal(b.failures,1);
  const packet=await p.evaluate(()=>__portraitProbe.packets[0]);
  assert.equal(packet.shade,65536);assert(packet.nonzero);
  assert.equal(packet.counted,b.bank.bytes,'shadow missing from packet bank');
  await p.evaluate(()=>{__portraitProbe.mode='crash';});
  await action('[data-form="1"]');
  const c=await check(current,true);
  assert.equal(c.frame.sites,44);
  assert.equal(c.failures,2);
  await action('[data-form="0"]');
  const hit=await check(shore,false);
  assert(hit.bank.hits>=1,'previous good packet unreachable');
  await action('[data-form="1"]');await check(current,false);

  // A superseded error may retire a worker, never the newer intent.
  await p.evaluate(()=>{__portraitProbe.mode='hold';});
  await action('[data-form="2"]');
  await p.waitForFunction(()=>__portraitProbe.held.length===1);
  await p.evaluate(()=>{
    document.querySelector('[data-form="0"]').click();
    __portraitProbe.held.shift()();
  });
  const d=await check(shore,false);
  assert.equal(d.failures,3);

  // Close while a real worker is alive, then deliver a late failure with
  // the next visit already under way. Neither callback owns the new visit.
  await p.evaluate(()=>{__portraitProbe.mode='hold';});
  await action('[data-form="2"]');
  await p.waitForFunction(()=>__portraitProbe.held.length===1);
  const off=await p.evaluate(async()=>{
    __wildlife.close();
    const closed=__wildlife.info();
    await __wildlife.open();
    __portraitProbe.held.shift()();
    return closed;
  });
  assert(!off.active&&!off.working);
  assert.equal(off.bank.bytes+off.bank.entries+off.bank.queued,0);
  assert.equal(off.builds,off.releases);
  const e=await check(reef,false);
  assert.equal(e.failures,d.failures,'leave polluted next visit');
  await action('#wl-back');
  const last=await view();
  assert.equal(last.memory.geometries+last.memory.textures+last.memory.programs,0);
  assert.equal(last.bank.entries,1);
  assert.equal(last.bank.queued,0);
  assert(last.parkedBytes>0&&last.parkedBytes+last.bank.bytes<3*1024**2);
  assert.equal(last.coves,2,'incomplete visit retained a cove');
  assert.equal(last.builds,last.releases);
  const counts=await p.evaluate(()=>({started:__portraitProbe.started,terminated:__portraitProbe.terminated}));
  assert.equal(counts.started,counts.terminated);
  assert.deepEqual(await state(),before,'worker behavior mutated world');
  return {mode:touch?'touch':'desktop',gpu:a.gpu,before,packet,stats,counts,after:last.bank};
}
runGame(test,{touch,width:touch?400:1400,height:touch?820:850,setup:p=>p.addInitScript(faults)})
  .then(result=>console.log(JSON.stringify(result,null,2))).catch(e=>{console.error(e);process.exitCode=1;});
