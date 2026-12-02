const fs=require('node:fs');
const path=require('node:path');
const {createHash}=require('node:crypto');
const keyParts=key=>{
  const [,i,j,lx,ly,sx,sy]=/^c(\d+):(\d+):L(\d+)(?:x(\d+))?:(\d+):(\d+)$/.exec(key);
  const dx=2**(-lx),dy=2**(-(ly??lx));
  return {x:+i+(+sx)*dx,y:+j+(+sy)*dy,dx,dy};
};
const wrap=x=>Math.atan2(Math.sin(x),Math.cos(x));
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const same=(a,b)=>a.length===b.length&&a.every((v,i)=>v===b[i]);
function product(a,b){
  return Array.from({length:16},(_,i)=>{
    const r=i%4,c=Math.floor(i/4)*4;
    return a[r]*b[c]+a[4+r]*b[c+1]+a[8+r]*b[c+2]+a[12+r]*b[c+3];
  });
}
function examine(data){
  const {W,H,R,scale}=data;
  const metres=(a,b)=>Math.hypot(wrap(a.lon-b.lon)*R*scale,(a.lat-b.lat)*R);
  function verify(stage){
    const errors=[], tileRows=new Map(), idRows=new Map();
    let matrices=0,maxXZ=0, crossTileDuplicateIds=0, tileInstances=0;
    for(const {tile:t,direct:d} of stage.tiles){
      const k=keyParts(t.key), counts=new Map(), models=new Map(d.models.map(m=>[m.kind,m]));
      const width=k.dx*2*Math.PI/W*R*scale, depth=k.dy*Math.PI/H*R;
      if(!same(t.geometry.position,d.pos)||!same(t.geometry.index,d.index)||!same(t.world.matrix,d.world)||
          d.index.some(i=>!Number.isInteger(i)||i<0||i>=d.pos.length/3))errors.push([t.key,'terrain export mismatch']);
      const [nx,ny]=t.segment;
      const quads=new Map();
      for(let i=0;i<d.index.length;i+=3){
        const triangle=d.index.slice(i,i+3);
        const col=Math.min(...triangle.map(v=>v%(nx+1))),row=Math.min(...triangle.map(v=>Math.floor(v/(nx+1))));
        const id=row*nx+col;quads.set(id,(quads.get(id)||0)+1);
      }
      for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
        const u=(i+.5)/nx,v=(j+.5)/ny;
        const omitted=t.holes.some(h=>u>h.x0&&u<h.x1&&v>h.y0&&v<h.y1);
        if((quads.get(j*nx+i)||0)!==(omitted?0:2))errors.push([t.key,'ownership mask and emitted triangles disagree']);
      }
      const localHash=hash([d.pos,d.index]), maskHash=hash(t.holes), representatives=[];
      tileInstances+=d.models.reduce((a,m)=>a+m.count,0);
      for(const q of t.instances){
        const m=models.get(q.model), i=counts.get(q.model)||0;
        counts.set(q.model,i+1);
        const actual=m?.matrices.slice(i*16,i*16+16);
        if(!m||i>=m.count||actual.length!==16||!actual.every(Number.isFinite)||q.matrixIndex!==i||!same(actual,q.matrix)){
          errors.push([t.key,'instance export mismatch']);continue;
        }
        const world=product(m.world,actual);
        const gx=k.x+q.u*k.dx,gy=k.y+q.v*k.dy;
        const geo={lon:gx*2*Math.PI/W-Math.PI,lat:Math.PI/2-gy*Math.PI/H};
        // Compose the instance world transform from raw Three.js matrices and compare its translation from the key.
        maxXZ=Math.max(maxXZ,Math.hypot(world[12]-wrap(geo.lon-stage.origin.lon)*R*scale,world[14]+(geo.lat-stage.origin.lat)*R));
        if(Math.abs(actual[12]-(q.u-.5)*width)>0.0001||Math.abs(actual[14]-(q.v-.5)*depth)>0.0001)
          errors.push([t.key,'local translation mismatch']);
        const row={id:q.representationId,key:t.key,geo,gx,gy,world,local:actual};
        representatives.push(row);matrices++;
        const prev=idRows.get(row.id);
        if(prev&&prev.key!==row.key)crossTileDuplicateIds++;
        idRows.set(row.id,row);
      }
      if(d.models.some(m=>counts.get(m.kind)!==m.count))errors.push([t.key,'matrix cardinality mismatch']);
      tileRows.set(t.key,{...k,group:d.group,geometry:d.geometry,material:d.material,localHash,maskHash,representatives,
        modelObjects:d.models.map(m=>m.uuid),matrixHash:hash(representatives.map(r=>[r.id,r.local]))});
    }
    if(tileInstances!==stage.live.instances||matrices!==tileInstances)errors.push([null,'live instance count mismatch']);
    if(stage.pages.some(page=>page.total!==stage.keys.length)||!same(stage.tiles.map(o=>o.tile.key),stage.keys))
      errors.push([null,'resident paging mismatch']);
    return {stage,tileRows,errors,maxXZ,matrices,crossTileDuplicateIds};
  }
  function compare(a,b,disposalEvents=b.stage.disposals){
    const returned=[...a.tileRows.keys()].filter(k=>b.tileRows.has(k));
    const dropped=[...a.tileRows.keys()].filter(k=>!b.tileRows.has(k));
    const added=[...b.tileRows.keys()].filter(k=>!a.tileRows.has(k));
    const similarity={sameKeys:returned.length,dropped:dropped.length,added:added.length,
      retainedGroups:0,rebuiltGroups:0,masksChanged:0,retainedLocalMatrixChanges:0,
      unalteredRebuildSignatures:0,sameIDGeoMaxM:0,sameIDCount:0,crossLevelPairs:0,
      oldRepresentativesInCrossLevelOverlap:0,newRepresentativesInCrossLevelOverlap:0,sharedCrossLevelIDs:0,expectedEvictionDisposals:0,missingEvictionDisposals:[],unexpectedRetainedDisposals:[],sameIDActualWorldDisplacementMaxM:0};
    const disposalCounts=new Map();
    for(const e of disposalEvents)disposalCounts.set(e.uuid,(disposalCounts.get(e.uuid)||0)+1);
    for(const [key,old] of a.tileRows){
      const next=b.tileRows.get(key);
      const ids=[old.geometry,old.material,...old.modelObjects];
      for(const id of ids){
        const count=disposalCounts.get(id)||0;
        if(!next||old.group!==next.group){
          similarity.expectedEvictionDisposals++;
          if(count!==1)similarity.missingEvictionDisposals.push({key,id,count});
        }else if(count)similarity.unexpectedRetainedDisposals.push({key,id,count});
      }
    }
    for(const key of returned){
      const x=a.tileRows.get(key),y=b.tileRows.get(key);
      const retained=x.group===y.group, maskChanged=x.maskHash!==y.maskHash;
      similarity[retained?'retainedGroups':'rebuiltGroups']++;
      if(maskChanged)similarity.masksChanged++;
      if(retained&&x.matrixHash!==y.matrixHash)similarity.retainedLocalMatrixChanges++;
      if(!retained&&!maskChanged&&x.localHash===y.localHash&&x.matrixHash===y.matrixHash)
        similarity.unalteredRebuildSignatures++;
      const old=new Map(x.representatives.map(r=>[r.id,r]));
      for(const r of y.representatives)if(old.has(r.id)){
        similarity.sameIDGeoMaxM=Math.max(similarity.sameIDGeoMaxM,metres(old.get(r.id).geo,r.geo));
        const previous=old.get(r.id);
        const actual=(value,stage)=>({lon:stage.origin.lon+value.world[12]/(R*scale),lat:stage.origin.lat-value.world[14]/R});
        similarity.sameIDActualWorldDisplacementMaxM=Math.max(similarity.sameIDActualWorldDisplacementMaxM,
          metres(actual(previous,a.stage),actual(r,b.stage)));
        similarity.sameIDCount++;
      }
    }
    const priorCross=new Set(),nextCross=new Set(),matchedAcrossLevels=new Set();
    for(const [oldKey,x] of a.tileRows)for(const [newKey,y] of b.tileRows){
      if(oldKey===newKey||(x.dx===y.dx&&x.dy===y.dy))continue;
      const x0=Math.max(x.x,y.x),x1=Math.min(x.x+x.dx,y.x+y.dx),y0=Math.max(x.y,y.y),y1=Math.min(x.y+x.dy,y.y+y.dy);
      if(x1<=x0||y1<=y0)continue;
      similarity.crossLevelPairs++;
      const collect=(tile,target)=>{
        for(const q of tile.representatives){
          if(q.gx>=x0&&q.gx<x1&&q.gy>=y0&&q.gy<y1)target.add(q.id);
        }
      };
      collect(x,priorCross);collect(y,nextCross);
    }
    similarity.oldRepresentativesInCrossLevelOverlap=priorCross.size;
    similarity.newRepresentativesInCrossLevelOverlap=nextCross.size;
    similarity.sharedCrossLevelIDs=matchedAcrossLevels.size;
    return similarity;
  }
  const stages=data.stages.map(verify);
  return {seed:data.seed,years:data.years,home:data.home,returnMetres:metres(stages[0].stage.geo,stages.at(-1).stage.geo),
    crossesAntimeridian:stages.some(s=>Math.abs(s.stage.geo.lon)>Math.PI),rebaseLog:data.rebaseLog,
    stages:stages.map((x,i)=>({label:x.stage.label,keys:x.stage.keys,rebases:x.stage.pos.rebases,geo:x.stage.geo,
      residentMeshes:x.stage.live.meshes.length,instances:x.matrices,maxInstanceXZM:x.maxXZ,
      errors:x.errors,crossTileDuplicateIds:x.crossTileDuplicateIds,holes:x.stage.guard.checked,
      actualDisposals:x.stage.disposals.reduce((acc,row)=>(acc[row.category]=(acc[row.category]||0)+1,acc),{}),
      preceding:i?compare(stages[i-1],x):null})),
    returnComparison:compare(stages[0],stages.at(-1),data.stages.slice(1).flatMap(stage=>stage.disposals)),
    shutdown:{beforeMeshes:data.shutdown.before.meshes.length,afterMeshes:data.shutdown.after.meshes.length,
      danglingMeshes:data.shutdown.after.meshes.filter(m=>!data.shutdown.events.some(e=>e.uuid===m.geometry)),
      beforeListeners:data.shutdown.listenerBefore,afterListeners:data.shutdown.listenerAfter,
      actualEvents:data.shutdown.events.reduce((acc,row)=>(acc[row.category]=(acc[row.category]||0)+1,acc),{}),
      second:data.shutdown.second,postAdvance:data.shutdown.afterMove,postWalkBack:data.shutdown.afterBack,
      repeatedEvents:data.shutdown.eventsOnSecondOrMove}};
}
if(require.main===module){
  const root=process.argv[2]||__dirname;
  console.log(JSON.stringify(Object.fromEntries(['straight','multidirectional','antimeridian','high-latitude']
    .map(name=>[name,examine(JSON.parse(fs.readFileSync(path.join(root,name+'.json'),'utf8')).data)])),null,2));
}
module.exports={examine};


