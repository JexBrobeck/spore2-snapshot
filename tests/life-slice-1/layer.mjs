import assert from 'node:assert/strict';
import * as T from '../../vendor/three/three.module.min.js';
import G from '../../life-growth.js';
import {specimen} from './fixture.mjs';
import {surface,siteAtFace,planDetail} from '../../life/body.mjs';
import {bodyLayer,prepareCrowd,envelope} from '../../life/crowd.mjs';

const body=specimen(G),original=structuredClone(body);
const mat=new T.MeshBasicMaterial(),scene=new T.Scene();
const place=(matrix,id,i)=>matrix.makeTranslation(i*70,0,0);
const make=n=>Array.from({length:n},(_,i)=>({id:1000+i,body}));
const reserve={triangles:22000,calls:9,geometry:2**20,pixels:359900};
const rows=make(40);
for(const n of [1,16,40,50,75]){
  const phone=n===16,limit=envelope(phone);
  const layer=bodyLayer(scene,mat,make(n),{phone,scaleTrial:n>40,reserve});
  let count=0,built=0,released=0,instanceReleases=0;
  while(!layer.done){
    const sample=layer.advance(place);
    assert.equal(sample.builds,1);
    assert(sample.uploadBytes<=2*1024*1024);
    assert(layer.stats().bodies>count);
    count=layer.stats().bodies;
    built++;
  }
  assert.equal(layer.advance(place).uploadBytes,0);
  const s=layer.stats();
  assert.equal(count,n);
  assert.equal(built,n===1?1:3);
  assert.equal(s.triangles,7776+Math.min(n-1,phone?3:7)*1620+Math.max(0,n-(phone?4:8))*360);
  assert(s.triangles<=limit.triangles-reserve.triangles);
  assert(s.geometry+s.matrices+reserve.geometry<=limit.geometry);
  assert.equal(s.geometry,n===1?204264:263016);
  const meshes=scene.children[0].children;
  for(const m of meshes){
    m.geometry.addEventListener('dispose',()=>released++);
    if(m.isInstancedMesh)m.addEventListener('dispose',()=>instanceReleases++);
  }
  const last=meshes.at(-1);
  assert.equal(layer.identify({object:last,instanceId:last.count-1,faceIndex:0}).id,999+n);
  assert.equal(layer.identify({object:last,instanceId:0,faceIndex:-1}),null);
  if(n>1){
    const ray=new T.Raycaster(new T.Vector3(70*(n-1),0,60),new T.Vector3(0,0,-1));
    assert.equal(layer.pick(ray).id,999+n);
    layer.pose((matrix,id,i)=>matrix.makeTranslation(5000+70*i,0,0));
    ray.ray.origin.x+=5000;
    assert.equal(layer.pick(ray).id,999+n);
  }
  layer.dispose();layer.dispose();
  assert.equal(released,built);
  assert.equal(instanceReleases,built-1);
  assert.equal(scene.children.length,0);
  assert.equal(layer.stats().geometry,0);
  assert.throws(()=>layer.pose(place),/disposed/);
  console.log('PASS',n,'bodies,',built,'batches,',s.triangles,'triangles,',s.geometry+s.matrices,'bytes with matrices');
}

for(const [input,options,why] of [
  [[],{},/missing focus/],[make(17),{phone:true},/visible pool/],
  [make(41),{},/visible pool/],[make(76),{scaleTrial:true},/visible pool/],
  [make(16),{scaleTrial:true,phone:true},/desktop/],
  [[rows[0],rows[0]],{},/duplicate/],[rows,{reserve:{calls:118}},/draw budget/],
  [rows,{reserve:{triangles:239999}},/insufficient/],
  [rows,{reserve:{pixels:900001}},/invalid pass/],
  [rows,{reserve:{geometry:-1}},/invalid pass/],
  [rows,{reserve:{textures:Infinity}},/invalid pass/],
  [rows,{reserve:{snapshots:24*1024**2}},/snapshot budget/],
  [rows,{reserve:{typo:6}},/invalid pass/]
])assert.throws(()=>bodyLayer(scene,mat,input,options),why);
assert.equal(scene.children.length,0);
for(const n of [Infinity,NaN,0.1,-2])assert.throws(()=>planDetail([body],false,n),/budget/);
assert.throws(()=>planDetail([body],false,4000,{keepFocus:true}),/insufficient/);
assert.equal(planDetail([body],false,4000).tiers[0],'near');
for(const bad of [0,NaN,Infinity,-1,'1']){
  const copy=structuredClone(body);copy.zones[0].axes[0]=bad;
  assert.throws(()=>prepareCrowd([copy],{available:10000}),/growth site/);
}
const tight=bodyLayer(scene,mat,rows,{reserve:{geometry:envelope().geometry-204264}});
tight.advance(place);
assert.throws(()=>tight.advance(place),/geometry budget/);
assert.equal(tight.stats().releases,1);
assert.equal(scene.children.length,0);
const cancelled=bodyLayer(scene,mat,rows);
cancelled.advance(place);cancelled.dispose();
assert.equal(cancelled.stats().releases,1);
assert.throws(()=>cancelled.advance(place),/disposed/);
const broken=bodyLayer(scene,mat,rows);
assert.throws(()=>broken.advance(()=>{throw Error('bad pose');}),/bad pose/);
assert.equal(broken.stats().releases,1);
assert.equal(scene.children.length,0);
const input=[structuredClone(body),structuredClone(body),structuredClone(body)];
const focus=surface(input[0]),prebuilt={focus,available:100000};
const pending=prepareCrowd(input,prebuilt);
let focusReleases=0;focus.addEventListener('dispose',()=>focusReleases++);
input[0].zones[0].tissue[1]++;
input[1].zones.length=0;input.pop();
const result=pending.advance();
assert.equal(result.added.length,3);
assert.equal(result.triangles,7776+2*1620);
assert.equal(result.added[0].geo,focus);
assert.equal(result.added[1].geo,result.added[2].geo);
assert.throws(()=>prepareCrowd(input,prebuilt),/match/);
pending.dispose();
assert.equal(focusReleases,0);
assert.deepEqual(siteAtFace(focus,0),['0']);
assert.equal(siteAtFace(focus,focus.userData.triangles-1).length,2);
assert.equal(siteAtFace(focus,focus.userData.triangles),null);
focus.dispose();
assert.equal(focusReleases,1);
assert.throws(()=>prepareCrowd([body],prebuilt),/match/);
assert.deepEqual(body,original);

// A focus-only replacement must retain neighbor identities and buffers.
const edited=bodyLayer(scene,mat,rows,{reserve});
while(!edited.done)edited.advance(place);
const [subject,...neighbors]=scene.children[0].children;
const keep=neighbors.map(m=>m.geometry);
const first=subject.geometry;
assert.equal(edited.replaceFocus(structuredClone(body),place),false);
assert.equal(edited.replaceFocus(specimen(G,1),place),true);
assert.equal(edited.stats().bodies,40);
assert.equal(edited.stats().builds,4);
assert.equal(edited.stats().releases,1);
assert.equal(siteAtFace(first,0),null);
const juvenile=subject.geometry;
assert.throws(()=>edited.replaceFocus(body,()=>{throw Error('bad pose');}),/bad pose/);
assert.equal(subject.geometry,juvenile);
assert.equal(edited.replaceFocus(body,place),true);
assert.equal(edited.stats().triangles,30636);
assert(neighbors.every((m,i)=>m.geometry===keep[i]));
edited.dispose();
assert.equal(edited.stats().builds,edited.stats().releases);
assert.deepEqual(body,original);
console.log('PASS focus replacement, rollback and retained neighbors');
mat.dispose();
console.log('PASS reservations, selected identity, ray hits after motion, immutable staging, mismatched focus, cancellation, failed pose and disposal');
