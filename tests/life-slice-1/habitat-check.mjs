// habitat.mjs exports a fixture shared with the browser. Exercise its
// geometry, reservations and cleanup here without creating a WebGL context.
import assert from 'node:assert/strict';
import {Scene} from '../../vendor/three/three.module.min.js';
import {habitat,geometryBytes} from './habitat.mjs';

for(const phone of [true,false])for(const skin of [true,false]){
  const scene=new Scene(),h=habitat(scene,phone,{value:0},6,skin);
  const {reserve,parts}=h;
  assert.equal(parts.length,5);
  assert.equal(reserve.calls,scene.children.length);
  assert.equal(parts[0].geometry,parts[1].geometry);
  const geometry=new Set(parts.map(m=>m.geometry));
  let bytes=0;
  for(const g of geometry)bytes+=geometryBytes(g);
  const assets=new Set(geometry);
  for(const m of parts){
    assets.add(m.material);
    if(m.material.map)assets.add(m.material.map);
    if(m.isInstancedMesh){
      bytes+=m.instanceMatrix.array.byteLength+(m.instanceColor?.array.byteLength??0);
      assets.add(m);
    }
  }
  assert.equal(reserve.geometry,bytes);
  const triangles=()=>parts.reduce((n,m)=>n+(m.geometry.index?.count??
    m.geometry.attributes.position.count)/3*(m.isInstancedMesh?m.count:1),0);
  const initial=triangles(),shadows=parts.at(-1);
  assert.equal(h.triangles(),initial);
  const room=shadows.instanceMatrix.count-shadows.count;
  assert(room>=6);
  for(let i=0;i<room;i++)h.blob(i,0,0,1,1);
  h.commit();
  assert.equal(triangles(),reserve.triangles);
  assert.equal(h.triangles(),triangles());
  h.reset();
  assert.equal(h.triangles(),initial);
  const released=new Set();
  for(const obj of assets)obj.addEventListener('dispose',()=>{
    assert(!released.has(obj));released.add(obj);
  });
  h.dispose();
  assert.equal(released.size,assets.size);
  assert.equal(scene.children.length,0);
}
