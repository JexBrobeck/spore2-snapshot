// T42 B at focus, A at a distance. One tapered prism per paid site. The
// rings are material boundaries on that segment. They cannot sprout a site.
// Coordinates use the development frame (+x forward, +y up, +z sideways).
import {blendPigment} from './appearance.mjs';
const {min,max,sqrt,hypot,sin,cos,PI}=Math;
const faces={
  focus:{sides:7,rings:[[.055,.55,.52],[.23,.94,.93],[.259,.96,.42],[.286,1.02,1.15],
    [.36,1.08,1],[.68,1.01,1.03],[.91,.71,.93]]},
  near:{sides:5,rings:[[.06,.56,.66],[.25,.94,.72],[.39,1.08,1.06],[.84,.88,1]]},
  far:{sides:4,rings:[[.12,.76,.83],[.74,1.01,1]]}
};
const sum=a=>a.reduce((v,n)=>v+n,0);
const mix=(a,b,t)=>a.map((x,j)=>x+(b[j]-x)*t);
const clamp=v=>max(0,min(1,v));
const palette={
  lagoon:[[16,67,79],[32,167,161],[156,238,200],[255,160,68]],
  ember:[[92,36,62],[223,83,57],[255,191,89],[255,238,173]],
  indigo:[[35,36,79],[106,91,185],[177,171,247],[107,233,223]]
};
function pigments(root){
  const mass=sum(root);
  if(root[4]*8>mass)return palette.indigo;
  if(root[6]*6>mass)return palette.ember;
  return palette.lagoon;
}
export function latticeCost(n,tier){
  const d=faces[tier];
  if(!d||!Number.isInteger(n)||n<1||n>128)throw RangeError('growth segments');
  const bands=d.sides*d.rings.length;
  return {vertices:n*(bands+2),triangles:n*bands*2};
}
export function lattice(zones,tier,look){
  const {vertices,triangles}=latticeCost(zones.length,tier);
  const position=new Float32Array(vertices*3),color=new Uint8Array(vertices*3);
  const index=new Uint16Array(triangles*3),site=new Uint8Array(vertices);
  const {sides,rings}=faces[tier];
  const [dark,hide,light,accent]=look?palette.lagoon.map((c,i)=>
    blendPigment(c,palette.indigo[i],palette.ember[i],look)):pigments(zones[0].tissue);
  const soft=look?.soft??0;
  const placed=new Map();
  let cursor=0,ix=0,bottom=Infinity,top=-Infinity,depth=0,minX=0,maxX=0;
  function vertex(i,x,y,z,c,f){
    const j=3*cursor;
    position[j]=x;position[j+1]=y;position[j+2]=z;
    for(let k=0;k<3;k++)color[j+k]=max(0,min(255,Math.round(c[k]*f)));
    bottom=min(bottom,y);top=max(top,y);depth=max(depth,Math.abs(z));
    minX=min(minX,x);maxX=max(maxX,x);site[cursor]=i;cursor++;
  }
  function face(a,b,c){index[ix++]=a;index[ix++]=b;index[ix++]=c;}
  for(const [id,z] of zones.entries()){
    const mass=sum(z.tissue);
    if(!mass||placed.has(z.path))throw RangeError('unpaid or duplicate site');
    const parent=placed.get(z.parent);
    if(id&&!parent)throw RangeError('unattached site');
    const [x,y,w]=z.pos;
    let [a,b,c]=parent?.pos??[x-1,y,w];
    const length=hypot(x-a,y-b,w-c);
    if(!(length>0))throw RangeError('zero reach');
    const dx=(x-a)/length,dy=(y-b)/length,dz=(w-c)/length;
    const flat=hypot(dx,dz);
    const ux=flat?dz/flat:1,uz=flat?-dx/flat:0;
    const vx=dy*uz,vy=dz*ux-dx*uz,vz=-dy*ux;
    const radius=(parent?sqrt(1.82*mass/(PI*(length*.73+2.1))):Math.cbrt(3*mass/(4*PI))*1.32)*
      (look?.76+.51*look.girth+.22*soft:1);
    const start=parent?-min(radius*.36,length*.25):-radius*1.25;
    const end=parent?length+radius*.87:radius*1.25;
    if(!parent){a=x;b=y;c=w;}
    const sense=clamp(z.tissue[7]*4/mass),pigment=clamp(z.tissue[6]*2/mass);
    const plate=clamp(z.tissue[4]*3/mass);
    const wide=(1+.18*Math.log2(z.axes[2])+.24*plate)*(look?.83+.39*look.span:1);
    const tall=(1+.14*Math.log2(z.axes[1]))/wide;
    const base=mix(hide,dark,.18+.28*pigment);
    const edge=mix(light,accent,clamp(sense+pigment*.83+plate*.18));
    const gleam=mix(tier==='focus'&&sense>.1?[255,249,195]:edge,base,soft*.84);
    const low=cursor;
    vertex(id,a+dx*start,b+dy*start,c+dz*start,dark,.8);
    for(const [ri,[along,scale,tone]] of rings.entries()){
      // Open the hard collar into evenly spaced sections of a rounded
      // lobe. Both surfaces use the same closed rings and paid endpoints.
      const fraction=along+soft*((ri+1)/(rings.length+1)-along);
      const u=start+(end-start)*fraction;
      const seam=tier==='focus'&&ri===3;
      const warm=seam?mix(accent,light,.25):mix(base,edge,clamp((along-.42)*1.36+pigment*.2));
      const round=2*sqrt(fraction*(1-fraction));
      const radiusAt=radius*(scale+(round-scale)*soft)*(look?1+(.5-look.taper)*(fraction-.5)*.8:1);
      const stripe=look?cos(2*PI*(fraction*(1+look.bands*2)+look.phase))*.23*look.bands:0;
      for(let j=0;j<sides;j++){
        const angle=(j+.26+(id%2)*.09)*2*PI/sides;
        const right=cos(angle)*radiusAt*wide,up=sin(angle)*radiusAt*tall;
        const height=clamp(.48+.48*vy*sin(angle)+.13*dy);
        const t=mix(seam?warm:mix(dark,warm,.28+.76*height),base,soft*.84);
        vertex(id,a+dx*u+ux*right+vx*up,b+dy*u+vy*up,c+dz*u+uz*right+vz*up,t,tone+(1-tone)*soft+stripe);
      }
    }
    const high=cursor;
    vertex(id,a+dx*end,b+dy*end,c+dz*end,gleam,1.1);
    for(let j=0;j<sides;j++){
      const k=(j+1)%sides;
      face(low,low+1+k,low+1+j);
      for(let s=low+1;s<high-sides;s+=sides){
        face(s+j,s+k,s+j+sides);face(s+k,s+k+sides,s+j+sides);
      }
      face(high,high-sides+j,high-sides+k);
    }
    placed.set(z.path,z);
  }
  if(ix!==index.length||cursor!==vertices)throw Error('lattice accounting');
  return {position,color,index,site,bottom,top,minX,maxX,depth,soft,stride:vertices/zones.length,
    bytes:position.byteLength+color.byteLength+index.byteLength+site.byteLength};
}

// Estimate a smooth normal from each posed lobe's two poles and radial
// displacement. Sampling after articulation keeps the highlight attached
// to a bending limb. Four signed bytes per vertex including softness.
export function coat(dst,pos,start,model){
  const {stride,soft,site}=model;
  const finish=Math.round(soft*127);
  for(let a=start;a<start+site.length;a+=stride){
    const lo=3*a,hi=3*(a+stride-1);
    const x=pos[lo],y=pos[lo+1],z=pos[lo+2];
    const dx=pos[hi]-x,dy=pos[hi+1]-y,dz=pos[hi+2]-z;
    const inv=1/max(1e-12,dx*dx+dy*dy+dz*dz);
    for(let i=a;i<a+stride;i++){
      const p=3*i,k=4*i;
      const u=pos[p]-x,v=pos[p+1]-y,w=pos[p+2]-z;
      const t=clamp((dx*u+dy*v+dz*w)*inv);
      const q=t-.68*(t-.5);
      const nx=u-q*dx,ny=v-q*dy,nz=w-q*dz;
      const scale=127/sqrt(max(1e-12,nx*nx+ny*ny+nz*nz));
      dst[k]=Math.round(nx*scale);dst[k+1]=Math.round(ny*scale);
      dst[k+2]=Math.round(nz*scale);dst[k+3]=finish;
    }
  }
}
