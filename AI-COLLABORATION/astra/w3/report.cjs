'use strict';
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict');
function q(a,p){
  return a.slice().sort((x,y)=>x-y)[Math.ceil(p*a.length)-1];
}
function median(a){return (q(a,.5)+q(a,.50001))/2;}
function paired(raw){
  assert.equal(raw.length,10);
  let seed=1003;
  const samples=[];
  for(let i=0;i<10000;i++){
    const draw=[];
    for(let j=0;j<10;j++){
      seed=(Math.imul(1664525,seed)+1013904223)>>>0;
      draw.push(raw[Math.floor(seed/4294967296*10)]);
    }
    samples.push(median(draw));
  }
  return {raw,median:median(raw),lo:q(samples,.025),hi:q(samples,.975),positive:raw.filter(x=>x>0).length};
}
const lanes=['simulation','feedback','poseFill','flora','upload','draw','otherRender','preparation'];
function summarise(rows,arm){
  assert.equal(rows.length,600);
  const data={}, metrics=['delta'];
  if(arm>=3) metrics.push(...lanes,'pose','matrix','descriptor','record','wait','calls','bytes','triangles');
  if(rows.every(r=>r.gpuStatus==='valid')) metrics.push('gpu');
  for(const r of rows){
    assert.ok(r.delta>0 && Number.isFinite(r.delta));
    r.otherRender=r.render-r.upload-r.draw;
    r.preparation=r.frame-r.render-r.poseFill-r.flora;
  }
  for(const k of metrics){
    const values=rows.map(r=>r[k]);
    assert.ok(values.every(Number.isFinite));
    data[k]={p50:q(values,.5),p95:q(values,.95)};
  }
  const gpuStatus={};
  for(const r of rows) gpuStatus[r.gpuStatus]=(gpuStatus[r.gpuStatus]||0)+1;
  return {data,gpuStatus,plantMisses:arm===5?rows.filter(r=>r.wait<5).length:0,
    plantStalls:rows.filter(r=>r.wait>5.5).length};
}
function analyse(dir){
  const {schedule,sha}=require('./run.cjs');
  assert.ok(!fs.existsSync(path.join(dir,'incomplete.json')));
  const files={}, cells={}, contrast={}, reasons=[];
  const load=name=>{
    const raw=fs.readFileSync(path.join(dir,name+'.json'));
    files[name]=sha(raw);
    return JSON.parse(raw);
  };
  const environment=load('environment');
  const baseline={};
  for(const n of [8,16]){
    baseline[n]=load('-1_'+n+'_1');
    assert.equal(baseline[n].hashes.length,780);
    for(let arm=2;arm<=5;arm++) assert.deepEqual(load('-1_'+n+'_'+arm).hashes,baseline[n].hashes);
    cells[n]={blocks:{},overhead:{},plant:{},failures:[]};
  }
  for(const {block,n,arm} of schedule()){
    const x=load([block,n,arm].join('_'));
    assert.deepEqual([x.block,x.n,x.arm,x.steps,x.feedback,x.errors,x.final,x.renderer],
      [block,n,arm,3120,1,[],baseline[n].final,baseline[n].renderer]);
    const b=cells[n].blocks[block] ||= {};
    b[arm]=summarise(x.rows,arm);
  }
  const series=(n,arm,key,p)=>Object.values(cells[n].blocks).map(b=>b[arm].data[key]?.[p]);
  const diff=(a,b)=>paired(a.map((x,i)=>x-b[i]));
  for(const n of [8,16]){
    const c=cells[n];
    for(const p of ['p50','p95']) for(const arm of [2,3,4]){
      const ref=series(n,arm-1,'delta',p);
      const delta=diff(series(n,arm,'delta',p),ref);
      const limit=Math.max(1,.05*median(ref));
      const label=arm+'-'+(arm-1)+' '+p;
      c.overhead[label]={...delta,limit};
      if(Math.abs(delta.median)>limit) c.failures.push(label);
    }
    for(const k of lanes){
      const d=c.plant[k]=diff(series(n,5,k,'p50'),series(n,4,k,'p50'));
      if(k==='poseFill' ? d.median<4.5 || d.median>5.5 || d.lo<=0 : d.median>=2.5)
        c.failures.push('plant '+k);
    }
    if(Object.values(c.blocks).some(b=>b[5].plantMisses)) c.failures.push('missed plant');
    if(c.failures.length) reasons.push('A'+n+' control failure');
  }
  for(const k of [...lanes,'delta','gpu']){
    const x=series(16,4,k,'p95'),y=series(8,4,k,'p95');
    contrast[k]=x.concat(y).every(Number.isFinite)?diff(x,y):'UNAVAILABLE';
  }
  reasons.push('No RAF to presentation tokens. Critical path cannot be established.');
  return {environment,files,cells,contrast,compositor:'UNAVAILABLE',criticalPath:'INCONCLUSIVE',reasons};
}
module.exports={summarise,paired,analyse};
