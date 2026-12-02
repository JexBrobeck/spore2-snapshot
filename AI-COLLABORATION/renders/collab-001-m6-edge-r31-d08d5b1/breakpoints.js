const fs=require('node:fs');
const path=require('node:path');
const same=(a,b)=>a.length===b.length&&a.every((value,i)=>value===b[i]);
function interpolate(segment, at) {
  if (!Number.isFinite(at) || segment.a === segment.b ||
      at < Math.min(segment.a, segment.b) || at > Math.max(segment.a, segment.b)) {
    throw Error('Requested breakpoint outside actual segment domain');
  }
  return segment.p.map((v,i)=>v+(segment.q[i]-v)*(at-segment.a)/(segment.b-segment.a));
}
function verify({tiles,W}, {requireWrap=false}={}) {
  const groups=new Map();
  let auditedEdges=0;
  for(const {tile:t,direct:d} of tiles){
    const [,ci,cj,lx,ly,si,sj]=/^c(\d+):(\d+):L(\d+)(?:x(\d+))?:(\d+):(\d+)$/.exec(t.key);
    const [nx,ny]=t.segment,width=nx+1, dx=2**(-lx),dy=2**(-(ly??lx));
    const grid=i=>[i%width,Math.floor(i/width)];
    const geography=i=>{const [u,v]=grid(i);return [+ci+(+si+u/nx)*dx,+cj+(+sj+v/ny)*dy];};
    const positions=d.position??d.pos, m=d.world;
    if(!same(positions,t.geometry.position)||!same(d.index,t.geometry.index)||!same(m,t.world.matrix)||
       !positions.every(Number.isFinite)||!m.every(Number.isFinite)||positions.length!==width*(ny+1)*3||d.index.length%3||d.index.some(i=>!Number.isInteger(i)||i<0||i>=positions.length/3))
      throw Error(t.key+' emitted buffer mismatch');
    const point=i=>{
      const [x,y,z]=positions.slice(i*3,i*3+3);
      return [m[0]*x+m[4]*y+m[8]*z+m[12],m[1]*x+m[5]*y+m[9]*z+m[13],m[2]*x+m[6]*y+m[10]*z+m[14]];
    };
    const edgeId=(a,b)=>Math.min(a,b)+':'+Math.max(a,b);
    const actual=new Map(),expected=new Map();
    const present=(i,j)=>i>=0&&i<nx&&j>=0&&j<ny&&!t.holes.some(h=>(i+.5)/nx>h.x0&&(i+.5)/nx<h.x1&&(j+.5)/ny>h.y0&&(j+.5)/ny<h.y1);
    for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
      if(!present(i,j))continue;
      const a=j*width+i,b=a+1,c=a+width,e=c+1;
      if(!present(i-1,j))expected.set(edgeId(a,c),1);
      if(!present(i+1,j))expected.set(edgeId(b,e),-1);
      if(!present(i,j-1))expected.set(edgeId(a,b),1);
      if(!present(i,j+1))expected.set(edgeId(c,e),-1);
    }
    for(let k=0;k<d.index.length;k+=3){
      const [a,b,c]=d.index.slice(k,k+3);
      for(const [p,q,r] of [[a,b,c],[a,c,b],[b,c,a]]){
        const id=edgeId(p,q), edge=actual.get(id)||{p,q,r,n:0};edge.n++;actual.set(id,edge);
      }
    }
    const boundary=[...actual].filter(([,e])=>e.n===1);
    if(boundary.length!==expected.size)throw Error(t.key+' ownership boundary coverage mismatch');
    for(const [id,e] of boundary){
      const p=geography(e.p),q=geography(e.q),r=geography(e.r);
      const axis=p[0]===q[0]?0:p[1]===q[1]?1:-1;
      if(axis<0||Math.sign(r[axis]-p[axis])!==expected.get(id))throw Error(t.key+' boundary edge differs from ownership mask '+id);
      const fixed=p[axis], normalized=(axis===0&&fixed===W)?0:fixed;
      const line=axis+':'+normalized, rows=groups.get(line)||[];groups.set(line,rows);
      rows.push({key:t.key,side:expected.get(id),axis,fixed,normalized,a:p[1-axis],b:q[1-axis],p:point(e.p),q:point(e.q)});
      auditedEdges++;
    }
  }
  const categories={equal:{},mixed:{},wrap:{},wrapEqual:{},wrapMixed:{}}, comparisons=[], originalWrap=[];
  function add(key,pair){
    const o=categories[key];o.intervals=(o.intervals||0)+1;o.endpoints=(o.endpoints||0)+2;
    o.locations??=new Set();for(const e of pair.ends)o.locations.add(e.coordinate);
    const vertical=Math.max(...pair.ends.map(e=>e.verticalM)),horizontal=Math.max(...pair.ends.map(e=>e.horizontalM));
    o.maxHorizontalM=Math.max(o.maxHorizontalM||0,horizontal);
    if(o.maxVerticalM===undefined||vertical>o.maxVerticalM){o.maxVerticalM=vertical;o.worst=pair;}
  }
  for(const rows of groups.values())for(let i=0;i<rows.length;i++)for(let j=i+1;j<rows.length;j++){
    const a=rows[i],b=rows[j];
    if(a.key===b.key||a.side===b.side)continue;
    const lo=Math.max(Math.min(a.a,a.b),Math.min(b.a,b.b)),hi=Math.min(Math.max(a.a,a.b),Math.max(b.a,b.b));
    if(!(hi>lo))continue;
    // Each source interval is a single emitted segment. Pairwise intersections partition the
    // common domain at vertices of either side, so no breakpoint can lie between these endpoints.
    const measure=t=>{
      const p=interpolate(a,t),q=interpolate(b,t);
      return {coordinate:(a.axis===0?[a.normalized,t]:[t,a.normalized]).join(':'), heights:[p[1],q[1]],
        verticalM:Math.abs(p[1]-q[1]),horizontalM:Math.hypot(p[0]-q[0],p[2]-q[2])};
    };
    const pair={keys:[a.key,b.key],span:[lo,hi],ends:[lo,hi].map(measure)};
    const kind=Math.abs(a.b-a.a)===Math.abs(b.b-b.a)?'equal':'mixed';
    add(kind,pair);
    if(a.fixed!==b.fixed){
      add('wrap',pair);
      add(kind==='equal'?'wrapEqual':'wrapMixed',pair);
      const original=31.196044921875;
      if(original>=lo&&original<=hi)originalWrap.push({keys:pair.keys,kind,...measure(original)});
    }
    if([a.key,b.key].includes('c76:10:L7x9:64:255')&&[a.key,b.key].includes('c76:10:L10x11:513:1021')&&
       pair.ends.some(e=>e.coordinate==='76.5015869140625:10.49853515625'))comparisons.push(pair);
  }
  for(const key of ['equal','mixed',...(requireWrap?['wrap']:[])]){
    if(!categories[key].intervals)throw Error('Empty required '+key+' seam comparison');
  }
  for(const o of Object.values(categories))if(o.locations){o.unique=o.locations.size;delete o.locations;}
  return {auditedEdges,categories,exactZero:comparisons,originalWrap};
}
function vertexDelta(expected,observed,index) {
  const a=expected.slice(3*index,3*index+3),b=observed.slice(3*index,3*index+3);
  if(a.length!==3||b.length!==3||![...a,...b].every(Number.isFinite))throw Error('Missing corrected vertex sample');
  return b.map((v,i)=>v-a[i]);
}
if(require.main===module){
  const root=process.argv[2]||__dirname;
  const read=name=>JSON.parse(fs.readFileSync(path.join(root,name+'.json'),'utf8'));
  const result={};
  for(const name of ['forest','grass','fungus','mixed','zero']){
    const x=read(name);result[name]={...verify({tiles:x.tiles,W:x.terrain.W}),reported:x.edgeReport};
  }
  for(const name of ['straight','multidirectional','antimeridian','high-latitude']){
    const x=read(name).data;
    result[name]={fieldPeriodicity:x.fieldPeriodicity,stages:x.stages.map((s,i)=>({
      name:s.label,...verify({tiles:s.tiles,W:x.W},{requireWrap:name==='antimeridian'}),
      reported:s.edgeReport,instances:s.live.instances,disposals:s.disposals.length,keys:s.keys.length,
      rebases:s.pos.rebases,previousRetained:s.tiles.filter(t=>x.stages[i-1]?.tiles.some(u=>u.tile.key===t.tile.key&&u.direct.group===t.direct.group)).length
    }))};
  }
  console.log(JSON.stringify(result,null,2));
}
module.exports={verify,vertexDelta,interpolate};

