// T53. No camera, browser, world timer or GL context needed.
import assert from 'node:assert/strict';
import * as T from '../../vendor/three/three.module.min.js';
import G from '../../life-growth.js';
import {habitats} from '../../life/habitat.mjs';
import {createCreatureLayer} from '../../life/creatures.mjs';

const W=12,H=6,N=W*H,k=2*W;
const field=n=>Array(N).fill(n);
const p={W,H,N,p:{seed:1,ocean:.6,geo:0},step_:48,life:true,
  elev:field(-2),ice:field(0),Ts:field(20),veg:field(.8),soil:field(.85),
  cloud:field(.1),curU:Array(H).fill(1),animals:[],settlements:[]};
p.elev[k]=2;
const world={planet:p,home:true,claimed:true},host=habitats(G);
host.start({bodies:[world]});
assert.equal(host.location(p),k);
const group=new T.Group(),layer=createCreatureLayer(host);
let lift=0;
const ctx={THREE:T,P:p,level:'region',focus:k,radius:2,group,tier:'high',h:.63,
  phone:false,fade:1,triBudget:768,budget:{},
  heightAt(i,j){return p.elev[j*W+i];},
  cellToLocal(i,j){
    assert(Number.isInteger(i)&&i>=0&&i<W&&Number.isInteger(j)&&j>=0&&j<H);
    return {x:((i-this.focus%W+W*1.5)%W-W/2)*44/9,y:lift-3,z:(j-Math.floor(this.focus/W))*44/9};
  }};
function check(){
  const info=layer.info();
  const visible=group.children.filter(m=>m.visible);
  assert(visible.every(m=>m.isInstancedMesh));
  assert.equal(new Set(visible.map(m=>m.userData.lineage)).size,visible.length);
  assert.equal(info.draws,visible.length);
  let instances=0,tris=0,bytes=0;
  for(const m of group.children){
    const {position,color}=m.geometry.attributes;
    bytes+=position.array.byteLength+color.array.byteLength+m.instanceMatrix.array.byteLength;
    assert(m.instanceMatrix.array.every(Number.isFinite));
    if(!m.visible)continue;
    assert(m.count>0);
    tris+=m.count*position.count/3;instances+=m.count;
    assert.equal(m.material.opacity,ctx.fade*(m.userData.familyPass?1:1-(ctx.handoff??0)));
  }
  assert.equal(info.instances,instances);
  assert.equal(info.bytes,bytes);
  assert.equal(info.tris,tris);
  assert(tris<=ctx.triBudget&&tris<=(ctx.budget.tris??40000));
  assert(instances<=Math.min(ctx.budget.instances??32,ctx.phone||ctx.tier==='low'?12:32));
  assert(visible.length<=Math.min(6,ctx.budget.draws??6));
  assert(bytes<=(ctx.budget.gpuMiB??8)*1048576);
  assert.deepEqual(info.ids,[]);
  return info;
}
const run=(dt=.016)=>{layer.frame(ctx,{planet:p},dt);return check();};
const transforms=()=>group.children.map(m=>[m.name,...m.instanceMatrix.array]);
const key=()=>JSON.stringify([p,host.snapshot(p)]);
const initial=key();
layer.build(ctx);
assert.equal(check().draws,3);
assert.equal(new Set(group.children.map(m=>String(m.geometry.attributes.position.array))).size,3);
assert.equal(new Set(group.children.map(m=>String(m.geometry.attributes.color.array))).size,3);
const first=transforms();
for(const handoff of [.25,.5,.75,1,.75,.5,.25,0]){
  ctx.handoff=handoff;
  assert.equal(run().draws,3);
  for(const [i,m] of group.children.entries()){
    const a=m.instanceMatrix.array;
    const size=Math.hypot(a[0],a[1],a[2]);
    assert(m.userData.familyPass&&size>.299&&size<1);
    if(handoff===1){
      assert(Math.abs(size-.30)<1e-5);
      assert(Math.abs(Math.hypot(a[12],a[14])-.94)<1e-5);
    }
  }
}
assert.deepEqual(transforms(),first);
const stable=group.children.slice();
run();assert.deepEqual(transforms(),first);assert.equal(key(),initial);
assert(stable.every(m=>group.children.includes(m)));
lift=2;run();assert(Math.abs(transforms()[0][14]-first[0][14]-2)<1e-5);
lift=0;run();assert.deepEqual(transforms(),first);
assert.equal(layer.pick(null,0,0),null);

const totals=new Set();
for(let t=0;t<96;t++){
  p.step_++;host.advance(world);
  const before=key(),info=run(),residents=host.read(p).residents;
  assert.equal(info.abundance,residents.length);
  totals.add(info.abundance);
  for(let line=0;line<3;line++){
    const expected=residents.filter(a=>a.line===line).length;
    assert.equal(info.lineages.find(a=>a.key==='family/'+line)?.count??0,expected);
  }
  assert.equal(key(),before);
}
assert(totals.has(3)&&totals.has(6));
const sum=host.counts(p);sum[0]=1234;assert.notEqual(host.counts(p)[0],1234);

// Place a land lineage at the centre and across the date line. One
// occupied water cell and one distant cell must not become land clusters.
const animal=(id,land=true)=>({id,color:[82,138,92],land,L:{size:1,limbs:2},cover:field(0)});
const west=k+W-1;
const a=animal(41);
for(const i of [k,west,k+1,k+5])a.cover[i]=.6;
p.elev[west]=p.elev[k+5]=2;
p.animals.push(a);p.step_++;
const find=info=>info.lineages.find(v=>v.key==='animal/41');
assert.deepEqual(find(run()),{key:'animal/41',cells:2,count:12,shown:2});
const mesh=group.children.find(m=>m.userData.lineage==='animal/41');
assert(Math.abs(mesh.instanceMatrix.array[12]-mesh.instanceMatrix.array[28]-44/9)<1e-5);
const still=key(),prior=mesh.instanceMatrix.array.slice(),scale=m=>Math.hypot(...m.instanceMatrix.array.slice(0,3));
const small=scale(mesh);
for(let i=0;i<12;i++)run(.08);
assert.notDeepEqual(mesh.instanceMatrix.array,prior);
assert.equal(key(),still);
for(const h of [.269,.921,.27,.92]){
  ctx.h=h;run();assert.equal(mesh.visible,h>=.27&&h<=.92);
}
ctx.h=.63;run();
const walker=mesh.instanceMatrix.array[13];
ctx.h=.315;ctx.handoff=.5;run();
assert.equal(mesh.material.opacity,.5);
assert(group.children.some(m=>m.userData.familyPass&&m.material.opacity===1));
ctx.h=.27;ctx.handoff=1;run();assert(!mesh.visible);
ctx.h=.63;ctx.handoff=0;run();assert(mesh.visible);
a.L.limbs=3;p.step_++;run();
const flock=group.children.find(m=>m.userData.lineage==='animal/41');
assert(flock.instanceMatrix.array[13]>walker+.5);
const air=flock.instanceMatrix.array.slice();
run(.1);assert.notDeepEqual(flock.instanceMatrix.array,air);
a.L.limbs=2;p.step_++;
a.cover[west]=0;p.step_++;
assert.equal(find(run()).cells,1);
p.settlements.push({k,sp:41,tier:2});p.step_++;
assert.equal(find(run()).count,14);
assert(scale(group.children.find(m=>m.userData.lineage==='animal/41'))>small);
ctx.focus=k+5;assert.equal(run().abundance,0);
assert.equal(find(run()).count,6);
ctx.focus=0;ctx.radius=2;
const sea=animal(5,false);sea.cover.fill(.4);p.animals=[sea];p.step_++;
assert.equal(run().lineages.find(r=>r.key==='animal/5').cells,13);
ctx.radius=12;ctx.phone=true;
const crowded=run();
assert.equal(crowded.lineages.find(r=>r.key==='animal/5').cells,N-3);
assert.equal(crowded.instances,12);
ctx.phone=false;assert.equal(run().instances,32);
ctx.tier='low';assert.equal(run().instances,12);ctx.tier='high';
p.animals=Array.from({length:10},(_,id)=>({...sea,id}));p.step_++;
const before=key();
assert.equal(run().draws,6);
const order=transforms();
p.animals.reverse();p.step_++;run(0);assert.deepEqual(transforms(),order);
p.animals.reverse();p.step_--;assert.equal(key(),before);
for(const n of [0,1,7,8,15,16,23,24,48,60,72,144,256,768]){
  ctx.triBudget=n;const info=run();
  assert.equal(info.draws,Math.min(6,Math.floor(n/8)));
}
for(const budget of [{draws:0},{instances:0},{tris:7},{gpuMiB:0},{gpuMiB:.003},{instances:2},{draws:2,tris:50}]){
  ctx.budget=budget;run();
}
ctx.budget={};ctx.fade=.5;run();
const held=group.children.slice(),retained=layer.info().bytes;
const paused=transforms();
let released=0;
for(const m of group.children)for(const asset of [m,m.geometry,m.material])
  asset.addEventListener('dispose',()=>released++);
for(let i=0;i<24;i++){
  ctx.fade=0;
  const hidden=run();
  assert.equal(hidden.draws,0);assert.equal(hidden.bytes,retained);
  assert(group.children.every(m=>!m.visible));
  ctx.fade=1;run(0);assert.deepEqual(transforms(),paused);
  assert(held.every((m,j)=>m===group.children[j]));
  assert.equal(released,0);
}
layer.dispose();layer.dispose();assert.equal(released,18);assert.equal(group.children.length,0);
assert.equal(key(),before);
console.log('PASS T53 census, coverage, wrap, poles, camera motion, deterministic ordering, caps, disposal');
