// WORLD-PERSISTENCE-001 R3: synthetic, fixed local metric grid. Research only.
import {createHash} from 'node:crypto';
const assert=(b,m)=>{if(!b)throw Error(m)};
const int=Number.isSafeInteger, finite=Number.isFinite;
const token=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{1,80}$/.test(x);
const digest=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const MAX_CELLS=65536, MAX_WORK=5_000_000;
export const RULES=Object.freeze({roadSlope:0.12,houseSlope:0.18,farmSlope:0.10,freeboard:0.5});
export function terrain({width,height,step=4,waterLevel=0,elevation,water,revision}){
  assert(int(width)&&int(height)&&width>=4&&height>=4&&width*height<=MAX_CELLS&&finite(step)&&step>0&&finite(waterLevel)&&token(revision),'invalid terrain metadata');
  const n=width*height;
  assert(Array.isArray(elevation)&&elevation.length===n&&elevation.every(finite)&&Array.isArray(water)&&water.length===n&&water.every(x=>typeof x==='boolean'),'invalid terrain fields');
  const t={width,height,step,waterLevel,revision,elevation:[...elevation],water:[...water]};
  return Object.freeze({...t,elevation:Object.freeze(t.elevation),water:Object.freeze(t.water),fingerprint:digest(t)});
}
const xy=(t,k)=>[k%t.width,Math.floor(k/t.width)];
const idx=(t,x,y)=>x>=0&&x<t.width&&y>=0&&y<t.height?y*t.width+x:-1;
const neighbors=(t,k)=>{const [x,y]=xy(t,k);return [[x-1,y],[x+1,y],[x,y-1],[x,y+1]].map(([a,b])=>idx(t,a,b)).filter(v=>v>=0).sort((a,b)=>a-b)};
const dry=(t,k)=>!t.water[k]&&t.elevation[k]>=t.waterLevel+RULES.freeboard;
const edgeSlope=(t,a,b)=>Math.abs(t.elevation[a]-t.elevation[b])/t.step;
function roadOK(t,k){return dry(t,k)&&neighbors(t,k).every(n=>!dry(t,n)||edgeSlope(t,k,n)<=RULES.roadSlope+1e-9)}
function cells(t,b){if(!b||!['x','y','w','h'].every(k=>int(b[k]))||b.x<0||b.y<0||b.w<=0||b.h<=0||b.x+b.w>t.width||b.y+b.h>t.height)return null;let out=[];for(let y=b.y;y<b.y+b.h;y++)for(let x=b.x;x<b.x+b.w;x++)out.push(idx(t,x,y));return out;}
function suitability(t,kind,ks){const limit=kind==='house'?RULES.houseSlope:RULES.farmSlope;if(!ks||!ks.every(k=>dry(t,k)))return false;const set=new Set(ks);return ks.every(k=>neighbors(t,k).every(n=>!set.has(n)||edgeSlope(t,k,n)<=limit+1e-9));}
const footprint=kind=>kind==='house'?[2,2]:[3,3];
const corridor=(t,root,k)=>{const [x,y]=xy(t,k),[rx,ry]=xy(t,root);return (x-rx)%5===0||(y-ry)%5===0};
const zone=(t,root,k)=>{const [x,y]=xy(t,k),[rx,ry]=xy(t,root);return Math.abs(Math.floor((x-rx)/5)+Math.floor((y-ry)/5))%2===0?'house':'farm'};
const key=(s,kind,n)=>`${s.worldId}/${s.settlementId}/${kind}/${n}`;
function occupied(t,s){const a=new Uint8Array(t.width*t.height);for(const k of s.roads)a[k]=1;for(const p of s.parcels){for(const k of cells(t,p.box)??[]){assert(!a[k],'overlapping occupancy');a[k]=p.kind==='house'?2:3;}}return a;}
export function createPlan(t,{worldId,settlementId,root}){
  assert(token(worldId)&&token(settlementId)&&int(root)&&root>=0&&root<t.width*t.height&&roadOK(t,root),'invalid namespace or root road');
  return {schema:'wpi-r3-plan-1',worldId,settlementId,terrainFingerprint:t.fingerprint,root,seq:0,year:0,roads:[root],parcels:[]};
}
export function validate(t,s){
  assert(s?.schema==='wpi-r3-plan-1'&&token(s.worldId)&&token(s.settlementId)&&s.terrainFingerprint===t.fingerprint,'invalid plan or terrain revision mismatch');
  assert(int(s.seq)&&s.seq>=0&&int(s.year)&&s.year>=0&&Array.isArray(s.roads)&&Array.isArray(s.parcels)&&s.parcels.length===s.seq,'invalid plan counts');
  const roads=new Set(s.roads);assert(roads.size===s.roads.length&&roads.has(s.root)&&s.roads.every(k=>int(k)&&k>=0&&k<t.width*t.height&&roadOK(t,k)&&corridor(t,s.root,k)),'invalid roads');
  const reached=new Set([s.root]),queue=[s.root];for(let i=0;i<queue.length;i++)for(const n of neighbors(t,queue[i]))if(roads.has(n)&&!reached.has(n)){reached.add(n);queue.push(n)}
  assert(reached.size===roads.size,'disconnected roads');
  const ids=new Set();for(const p of s.parcels){assert(p&&['house','farm'].includes(p.kind)&&int(p.ordinal)&&p.ordinal>0&&p.ordinal<=s.seq&&!ids.has(p.ordinal)&&p.id===key(s,p.kind,p.ordinal)&&p.provenance==='proposed-r3-synthetic','invalid parcel identity or provenance');ids.add(p.ordinal);
    const [w,h]=footprint(p.kind),ks=cells(t,p.box);assert(p.box?.w===w&&p.box?.h===h&&suitability(t,p.kind,ks)&&ks.every(k=>!corridor(t,s.root,k)&&zone(t,s.root,k)===p.kind),'invalid parcel terrain or footprint');
    assert(int(p.created)&&p.created>=0&&p.created<=s.year&&['active','vacant','ruin'].includes(p.state),'invalid parcel lifecycle');
    assert(p.kind==='house'||p.state==='active','farm lifecycle unsupported');
    assert(ks.some(k=>neighbors(t,k).some(n=>roads.has(n))),'parcel lacks road frontage');
  }occupied(t,s);return true;
}
export function save(t,s){validate(t,s);return JSON.stringify(s)}
export function restore(t,text){const s=JSON.parse(text);validate(t,s);return s}
// All road/lot choices are deterministic; no camera, LOD or legacy house ordinals.
// Work budget counts candidate examinations, not wall-clock time or all CPU operations.
export function expand(t,before,{houses=0,farms=0,year=before.year,workLimit=MAX_WORK,roadLimit=256}={}){
  validate(t,before);assert([houses,farms,year,workLimit,roadLimit].every(int)&&houses>=0&&farms>=0&&houses+farms<=4096&&year>=before.year&&workLimit>=0&&workLimit<=MAX_WORK&&roadLimit>=0&&roadLimit<=MAX_CELLS,'invalid expansion request');
  const s=structuredClone(before),a=occupied(t,s),roads=new Set(s.roads),report={requested:{house:houses,farm:farms},placed:{house:0,farm:0},roadsAdded:0,examined:0,reason:'complete'};
  s.year=year;let exhausted=false;const spend=()=>{if(report.examined>=workLimit){exhausted=true;return false}report.examined++;return true};
  const [rx,ry]=xy(t,s.root);
  function find(kind){const [w,h]=footprint(kind);let best=null;
    for(let y=0;y<=t.height-h;y++)for(let x=0;x<=t.width-w;x++){
      if(!spend())return null;const box={x,y,w,h},ks=cells(t,box);if(ks.some(k=>a[k]||corridor(t,s.root,k)||zone(t,s.root,k)!==kind)||!suitability(t,kind,ks))continue;
      if(!ks.some(k=>neighbors(t,k).some(n=>roads.has(n))))continue;
      const distance=Math.abs(x+(w-1)/2-rx)+Math.abs(y+(h-1)/2-ry);
      // Houses favor the core; fields prefer a ring further out, without moving existing uses.
      const score=kind==='house'?distance:Math.abs(distance-8);
      if(!best||score<best.score)best={box,ks,score};
    }return best;
  }
  function extendRoad(kind){let best=null;const [w,h]=footprint(kind);const frontier=new Set();
    for(const k of roads)for(const n of neighbors(t,k))if(!a[n]&&corridor(t,s.root,n))frontier.add(n);
    for(const k of [...frontier].sort((a,b)=>a-b)){
      if(!spend())return null;if(!roadOK(t,k))continue;const [x,y]=xy(t,k);
      // Prefer a frontier cell that creates frontage for a suitable vacant footprint.
      let potential=0;for(let by=y-h;by<=y+1;by++)for(let bx=x-w;bx<=x+1;bx++){
        if(!spend())return null;const ks=cells(t,{x:bx,y:by,w,h});if(!ks||ks.includes(k)||ks.some(v=>a[v]||corridor(t,s.root,v)||zone(t,s.root,v)!==kind)||!suitability(t,kind,ks))continue;
        if(ks.some(v=>neighbors(t,v).includes(k)))potential++;
      }const distance=Math.abs(x-rx)+Math.abs(y-ry);const score=potential*10000-distance;
      if(!best||score>best.score)best={k,score};
    }return best?.k??null;
  }
  outer:for(const kind of ['house','farm'])while(report.placed[kind]<report.requested[kind]){
    const lot=find(kind);if(exhausted){report.reason='work-budget';break outer}
    if(lot){const ordinal=++s.seq,p={id:key(s,kind,ordinal),ordinal,kind,box:lot.box,created:year,state:'active',provenance:'proposed-r3-synthetic'};s.parcels.push(p);for(const k of lot.ks)a[k]=kind==='house'?2:3;report.placed[kind]++;continue;}
    if(report.roadsAdded>=roadLimit){report.reason='road-budget';break outer}
    const k=extendRoad(kind);if(exhausted){report.reason='work-budget';break outer}if(k===null){report.reason='no-road-frontier';break outer}
    roads.add(k);s.roads.push(k);a[k]=1;report.roadsAdded++;
  }
  report.unmet={house:houses-report.placed.house,farm:farms-report.placed.farm};validate(t,s);return {plan:s,report};
}
export function transition(t,before,{id,state,year=before.year}){validate(t,before);assert(int(year)&&year>=before.year,'nonmonotonic year');const s=structuredClone(before),p=s.parcels.find(p=>p.id===id);assert(p?.kind==='house','unknown house parcel');assert(({active:['vacant'],vacant:['active','ruin'],ruin:['active']})[p.state].includes(state),'invalid lifecycle');p.state=state;s.year=year;validate(t,s);return s;}
export function project(t,s,{lod='near'}={}){validate(t,s);assert(['near','far'].includes(lod),'invalid lod');return {provenance:'proposed-r3-synthetic',roads:[...s.roads],parcels:s.parcels.map(p=>({id:p.id,kind:p.kind,state:p.state,box:{...p.box},representation:lod==='near'?'footprint':'proxy'}))};}
// A changed terrain is a conflict report, never silent relocation or an authorized migration.
export function auditTerrainChange(oldT,newT,s){validate(oldT,s);assert(oldT.width===newT.width&&oldT.height===newT.height&&oldT.step===newT.step,'incompatible grid');return {old:oldT.fingerprint,next:newT.fingerprint,roadConflicts:s.roads.filter(k=>!roadOK(newT,k)),parcelConflicts:s.parcels.filter(p=>!suitability(newT,p.kind,cells(newT,p.box))).map(p=>p.id),requiresExplicitReconciliation:oldT.fingerprint!==newT.fingerprint};}
export function metricBox(t,b){return {x:b.x*t.step,y:b.y*t.step,width:b.w*t.step,height:b.h*t.step};}
