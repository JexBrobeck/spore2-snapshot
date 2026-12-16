'use strict';
// Independent attribution outside timed runs. Only aggregate node categories
// leave this process. Never persist or inspect heap strings from another page.
const assert=require('node:assert/strict');
const {runGame,snapshot}=require('./game-fixture.cjs');
const {verifyGPU}=require('./browser.cjs');
const idle=process.argv.includes('--idle');

function inspect({snapshot:{meta},nodes,strings}){
  const f=meta.node_fields,n=f.length,it=f.indexOf('type'),is=f.indexOf('self_size'),
    ik=f.indexOf('name'),types=meta.node_types[it];
  const rows={};
  function add(kind,size){
    const r=rows[kind]??={count:0,bytes:0};
    r.count++;r.bytes+=size;
  }
  for(let i=0;i<nodes.length;i+=n){
    const type=types[nodes[i+it]],size=nodes[i+is],name=strings[nodes[i+ik]];
    add(type,size);
    if(type==='native'&&/WebGL|ArrayBuffer|Graphics|Canvas/.test(name))add('graphics and backing',size);
    if(type==='native'&&/Detached/.test(name))add('detached native',size);
    if(type==='object'&&/Float32Array|Uint8Array|Uint16Array|Int16Array|ArrayBuffer|Uint32Array/.test(name))add('buffer views',size);
    if(type==='object'&&/^(?:Map|Set|Array|Object|WeakMap|Promise)$/.test(name))add(name,size);
  }
  return rows;
}

async function test(p){
  const client=await p.context().newCDPSession(p);
  await client.send('HeapProfiler.enable');
  const before=await p.evaluate(snapshot);
  const samples=[];
  const pause=()=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(1))))));
  async function cycle(first){
    await p.evaluate(()=>__wildlife.open());
    await p.waitForFunction(()=>__wildlife.info()?.frame?.record==='guide/0/32');
    if(first)await p.evaluate(()=>{for(const s of ['wl-plus','wl-next'])document.getElementById(s).click();});
    await pause();
    await p.evaluate(()=>__wildlife.close());
    await pause();
  }
  async function capture(index,full){
    await client.send('HeapProfiler.collectGarbage');
    const js=await client.send('Runtime.getHeapUsage');
    const dom=await client.send('Memory.getDOMCounters');
    const i=await p.evaluate(()=>__wildlife.info());
    const result={index,total:js.usedSize+js.backingStorageSize,js,dom,held:i.parkedBytes+i.bank.bytes,
      entries:i.bank.entries,builds:i.builds,releases:i.releases,coves:i.coves};
    assert.equal(i.bank.entries,1);
    assert.equal(i.builds,i.releases);
    assert.equal(i.coves,1);
    assert.equal(i.memory.textures+i.memory.geometries+i.memory.programs,0);
    if(full){
      const parts=[];
      const next=e=>parts.push(e.chunk);
      client.on('HeapProfiler.addHeapSnapshotChunk',next);
      await client.send('HeapProfiler.takeHeapSnapshot',{reportProgress:false});
      client.off('HeapProfiler.addHeapSnapshotChunk',next);
      result.histogram=inspect(JSON.parse(parts.join('')));
    }
    samples.push(result);
  }
  await cycle(true);
  const gpu=await p.evaluate(()=>__wildlife.info().gpu);
  verifyGPU(gpu);
  await capture(0,true);
  for(let index=1;index<=200;index++){
    if(idle){await pause();await pause();await pause();}
    else await cycle(false);
    if([1,5,10,15,20,50,75,100,125,150,175,196,197,198,199,200].includes(index)){
      await capture(index,[1,20,100,200].includes(index));
    }
  }
  assert.deepEqual(await p.evaluate(snapshot),before);
  return {gpu,idle,samples};
}
runGame(test,{motion:'reduce'}).then(r=>console.log(JSON.stringify(r,null,2)))
  .catch(e=>{console.error(e);process.exitCode=1;});
