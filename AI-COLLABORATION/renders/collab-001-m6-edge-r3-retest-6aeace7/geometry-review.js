const fs=require('node:fs');
const path=require('node:path');
const count=rows=>{
  const values=[...rows.values()].sort((a,b)=>a-b);
  return {uniqueCoordinates:values.length,medianM:values[Math.ceil(values.length/2)-1],
    p95M:values[Math.ceil(values.length*.95)-1],maxM:values.at(-1)};
};
function seams(snapshot){
  const lines=new Map();
  for(const {tile,direct} of snapshot.tiles){
    const [,i,j,lx,ly,sx,sy]=/^c(\d+):(\d+):L(\d+)(?:x(\d+))?:(\d+):(\d+)$/.exec(tile.key);
    const [nx,ny]=tile.segment, indices=direct.index, positions=direct.position, matrix=direct.world;
    const dx=2**(-lx),dy=2**(-(ly??lx));
    const point=n=>[+i+(+sx+(n%(nx+1))/nx)*dx,+j+(+sy+Math.floor(n/(nx+1))/ny)*dy];
    const height=n=>positions[n*3]*matrix[1]+positions[n*3+1]*matrix[5]+positions[n*3+2]*matrix[9]+matrix[13];
    const edges=new Map();
    for(let k=0;k<indices.length;k+=3){
      const [a,b,c]=indices.slice(k,k+3);
      for(const [p,q,r] of [[a,b,c],[a,c,b],[b,c,a]]){
        const id=Math.min(p,q)+':'+Math.max(p,q);
        if(edges.has(id))edges.get(id).count++;
        else edges.set(id,{p,q,r,count:1});
      }
    }
    for(const e of edges.values()){
      if(e.count!==1)continue;
      const a=point(e.p),b=point(e.q),c=point(e.r);
      const axis=a[0]===b[0]?0:a[1]===b[1]?1:-1;
      if(axis<0)continue;
      const side=Math.sign(c[axis]-a[axis]), other=1-axis;
      const fixed=axis===0&&a[axis]===snapshot.terrain.W?0:a[axis];
      const line=axis+':'+fixed;
      const list=lines.get(line)||[];lines.set(line,list);
      list.push({key:tile.key,axis,fixed,side,a:a[other],b:b[other],h0:height(e.p),h1:height(e.q)});
    }
  }
  const rows={equal:new Map(),mixed:new Map()}, measured={equal:0,mixed:0}; const pairs=[],corners=new Map(),neighbors=new Map();
  for(const list of lines.values())for(let i=0;i<list.length;i++)for(let j=i+1;j<list.length;j++){
    const a=list[i],b=list[j];
    if(a.key===b.key||a.side===b.side)continue;
    const lo=Math.max(Math.min(a.a,a.b),Math.min(b.a,b.b)),hi=Math.min(Math.max(a.a,a.b),Math.max(b.a,b.b));
    if(hi<=lo)continue;
    const type=Math.abs(a.b-a.a)===Math.abs(b.b-b.a)?'equal':'mixed';
    const y=(e,t)=>e.h0+(e.h1-e.h0)*(t-e.a)/(e.b-e.a);
    for(const [x,y] of [[a,b],[b,a]]){
      const id=[x.key,x.axis,x.fixed].join('|');
      const set=neighbors.get(id)||new Set();set.add(y.key);neighbors.set(id,set);
    }
    for(const t of [lo,hi]){
      const coordinate=(a.axis===0?[a.fixed,t]:[t,a.fixed]).join(':');
      rows[type].set(coordinate,Math.max(rows[type].get(coordinate)||0,Math.abs(y(a,t)-y(b,t))));
      measured[type]++;
      const va=y(a,t),vb=y(b,t);
      pairs.push({a:a.key,b:b.key,axis:a.axis,fixed:a.fixed,coordinate,heights:[va,vb],gap:Math.abs(va-vb),type});
      const c=corners.get(coordinate)||{axes:new Set(),heights:[]};corners.set(coordinate,c);
      c.axes.add(a.axis);c.heights.push(va,vb);
    }
  }
  const crossAxis=[...corners].filter(([,row])=>row.axes.size>1);
  return {neighbors:Object.fromEntries([...neighbors].map(([key,set])=>[key,[...set].sort()])),stats:Object.fromEntries(Object.entries(rows).map(([type,map])=>[type,{endpointSamples:measured[type],...count(map)}])),
    largest:pairs.sort((a,b)=>b.gap-a.gap).slice(0,10),
    exactZero:pairs.filter(p=>p.coordinate==='76.5015869140625:10.249267578125'||
      (p.coordinate.startsWith('76.5015869140625:')&&[p.a,p.b].includes('c76:10:L7x9:64:255')&&[p.a,p.b].includes('c76:10:L10x11:513:1021'))),
    multiNeighborSides:[...neighbors.values()].filter(s=>s.size>1).length,
    cornerLocations:crossAxis.length,
    maxCrossAxisCornerM:Math.max(0,...crossAxis.map(([,c])=>Math.max(...c.heights)-Math.min(...c.heights)))};
}

function fidelity(now,baseline){
  const old=new Map(baseline.tiles.map(r=>[r.tile.key,r]));
  let sameField=true,changed=0,changedOffBoundary=0,unchanged=0,maxMove=0,unchangedFieldMax=0;
  const grounding=[];
  for(const {tile:t,direct:d,field:f} of now.tiles){
    const b=old.get(t.key);
    if(!b)throw Error('Tile set changed');
    for(const key of ['vertices','centroids','instanceHeights'])if(JSON.stringify(f[key])!==JSON.stringify(b.field[key]))sameField=false;
    const edges=new Map(),quads=new Map(),[nx,ny]=t.segment;
    for(let k=0;k<d.index.length;k+=3){
      const tri=d.index.slice(k,k+3),[a,b,c]=tri;
      for(const [p,q] of [[a,b],[a,c],[b,c]]){
        const id=Math.min(p,q)+':'+Math.max(p,q);
        const e=edges.get(id)||{p,q,n:0};e.n++;edges.set(id,e);
      }
      const i=Math.min(...tri.map(v=>v%(nx+1))),j=Math.min(...tri.map(v=>Math.floor(v/(nx+1))));
      const list=quads.get(j*nx+i)||[];list.push(tri);quads.set(j*nx+i,list);
    }
    const boundary=new Set([...edges.values()].filter(e=>e.n===1).flatMap(e=>[e.p,e.q]));
    for(let v=0;v<f.vertices.length;v++){
      const y=d.position[v*3+1],delta=Math.abs(y-b.direct.position[v*3+1]);
      if(delta>0){changed++;maxMove=Math.max(maxMove,delta);if(!boundary.has(v))changedOffBoundary++;}
      else {unchanged++;unchangedFieldMax=Math.max(unchangedFieldMax,Math.abs(y-f.vertices[v]));}
    }
    const xyz=i=>d.position.slice(3*i,3*i+3);
    for(const q of t.instances){
      const [x,y,z]=q.matrix.slice(12,15);
      const i=Math.min(nx-1,Math.floor(q.u*nx)),j=Math.min(ny-1,Math.floor(q.v*ny));
      let found=false;
      for(const tri of quads.get(j*nx+i)||[]){
        const [a,b,c]=tri.map(xyz);
        const det=(b[2]-c[2])*(a[0]-c[0])+(c[0]-b[0])*(a[2]-c[2]);
        const wa=((b[2]-c[2])*(x-c[0])+(c[0]-b[0])*(z-c[2]))/det;
        const wb=((c[2]-a[2])*(x-c[0])+(a[0]-c[0])*(z-c[2]))/det,wc=1-wa-wb;
        if(Math.min(wa,wb,wc)<-1e-6)continue;
        const surface=wa*a[1]+wb*b[1]+wc*c[1];
        grounding.push({id:q.representationId,tile:t.key,residual:y-surface});found=true;break;
      }
      if(!found)grounding.push({id:q.representationId,tile:t.key,missing:true});
    }
  }
  const values=grounding.filter(r=>!r.missing).map(r=>[r,Math.abs(r.residual)]).sort((a,b)=>a[1]-b[1]);
  return {sameField,changed,changedOffBoundary,unchanged,maxMove,unchangedFieldMax,grounding:{count:values.length,
    misses:grounding.length-values.length,p95:values[Math.ceil(values.length*.95)-1]?.[1],max:values.at(-1),largest:values.slice(-5)}};
}
const [current,prior,priorTraversal]=process.argv.slice(2);
const read=(dir,name)=>JSON.parse(fs.readFileSync(path.join(dir,name+'.json'),'utf8'));
const analysis={};
for(const name of ['forest','grass','fungus','mixed','zero']){
 const b=read(prior,name),n=read(current,name);
 analysis[name]={before:seams(b),after:seams(n),fidelity:fidelity(n,b),baselineGrounding:fidelity(b,b).grounding};
}
for(const name of ['straight','multidirectional','antimeridian']){
 if(!fs.existsSync(path.join(current,name+'.json')))continue;
 const data=read(current,name).data;
 const stages=data.stages; let preceding;
 analysis[name]=stages.map((stage,i)=>{
   const formatted={terrain:{W:data.W},tiles:stage.tiles.map(({tile,direct})=>({tile,direct:{...direct,position:direct.pos}}))};
   const report=seams(formatted), previous=new Map(stages[i-1]?.tiles.map(r=>[r.tile.key,r])||[]);
   const stable=stage.tiles.filter(r=>previous.get(r.tile.key)?.direct.group===r.direct.group&&
     JSON.stringify(previous.get(r.tile.key).tile.holes)===JSON.stringify(r.tile.holes)).map(r=>r.tile.key);
   const changed=stable.filter(key=>{
     const sides=r=>Object.entries(r?.neighbors||{}).filter(([side])=>side.startsWith(key+'|')).sort(([a],[b])=>a.localeCompare(b));
     return JSON.stringify(sides(preceding))!==JSON.stringify(sides(report));
   });
   preceding=report;
   return {label:stage.label,geo:stage.geo,seams:report,retainedUnchangedMasks:stable,
     retainedChangedNeighborKeys:changed,largestTouchingRetainedChangedNeighbor:report.largest.find(p=>changed.includes(p.a)||changed.includes(p.b))};
 });
}
if(priorTraversal){
  const data=read(priorTraversal,'antimeridian').data;
  analysis.antimeridianBaseline=data.stages.map(stage=>({label:stage.label,geo:stage.geo,seams:seams({
    terrain:{W:data.W},tiles:stage.tiles.map(({tile,direct})=>({tile,direct:{...direct,position:direct.pos}}))
  })}));
}
console.log(JSON.stringify(analysis,null,2));


