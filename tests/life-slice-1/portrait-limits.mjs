import assert from 'node:assert/strict';
import * as T from '../../vendor/three/three.module.min.js';
import G from '../../life-growth.js';
import {grownBody} from '../../life/programs.mjs';
import {pack} from '../../life/pack.mjs';
import {portraitPacket,portraitLimit,shadeSize} from '../../life/portrait-packet.mjs';
import {viewportBudget,scenery,admit} from '../../life/portrait-limits.mjs';
import {coatGeometry} from '../../life/coat.mjs';
import {shadowMap} from '../../life/shadow.mjs';
import {boundsOf} from '../../life/pack.mjs';

const s=new T.Scene();
const g=new T.PlaneGeometry(1,1),mat=new T.MeshBasicMaterial({transparent:true,side:T.DoubleSide});
const mesh=new T.InstancedMesh(g,mat,19);mesh.count=7;s.add(mesh);
const base=scenery(s);
assert.equal(base.triangles,28);
assert.equal(base.calls,2);
assert.equal(base.geometry,19*16*4+4*(3+3+2)*4+6*2);
mat.forceSinglePass=true;
assert.equal(scenery(s).triangles,14);
mesh.dispose();g.dispose();mat.dispose();

let cases=0,refused=0;
const body={triangles:24000,bytes:portraitLimit-shadeSize**2};
for(const small of [true,false]){
  for(const samples of [0,1,2,4,8,16]){
    for(const [w,h,d] of [[400,820,3],[1400,850,1],[2732,2048,8],[829,346,2],[1,999999,100],[999999,1,100]]){
      const v=viewportBudget(w,h,d,small,samples);
      const use=admit(v,base,body,900000,1024,81920);
      assert(use.pixels<=(small?360000:900000));
      assert(use.targets<=(small?16:32)*1024**2);
      assert(use.total<=(small?88:240)*1024**2);
      assert(use.staging<=8*1024**2);
      for(const key of Object.keys(use)){
        const under={...v,limits:{...v.limits,[key]:use[key]-1}};
        assert.throws(()=>admit(under,base,body,900000,1024,81920),new RegExp(key+' budget'));
        refused++;
      }
      cases++;
    }
  }
}
for(const bad of [Infinity,NaN,0,-1])assert.throws(()=>viewportBudget(1400,bad,1,false,4),/viewport/);
for(const bad of [-1,NaN,1.5])assert.throws(()=>viewportBudget(1400,850,1,false,bad),/viewport/);

let largest=0;
for(let i=0;i<3;i++){
  const b=grownBody(G,32,i);
  const fallback=portraitPacket(b,'focus',true),full=portraitPacket(b);
  assert.equal(fallback.tier,'branches');
  assert.equal(full.tier,'focus');
  for(const k of ['key','maxBytes','maxTriangles'])assert.equal(fallback[k],full[k]);
  assert.throws(()=>pack(b,'focus',{bytes:0,branches:true}),/budget/);
  assert.throws(()=>pack(b,'focus',{triangles:24001,branches:true}),/budget/);
  assert.throws(()=>coatGeometry({...fallback,maxTriangles:1},b),/budget/);
  for(const packet of [full,fallback]){
    const geom=coatGeometry(packet,b),position=geom.attributes.position.array;
    const shadow=shadowMap({position,index:geom.index.array,bounds:boundsOf(position)},shadeSize);
    assert(shadow.data.some(x=>x>0),'empty projected shadow');
    assert.equal(shadow.data.byteLength,shadeSize**2);
    assert.equal(new Set(geom.attributes.site.array).size,b.zones.length);
    largest=Math.max(largest,geom.userData.bytes+shadow.data.byteLength);
    assert(largest<=portraitLimit);
    geom.dispose();
  }
}
console.log(JSON.stringify({cases,refused,largest,cap:portraitLimit}));
