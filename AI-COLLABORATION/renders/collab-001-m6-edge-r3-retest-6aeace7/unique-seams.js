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
  const rows={equal:new Map(),mixed:new Map()}, measured={equal:0,mixed:0};
  for(const list of lines.values())for(let i=0;i<list.length;i++)for(let j=i+1;j<list.length;j++){
    const a=list[i],b=list[j];
    if(a.key===b.key||a.side===b.side)continue;
    const lo=Math.max(Math.min(a.a,a.b),Math.min(b.a,b.b)),hi=Math.min(Math.max(a.a,a.b),Math.max(b.a,b.b));
    if(hi<=lo)continue;
    const type=Math.abs(a.b-a.a)===Math.abs(b.b-b.a)?'equal':'mixed';
    const y=(e,t)=>e.h0+(e.h1-e.h0)*(t-e.a)/(e.b-e.a);
    for(const t of [lo,hi]){
      const coordinate=(a.axis===0?[a.fixed,t]:[t,a.fixed]).join(':');
      rows[type].set(coordinate,Math.max(rows[type].get(coordinate)||0,Math.abs(y(a,t)-y(b,t))));
      measured[type]++;
    }
  }
  return Object.fromEntries(Object.entries(rows).map(([type,map])=>[type,{endpointSamples:measured[type],...count(map)}]));
}
console.log(JSON.stringify(Object.fromEntries(process.argv.slice(2).map(p=>[path.basename(p),seams(JSON.parse(fs.readFileSync(p,'utf8')))])),null,2));
