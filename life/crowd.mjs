import {planDetail,surface} from './body.mjs';

// One scene owns the cache. Transfer immutable, completed snapshots in priority order.
// Presentation-only transforms and simulation IDs do not select a mesh.
export function prepareCrowd(bodies,{phone=false,available,byteLimit,focus=null}){
  const plan=planDetail(bodies,phone,available);
  const cap=(phone?16:48)*1024**2;
  byteLimit=byteLimit??cap;
  if(!Number.isSafeInteger(byteLimit)||byteLimit<0||byteLimit>cap)throw RangeError('geometry budget');
  if(focus&&plan.tiers[0]!=='focus')throw RangeError('prebuilt focus exceeds budget');
  const cache=new Map(),keys=new WeakMap();
  let cursor=0,bytes=0,triangles=0,closed=false;
  function dispose(){
    if(closed)return;
    closed=true;
    for(const mesh of cache.values())if(mesh!==focus)mesh.dispose();
    cache.clear();
  }
  // A tick builds at most one distinct surface. Call once before each submission.
  function advance(){
    if(closed)throw Error('disposed crowd');
    const added=[];
    let builds=0;
    try{
      while(cursor<bodies.length){
        const body=bodies[cursor],tier=plan.tiers[cursor];
        let signature=keys.get(body);
        if(!signature){
          signature=JSON.stringify(body.zones.map(z=>[z.path,z.parent,z.pos,z.axes,z.tissue,z.links]));
          keys.set(body,signature);
        }
        const key=tier+signature;
        let geo=cache.get(key);
        if(!geo){
          if(builds)break;
          if(cursor===0&&focus)geo=focus;
          else {geo=surface(body,tier);builds++;}
          cache.set(key,geo);
          bytes+=geo.userData.bytes;
          if(bytes>byteLimit)throw RangeError('geometry budget');
        }
        triangles+=geo.userData.triangles;
        if(triangles>plan.triangles)throw RangeError('triangle bound');
        added.push({index:cursor++,tier,geo});
      }
      return {added,builds,bytes,triangles,unique:cache.size,done:cursor===bodies.length};
    }catch(err){dispose();throw err;}
  }
  return {advance,dispose};
}
