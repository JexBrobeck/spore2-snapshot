import assert from 'node:assert/strict';
import G from '../../life-growth.js';
import {surface} from '../../life/body.mjs';
import {specimen} from './fixture.mjs';

const b=specimen(G),before=structuredClone(b),stats=[];
assert(!b.dead && b.zones.length>20);
for(const tier of ['focus','near','far']){
  const g=surface(b,tier),s=g.userData;
  assert.equal(s.zones,b.zones.length);
  assert.equal(s.edges,b.zones.length-1);
  for(const a of Object.values(g.attributes))assert(a.array.every(Number.isFinite));
  assert(g.index.array.every(i=>i<g.attributes.position.count));
  assert.equal(s.triangles,g.index.count/3);
  assert.equal(s.bytes,g.index.array.byteLength+Object.values(g.attributes).reduce((x,a)=>x+a.array.byteLength,0));
  assert.deepEqual(surface(b,tier).attributes.position.array,g.attributes.position.array);
  stats.push(s);
  g.dispose();
}
assert.deepEqual(b,before);
const [focus,near,far]=stats;
for(const [n,m,t,bytes] of [[7,32,240000,48*1024**2],[3,12,90000,16*1024**2]]){
  const total=key=>focus[key]+n*near[key]+m*far[key];
  console.log({instances:1+n+m,triangles:total('triangles'),bytes:total('bytes')});
  assert(total('triangles')<t && total('bytes')<bytes);
}
const [a,c]=b.zones.slice(1,3);
a.links.push(c.path);c.links.push(a.path);
assert.equal(surface(b).userData.edges,b.zones.length);
a.tissue.fill(0);
assert.equal(surface(b).userData.zones,b.zones.length-1);
assert.equal(surface(b).userData.edges,b.zones.length-3);
for(const z of b.zones)z.tissue.fill(0);
assert.equal(surface(b).index.count,0);
const cut=structuredClone(before);
for(const z of cut.zones)G.release(cut,z,2,z.tissue[2]);
assert(surface(cut).userData.triangles<focus.triangles);
assert(surface(cut).boundingSphere.radius!==surface(before).boundingSphere.radius);
console.log('PASS deterministic read-only geometry, fusion, ablation, missing and empty zones',stats);

const {planDetail}=await import('../../life/body.mjs');
const heavy=G.compile({seed:{field:1,mix:[1,0,0,0,1,0,0,1]},
  rules:Array.from({length:18},(_,i)=>({depth:0,age:[0,0],field:[0,255],spacing:1,
    pattern:['radial',8,0],effect:['bud',[4*(i+1),0,0],1,[1,0,1,0,0,0,0,0]]}))});
const dense=G.create(heavy,2,1000,10000*G.Q,G.Q);
G.step(dense,heavy,1);
assert.equal(dense.zones.length,121);
const crowd=Array(16).fill(dense);
const phone=planDetail(crowd,true,68000);
assert.equal(phone.tiers.length,16);
// The first probe expected focus at 68k, but even with every neighbor at far
// the focused mesh requires 72,648 triangles including neighbors.
assert.equal(phone.tiers[0],'near');
assert.equal(planDetail(crowd,true,75000).tiers[0],'focus');
assert(phone.triangles<=68000);
assert.throws(()=>planDetail(crowd,true,500),/insufficient/);
assert.throws(()=>planDetail([...crowd,dense],true,90000),/visible pool/);
console.log('PASS dense crowd with 22000 triangles reserved for other passes',phone.triangles);
