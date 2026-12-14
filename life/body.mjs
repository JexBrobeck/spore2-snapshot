// T36. One disposable indexed surface per distinct growth snapshot and detail level.
// Coordinates follow the graph. No renderer-owned contact or phenotype state.
import * as T from '../vendor/three/three.module.min.js';

const V=T.Vector3;
const palette=[0x796155,0x2a9896,0xf9d494,0x184959,0xe97644,0xe7ad60,0x522840,0xc5edd1].map(c=>new T.Color(c));
const levels={focus:[12,8,9],near:[6,4,0],far:[4,2,0]};
export function surface(snapshot,detail='focus'){
  const [sides,bands,tufts]=levels[detail];
  const cells=new Map(),edges=[],seen=new Set();
  for(const z of snapshot.zones){
    const mass=z.tissue.reduce((a,b)=>a+b,0);
    if(!mass)continue;
    const color=new T.Color(0);
    z.tissue.forEach((v,i)=>color.add(palette[i].clone().multiplyScalar(v/mass)));
    const radius=1.52*Math.cbrt(mass);
    const shape=z.axes.map(v=>Math.sqrt(v));
    const scale=radius/Math.cbrt(shape[0]*shape[1]*shape[2]);
    cells.set(z.path,{point:new V(...z.pos),r:radius,axes:new V(...shape).multiplyScalar(scale),
      color,z,coat:z.tissue[2]/mass});
  }
  for(const a of cells.values())for(const key of [a.z.parent,...a.z.links]){
    const b=cells.get(key);
    if(!b||a===b)continue;
    const pair=[key,a.z.path].sort().join('/');
    if(seen.has(pair)||a.point.equals(b.point))continue;
    seen.add(pair);
    edges.push([a,b]);
  }
  const hairs=[...cells.values()].reduce((n,c)=>n+(c.coat?tufts:0),0);
  const count=cells.size*(2+sides*(bands-1))+edges.length*sides*bands+4*hairs;
  const triangles=cells.size*2*sides*(bands-1)+edges.length*2*sides*(bands-1)+3*hairs;
  const xyz=new Float32Array(3*count),rgb=new Float32Array(3*count);
  const index=new (count>65535?Uint32Array:Uint16Array)(3*triangles);
  let n=0,k=0;
  function vertex(point,c,light=1){
    point.toArray(xyz,3*n);
    rgb[3*n]=c.r*light;rgb[3*n+1]=c.g*light;rgb[3*n+2]=c.b*light;
    return n++;
  }
  function face(a,b,c){index[k++]=a;index[k++]=b;index[k++]=c;}
  // Right-handed basis, rings progress along the positive longitudinal axis.
  function ring(start,join){
    if(!join)return;
    for(let j=0;j<sides;j++){
      const a=start+j,b=start+(j+1)%sides;
      face(a-sides,b-sides,a);face(a,b-sides,b);
    }
  }
  const angles=Array.from({length:sides},(_,i)=>2*Math.PI*i/sides);
  for(const {point,r,axes,color,coat} of cells.values()){
    const south=vertex(point.clone().add(new V(0,-axes.y,0)),color,.65);
    for(let i=1;i<bands;i++){
      const y=-Math.cos(i*Math.PI/bands),width=Math.sin(i*Math.PI/bands);
      const start=n;
      for(const t of angles){
        const dir=new V(width*Math.cos(t),y,-width*Math.sin(t));
        vertex(dir.multiply(axes).add(point),color,.94+.23*y);
      }
      ring(start,i>1);
      if(i===1)for(let j=0;j<sides;j++)face(south,start+(j+1)%sides,start+j);
    }
    const north=vertex(point.clone().add(new V(0,axes.y,0)),color,1.2);
    for(let j=0;j<sides;j++)face(north,north-sides+j,north-sides+(j+1)%sides);
    if(coat)for(let i=0;i<tufts;i++){
      const y=(i+.5)/tufts,w=Math.sqrt(1-y*y),t=i*2.399963;
      const d=new V(w*Math.cos(t),y,w*Math.sin(t));
      const base=d.clone().multiply(axes).multiplyScalar(.9).add(point);
      const u=new V(-Math.sin(t),0,Math.cos(t)),v=new V().crossVectors(d,u);
      const tip=vertex(d.clone().multiply(axes).add(point).addScaledVector(d,r*coat*.9),palette[2]);
      for(let j=0;j<3;j++){
        const a=j*2*Math.PI/3;
        vertex(base.clone().addScaledVector(u,r*.19*Math.cos(a)).addScaledVector(v,r*.19*Math.sin(a)),color);
      }
      for(let j=0;j<3;j++)face(tip,tip+1+j,tip+1+(j+1)%3);
    }
  }
  for(const [a,b] of edges){
    const d=b.point.clone().sub(a.point).normalize();
    const u=new V().crossVectors(Math.abs(d.y)<.95?new V(0,1,0):new V(1,0,0),d).normalize();
    const v=new V().crossVectors(d,u);
    for(let i=0;i<bands;i++){
      const start=n,t=i/(bands-1),p=a.point.clone().lerp(b.point,t);
      const c=a.color.clone().lerp(b.color,t);
      const width=(a.r*(1-t)+b.r*t)*(.72-.29*Math.sin(Math.PI*t));
      for(const theta of angles)vertex(p.clone().addScaledVector(u,width*Math.cos(theta))
        .addScaledVector(v,width*Math.sin(theta)),c,.89+.1*Math.cos(theta));
      ring(start,i>0);
    }
  }
  if(n!==count||k!==index.length)throw Error('surface allocation mismatch');
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.BufferAttribute(xyz,3));
  g.setAttribute('color',new T.BufferAttribute(rgb,3));
  g.setIndex(new T.BufferAttribute(index,1));
  g.computeVertexNormals();
  g.computeBoundingSphere();
  g.userData={zones:cells.size,edges:edges.length,triangles,bytes:3*xyz.byteLength+index.byteLength};
  return g;
}

// Input ordered by visual priority. Reserve terrain and other passes before calling.
// Upper bounds include all sites, even depleted ones, and count links before deduplication.
export function planDetail(bodies,phone,available){
  const max=phone?16:40,near=phone?3:7;
  if(bodies.length>max)throw RangeError('visible pool exceeded');
  const cap=Math.min(available,phone?90000:240000);
  if(!Number.isSafeInteger(cap)||cap<0)throw RangeError('invalid triangle budget');
  const ranks=Object.keys(levels);
  const bounds=bodies.map(({zones})=>{
    const edges=zones.reduce((n,z)=>n+Number(z.parent!==null)+z.links.length,0);
    const coated=zones.filter(z=>z.tissue[2]>0).length;
    return ranks.map(name=>{
      const [s,b,h]=levels[name];
      return (zones.length+edges)*2*s*(b-1)+coated*3*h;
    });
  });
  const selected=bodies.map((_,i)=>i===0?0:i<=near?1:2);
  let triangles=selected.reduce((n,k,i)=>n+bounds[i][k],0);
  for(let i=selected.length-1;i>=0&&triangles>cap;i--){
    while(triangles>cap&&selected[i]<2){
      const k=selected[i]++;
      triangles-=bounds[i][k]-bounds[i][k+1];
    }
  }
  if(triangles>cap)throw RangeError('insufficient geometry budget');
  return {tiers:selected.map(k=>ranks[k]),triangles};
}
