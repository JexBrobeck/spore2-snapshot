import assert from 'node:assert/strict';
import {prepareCrowd} from '../../life/crowd.mjs';
import {specimen} from './fixture.mjs';
import G from '../../life-growth.js';
const b=specimen(G),original=structuredClone(b);
for(const phone of [false,true]){
  const n=phone?16:40,available=phone?68000:218000;
  for(const mode of ['shared','clones','distinct']){
    const bodies=Array.from({length:n},(_,i)=>{
      if(mode==='shared')return b;
      const copy=structuredClone(b);
      if(mode==='distinct')copy.zones[0].pos[0]+=i;
      return copy;
    });
    const crowd=prepareCrowd(bodies,{phone,available});
    const seen=new Set();
    let released=0,count=0,state;
    do{
      state=crowd.advance();
      assert(state.builds<=1);
      for(const {geo,index} of state.added){
        assert.equal(index,count++);
        if(!seen.has(geo)){
          seen.add(geo);geo.addEventListener('dispose',()=>released++);
        }
      }
    }while(!state.done);
    assert.equal(count,n);
    assert.equal(seen.size,mode==='distinct'?n:3);
    assert.equal(state.triangles,phone?16956:30636);
    crowd.dispose();crowd.dispose();
    assert.equal(released,seen.size);
    console.log(n,mode,state.unique,state.bytes,state.triangles);
  }
}
for(const field of ['tissue','pos','axes','links','parent','path']){
  const c=structuredClone(b),z=c.zones[1];
  if(field==='links')z.links.push(c.zones[2].path);
  else if(field==='parent')z.parent=null;
  else if(field==='path')z.path+='x';
  else z[field][0]++;
  const pool=prepareCrowd([b,b,c],{available:100000});
  pool.advance();assert(!pool.advance().done);assert.equal(pool.advance().unique,3);pool.dispose();
}
const partial=prepareCrowd([b,b],{available:100000,byteLimit:204264});
let released=0;
partial.advance().added[0].geo.addEventListener('dispose',()=>released++);
assert.throws(()=>partial.advance(),/geometry budget/);
assert.equal(released,1);
assert.throws(()=>partial.advance(),/disposed/);
assert.deepEqual(b,original);
console.log('PASS topology, dimensions, ablation keys, immutable input, partial eviction');
