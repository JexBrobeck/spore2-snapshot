// T36. Disposable geometry only. Inspection maps faces back to paid growth sites.
// No viewport, clock, creature names or rendering state enter the interpreter.
import * as T from '../vendor/three/three.module.min.js';

import {describeBody,skinLimits} from './shape.mjs';
export {describeBody};

const palette=[0x796155,0x2a9896,0xf9d494,0x184959,0xe97644,0xe7ad60,0x522840,0xc5edd1].map(c=>new T.Color(c));
const levels={focus:[12,8,9],near:[6,4,0],far:[4,2,0]};
const provenance=new WeakMap();

export function matchesBody(g,shape,tier){
  const source=provenance.get(g);
  return !!source && source.key===shape.key && source.tier===tier;
}

// For a ray hit on a join, return both sites. No geometric guess at simulation contacts.
export function siteAtFace(geometry,face){
  if(!Number.isInteger(face)||face<0||face>=geometry.index.count/3)return null;
  const source=provenance.get(geometry);
  return source?.spans.find(s=>face<s.end)?.paths.slice()??null;
}

// Attribute an explicit connection to the endpoint on its side of the
// midpoint. Retain both paths for exact joined-face inspection.
export function branchSites(g,shape){
  const source=provenance.get(g);
  if(!source||source.key!==shape.key)throw RangeError('stale surface');
  const ids=new Map(shape.zones.map((z,i)=>[z.path,i]));
  const tag=new Uint8Array(g.attributes.position.count);
  const p=g.attributes.position.array,index=g.index.array;
  let start=0;
  for(const {end,paths} of source.spans){
    const a=ids.get(paths[0]),b=ids.get(paths[1]);
    const [x,y,z]=shape.zones[a].pos;
    const [u,v,w]=b===undefined?[x,y,z]:shape.zones[b].pos;
    for(let j=start;j<end*3;j++){
      const i=index[j],k=i*3;
      const side=(p[k]-.5*(u+x))*(u-x)+(p[k+1]-.5*(v+y))*(v-y)+(p[k+2]-.5*(w+z))*(w-z);
      tag[i]=side>0?b:a;
    }
    start=end*3;
  }
  return tag;
}

// Templates contain angular samples only, never a body. Avoid a Vector3, Color
// and several trig calls per vertex on first presentation.
const patterns={};
for(const [tier,[sides,bands,tufts]] of Object.entries(levels)){
  const rim=Array.from({length:sides},(_,i)=>{
    const a=2*Math.PI*i/sides;
    return [Math.cos(a),Math.sin(a)];
  });
  const rings=Array.from({length:bands-1},(_,i)=>{
    const a=(i+1)*Math.PI/bands;
    return [-Math.cos(a),Math.sin(a)];
  });
  const hairs=Array.from({length:tufts},(_,i)=>{
    const y=(i+.5)/tufts,w=Math.sqrt(1-y*y),a=i*2.399963,s=Math.sin(a),c=Math.cos(a);
    const x=w*c,z=w*s;
    const base=Array.from({length:3},(_,j)=>{
      const theta=j*2*Math.PI/3,p=.19*Math.cos(theta),q=.19*Math.sin(theta);
      return [-s*p+y*c*q,(-z*s-x*c)*q,c*p+y*s*q];
    });
    return {x,y,z,base};
  });
  patterns[tier]={rim,rings,hairs};
}

// Three's indexed area-weighted normals, accumulated on the packed positions.
// The same pass measures the bounding radius once the box is known.
function finish(xyz,index,normal,center){
  for(let i=0;i<index.length;i+=3){
    const a=index[i]*3,b=index[i+1]*3,c=index[i+2]*3;
    const x=xyz[c]-xyz[b],y=xyz[c+1]-xyz[b+1],z=xyz[c+2]-xyz[b+2];
    const u=xyz[a]-xyz[b],v=xyz[a+1]-xyz[b+1],w=xyz[a+2]-xyz[b+2];
    const nx=y*w-z*v,ny=z*u-x*w,nz=x*v-y*u;
    normal[a]+=nx;normal[a+1]+=ny;normal[a+2]+=nz;
    normal[b]+=nx;normal[b+1]+=ny;normal[b+2]+=nz;
    normal[c]+=nx;normal[c+1]+=ny;normal[c+2]+=nz;
  }
  let r2=0;
  for(let i=0;i<xyz.length;i+=3){
    const x=normal[i],y=normal[i+1],z=normal[i+2];
    const inv=1/(Math.sqrt(x*x+y*y+z*z)||1);
    normal[i]=x*inv;normal[i+1]=y*inv;normal[i+2]=z*inv;
    const a=xyz[i]-center.x,b=xyz[i+1]-center.y,c=xyz[i+2]-center.z;
    r2=Math.max(r2,a*a+b*b+c*c);
  }
  return Math.sqrt(r2);
}

export function surface(snapshot,detail='focus'){
  return buildSurface(describeBody(snapshot),detail);
}

export function buildSurface(shape,detail='focus',limit=Infinity){
  if(!Object.hasOwn(levels,detail))throw RangeError('invalid detail');
  const [sides,bands,tufts]=levels[detail],{rim,rings,hairs}=patterns[detail];
  const cells=new Map(),edges=[],seen=new Set(),spans=[];
  let hairCount=0;
  for(const z of shape.zones){
    const mass=z.tissue.reduce((a,b)=>a+b,0);
    if(!mass)continue;
    const color=new T.Color(0);
    for(let i=0;i<8;i++){
      const k=z.tissue[i]/mass,c=palette[i];
      color.r+=c.r*k;color.g+=c.g*k;color.b+=c.b*k;
    }
    const r=1.52*Math.cbrt(mass),axes=z.axes.map(Math.sqrt);
    const scale=r/Math.cbrt(axes[0]*axes[1]*axes[2]);
    if(z.tissue[2])hairCount+=tufts;
    cells.set(z.path,{id:cells.size,p:new T.Vector3(...z.pos),r,axes:axes.map(x=>x*scale),
      color,z,coat:z.tissue[2]/mass});
  }
  for(const a of cells.values())for(const key of [a.z.parent,...a.z.links]){
    const b=cells.get(key);
    if(!b||a===b||a.p.equals(b.p))continue;
    const pair=Math.min(a.id,b.id)*128+Math.max(a.id,b.id);
    if(!seen.has(pair)){seen.add(pair);edges.push([a,b]);}
  }
  const count=cells.size*(2+sides*(bands-1))+edges.length*sides*bands+4*hairCount;
  const triangles=(cells.size+edges.length)*2*sides*(bands-1)+3*hairCount;
  const Index=count>65535?Uint32Array:Uint16Array;
  const bytes=36*count+Index.BYTES_PER_ELEMENT*3*triangles;
  if(bytes>limit)throw RangeError('geometry budget');
  const xyz=new Float32Array(3*count),rgb=new Float32Array(3*count),normal=new Float32Array(3*count);
  const index=new Index(3*triangles);
  let n=0,k=0;
  const box=new T.Box3(),lo=box.min,hi=box.max;
  function vertex(x,y,z,c,light=1){
    const i=3*n;
    xyz[i]=x;xyz[i+1]=y;xyz[i+2]=z;
    lo.x=Math.min(lo.x,xyz[i]);lo.y=Math.min(lo.y,xyz[i+1]);lo.z=Math.min(lo.z,xyz[i+2]);
    hi.x=Math.max(hi.x,xyz[i]);hi.y=Math.max(hi.y,xyz[i+1]);hi.z=Math.max(hi.z,xyz[i+2]);
    rgb[i]=c.r*light;rgb[i+1]=c.g*light;rgb[i+2]=c.b*light;
    return n++;
  }
  function face(a,b,c){index[k++]=a;index[k++]=b;index[k++]=c;}
  function ring(start){
    for(let j=0;j<sides;j++){
      const a=start+j,b=start+(j+1)%sides;
      face(a-sides,b-sides,a);face(a,b-sides,b);
    }
  }
  for(const {p,r,axes:[rx,ry,rz],color,coat,z:zone} of cells.values()){
    const south=vertex(p.x,p.y-ry,p.z,color,.65);
    for(const [y,width] of rings){
      const start=n;
      for(const [u,v] of rim)vertex(p.x+width*u*rx,p.y+y*ry,p.z-width*v*rz,color,.94+.23*y);
      if(start===south+1){
        for(let j=0;j<sides;j++)face(south,start+(j+1)%sides,start+j);
      }else ring(start);
    }
    const north=vertex(p.x,p.y+ry,p.z,color,1.2);
    for(let j=0;j<sides;j++)face(north,north-sides+j,north-sides+(j+1)%sides);
    if(coat)for(const {x,y,z,base} of hairs){
      const l=r*coat*.9;
      const tip=vertex(p.x+x*rx+x*l,p.y+y*ry+y*l,p.z+z*rz+z*l,palette[2]);
      for(const [a,b,c] of base)vertex(p.x+x*rx*.9+r*a,p.y+y*ry*.9+r*b,p.z+z*rz*.9+r*c,color);
      for(let j=0;j<3;j++)face(tip,tip+1+j,tip+1+(j+1)%3);
    }
    spans.push({end:k/3,paths:[zone.path]});
  }
  const d=new T.Vector3(),u=new T.Vector3(),v=new T.Vector3(),p=new T.Vector3(),c=new T.Color();
  for(const [a,b] of edges){
    d.subVectors(b.p,a.p).normalize();
    if(Math.abs(d.y)<.95)u.set(d.z,0,-d.x);
    else u.set(0,-d.z,d.y);
    u.normalize();v.crossVectors(d,u);
    for(let i=0;i<bands;i++){
      const start=n,t=i/(bands-1);
      p.copy(a.p).lerp(b.p,t);c.copy(a.color).lerp(b.color,t);
      const width=(a.r*(1-t)+b.r*t)*(.72-.29*Math.sin(Math.PI*t));
      for(const [cos,sin] of rim){
        const s=width*cos,h=width*sin;
        vertex(p.x+u.x*s+v.x*h,p.y+u.y*s+v.y*h,p.z+u.z*s+v.z*h,c,.89+.1*cos);
      }
      if(i)ring(start);
    }
    spans.push({end:k/3,paths:[a.z.path,b.z.path]});
  }
  if(n!==count||k!==index.length)throw Error('surface allocation mismatch');
  const g=new T.BufferGeometry(),center=box.getCenter(new T.Vector3());
  g.setAttribute('position',new T.BufferAttribute(xyz,3));
  g.setAttribute('color',new T.BufferAttribute(rgb,3));
  g.setAttribute('normal',new T.BufferAttribute(normal,3));
  g.setIndex(new T.BufferAttribute(index,1));
  g.boundingBox=box;
  g.boundingSphere=new T.Sphere(center,finish(xyz,index,normal,center));
  g.userData={zones:cells.size,edges:edges.length,triangles,bytes};
  provenance.set(g,{key:shape.key,tier:detail,spans});
  g.addEventListener('dispose',()=>provenance.delete(g));
  return g;
}

// Input ordered by visual priority. Reserve terrain and other passes before calling.
// Upper bounds include all sites, even depleted ones, and count links before deduplication.
export function planDetail(bodies,phone,available,{scaleTrial=false,keepFocus=false,skin=false}={}){
  if(scaleTrial && phone)throw RangeError('desktop scale trial only');
  const max=phone?16:scaleTrial?75:40,near=phone?3:7;
  if(bodies.length>max)throw RangeError('visible pool exceeded');
  if(!Number.isSafeInteger(available)||available<0)throw RangeError('invalid triangle budget');
  const cap=Math.min(available,phone?90000:240000);
  const ranks=Object.keys(levels);
  const bounds=bodies.map(({zones})=>{
    if(skin)return ranks.map(name=>skinLimits[name]);
    const edges=zones.reduce((n,z)=>n+Number(z.parent!==null)+z.links.length,0);
    const coated=zones.filter(z=>z.tissue[2]>0).length;
    return ranks.map(name=>{
      const [s,b,h]=levels[name];
      return (zones.length+edges)*2*s*(b-1)+coated*3*h;
    });
  });
  const selected=bodies.map((_,i)=>i===0?0:i<=near?1:2);
  let triangles=selected.reduce((n,k,i)=>n+bounds[i][k],0);
  for(let i=selected.length-1;i>=(keepFocus?1:0)&&triangles>cap;i--){
    while(triangles>cap&&selected[i]<2){
      const k=selected[i]++;
      triangles-=bounds[i][k]-bounds[i][k+1];
    }
  }
  if(triangles>cap)throw RangeError('insufficient geometry budget');
  return {tiers:selected.map(k=>ranks[k]),triangles};
}
