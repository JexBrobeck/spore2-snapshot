const fs = require('node:fs');
const {createHash} = require('node:crypto');
const wrap = x => Math.atan2(Math.sin(x),Math.cos(x));
const same = (a,b) => a.length === b.length && a.every((n,i) => n === b[i]);
const hash = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
function stats(values) {
  if (!values.length) return {count:0};
  if (!values.every(Number.isFinite)) throw Error('Nonfinite statistic');
  const a=values.slice().sort((x,y)=>x-y);
  return {count:a.length,p50:a[Math.ceil(a.length*.5)-1],p95:a[Math.ceil(a.length*.95)-1],
    p99:a[Math.ceil(a.length*.99)-1],max:a.at(-1)};
}
function grid(key) {
  const [,i,j,lx,ly,sx,sy]=/^c(\d+):(\d+):L(\d+)(?:x(\d+))?:(\d+):(\d+)$/.exec(key);
  return {i:+i,j:+j,sx:+sx,sy:+sy,dx:2**(-lx),dy:2**(-(ly??lx))};
}
function analyze(capture) {
  const {W,H,metresPerRadian:R}=capture.terrain;
  // A single laboratory tangent longitude scale is part of the declared model.
  const scale=Math.cos(capture.site.lat);
  const xz=[], heights=[], interiors=[], instanceXZ=[], instanceY=[], scaleResidual=[];
  const failures=[], seams=new Map(), masks=[], holes=[], modelCounts={}, tileSignatures=[];
  let rawInstances=0, triangles=0, fullMatrices=0, edgeCount=0;
  const fail=(key,reason)=>failures.push({key,reason});
  if(new Set(capture.keys).size!==capture.keysAfter.total || !same(capture.keys,capture.keysAfter.keys) ||
      capture.tiles.length!==capture.keys.length || !same(capture.tiles.map(x=>x.tile.key),capture.keys) ||
      JSON.stringify(capture.originBefore)!==JSON.stringify(capture.originAfter)) fail(null,'unstable or incomplete paging');
  for(const {tile:t,direct:d,field:f} of capture.tiles){
    const key=t.key, g=grid(key), [nx,ny]=t.segment, m=d.world;
    const count=(nx+1)*(ny+1), width=2*Math.PI/W*g.dx*R*scale, depth=Math.PI/H*g.dy*R;
    const coords=(u,v)=>[g.i+(g.sx+u)*g.dx,g.j+(g.sy+v)*g.dy];
    const geo=(u,v)=>{const [i,j]=coords(u,v);return [i*2*Math.PI/W-Math.PI,Math.PI/2-j*Math.PI/H];};
    const uv=i=>[(i%(nx+1))/nx,Math.floor(i/(nx+1))/ny];
    const pos=i=>{
      const [x,y,z]=d.position.slice(i*3,i*3+3);
      return [m[0]*x+m[4]*y+m[8]*z+m[12],m[1]*x+m[5]*y+m[9]*z+m[13],m[2]*x+m[6]*y+m[10]*z+m[14]];
    };
    if(!t.geometry.complete || t.geometry.arraysTruncated || t.geometry.positionStride!==3 ||
       t.geometry.positionCount!==count || d.position.length!==count*3 || f.vertices.length!==count ||
       d.index.length!==t.geometry.indexCount || d.index.length%3 || f.centroids.length!==d.index.length/3 ||
       m.length!==16 || ![...d.position,...m].every(Number.isFinite) ||
       d.index.some(i=>!Number.isInteger(i)||i<0||i>=count) ||
       !same(d.position,t.geometry.position)||!same(d.index,t.geometry.index)||!same(m,t.world.matrix)){
      fail(key,'terrain layout, finite values, range or direct export mismatch');
      continue;
    }
    for(let i=0;i<count;i++){
      const [lon,lat]=geo(...uv(i)), [x,y,z]=pos(i);
      xz.push(Math.hypot(x-wrap(lon-capture.origin.lon)*R*scale,z+(lat-capture.origin.lat)*R));
      heights.push(Math.abs(y-f.vertices[i]));
    }
    const quads=new Map(), edges=new Map();
    for(let i=0;i<d.index.length;i+=3){
      const triangle=d.index.slice(i,i+3), [a,b,c]=triangle;
      const cols=triangle.map(v=>v%(nx+1)), rows=triangle.map(v=>Math.floor(v/(nx+1)));
      const col=Math.min(...cols),row=Math.min(...rows);
      const area=(cols[1]-cols[0])*(rows[2]-rows[0])-(cols[2]-cols[0])*(rows[1]-rows[0]);
      if(Math.max(...cols)!==col+1 || Math.max(...rows)!==row+1 || Math.abs(area)!==1)fail(key,'non-grid or degenerate triangle');
      const qid=row*nx+col, q=quads.get(qid)||[];
      q.push([triangle.slice().sort((x,y)=>x-y).join(','),area]);quads.set(qid,q);
      interiors.push(Math.abs((pos(a)[1]+pos(b)[1]+pos(c)[1])/3-f.centroids[i/3]));
      for(const [p,q,third] of [[a,b,c],[b,c,a],[c,a,b]]) {
        const ekey=p<q?p+':'+q:q+':'+p;
        const prev=edges.get(ekey);
        if(prev) prev.count++;
        else edges.set(ekey,{p,q,third,count:1});
      }
    }
    triangles+=d.index.length/3;
    for(const hole of t.holes){
      const [x0,y0]=coords(hole.x0,hole.y0),[x1,y1]=coords(hole.x1,hole.y1);
      holes.push({key,i:g.i,j:g.j,x0,x1,y0,y1});
      const ints=[hole.x0*nx,hole.x1*nx,hole.y0*ny,hole.y1*ny];
      if(!ints.every(Number.isInteger)||hole.x0<0||hole.y0<0||hole.x1>1||hole.y1>1||hole.x0>=hole.x1||hole.y0>=hole.y1)
        fail(key,'unsupported or invalid hole');
    }
    for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
      const u=(i+.5)/nx,v=(j+.5)/ny, id=j*nx+i;
      const hole=t.holes.some(h=>u>h.x0&&u<h.x1&&v>h.y0&&v<h.y1);
      const observed=quads.get(id)||[];
      // Two distinct triangles whose common edge is a diagonal cover an entire square.
      const corners=[j*(nx+1)+i,j*(nx+1)+i+1,(j+1)*(nx+1)+i,(j+1)*(nx+1)+i+1];
      const [a,b]=observed.map(([vertices])=>vertices.split(',').map(Number));
      const shared=a&&b?a.filter(k=>b.includes(k)):[];
      const diagonal=shared.length===2&&((shared.includes(corners[0])&&shared.includes(corners[3]))||
        (shared.includes(corners[1])&&shared.includes(corners[2])));
      if(hole?observed.length!==0:observed.length!==2||!diagonal||observed[0][1]!==observed[1][1])
        fail(key,'ownership quad mismatch '+id);
      if(observed.length===2&&diagonal){
        const [x0,y0]=coords(i/nx,j/ny),[x1,y1]=coords((i+1)/nx,(j+1)/ny);
        masks.push({key,x0,x1,y0,y1});
      }
    }
    for(const e of edges.values()){
      if(e.count>2)fail(key,'nonmanifold edge');
      if(e.count!==1)continue;
      const [pu,pv]=uv(e.p),[qu,qv]=uv(e.q);
      if(pu!==qu&&pv!==qv)continue;
      const a=coords(pu,pv),b=coords(qu,qv),p=pos(e.p),q=pos(e.q);
      const axis=pu===qu?0:1, k=1-axis, side=Math.sign(coords(...uv(e.third))[axis]-a[axis]);
      const id=axis+':'+a[axis];
      const list=seams.get(id)||[];
      list.push({key,a:a[k],b:b[k],p,q,side});seams.set(id,list);edgeCount++;
    }
    const seen=new Set(), indices=new Map();
    const directModels=new Map(d.instances.map(s=>[s.model,s]));
    const observedCount=d.instances.reduce((sum,rec)=>sum+rec.count,0);
    rawInstances+=observedCount;
    if(observedCount!==t.instanceCount||t.instances.length!==t.instanceCount||!t.matricesComplete||
       directModels.size!==d.instances.length)fail(key,'instance count, model or completeness mismatch');
    for(const [i,q] of t.instances.entries()){
      const src=directModels.get(q.model);
      const expectedIndex=indices.get(q.model)||0;
      indices.set(q.model,expectedIndex+1);
      const matrix=src?.matrices.slice(expectedIndex*16,expectedIndex*16+16);
      if(!src||src.matrices.length!==src.count*16||expectedIndex>=src.count||expectedIndex!==q.matrixIndex||
         !q.matrix||q.matrix.length!==16||!q.matrix.every(Number.isFinite)||!same(matrix,q.matrix)){
        fail(key,'instance matrix mismatch '+i);continue;
      }
      fullMatrices++;
      const id=q.lineage+'@'+g.i+':'+g.j+':'+g.sx+':'+g.sy+':'+Math.round(q.u*1e6)+':'+Math.round(q.v*1e6);
      if(seen.has(q.representationId)||q.representationId!==id)fail(key,'duplicate or incorrect tile-local representation ID');
      seen.add(q.representationId);
      if(q.u<0||q.u>1||q.v<0||q.v>1||t.holes.some(h=>q.u>=h.x0&&q.u<=h.x1&&q.v>=h.y0&&q.v<=h.y1))
        fail(key,'instance outside ownership');
      instanceXZ.push(Math.hypot(matrix[12]-(q.u-.5)*width,matrix[14]-(q.v-.5)*depth));
      instanceY.push(Math.abs(matrix[13]-f.instanceHeights[i]));
      const s=Math.hypot(...matrix.slice(0,3));
      scaleResidual.push(Math.min(Math.abs(s-q.scale),Math.abs(s-q.scale*1.9)));
      modelCounts[q.model]=(modelCounts[q.model]||0)+1;
    }
    tileSignatures.push({key,terrain:hash([d.position,d.index,m]),instances:hash(d.instances.map(a=>[a.model,a.matrices]))});
  }
  const overlaps=[];
  const byCell=new Map();
  for(const a of masks){const id=Math.floor(a.x0)+':'+Math.floor(a.y0);const b=byCell.get(id)||[];b.push(a);byCell.set(id,b);}
  for(const values of byCell.values()) {
    values.sort((a,b)=>a.x0-b.x0);
    for(let i=0;i<values.length;i++)for(let j=i+1;j<values.length&&values[j].x0<values[i].x1;j++){
      const a=values[i], b=values[j];
      const height=Math.min(a.y1,b.y1)-Math.max(a.y0,b.y0);
      if(height>0)overlaps.push([a.key,b.key,(Math.min(a.x1,b.x1)-b.x0)*height]);
    }
  }
  if(overlaps.length)fail(null,'positive-area overlap between emitted terrain quads');
  const holeCoverage=holes.map(h=>{
    const area=(h.x1-h.x0)*(h.y1-h.y0);
    let covered=0;
    for(const q of byCell.get(h.i+':'+h.j)||[]){
      if(q.key===h.key)continue;
      const w=Math.min(h.x1,q.x1)-Math.max(h.x0,q.x0),d=Math.min(h.y1,q.y1)-Math.max(h.y0,q.y0);
      if(w>0&&d>0)covered+=w*d;
    }
    if(covered!==area)fail(h.key,'masked area has incomplete or duplicate ownership');
    return {key:h.key,area,covered};
  });
  const continuity={equal:{horizontal:[],vertical:[]},mixed:{horizontal:[],vertical:[]}};
  const largestSeams=[];
  for(const list of seams.values())for(let i=0;i<list.length;i++)for(let j=i+1;j<list.length;j++){
    const a=list[i],b=list[j]; if(a.key===b.key||a.side===b.side)continue;
    const lo=Math.max(Math.min(a.a,a.b),Math.min(b.a,b.b)),hi=Math.min(Math.max(a.a,a.b),Math.max(b.a,b.b));
    if(hi<=lo)continue;
    const mix=(e,t)=>e.p.map((p,k)=>p+(e.q[k]-p)*(t-e.a)/(e.b-e.a));
    const type=Math.abs(a.b-a.a)===Math.abs(b.b-b.a)?'equal':'mixed';
    for(const u of [lo,hi]){
      const p=mix(a,u),q=mix(b,u);
      const horizontal=Math.hypot(p[0]-q[0],p[2]-q[2]),vertical=Math.abs(p[1]-q[1]);
      continuity[type].horizontal.push(horizontal);continuity[type].vertical.push(vertical);
      largestSeams.push({type,a:a.key,b:b.key,u,p,q,horizontal,vertical});
    }
  }
  if(rawInstances!==capture.live.instances)fail(null,'live scene instance count mismatch');
    const {eco,...site}=capture.site;
  const rawCover={total:0,woody:0,low:0,fungal:0};
  for(const row of eco.list){
    const cover=row.e.sp.cover[site.cell];
    if(cover!==row.cover)fail(null,'site cover disagrees with raw lineage grid');
    rawCover.total+=cover;
    rawCover[row.e.kind===4?'fungal':row.e.kind<2?'woody':'low']+=cover;
  }
  return {site:{...site,rawCover,reportedCover:{total:eco.total,woody:eco.woody,low:eco.low,fungal:eco.fungal}},holeCoverage,counts:{tiles:capture.keys.length,triangles,quads:masks.length,edgeCount,rawInstances,fullMatrices,modelCounts},
    failures,scale,declaredScale:capture.projection.scale,projectionXZ:stats(xz),vertexElevation:stats(heights),centroidElevation:stats(interiors),
    instanceXZ:stats(instanceXZ),instanceElevation:stats(instanceY),instanceScaleResidual:stats(scaleResidual),
    continuity:Object.fromEntries(Object.entries(continuity).map(([k,v])=>[k,{horizontal:stats(v.horizontal),vertical:stats(v.vertical)}])),
    largestVerticalSeams:largestSeams.sort((a,b)=>b.vertical-a.vertical).slice(0,10),overlaps:overlaps.slice(0,10),
    signatures:tileSignatures};
}
if(require.main===module){
  const result=Object.fromEntries(process.argv.slice(2).map(path=>[path,analyze(JSON.parse(fs.readFileSync(path,'utf8')))]));
  console.log(JSON.stringify(result,null,2));
}
module.exports={analyze};

