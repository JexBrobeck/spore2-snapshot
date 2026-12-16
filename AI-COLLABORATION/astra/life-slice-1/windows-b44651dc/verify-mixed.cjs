'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
// Read the complete capture directory. No browser or GPU is needed for this audit.
// Flags are reported separately from recording integrity.
const from=process.argv[2]||__dirname;
const pin='b44651dc3045682f7d9903e6fafb67cf6c7ee165';
const sha='9b5b0b9d91b08bc432f53ddf9946aaec7ab100b3f887819656c2ee63cde1757e';
const identity='Radeon RX550/550';
function read(key){
  const r=JSON.parse(fs.readFileSync(path.join(from,pin.slice(0,8)+'-'+key+'.json'),'utf8'));
  assert.equal(r.revision,pin);
  assert.equal(r.sha256,sha);assert.deepEqual(r.changes,[]);
  assert.equal(r.platform,'win32');assert.equal(r.label,'cft');
  assert.equal(r.headless,true);assert.equal(r.matchesWindowsReference,true);
  assert.equal(r.node,'v26.15.0');assert.equal(r.playwright,'1.65.2');
  assert.equal(r.version,'159.0.8154.6');
  assert(!r.failed);assert(!r.errors?.length);assert(r.gpu?.includes(identity)||r.views?.every(v=>v.gpu.includes(identity)));
  return r;
}
function retained(m,programs=0){
  assert.equal(m.programs,programs);
  assert.equal(m.allocations,m.releases);
  for(const k of ['geometries','textures','bytes','buffers'])assert.equal(m[k],0,k+' after release');
}
function timed(name,count,seconds,passes){
  const r=read(name),s=r.support;
  assert.equal(r.mode,'worker');assert.equal(r.seconds,seconds);
  assert.equal(r.count,count);assert.equal(r.phone,count===16);
  assert.equal(r.speed,1);assert(r.worker);assert.equal(r.load.at(-1).bodies,count);
  assert.equal(r.load[0].bodies,1);assert.equal(r.routes.length,passes);
  assert.equal(r.load.length,s.draws);assert.equal(s.bodies,count);
  assert(r.load.every((v,i)=>v.builds===1&&v.bodies>(r.load[i-1]?.bodies??0)&&v.followingMs>=v.submittedMs));
  assert.equal(r.load.at(-1).buffers,s.sceneBytes);
  assert(s.tracked.pixels<=(r.phone?360000:900000));
  assert(s.sceneCalls<=(r.phone?75:120));assert(s.sceneTriangles<=(r.phone?90000:240000));
  const budget=r.phone?[16,24,16,16,8,8,88]:[48,64,32,48,24,24,240];
  const keys=['geometry','textures','targets','cache','snapshots','staging','total'];
  keys.forEach((key,i)=>assert(s.tracked[key]>=0&&s.tracked[key]<=budget[i]*1048576,key));
  const a=r.gpuMs;
  assert(a.supported);assert.equal(a.invalid+a.disjoint+a.skipped,0);
  assert.equal(a.issued,r.load.length+r.routes.reduce((n,v)=>n+v.frames,0));
  assert.equal(a.issued,Object.values(a.phases).reduce((n,v)=>n+v.n,0));
  const phase=[];
  for(const q of r.routes){
    assert.equal(q.label,phase.length?'warm1':'firstRoute');
    assert(q.ms>=1000*seconds);
    assert.equal(q.interval.n,q.frames-1);
    assert.equal(q.callback.n,q.frames-1);
    assert.equal(q.submit.n,q.frames);
    assert.equal(q.pose.n,q.frames);
    assert.equal(a.phases[q.label].n,q.frames);
    assert.equal(q.maxCalls,s.sceneCalls);assert.equal(q.maxTriangles,s.sceneTriangles);
    assert.equal(q.buffers.bytes,s.sceneBytes);
    assert.equal(q.geometries,s.geometries);assert.equal(q.textures,s.textures);
    const p=a.phases[q.label];
    const flags=[];
    if(q.interval.p95>35||q.interval.p99>50)flags.push('frame');
    if(q.pose.p95>4)flags.push('pose');
    if(q.submit.p95>4)flags.push('submit');
    if(p.p95>20)flags.push('gpu');
    phase.push({frames:q.frames,ms:+q.ms.toFixed(1),p50:q.interval.p50,p95:q.interval.p95,p99:q.interval.p99,max:q.interval.max,late:q.interval.late,pose:q.pose.p95,submit:q.submit.p95,gpu:p.p95,flags});
  }
  retained(r.teardown);
  return {name,count,draws:s.sceneCalls,tris:s.sceneTriangles,bytes:s.sceneBytes,tracked:s.tracked.total,
    pixels:s.tracked.pixels,context:+r.contextMs.toFixed(1),subject:+r.load[0].submittedMs.toFixed(1),
    firstDraw:+r.load[0].submitMs.toFixed(1),maxLoad:+Math.max(...r.load.map(t=>t.submitMs)).toFixed(1),
    maxBuild:+Math.max(...r.load.map(t=>t.buildAndPoseMs)).toFixed(1),group:+r.load.at(-1).submittedMs.toFixed(1),firstGPU:a.phases.subject.p95,phase};
}
const summary={};
for(const letter of ['a','b','c']){
  const name='40-'+letter;
  if(!fs.existsSync(path.join(from,'b44651dc-'+name+'.json'))||!fs.statSync(path.join(from,'b44651dc-'+name+'.json')).size){
    if(process.argv.includes('--partial'))break;
    throw Error('missing run '+name);
  }
  summary[name]=timed(name,40,120,2);
}
if(!process.argv.includes('--partial')){
  for(const n of [1,16,50,75])summary['load'+n]=timed('load'+n,n,15,1);
  for(const key of ['cycles40','cycles16','cycles50','cycles75','leak']){
    const r=read(key);
    assert.equal(r.leak,key==='leak');
    assert.equal(r.count,r.leak?40:Number(key.slice(6)));
    assert.equal(r.active.bodies,r.count);
    assert.equal(r.views.length,4);
    assert(r.views.every(v=>v.visible===r.count&&v.submitted===r.count&&v.minimumPixels>0));
    retained(r.baseline,r.baseline.programs);
    assert.equal(r.visits.length,20);
    if(r.leak){assert.match(r.rejected,/retained/);assert(r.visits.every((m,i)=>m.geometries===i+1));}
    else for(const m of r.visits)retained(m,r.baseline.programs);
    retained(r.end);
    summary[key]={visible:r.count,min:Math.min(...r.views.map(v=>v.minimumPixels)),retained:r.visits.at(-1).geometries};
  }
  for(const key of ['inline','smoke']){
    const r=read(key);
    assert.equal(r.mode,key);
    assert.deepEqual(r.views.map(v=>[v.width,v.height]),[[1400,850],[400,850],[850,400],[360,740]]);
    assert(r.views.every(v=>v.pixels>0&&v.pixels<=(v.width===1400?900000:360000)));
    assert(r.views.every(v=>!v.overflow&&!v.clipped.length&&v.backend===(key==='inline'?'canvas':'worker')));
  }
}
console.log(JSON.stringify(summary));
