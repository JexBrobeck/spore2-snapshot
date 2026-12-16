'use strict';
// Offline audit. Run from the evidence directory or pass a directory as argv[2].
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const dir=process.argv[2]||__dirname;
const before='e91210a8ccec6afa86ba99d9497fbeb3c8acd9ab8f183293af3d76358b60ff61';
const after='157c11ed2986a30d55de792157883fb30b7d727f0ca4d52df36fc58a26f55a15';
const pin='43f376abad6796ec8386c88cb2f089a0610fc150';
const chrome='9b5b0b9d91b08bc432f53ddf9946aaec7ab100b3f887819656c2ee63cde1757e';
const sha=label=>label.startsWith('startup-a')?before:after;
const summary={startup:[],recovery:[],routes:[],misses:[]};
const load=label=>JSON.parse(fs.readFileSync(path.join(dir,pin.slice(0,8)+'-'+label+'.json'),'utf8'));
function gpu(name){assert(name.includes('Radeon RX550/550'));}
function browser(desc){
  assert(desc.adapterOverride&&desc.headless&&desc.matchesWindowsReference);
  assert.equal(desc.sha256,chrome);
  assert.equal(desc.platform,'win32');
}
function sample(key){
  const s=load(key);
  assert(s.passed&&!s.failure,key);
  assert.deepEqual(s.exceptions,[]);
  assert.equal(s.htmlSha256,sha(key),key);
  assert.equal(s.product,'Chrome/159.0.8154.6');
  browser(s.descriptor);gpu(s.startup?.gpu||s.gpu);
  return s;
}
for(const id of ['a1','b1','b2','a2','a3','b3']){
  const run=sample('startup-'+id),s=run.startup;
  assert.equal(run.mode,'startup');assert.equal(s.backend,'worker');
  assert.equal(s.pixels,899363);assert.deepEqual(s.viewport,[1400,850]);
  assert(s.complete>s.first&&s.first>=s.reading&&s.reading>0);
  assert(s.contextMs>0&&s.firstFrame.submitMs>0);
  summary.startup.push({id,start:run.start,reading:s.reading,first:s.first,group:s.complete,
    context:s.contextMs,long:s.longTasks.map(t=>t[1])});
}
for(let i=1;i<summary.startup.length;i++)assert(summary.startup[i].start>summary.startup[i-1].start);
for(const id of ['worker','inline']){
  const s=sample('recover-'+id);
  assert.equal(s.mode,'recover');assert.equal(s.backend,id);
  assert.equal(s.startup.backend,id==='worker'?'worker':'canvas');
  assert.deepEqual(s.visits,Array.from({length:20},(_,i)=>i+1));
  const q=s.selected;
  assert.equal(q.name,'Specimen 25');assert.equal(q.age,'31');
  assert.equal(q.counts,'23 sites · 457 mass units');assert.equal(q.cut,'true');
  assert.equal(q.mass,'46 mass units');assert.equal(q.site,'Growth site 01');
  assert.equal(q.tissues.split('\n').filter((_,i)=>i%2).reduce((n,v)=>n+Number(v),0),46);
  assert(!q.hidden&&!q.marker&&q.ready&&q.complete&&q.pixels===899363);
  assert.deepEqual(s.replayed,{...q,age:'32'});
  assert.deepEqual(s.events.map(e=>e.slice(0,2)),[['visibilitychange','hidden'],['freeze','hidden'],
    ['resume','hidden'],['visibilitychange','visible']]);
  assert(s.events[2][2]-s.events[1][2]>=500);
  assert.deepEqual(s.loss,[['webglcontextlost',true],['webglcontextrestored',true]]);
  assert.match(s.image,/^[0-9a-f]{64}$/);
  for(const key of ['afterVisits','afterResume','afterRestore'])assert.equal(s.image,s[key],key);
  const memory=['initial','visit5','visit10','visit15','visit20','end'].map(k=>s.memory[k]);
  assert(memory.every(m=>m.processes===m.expected&&m.workingSet>0&&m.privateBytes>0));
  summary.recovery.push({id,privateMiB:memory.map(m=>m.privateBytes/1048576),
    workingMiB:memory.map(m=>m.workingSet/1048576),image:s.image});
}
function series(data,n){
  assert.equal(data.n,n);
  assert(0<=data.p50&&data.p50<=data.p95&&data.p95<=data.p99&&data.p99<=data.max);
}
if(!process.argv.includes('--startup')){
  for(const id of ['a','b','c']){
    const r=sample('route-'+id);
    assert.equal(r.seconds,120);assert.equal(r.passes,2);assert.equal(r.routes.length,2);
    r.routes.forEach((x,j)=>{
      const tag=id+(j?' warm':' first');
      assert(x.duration>=120000);assert.equal(x.invalid,0);
      assert.equal(x.changes,462);
      assert.equal(x.edited.n,x.changes);
      assert(x.all.n>x.changes);
      series(x.interval,x.all.n-1);series(x.sent,x.all.n-1);
      assert(x.interval.late>=0&&x.interval.late<=x.interval.n);
      for(const group of ['all','edited']){
        for(const k of ['main','post','build','submit','roundTrip'])series(x[group][k],x[group].n);
        for(const k of ['main','build','submit'])if(x[group][k].p95>4)summary.misses.push([tag,group,k]);
      }
      assert.equal(x.final.slider,'19');assert.equal(x.final.age,x.final.slider);assert.equal(x.final.pixels,899363);
      if(x.interval.p95>35||x.interval.p99>50)summary.misses.push([tag,'interval']);
      summary.routes.push({id:tag,frames:x.all.n,changes:x.changes,late:x.interval.late,
        p50:x.interval.p50,p95:x.interval.p95,p99:x.interval.p99,max:x.interval.max,
        edits:['main','post','build','submit','roundTrip'].map(k=>x.edited[k].p95)});
    });
  }
  for(const mode of ['smoke','inline','cycles']){
    const r=load('field-'+mode);
    browser(r);assert.equal(r.revision,pin);assert.deepEqual(r.changes,[]);
    assert.equal(r.version,'159.0.8154.6');assert(!r.failed);assert.equal(r.mode,mode);
    assert.equal(r.views.length,4);
    if(mode==='cycles'){
      gpu(r.gpu);assert.equal(r.count,40);assert.equal(r.leak,false);
      assert.equal(r.visits.length,20);assert(r.views.every(v=>v.visible===40&&v.minimumPixels>0));
      for(const m of [...r.visits,r.end]){
        assert.equal(m.allocations,m.releases);
        for(const key of ['bytes','buffers','geometries','textures'])assert.equal(m[key],0);
      }
    }else{
      for(const view of r.views){
        gpu(view.gpu);assert.equal(view.overflow,0);assert.deepEqual(view.clipped,[]);
        assert.equal(view.backend,mode==='inline'?'canvas':'worker');
      }
    }
  }
  const offline=load('portable');
  assert(!offline.failure);assert.equal(offline.sha256,after);
  assert.deepEqual(offline.trials.map(t=>t.backend),['worker','canvas']);
  for(const trial of offline.trials){
    assert(!trial.errors.length&&!trial.network.length&&trial.growthReplay);
    assert.equal(trial.reversibleCycles,20);assert.equal(trial.pinned.name,'Specimen 25');
  }
}
console.log(JSON.stringify(summary));
