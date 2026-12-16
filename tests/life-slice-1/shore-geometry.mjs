import assert from 'node:assert/strict';
import G from '../../life-growth.js';
import * as T from '../../vendor/three/three.module.min.js';
import S from '../../vis3d-surface-core.js';
import {grownBody} from '../../life/programs.mjs';
import {growthSource} from '../../life/programs.mjs';
import {appearance} from '../../life/appearance.mjs';
import {lattice,latticeCost} from '../../life/lattice.mjs';
import {createCreatureLayer} from '../../life/creatures.mjs';
import {nursery} from '../../life/nursery.mjs';
import {select,observe,inheritance} from '../../life/subjects.mjs';

const p={W:144,H:72,N:10368,elev:new Float32Array(10368),p:{geo:0}};
for(let k=0;k<p.N;k++)p.elev[k]=(k%p.W)*13+Math.floor(k/p.W)*7-200;
const k=30*p.W;
for(const d of [32,48,64]){
  const win=S.terrainWindow(p,k,d);
  assert.equal(win.n,d+1);
  assert.equal(win.centre,S.worldY(p.elev[k]));
  for(const [x,z] of [[0,0],[.5,1.5],[-4.5,4.5],[4.5,-4.5]]){
    const point=S.cellToLocal(win,p.W,x,30+z);
    assert(Math.abs(point.x-x*44/9)<1e-6);
    assert(Math.abs(point.z-z*44/9)<1e-6);
    if(!x&&!z)assert(Math.abs(point.y-win.centre)<1e-6);
  }
  for(const [i,j] of [[0,0],[d/2,d/2],[d,d/4]]){
    const v=S.heightAtCell(p,(i/d-.5)*9,30+(j/d-.5)*9);
    assert(Math.abs(win.metres[j*win.n+i]-v)<1e-3);
  }
  assert(Math.abs(S.cellToLocal(win,p.W,143,30).x+44/9)<1e-6);
  const positions=new Float32Array(win.n*win.n*3);
  for(let i=0;i<win.n**2;i++)positions[3*i+1]=i;
  const along=S.cellToLocal(win,p.W,.25*9/d,30+.5*9/d,positions);
  assert(Math.abs(along.y-((d/2+.5)*win.n+d/2+.25))<1e-6);
}

let builds=0,highest=0;
for(let line=0;line<3;line++)for(let age=0;age<=32;age++){
  const {zones}=grownBody(G,age,line);
  for(const tier of ['focus','near','far']){
    const g=lattice(zones,tier,appearance(growthSource(line))),cost=latticeCost(zones.length,tier);
    const {position:x,index,site}=g;
    assert.equal(x.length,3*cost.vertices);
    assert.equal(index.length,3*cost.triangles);
    assert.equal(new Set(site).size,zones.length);
    assert(x.every(Number.isFinite));
    assert(g.top>g.bottom&&g.maxX>g.minX&&g.depth>0);
    highest=Math.max(highest,cost.triangles);
    const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();
    const edges=new Map();
    for(let i=0;i<index.length;i+=3){
      const u=index[i],v=index[i+1],w=index[i+2];
      assert(site[u]===site[v]&&site[v]===site[w]);
      for(const [first,last] of [[u,v],[v,w],[w,u]]){
        const key=Math.min(first,last)*65536+Math.max(first,last);
        edges.set(key,(edges.get(key)||0)+(first<last?1:-1));
      }
      a.fromArray(x,3*u);b.fromArray(x,3*v);c.fromArray(x,3*w);
      assert(b.sub(a).cross(c.sub(a)).lengthSq()>1e-12);
    }
    for(const n of edges.values())assert.equal(n,0);
    builds++;
  }
}
assert.throws(()=>latticeCost(129,'focus'));
const n=nursery({G,world:1,region:k});
const host={location:()=>k,revision:n.revision,read:n.view,abundance:n.abundance,counts:n.counts};
const ctx={THREE:T,level:'ground',group:new T.Group(),h:.14,fade:1,tier:'high',
  cellToLocal(i,j){return {x:i*44/9,y:.12,z:(j-30)*44/9};},budget:{}};
const layer=createCreatureLayer(host);
layer.build(ctx);
const now=()=>layer.frame(ctx,{planet:p},1/60);
const first=n.state();now();
assert.deepEqual(n.state(),first);
assert.equal(layer.info().instances,3);
assert.equal(ctx.group.children.length,2);
const geometry=ctx.group.children[0].geometry;
assert.equal(geometry.attributes.finish.array.byteLength,94208);
const identityLooks=observe(p,host).frame.residents.map(a=>a.look);
for(const handoff of [1,.85,.6,.3,0]){
  ctx.handoff=handoff;now();
  assert.equal(layer.info().instances,3);
  assert(ctx.group.children[0].visible&&ctx.group.children[0].userData.familyPass);
  assert(geometry.attributes.position.array.every(Number.isFinite));
  if(handoff===1)assert.equal(ctx.group.children[1].material.uniforms.fade.value,0);
}
const a=geometry.attributes.position.array.slice();
now();
assert(!a.every((v,i)=>v===geometry.attributes.position.array[i]));
assert.deepEqual(n.state(),first);
assert.equal(select(p,3,'missing',host),false);
assert.match(inheritance(observe(p,host).subject),/Founder/);
assert.equal(inheritance({parent:4,edit:null}),'From #4 · Copied the parent’s program');
assert.match(inheritance({parent:1,edit:{changed:true,rule:0,kind:'growth',before:2,after:4}}),/From #1 · Rule 1 changed growth from 2 to 4/);
assert.equal(select(p,2,'0',host),true);
now();assert.equal(layer.info().ids[0],2);
assert.deepEqual(observe(p,host).frame.residents.map(a=>a.look),identityLooks);
let peak=0,rig=0,counts=0;
for(let i=0;i<144;i++){
  const w={current:0,delta:3,supply:[295,2140*65536,256*400]};
  n.step(w);now();
  const info=layer.info();
  const visible=n.view().residents.map(r=>r.id);
  assert.deepEqual(info.ids.slice().sort((a,b)=>a-b),visible);
  assert(info.tris<=40000&&info.bytes<=8*1024**2&&info.draws<=2);
  assert(info.rig+info.bytes<8*1024**2);
  peak=Math.max(peak,info.tris);rig=Math.max(rig,info.rig);counts=Math.max(counts,info.instances);
  if(i===47){
    assert(!info.ids.includes(2));assert.equal(observe(p,host).site,null);
    assert(!select(p,2,null,host));
  }
  assert(geometry.attributes.position.array.every(Number.isFinite));
}
assert.equal(counts,6);
let paid=0;
for(const m of ctx.group.children)for(const owned of [m.geometry,m.material])owned.addEventListener('dispose',()=>paid++);
const allocated=ctx.group.children.reduce((s,m)=>{
  const g=m.geometry;
  return s+g.index.array.byteLength+Object.values(g.attributes).reduce((a,k)=>a+k.array.byteLength,0);
},0);
assert.equal(allocated,layer.info().bytes);
ctx.tier='low';ctx.level='region';now();
assert.equal(layer.info().instances,n.counts().filter(Boolean).length);
assert.equal(layer.info().abundance,3);assert.equal(layer.info().ids.length,0);
assert.equal(paid,4);
ctx.level='ground';
for(const [budget,draws] of [[{draws:1},1],[{draws:0},0],[{tris:1},0],[{instances:0},0],[{gpuMiB:.01},0]]){
  ctx.budget=budget;now();assert.equal(layer.info().draws,draws);
  if(!draws)assert(ctx.group.children.every(m=>!m.visible));
}
ctx.budget={};now();assert.equal(layer.info().instances,3);
ctx.fade=0;now();assert.equal(layer.info().instances,0);
layer.dispose();layer.dispose();assert.equal(ctx.group.children.length,0);assert.equal(paid,4);
console.log('PASS 9-cell footprint at 3 resolutions, wraps, contact height,',builds,'closed lattices, 144 animated steps',
  {highest,peak,rig,allocated,counts,disposed:paid});
