import assert from 'node:assert/strict';
import G from '../../life-growth.js';
import {grownBody} from '../../life/programs.mjs';
import {coatGeometry,pickSite,mark} from '../../life/coat.mjs';
import {pack,buffers,boundsOf} from '../../life/pack.mjs';
import {shadowMap} from '../../life/shadow.mjs';
import {atlasBuilder,transferable} from './atlas-builder.mjs';
import {threshold,limit,brood} from './descent.mjs';
import * as T from '../../vendor/three/three.module.min.js';

const build=atlasBuilder(G);
const stats={packets:0,maxTriangles:0,maxGeometry:0,maxTransfer:0,tiers:{},fallback:{},retries:0};
function check(input){
  const packet=build(input);
  const list=transferable(packet);
  const count=list.reduce((s,b)=>s+b.byteLength,0);
  assert.equal(new Set(list).size,list.length);
  const record=structuredClone(packet,{transfer:list});
  assert(list.every(b=>b.byteLength===0));
  const {body,mesh,shadow}=record;
  const g=coatGeometry(mesh,body);
  const {site,marked,access,finishCode}=g.attributes;
  assert(site.count&&new Set(site.array).size===body.zones.length);
  assert.equal(access.count,site.count);
  assert.equal(finishCode.count,site.count);
  if(mesh.tier!=='branches'){
    assert.equal(g.userData.bytes,mesh.bytes+site.count);
    assert.equal(buffers(mesh).reduce((n,b)=>n+b.byteLength,0),mesh.bytes);
    assert.equal(count,mesh.bytes+shadow.n**2);
    assert(!!shadow.data.some(v=>v>0));
    assert(!shadow.data.some((v,i)=>v&&(i%shadow.n===0||i%shadow.n===shadow.n-1||i<shadow.n||i>=shadow.n**2-shadow.n)));
  }
  mark(g,0,[1]);
  assert(marked.array.every((x,i)=>x===(site.getX(i)<2?site.getX(i)+1:0)));
  const hit=g.index.array;
  const p=new T.Vector3().fromBufferAttribute(g.attributes.position,hit[0]);
  assert.equal(pickSite({object:new T.Mesh(g),point:p,face:{a:hit[0],b:hit[1],c:hit[2]}}),site.getX(hit[0]));
  stats.maxTriangles=Math.max(stats.maxTriangles,g.index.count/3);
  stats.maxGeometry=Math.max(stats.maxGeometry,g.userData.bytes);
  stats.maxTransfer=Math.max(stats.maxTransfer,count);
  stats.packets++;
  const tier=mesh.tier;
  stats.tiers[tier]=(stats.tiers[tier]??0)+1;
  for(const {reason} of mesh.attempts){
    stats.fallback[reason]=(stats.fallback[reason]??0)+1;
    stats.retries++;
  }
  g.dispose();
  return record;
}
for(const variant of [0,1,2]){
  const adult=grownBody(G,32,variant);
  for(let age=0;age<=32;age++)check({variant,age,small:age%2===1});
  for(const site of adult.zones){
    check({variant,path:site.path,mode:'wound'});
    if(site.parent)check({variant,path:site.path,mode:'extend'});
  }
  for(let generation=1;generation<=limit;generation++){
    for(let slot=0;slot<brood;slot++){
      const q=check({variant,gap:threshold[variant],seed:1,generation,slot});
      assert.equal(q.trial.child.id,(generation-1)*brood+slot+1);
      assert.equal(q.trial.chain.length,generation+1);
      if(slot===0){
        const parent=check({...q.input,parent:true});
        assert.deepEqual(q.trial,parent.trial);
        assert.deepEqual(q.diff.changed.length,parent.diff.changed.length);
      }
    }
  }
}
const a=grownBody(G),b=grownBody(G,32,1);
const m=pack(a);
assert.throws(()=>coatGeometry(m,b),/stale/);
const x=structuredClone(a);
x.zones[1].tissue.fill(0);
const blocked=pack(x);
assert.equal(blocked.tier,'branches');
assert.deepEqual(blocked.attempts,[{tier:'focus',reason:'disconnected growth sites'}]);
const g=coatGeometry(blocked,x);
assert(!g.attributes.site.array.includes(1));
assert.equal(new Set(g.attributes.site.array).size,x.zones.length-1);
const data={index:g.index.array,position:g.attributes.position.array,bounds:boundsOf(g.attributes.position.array)};
assert(shadowMap(data).data.some(Boolean));
g.dispose();
assert.throws(()=>pack(a,'not-a-tier'),/unknown/);
const tiny=pack(a,'focus',{bytes:512});
assert.equal(tiny.tier,'branches');
assert.throws(()=>coatGeometry(tiny,a),/budget/);
assert.throws(()=>coatGeometry(m,a,m.bytes),/budget/);
assert.equal(pack(a,'focus',{triangles:7000}).tier,'near');
assert.throws(()=>coatGeometry(pack(a,'focus',{triangles:3}),a),/budget/);
assert.equal(build({variant:1,seed:1,gap:9,generation:3,slot:3}).mesh.tier,'near');
console.log(JSON.stringify(stats));
console.log('PASS age sequence, every adult site intervention and 288 offspring with parent replays, exact transfer, shadows, explicit branch fallback');
