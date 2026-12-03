/* SCI-001 R1: independent spherical metrics and preregistered paired experiment checks.
 * No imports from production, no model mutations. Missing evidence is never a pass. */
import fs from 'node:fs';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
const finite=Number.isFinite;
const validId=x=>typeof x==='string'&&x.trim().length>0;
const sha=x=>typeof x==='string'&&/^[0-9a-f]{40}$/.test(x);
const arr=x=>Array.isArray(x)||ArrayBuffer.isView(x)&&!(x instanceof DataView);
const own=(o,k)=>Object.hasOwn(o,k);
const sum=a=>a.reduce((s,x)=>s+x,0);
const mean=a=>a.length?sum(a)/a.length:null;
const median=a=>{const b=[...a].sort((x,y)=>x-y);return b.length?(b[(b.length-1)>>1]+b[b.length>>1])/2:null;};
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const row=(id,status,detail)=>({id,status,detail});
const check=(id,ok,detail)=>row(id,ok?'pass':'fail',detail);
function outcome(rows){return rows.some(r=>r.status==='fail')?'fail':rows.some(r=>r.status==='incomplete')?'incomplete':'pass';}
export function weights(W,H){
  if(!Number.isSafeInteger(W)||!Number.isSafeInteger(H)||W<1||H<1||W*H>10_000_000)throw Error('invalid grid dimensions');
  // Exact spherical area fraction for equal-angle latitude/longitude cells; north-first or south-first symmetric.
  return Array.from({length:H},(_,j)=>(Math.sin(Math.PI/2-j*Math.PI/H)-Math.sin(Math.PI/2-(j+1)*Math.PI/H))/(2*W));
}
export function sphericalMean(field,W,H,predicate=()=>true){
  const w=weights(W,H);if(!arr(field)||field.length!==W*H)throw Error('field length mismatch');
  let numerator=0,denominator=0;
  for(let k=0;k<field.length;k++){if(!finite(field[k]))throw Error(`nonfinite field at ${k}`);if(predicate(k)){const a=w[Math.floor(k/W)];numerator+=a*field[k];denominator+=a;}}
  return denominator?numerator/denominator:null;
}
// The contract below intentionally matches existing model invariants, not Earth assumptions.
export function inspectPlanet(p){
  const rows=[],metrics={};
  let W=p?.W,H=p?.H;
  try{weights(W,H);rows.push(check('grid',true,{W,H}));}catch(e){return {status:'fail',checks:[row('grid','fail',e.message)],metrics};}
  const N=W*H;
  if(own(p,'N'))rows.push(check('grid.N',p.N===N,{expected:N,actual:p.N}));
  const fields={Tmean:null,Tmin:null,Tmax:null,ice:[0,1.0001],elev:null,rain:null};
  const good=new Set();
  for(const [name,range] of Object.entries(fields)){
    const a=p[name];if(a==null){rows.push(row('field.'+name,'incomplete','not supplied'));continue;}
    if(!arr(a)||a.length!==N){rows.push(row('field.'+name,'fail','shape mismatch'));continue;}
    let bad=-1;for(let k=0;k<N;k++)if(!finite(a[k])||(range&&(a[k]<range[0]||a[k]>range[1]))){bad=k;break;}
    rows.push(check('field.'+name,bad<0,bad<0?{length:N}:{index:bad,value:String(a[bad])}));if(bad<0)good.add(name);
  }
  // Inspect every other supplied whole-map float field, but avoid assuming every array is geographic.
  for(const [name,a] of Object.entries(p))if(!own(fields,name)&&(a instanceof Float32Array||a instanceof Float64Array)){
    const bad=a.findIndex(x=>!finite(x));rows.push(check('finite.'+name,bad<0,bad<0?'finite':{index:bad}));
  }
  if(good.has('Tmin')&&good.has('Tmax')){const bad=p.Tmin.findIndex((x,k)=>x>p.Tmax[k]+1e-5);rows.push(check('temperature.extrema',bad<0,bad<0?'ordered':{index:bad}));}
  if(good.has('Tmean')){
    metrics.meanTemperatureC=sphericalMean(p.Tmean,W,H);
    const lat=k=>Math.abs(90-(Math.floor(k/W)+.5)*180/H);
    metrics.equatorialTemperatureC=sphericalMean(p.Tmean,W,H,k=>lat(k)<=10);
    metrics.polarTemperatureC=sphericalMean(p.Tmean,W,H,k=>lat(k)>=80);
  }
  if(good.has('ice'))metrics.iceFraction=sphericalMean(Array.from(p.ice,x=>+(x>=.5)),W,H);
  if(good.has('elev'))metrics.oceanFraction=sphericalMean(Array.from(p.elev,x=>+(x<=0)),W,H);
  if(good.has('rain'))metrics.meanRainModelUnits=sphericalMean(p.rain,W,H);
  if(good.has('Tmin')&&good.has('Tmax'))metrics.meanSeasonalRangeC=sphericalMean(Array.from(p.Tmax,(x,k)=>x-p.Tmin[k]),W,H);
  for(const name of ['species','fungi','animals']){
    const list=p[name];if(!Array.isArray(list)){rows.push(row('lineages.'+name,'incomplete','not supplied'));continue;}
    let cover=0,pop=0,valid=true,pops=0;const ids=new Set(),issues=[];let count=0;
    for(const s of list){count++;if(!s||!['string','number'].includes(typeof s.id)||String(s.id).trim()===''||typeof s.id==='number'&&!finite(s.id)){issues.push({index:count-1,problem:'invalid identity'});valid=false;continue;}
      const id=String(s.id);if(ids.has(id)){issues.push({id,problem:'duplicate identity'});valid=false;}ids.add(id);
      if(!arr(s.cover)||s.cover.length!==N){issues.push({id,problem:'cover shape'});valid=false;continue;}
      const bad=s.cover.findIndex(x=>!finite(x)||x<0||x>1.0001);if(bad>=0){issues.push({id,problem:'cover range',index:bad});valid=false;}else cover+=sphericalMean(s.cover,W,H);
      if(own(s,'pop')){if(!finite(s.pop)||s.pop<0){issues.push({id,problem:'population'});valid=false;}else{pop+=s.pop;pops++;}}
    }
    rows.push(check('lineages.'+name,valid,{count,issues:issues.slice(0,30),issueCount:issues.length}));
    metrics[name+'.count']=count;if(valid){metrics[name+'.summedCover']=cover;if(pops===list.length)metrics[name+'.population']=pop;}
  }
  if(!Array.isArray(p.settlements))rows.push(row('settlements','incomplete','not supplied'));
  else{const bad=p.settlements.findIndex(s=>!s||!finite(s.size)||s.size<0);rows.push(check('settlements',bad<0,{count:p.settlements.length,bad}));metrics.settlementCount=p.settlements.length;if(bad<0)metrics.settlementSize=sum(p.settlements.map(s=>s.size));}
  if(own(p,'seaLevelM'))rows.push(check('seaLevelM',finite(p.seaLevelM),String(p.seaLevelM)));
  if(!finite(p.year))rows.push(row('year','incomplete','finite year not supplied'));else metrics.year=p.year;
  return {status:outcome(rows),checks:rows,metrics};
}
// Longitudinal checks apply to a declared uninterrupted forward run only; no implied evolutionary trend.
export function inspectSeries(samples){
  if(!Array.isArray(samples)||samples.length<2)return {status:'incomplete',checks:[row('series','incomplete','need >=2 observations')]};
  const rows=[];const first=samples[0];
  if(samples.some(s=>!s||typeof s!=='object'))return {status:'fail',checks:[row('series','fail','invalid sample')]};
  for(let i=0;i<samples.length;i++){
    const s=samples[i];const p=s?.inspection;
    rows.push(check('sample.identity.'+i,validId(s?.worldId)&&s.worldId===first.worldId&&sha(s.revision)&&s.revision===first.revision&&Number.isSafeInteger(s.step)&&s.step>=0&&validId(s.fingerprint),'same world/revision, step and fingerprint'));
    rows.push(row('sample.health.'+i,['pass','fail','incomplete'].includes(p?.status)?p.status:'incomplete',p?.checks??'missing inspection'));
    if(i){const prev=samples[i-1];rows.push(check('series.step.'+i,s.step>prev.step,{previous:prev.step,current:s.step}));const a=prev.inspection?.metrics?.year,b=p?.metrics?.year;rows.push(finite(a)&&finite(b)?check('series.year.'+i,b>=a,{a,b}):row('series.year.'+i,'incomplete','missing year'));}
  }
  return {status:outcome(rows),checks:rows};
}
// Explicitly preregistered scenario expectations: no generic claim that all worlds should be Earth-like.
export function evaluatePairs(plan,observations){
  if(!plan||!validId(plan.id)||!sha(plan.revision)||!validId(plan.metric)||!['increase','decrease'].includes(plan.direction)||!finite(plan.minEffect)||plan.minEffect<0||!Array.isArray(plan.seeds)||!plan.seeds.length||new Set(plan.seeds).size!==plan.seeds.length||!plan.seeds.every(Number.isSafeInteger)||!Number.isSafeInteger(plan.minSupporting)||plan.minSupporting<1||plan.minSupporting>plan.seeds.length||!Number.isSafeInteger(plan.steps)||plan.steps<1||!validId(plan.intervention)||!validId(plan.fixture)||!validId(plan.environment))throw Error('invalid preregistered plan');
  const planHash=hash(plan),rows=[],effects=[];const seen=new Map();
  if(!Array.isArray(observations))throw Error('observations must be an array');
  for(const o of observations){if(!o||!plan.seeds.includes(o.seed)||!['control','intervention'].includes(o.arm)){rows.push(row('pair.unexpected','fail','unexpected observation'));continue;}const key=`${o.seed}:${o.arm}`;if(seen.has(key))rows.push(row('pair.duplicate','fail',key));else seen.set(key,o);}
  for(const seed of plan.seeds){const a=seen.get(`${seed}:control`),b=seen.get(`${seed}:intervention`);if(!a||!b){rows.push(row('pair.'+seed,'incomplete','missing arm'));continue;}
    const valid=[a,b].every(o=>o.planHash===planHash&&o.revision===plan.revision&&o.steps===plan.steps&&o.fixture===plan.fixture&&o.environment===plan.environment&&validId(o.startFingerprint)&&validId(o.endFingerprint)&&o.health==='pass')&&a.startFingerprint===b.startFingerprint&&a.intervention==='none'&&b.intervention===plan.intervention;
    if(!valid){rows.push(row('pair.'+seed,'fail','unmatched initial state, protocol, or health'));continue;}
    const x=a.metrics?.[plan.metric],y=b.metrics?.[plan.metric];if(!finite(x)||!finite(y)){rows.push(row('pair.'+seed,'incomplete','metric missing'));continue;}
    const delta=y-x;if(!finite(delta)){rows.push(row('pair.'+seed,'fail','nonfinite delta'));continue;}
    const signed=plan.direction==='increase'?delta:-delta;
    effects.push({seed,control:x,intervention:y,delta,relative:x!==0?delta/Math.abs(x):null,supports:signed>0&&signed>=plan.minEffect});rows.push(row('pair.'+seed,'pass','matched evidence'));
  }
  const supporting=effects.filter(e=>e.supports).length;
  const verdict=outcome(rows);
  // Hypothesis is an exploratory conclusion, not a production acceptance gate.
  return {planHash,evidenceStatus:verdict,hypothesis:verdict!=='pass'?'undetermined':supporting>=plan.minSupporting?'supported-in-sample':'not-supported-in-sample',supporting,planned:plan.seeds.length,effects,meanDelta:mean(effects.map(e=>e.delta)),medianDelta:median(effects.map(e=>e.delta)),checks:rows};
}
export {hash as planFingerprint};
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  try{const [mode,file,other]=process.argv.slice(2);const data=JSON.parse(fs.readFileSync(file,'utf8'));const r=mode==='planet'?inspectPlanet(data):mode==='series'?inspectSeries(data):mode==='pairs'?evaluatePairs(data,JSON.parse(fs.readFileSync(other,'utf8'))):(()=>{throw Error('mode: planet|series|pairs');})();console.log(JSON.stringify(r,null,2));const s=r.status??r.evidenceStatus;process.exitCode=s==='pass'?0:s==='fail'?1:2;}catch(e){console.error(e.message);process.exitCode=1;}
}
