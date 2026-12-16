'use strict';
// node tests/life-slice-1/wildlife-results.cjs [archive.json.gz]
// Read the exact launcher output. Percentiles are measured per pass. The
// table compares three independent launches without pooling frames.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib');
const ref='c7656c22134e63199aebf3f2d1ca4cd527b509f1';
const file=process.argv[2]||path.resolve(__dirname,'../../AI-COLLABORATION/astra/life-slice-1/wildlife.json.gz');
const archive=JSON.parse(zlib.gunzipSync(fs.readFileSync(file)));
const {runs,controls}=archive;
const n=(v,d=2)=>Number(v.toFixed(d));
function dist(a,d=1){
  assert.equal(a.length,3);
  assert(a.every(Number.isFinite));
  const [lo,m,hi]=a.sort((a,b)=>a-b).map(v=>n(v,d));
  return lo===hi?String(m):m+' ('+lo+'–'+hi+')';
}
function clean(j){
  assert.equal(j.revision,ref);
  assert.deepEqual(j.changes,[]);
  assert.equal(j.node,'v26.15.0');
  assert.equal(j.playwright,'1.65.2');
  if(j.label==='cft'){
    assert.equal(j.sha256,'9b5b0b9d91b08bc432f53ddf9946aaec7ab100b3f887819656c2ee63cde1757e');
    assert.equal(j.version??j.product.split('/')[1],'159.0.8154.6');
  }
  if(j.gpu)assert(j.gpu.includes('Radeon RX550'));
}
function verify(j){
  clean(j);
  assert.equal(j.label,'cft');
  assert.equal(j.route.length,2);
  assert.equal(j.seconds,120);
  assert.equal(j.route[1].before.clockSteps,j.route[0].after.clockSteps);
  for(const r of j.route){
    assert(r.ms>=119980&&r.frames>0&&r.sim.n>0);
    assert(r.speed===j.speed&&r.completed>0);
    assert.equal(r.after.clockSteps-r.before.clockSteps,r.completed);
    assert.equal(r.intervals.n,r.frames-1);
    if(j.mode==='map')continue;
    assert(r.combinedUI.n>=r.frames*.98&&r.draws>=r.frames*.98);
    assert(r.pixels<=900000&&r.calls<=120&&r.triangles<=240000);
    assert(j.queries.phases[r.name]?.n>0);
  }
  if(j.mode==='map')return;
  assert(j.gpu.includes('Radeon RX550'));
  const {buffers:b,memory:m}=j.teardown;
  assert.equal(b.bytes+b.buffers+m.geometries+m.textures+m.programs,0);
  assert.equal(b.allocations,b.releases);
  assert.equal(j.last.failures+j.last.losses,0);
  assert(j.last.bank.peak<=8388608);
}
for(const j of Object.values(controls))clean(j);
for(const count of [20,100]){
  const j=controls[count===20?'guide-recovery':'guide-recovery-extended'];
  assert.equal(j.visits.length,count);
  assert.deepEqual(j.before,j.after);
  assert.equal(j.hash,j.reopened);assert.equal(j.hash,j.resumed);assert.equal(j.hash,j.restored);
  assert.equal(j.rejectedBytes,256);
  for(const v of j.visits){
    assert.equal(v.coves,1);
    assert.equal(v.entries,1);
    assert.equal(v.bank+v.parkedBytes,j.warm.bank+j.warm.parkedBytes);
    assert.equal(v.buffers.bytes+v.geometries+v.textures+v.programs,0);
    assert.equal(v.buffers.allocations,v.buffers.releases);
  }
}
assert.equal(Object.keys(runs).length,24);
const rows=[];
for(const speed of [1,4,16,64])for(const mode of ['guide','map']){
  const a=[1,2,3].map(i=>runs[mode+'-'+speed+'-'+i]);
  for(const j of a){verify(j);assert.equal(j.mode,mode);assert.equal(j.speed,speed);}
  for(const i of [0,1]){
    const q=(f,d)=>dist(a.map(j=>f(j.route[i],j)),d);
    const vals=[speed+'×',mode,i?'warm':'first',
      q(r=>r.intervals.p95),q(r=>r.intervals.p99),q(r=>r.intervals.max),q(r=>r.intervals.over30,0),
      q(r=>r.sim.p95),...(mode==='guide'?[q(r=>r.pose.p95),q(r=>r.combinedUI.p95),
        q((r,j)=>j.queries.phases[r.name].p95,2)]:['–','–','–']),
      q(r=>r.stepsPerSecond,2),q(r=>r.dropped,2)];
    rows.push('| '+vals.join(' | ')+' |');
  }
}
console.log('| Speed | View | Pass | p95 | p99 | Worst | Over 33⅓ | Sim | Pose | UI | GPU | Steps/s | Dropped s |');
console.log('| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |');
console.log(rows.join('\n'));
