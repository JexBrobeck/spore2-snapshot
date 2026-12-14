import * as T from '../vendor/three/three.module.min.js';
import {planDetail,describeBody,buildSurface,matchesBody,siteAtFace} from './body.mjs';

const MiB=1024**2;
export function envelope(phone=false){
  return phone
    ? {calls:75,triangles:90000,pixels:360000,geometry:16*MiB,textures:24*MiB,
       targets:16*MiB,snapshots:8*MiB,cache:16*MiB,staging:8*MiB,total:88*MiB}
    : {calls:120,triangles:240000,pixels:900000,geometry:48*MiB,textures:64*MiB,
       targets:32*MiB,snapshots:24*MiB,cache:48*MiB,staging:24*MiB,total:240*MiB};
}

// A plan owns exactly the inputs for this view. Capture the render fields once,
// before staging. A later step or an edit to the caller's array cannot tear it.
function layout(bodies,{phone=false,available,scaleTrial=false,keepFocus=false,focus=null,skin=false}){
  const max=phone?16:scaleTrial?75:40;
  if(!Array.isArray(bodies)||bodies.length>max)throw RangeError('visible pool exceeded');
  const same=new Map(),unique=new Map();
  let snapshotBytes=0;
  const shapes=bodies.map(body=>{
    if(same.has(body))return same.get(body);
    const next=describeBody(body);
    if(!unique.has(next.key)){
      snapshotBytes+=2*next.key.length;
      if(snapshotBytes>envelope(phone).snapshots)throw RangeError('snapshot budget');
      unique.set(next.key,next);
    }
    const shape=unique.get(next.key);
    same.set(body,shape);
    return shape;
  });
  const plan=planDetail(shapes,phone,available,{scaleTrial,keepFocus:keepFocus||!!focus,skin});
  if(focus&&(!shapes.length||!matchesBody(focus,shapes[0],'focus')))
    throw RangeError('prebuilt focus does not match the selected snapshot');
  const groups=new Map(),order=[];
  for(let i=0;i<shapes.length;i++){
    const shape=shapes[i],tier=plan.tiers[i],key=tier+shape.key;
    if(!groups.has(key))groups.set(key,{shape,tier,indices:[],geo:null});
    const batch=groups.get(key);
    batch.indices.push(i);
    order.push(batch);
  }
  return {order,batches:[...groups.values()],plan,snapshotBytes};
}

// One scene owns this cache. A tick builds at most one distinct surface.
// The optional already submitted focus remains the caller's property.
export function prepareCrowd(bodies,options){
  const view=layout(bodies,options);
  const {focus=null,phone=false}=options,cap=envelope(phone).geometry;
  const byteLimit=options.byteLimit??cap;
  if(!Number.isSafeInteger(byteLimit)||byteLimit<0||byteLimit>cap)throw RangeError('geometry budget');
  let cursor=0,bytes=0,triangles=0,unique=0,closed=false;
  function dispose(){
    if(closed)return;
    closed=true;
    for(const b of view.batches)if(b.geo&&b.geo!==focus)b.geo.dispose();
    view.batches.length=view.order.length=0;
  }
  function advance(){
    if(closed)throw Error('disposed crowd');
    const added=[];
    let builds=0,uploadBytes=0;
    try{
      while(cursor<view.order.length){
        const b=view.order[cursor];
        if(!b.geo){
          if(builds)break;
          if(cursor===0&&focus)b.geo=focus;
          else{
            b.geo=buildSurface(b.shape,b.tier,byteLimit-bytes);
            uploadBytes=b.geo.userData.bytes;
            builds++;
          }
          unique++;
          bytes+=b.geo.userData.bytes;
          if(bytes>byteLimit)throw RangeError('geometry budget');
        }
        triangles+=b.geo.userData.triangles;
        if(triangles>view.plan.triangles)throw RangeError('triangle bound');
        added.push({index:cursor++,tier:b.tier,geo:b.geo});
      }
      return {added,builds,bytes,triangles,unique,uploadBytes,done:cursor===view.order.length};
    }catch(err){dispose();throw err;}
  }
  return {advance,dispose};
}

// The world owns the material, render passes and transforms. The layer owns
// its instanced draws and has no route to the simulation. The first ID is
// always the selected body, even when a neighbor shares its shape.
export function bodyLayer(parent,material,rows,{phone=false,scaleTrial=false,reserve={},uploadLimit=2*MiB,stream=null}={}){
  const limit=envelope(phone);
  for(const [key,value] of Object.entries(reserve)){
    if(!Object.hasOwn(limit,key)||!Number.isSafeInteger(value)||value<0||value>limit[key])
      throw RangeError('invalid pass reservation '+key);
  }
  if(!Number.isSafeInteger(uploadLimit)||uploadLimit<=0||uploadLimit>limit.staging)
    throw RangeError('invalid upload limit');
  if(!rows.length)throw RangeError('missing focus');
  const ids=rows.map(r=>r.id);
  if(ids.some(id=>!(Number.isSafeInteger(id)||typeof id==='string'&&id.length))||new Set(ids).size!==ids.length)
    throw RangeError('missing or duplicate resident');
  const available=limit.triangles-(reserve.triangles??0);
  const {batches,plan,snapshotBytes}=layout(rows.map(r=>r.body),{phone,scaleTrial,available,keepFocus:true,skin:!!stream});
  if(batches.length+(reserve.calls??0)>limit.calls)throw RangeError('draw budget');
  if(snapshotBytes+(reserve.snapshots??0)>limit.snapshots)throw RangeError('snapshot budget');
  const room=Math.min(limit.geometry-(reserve.geometry??0),limit.cache-(reserve.cache??0));
  const staging=limit.staging-(reserve.staging??0);
  const root=new T.Group(),active=new Map(),scratch=new T.Matrix4();
  const stats={bodies:0,draws:0,triangles:0,geometry:0,matrices:0,largestUpload:0,snapshotBytes,
    plannedTriangles:plan.triangles,builds:0,releases:0};
  let closed=false,next=0;
  parent.add(root);
  function dispose(){
    if(closed)return;
    closed=true;
    root.removeFromParent();
    for(const [mesh,b] of active){
      mesh.removeFromParent();
      if(mesh.isInstancedMesh)mesh.dispose();
      b.geo.dispose();
      stats.releases++;
    }
    batches.length=0;active.clear();
    stats.geometry=stats.matrices=stats.bodies=stats.draws=stats.triangles=0;
  }
  // transform(out, resident ID, index, tier, geometry) must set all elements.
  function write(mesh,b,transform){
    for(let i=0;i<b.indices.length;i++){
      const index=b.indices[i];
      transform(scratch.identity(),ids[index],index,b.tier,b.geo);
      if(mesh.isInstancedMesh)mesh.setMatrixAt(i,scratch);
      else {mesh.matrix.copy(scratch);mesh.matrixWorldNeedsUpdate=true;}
    }
    if(mesh.isInstancedMesh)mesh.instanceMatrix.needsUpdate=true;
  }
  function prime(){
    if(closed)throw Error('disposed layer');
    const b=batches[next];
    if(!stream||!b)return null;
    return stream.prepare(b.shape,b.tier);
  }
  function advance(transform){
    if(closed)throw Error('disposed layer');
    if(next===batches.length)return {done:true,builds:0,uploadBytes:0};
    const b=batches[next],n=b.indices.length;
    const matrices=n>1?n*64:0;
    try{
      // Include CPU staging and the new GPU buffers in the same admission.
      const left=room-stats.geometry-stats.matrices;
      const max=Math.min(uploadLimit,staging,left)-matrices;
      b.geo=stream?stream.install(b.shape,b.tier,max):buildSurface(b.shape,b.tier,max);
      if(!b.geo.userData.triangles){b.geo.dispose();throw RangeError('empty visible body');}
      const mesh=n>1?new T.InstancedMesh(b.geo,material,n):new T.Mesh(b.geo,material);
      active.set(mesh,b);
      mesh.matrixAutoUpdate=false;
      // Caller already chose visible residents. A stale instance sphere must
      // never cull an inspected contact after a pose change.
      mesh.frustumCulled=false;
      if(n>1)mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      write(mesh,b,transform);
      root.add(mesh);
      const uploadBytes=b.geo.userData.bytes+matrices;
      stats.builds++;stats.draws++;stats.bodies+=n;
      stats.geometry+=b.geo.userData.bytes;stats.matrices+=matrices;
      stats.largestUpload=Math.max(stats.largestUpload,uploadBytes);
      stats.triangles+=b.geo.userData.triangles*n;
      if(stats.triangles>plan.triangles)throw Error('triangle bound');
      next++;
      return {done:next===batches.length,builds:1,uploadBytes};
    }catch(err){dispose();throw err;}
  }
  function pose(transform){
    if(closed)throw Error('disposed layer');
    for(const [mesh,b] of active)write(mesh,b,transform);
  }
  // Replace only the selected resident while inspecting growth. The admission
  // counts both live meshes until the new transform and all checks succeed.
  function replaceFocus(body,transform){
    if(closed||next!==batches.length)throw Error('incomplete layer');
    const b=batches[0],old=b.geo;
    const mesh=[...active.keys()].find(m=>active.get(m)===b);
    if(b.tier!=='focus'||b.indices.length!==1||!mesh)throw Error('missing focus');
    const shape=describeBody(body);
    if(stream?b.shape.key===shape.key:matchesBody(old,shape,'focus'))return false;
    const keys=new Set(batches.slice(1).map(other=>other.shape.key));
    keys.add(shape.key);
    let size=0;
    for(const k of keys)size+=2*k.length;
    if(size+(reserve.snapshots??0)>limit.snapshots)throw RangeError('snapshot budget');
    const max=Math.min(uploadLimit,staging,room-stats.geometry-stats.matrices);
    const g=stream?stream.install(shape,'focus',max):buildSurface(shape,'focus',max);
    const triangles=stats.triangles-old.userData.triangles+g.userData.triangles;
    try{
      if(!g.userData.triangles||triangles>available)throw RangeError('focus geometry budget');
      transform(scratch.identity(),ids[0],0,'focus',g);
    }catch(e){g.dispose();throw e;}
    b.shape=shape;b.geo=g;mesh.geometry=g;
    mesh.matrix.copy(scratch);mesh.matrixWorldNeedsUpdate=true;
    stats.builds++;stats.releases++;
    stats.snapshotBytes=size;
    stats.triangles=stats.plannedTriangles=triangles;
    stats.geometry+=g.userData.bytes-old.userData.bytes;
    stats.largestUpload=Math.max(stats.largestUpload,g.userData.bytes);
    old.dispose();
    return true;
  }
  function identify(hit){
    const b=active.get(hit?.object);
    if(!b)return null;
    const index=b.indices[hit.object.isInstancedMesh?hit.instanceId:0];
    const sites=stream?stream.identify(hit,b.shape):siteAtFace(b.geo,hit.faceIndex);
    return index===undefined||!sites?null:{id:ids[index],index,sites,distance:hit.distance};
  }
  function pick(raycaster){
    // Only refresh instance bounding volumes for an actual pick.
    root.updateWorldMatrix(true,true);
    for(const m of active.keys())if(m.isInstancedMesh)m.computeBoundingSphere();
    return identify(raycaster.intersectObjects(root.children,false)[0]);
  }
  return {prime,advance,pose,replaceFocus,identify,pick,dispose,stats:()=>({...stats}),get done(){return !closed&&next===batches.length;}};
}
