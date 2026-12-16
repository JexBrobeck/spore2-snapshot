// Disposable T36 skin. The growth graph supplies all material and branch
// connections. The sampling grid has no role in collision or simulation.
import {describeBody,skinLimits} from './shape.mjs';

const {min,max,abs,sqrt,cbrt,floor,ceil,round,sin,cos,PI}=Math;
const clamp=x=>min(1,max(0,x));
const lerp=(a,b,t)=>a+(b-a)*t;
const smooth=t=>clamp(t)**2*(3-2*clamp(t));
const sum=xs=>xs.reduce((a,b)=>a+b,0);

// Description-independent topology. Exclude unpaid sites and edges touching
// them, and collapse duplicate undirected connections from fusion.
function network(zones){
  const points=[],byPath=new Map(),links=[],seen=new Set();
  for(let i=0;i<zones.length;i++){
    const z=zones[i],m=sum(z.tissue);
    if(!m)continue;
    const [st,mat,fi,flow,air,fat,ink,sense]=z.tissue.map(n=>n/m);
    const r=cbrt(m)*(1.02+mat*.55+fat*.31-.47*ink-.83*air-.20*sense);
    const axes=z.axes.map(Math.sqrt),volume=cbrt(axes[0]*axes[1]*axes[2]);
    const [rx,ry,rz]=axes.map(a=>a*r/volume);
    const [x,y,zc]=z.pos;
    const p={x,y,z:zc,r,rx,ry,rz,m,st,mat,fi,flow,air,fat,ink,sense,site:z,i,adjacent:[]};
    points.push(p);byPath.set(z.path,p);
  }
  for(const b of points)for(const path of [b.site.parent,...b.site.links]){
    const a=byPath.get(path);
    if(!a||a===b)continue;
    const id=min(a.i,b.i)*128+max(a.i,b.i);
    if(seen.has(id))continue;
    seen.add(id);
    a.adjacent.push(b);b.adjacent.push(a);
    const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z;
    const rr=dx*dx+dy*dy+dz*dz;
    if(rr)links.push({a,b,dx,dy,dz,rr});
  }
  // Disconnected material must never bridge a missing site just because
  // the two implicit fields overlap. Ask for discrete branch geometry.
  if(points.length){
    const stack=[points[0]],connected=new Set(stack);
    while(stack.length){
      for(const neighbor of stack.pop().adjacent)if(!connected.has(neighbor)){
        connected.add(neighbor);stack.push(neighbor);
      }
    }
    if(connected.size!==points.length)throw RangeError('disconnected growth sites');
  }
  return {points,links};
}

function bounds(points,h){
  let x0=Infinity,y0=x0,z0=x0,x1=-x0,y1=x1,z1=x1;
  for(const p of points){
    const r=max(p.r,p.rx,p.ry,p.rz);
    x0=min(x0,p.x-r);x1=max(x1,p.x+r);
    y0=min(y0,p.y-r);y1=max(y1,p.y+r);
    z0=min(z0,p.z-r);z1=max(z1,p.z+r);
  }
  const extra=2;
  // Symmetric lattice with a fixed origin, independent of which bud appeared last.
  const x=floor((x0-extra)/h)-2,y=floor((y0-extra)/h)-2,z=floor((z0-extra)/h)-2;
  const w=ceil((x1+extra)/h)-x+3,d=ceil((y1+extra)/h)-y+3,l=ceil((z1+extra)/h)-z+3;
  return {x:x*h,y:y*h,z:z*h,w,d,l,n:w*d*l,h};
}
function stamp(field,ids,g,points,links){
  const {w,d,l,h}=g,slice=w*d;
  const join=(i,v,k,id)=>{
    const a=field[i],f=max(0,k-abs(a-v));
    field[i]=min(a,v)-f*f*(.25/k);
    if(v<a)ids[i]=id;
  };
  for(const p of points){
    const {x,y,z,rx,ry,rz}=p;
    const k=min(2.2,p.r*.72),puff=k+2*h;
    const x0=max(0,ceil((x-rx-puff-g.x)/h)),x1=min(w-1,floor((x+rx+puff-g.x)/h));
    const y0=max(0,ceil((y-ry-puff-g.y)/h)),y1=min(d-1,floor((y+ry+puff-g.y)/h));
    const z0=max(0,ceil((z-rz-puff-g.z)/h)),z1=min(l-1,floor((z+rz+puff-g.z)/h));
    for(let iz=z0;iz<=z1;iz++)for(let iy=y0;iy<=y1;iy++){
      const q=((g.y+iy*h-y)/ry)**2+((g.z+iz*h-z)/rz)**2;
      let i=iz*slice+iy*w+x0;
      for(let ix=x0;ix<=x1;ix++,i++){
        const t=(g.x+ix*h-x)/rx;
        join(i,(sqrt(t*t+q)-1)*p.r,k,p.i);
      }
    }
  }
  for(const {a,b,dx,dy,dz,rr} of links){
    const r0=a.r*.77,r1=b.r*.77,inv=1/rr;
    const k=min(1.9,min(r0,r1)*.91);
    const r=max(r0,r1)+k+2*h;
    const x0=max(0,ceil((min(a.x,b.x)-r-g.x)/h)),x1=min(w-1,floor((max(a.x,b.x)+r-g.x)/h));
    const y0=max(0,ceil((min(a.y,b.y)-r-g.y)/h)),y1=min(d-1,floor((max(a.y,b.y)+r-g.y)/h));
    const z0=max(0,ceil((min(a.z,b.z)-r-g.z)/h)),z1=min(l-1,floor((max(a.z,b.z)+r-g.z)/h));
    for(let iz=z0;iz<=z1;iz++)for(let iy=y0;iy<=y1;iy++){
      const y=g.y+iy*h-a.y,z=g.z+iz*h-a.z;
      let i=iz*slice+iy*w+x0;
      for(let ix=x0;ix<=x1;ix++,i++){
        const x=g.x+ix*h-a.x,t=clamp((x*dx+y*dy+z*dz)*inv);
        const u=x-t*dx,v=y-t*dy,q=z-t*dz;
        const width=lerp(r0,r1,t)*(1-.61*t*(1-t));
        join(i,sqrt(u*u+v*v+q*q)-width,k,t<.5?a.i:b.i);
      }
    }
  }
}

// If a lattice face is exactly a checkerboard of signs, a single dual edge
// would have four incident faces. Close the shorter gap on the grid, only
// inside the sampled material field. Repeat until neighboring faces agree.
function disambiguate(field,ids,g){
  const {w,d,l,h}=g,s=w*d;
  let changes=0;
  for(let pass=0;pass<5;pass++){
    let count=0;
    for(let z=0;z<l-1;z++)for(let y=0;y<d-1;y++){
      let i=z*s+y*w;
      for(let x=0;x<w-1;x++,i++){
        const a=field[i]<0;
        const b=a!==(field[i+1]<0),c=a!==(field[i+w]<0),f=a!==(field[i+s]<0);
        if(b+c+f<2)continue;
        for(let axis=0;axis<3;axis++){
          if(!(axis===0?b&&c:axis===1?b&&f:c&&f))continue;
          const u=axis===2?w:1,v=axis===0?w:s;
          if((field[i+u+v]<0)!==a)continue;
          const p=a?i+u:i,q=a?i+v:i+u+v;
          const j=field[p]<field[q]?p:q;
          const src=a?i:i+u;
          field[j]=-h*.12;
          ids[j]=ids[src];count++;
          break;
        }
      }
    }
    changes+=count;
    if(!count)return changes;
  }
  throw RangeError('ambiguous skin boundary');
}

// One vertex per mixed-sign cell. Index each crossed edge exactly once.
// The position is the average of the interpolated crossings. Normals come
// from the sampled field, preserving smooth shading on the lower tiers.
function contour(field,ids,g,limit){
  const {w,d,l,h}=g,slice=w*d;
  const stride=[1,w,slice],corners=[0,1,w,w+1,slice,slice+1,slice+w,slice+w+1];
  const cells=new Uint32Array(g.n);
  const values=new Float32Array(8);
  const positions=[],normals=[],sites=[],index=[];
  for(let z=0;z<l-1;z++)for(let y=0;y<d-1;y++){
    let cell=z*slice+y*w;
    for(let x=0;x<w-1;x++,cell++){
      const sign=field[cell]<0;
      if(sign===(field[cell+1]<0)&&sign===(field[cell+w]<0)&&sign===(field[cell+w+1]<0)&&
        sign===(field[cell+slice]<0)&&sign===(field[cell+slice+1]<0)&&
        sign===(field[cell+slice+w]<0)&&sign===(field[cell+slice+w+1]<0))continue;
      let best=Infinity,tag=0;
      for(let j=0;j<8;j++){
        const i=cell+corners[j];
        values[j]=field[i];
        if(values[j]<best){best=values[j];tag=ids[i];}
      }
      let px=0,py=0,pz=0,count=0;
      for(let j=0;j<7;j++){
        const a=values[j];
        for(let bit=1;bit<8;bit<<=1){
          if(j&bit)continue;
          const b=values[j+bit];
          if((a<0)===(b<0))continue;
          const t=a/(a-b);
          px+=bit===1?t:j&1;
          py+=bit===2?t:(j>>1)&1;
          pz+=bit===4?t:j>>2;
          count++;
        }
      }
      if(!count)throw Error('missing crossing');
      const center=.0375;
      positions.push(g.x+(x+px/count*.925+center)*h,g.y+(y+py/count*.925+center)*h,g.z+(z+pz/count*.925+center)*h);
      const [a,b,c,e,f,i,j,k]=values;
      const nx=b+e+i+k-a-c-f-j,ny=c+e+j+k-a-b-f-i,nz=f+i+j+k-a-b-c-e;
      const length=sqrt(nx*nx+ny*ny+nz*nz)||1;
      normals.push(nx/length,ny/length,nz/length);
      const base=sites.length;
      sites.push(tag);cells[cell]=base+1;
      for(let axis=0;axis<3;axis++){
        if(sign===(field[cell+stride[axis]]<0))continue;
        const u=stride[(axis+1)%3],v=stride[(axis+2)%3];
        const p=cells[cell-u]-1,q=cells[cell-u-v]-1,r=cells[cell-v]-1;
        if(p<0||q<0||r<0)throw RangeError('clipped skin');
        if(sign)index.push(base,p,q,base,q,r);else index.push(base,q,p,base,r,q);
      }
      if(index.length>limit*3)throw RangeError('triangle budget');
    }
  }
  return {positions,normals,sites,index};
}

// A field gradient can face away from a very thin triangle at a crease.
// Project the three shading normals toward the geometric hemisphere in
// that case. This never changes positions, winding, sites or the graph.
function creases(v,n,indices){
  let pending=null;
  for(let pass=0;pass<8;pass++){
    let changed=false;
    for(let j=0;j<indices.length;j+=3){
      const a=indices[j]*3,b=indices[j+1]*3,c=indices[j+2]*3;
      if(pass&&!(pending[a]||pending[b]||pending[c]))continue;
      const u=v[b]-v[a],w=v[b+1]-v[a+1],t=v[b+2]-v[a+2];
      const x=v[c]-v[a],y=v[c+1]-v[a+1],z=v[c+2]-v[a+2];
      const nx=w*z-t*y,ny=t*x-u*z,nz=u*y-w*x;
      const d=nx*(n[a]+n[b]+n[c])+ny*(n[a+1]+n[b+1]+n[c+1])+nz*(n[a+2]+n[b+2]+n[c+2]);
      if(d>0)continue;
      const len=sqrt(nx*nx+ny*ny+nz*nz);
      if(!len)throw RangeError('empty contour triangle');
      const f=(.22-d/len/3)/len;
      pending??=new Uint8Array(n.length);
      changed=true;
      for(const i of [a,b,c]){
        const r=n[i]+nx*f,s=n[i+1]+ny*f,q=n[i+2]+nz*f;
        const inv=1/sqrt(r*r+s*s+q*q);
        n[i]=r*inv;n[i+1]=s*inv;n[i+2]=q*inv;
        pending[i]=1;
      }
    }
    if(!changed)return;
  }
  throw RangeError('unresolved skin crease');
}

const ramp=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)];
const mix=(a,s)=>[a[0]*s,a[1]*s,a[2]*s];
function pigment(p,root,x,y,z,ny){
  const amber=smooth(root.ink*5-.54),blue=smooth(root.air*10-.69);
  const dorsal=smooth(ny*.48+.66+.044*y);
  const wave=sin(.90*x+.72*cos(y*.75)+.49*sin(z*1.22));
  const base=ramp(ramp([.019,.37,.32],[.93,.195,.043],amber),[.105,.31,.68],blue);
  const stripe=ramp(ramp([.006,.045,.061],[.137,.013,.026],amber),[.043,.024,.18],blue);
  const shell=ramp(base,stripe,smooth(.43+.88*wave-.025*y));
  const ventral=ramp([.68,.48,.235],[.98,.80,.53],clamp(.75-.06*y));
  let skin=ramp(ventral,shell,dorsal);
  skin=ramp(skin,[.014,.078,.052],min(.63,p.ink*.96));
  if(p.ink>.35)skin=ramp(skin,[.033,.076,.065],smooth((p.ink-.35)*5)*.88);
  if(p.air>.29)skin=ramp(skin,ramp([.98,.23,.051],[.12,.53,.83],blue),clamp(p.air*1.75));
  if(p.sense>.2)skin=[.009,.052,.061];
  return mix(skin,.87+.13*ny);
}

// Flesh around sense-dense distal regions, fluted blades on exchange-rich
// surfaces and keratin ridges use the existing site's identity and tint.
function decorate(data,points,tier){
  const detail=tier===0,far=tier===2;
  const {positions:v,normals:n,colors:c,index,sites,finish}=data;
  let material=0;
  const norm=(x,y,z)=>{const t=1/(sqrt(x*x+y*y+z*z)||1);return [x*t,y*t,z*t];};
  const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];
  function sweep(p,axis,side,levels,sides,flatten=1){
    if(index.length/3+2*levels.length*sides-4>data.limit)throw RangeError('triangle budget');
    const tangent=norm(...cross(axis,side));
    if(!tangent.some(Boolean))return;
    const u=cross(tangent,axis);
    const base=sites.length;
    for(let row=0;row<levels.length;row++){
      const [offset,r,dx,color]=levels[row];
      const prev=levels[max(0,row-1)],next=levels[min(row+1,levels.length-1)];
      const a=next[0]-prev[0],b=next[1]-prev[1],d=next[2]-prev[2];
      for(let j=0;j<sides;j++){
        const phi=2*PI*j/sides,l=cos(phi),w=sin(phi);
        const Nx=l*a,Ny=w*a/flatten,Nz=-b-d*l;
        const len=1/(sqrt(Nx*Nx+Ny*Ny+Nz*Nz)||1);
        for(let k=0;k<3;k++){
          const center=k===0?p.x:k===1?p.y:p.z;
          v.push(center+axis[k]*offset+u[k]*(dx+l*r)+tangent[k]*w*r*flatten);
          n.push((u[k]*Nx+tangent[k]*Ny+axis[k]*Nz)*len);
          c.push(color[k]);
        }
        sites.push(p.i);finish.push(material);
        if(row){
          const a=base+row*sides+j,b=base+row*sides+(j+1)%sides;
          index.push(a-sides,b-sides,a,a,b-sides,b);
        }
      }
    }
    // Close both rings. End radii never reach zero.
    const end=base+(levels.length-1)*sides;
    for(let j=1;j<sides-1;j++)
      index.push(base,base+j+1,base+j,end,end+j,end+j+1);
  }
  for(const p of points){
    if(p.adjacent.length!==1)continue;
    const q=p.adjacent[0];
    const axis=norm(p.x-q.x,p.y-q.y,p.z-q.z);
    const side=abs(axis[0])<.85?[-1,0,0]:[0,1,0];
    material=1;
    if(p.sense>.24){
      const S=cbrt(p.m)*1.07;
      const u=norm(axis[0]+.22,axis[1]-.12,axis[2]);
      const col=[.002,.005,.012],dusk=[.017,.037,.041],cream=p.flow>.25?[.07,.88,.72]:p.sense>.52?[.46,.78,.08]:[.9,.63,.09];
      const levels=[
        [-.20,.17,dusk],[.09,.67,dusk],[.29,.807,dusk],
        [.49,.79,[.004,.026,.025]],[.58,.719,[.012,.015,.018]],
        [.645,.68,[.021,.037,.021]],[.695,.647,cream],[.77,.575,mix(cream,1.32)],
        [.792,.526,mix(cream,.54)],[.83,.486,col],[.91,.369,col],[.958,.17,col],[.973,.01,col]
      ];
      const dims=p.m>5?levels:[[-.15,.27,dusk],[.12,.47,dusk],[.61,.42,col],[.8,.28,col],[.86,.02,col]];
      material=2;
      const rings=far?[dims[0],dims[2],dims.at(-1)]:detail?dims:dims.filter((_,i)=>i%2===0);
      sweep(p,u,side,rings.map(([h,r,k])=>[(h+.33)*S,r*S,0,k]),detail?24:far?6:12);
    }else if(p.air>.29){
      const count=detail?5:far?1:3;
      const lat=norm(...cross(axis,side));
      const u=cross(lat,axis);
      for(let j=0;j<count;j++){
        const k=j-(count-1)/2;
        const dir=norm(...axis.map((a,i)=>a+u[i]*k*.23+lat[i]*.05*sin(j)));
        const L=cbrt(p.m*p.air)*3.28*(1-abs(k)*.1);
        const C=ramp([.78,.022,.012],[.94,.086,.046],.25*j);
        const row=[
          [-.18,.025,.0,[.15,.032,.012]],[.13,.083,.01,[.55,.043,.018]],[.41,.104,.035,C],
          [.66,.088,.058,ramp(C,[1,.43,.08],.43)],[.87,.055,.108,[1,.58,.13]],
          [1,.004,.148,[1,.83,.32]]
        ];
        const levels=far?[row[0],row[2],row[5]]:row;
        sweep(p,dir,side,levels.map(([h,r,x,k])=>[h*L,r*L,x*L,k]),detail?8:far?4:5,far?.68:.37);
      }
    }else if(p.ink>.3&&p.st<.22&&axis[1]<-.18){
      // Pigmented distal edges on compressible tissue. Follow the local
      // branch tangent and arc back to the plane of support.
      for(let j=far?0:-1;j<=(far?0:1);j++){
        const dir=norm(axis[0]+.72,axis[1]*.3,axis[2]+j*.62);
        const nail=[[-.23,.12,0,[.021,.06,.065]],[.42,.375,.03,[.016,.067,.062]],
          [.84,.33,.14,[.046,.128,.095]],[1.23,.257,.12,[.16,.19,.11]],[1.34,.065,.09,[.68,.48,.26]]];
        const levels=far?[nail[0],nail[2],nail[4]]:nail;
        sweep(p,dir,[0,-1,0],levels.map(([h,r,x,k])=>[h*p.r,r*p.r,(x+.35)*p.r,k]),detail?9:far?4:5,.7);
      }
    }else if(p.ink>.38&&p.st>.22){
      const L=p.r*2.56;
      const dir=norm(axis[0]*.22-.27,axis[1]+.56,axis[2]*.42);
      const row=[
        [-.22,.17,0,[.32,.057,.03]],[0,.34,.02,[.48,.093,.022]],
        [.39,.28,.08,[1,.31,.041]],[.77,.14,.16,[1,.59,.15]],
        [1,.005,.32,[1,.82,.37]]
      ];
      const levels=far?[row[0],row[1],row[4]]:row;
      sweep(p,dir,side,levels.map(([h,r,x,k])=>[h*L,r*L,x*L,k]),detail?10:far?4:7,.58);
    }
  }
  // Layer small tufts against the upper flanks. Keep a stable local
  // attachment as the lattice grows, and cap each site's fibre count.
  if(detail){
    material=3;
    const free=new Uint8Array(128),byID=new Array(128);
    for(const p of points){
      free[p.i]=min(14,round(p.m*p.fi*1.4));byID[p.i]=p;
    }
    for(let i=0;i<data.baseCount;i++){
      const j=3*i,id=sites[i],p=byID[id];
      if(!free[id]||n[j+1]<.38||v[j+1]<1.8||abs(n[j+2])<.38||p.fi<.083||n[j]>.36)continue;
      if(sin(v[j]*13.32+v[j+1]*2.8+abs(v[j+2])*8.28)<.45)continue;
      const u=norm(n[j]*.42-.82,n[j+1]*.43+.10,n[j+2]*.26);
      const tan=norm(...cross(u,[0,1,0]));
      const root={x:v[j],y:v[j+1],z:v[j+2],i:id};
      const C=c.slice(j,j+3),L=(.87+.13*sin(v[j]*4.85))*(1.02+3.2*p.fi);
      const tip=ramp(C,[.75,.71,.35],.29);
      sweep(root,u,tan,[[-.22*L,.135*L,0,mix(C,.75)],
        [.35*L,.28*L,.01*L,mix(C,.88)],[L,.012*L,.075*L,tip]],5,.28);
      free[id]--;
    }
  }
}

const tiers={focus:.72,near:1.46,far:2.37};

// Build once from a complete growth snapshot. Return transferable arrays.
// A failed admission leaves the current displayed mesh and the graph intact.
export function sculpt(snapshot,tier='focus',budgets={}){
  if(!Object.hasOwn(tiers,tier))throw RangeError('unknown skin tier');
  const step=tiers[tier],cap=skinLimits[tier],limit=budgets.triangles??cap;
  const bytes=budgets.bytes??2*1024*1024;
  if(!Number.isSafeInteger(limit)||limit<1||limit>cap||
    !Number.isSafeInteger(bytes)||bytes<1||bytes>2*1024*1024)
    throw RangeError('invalid skin budget');
  const shape=describeBody(snapshot);
  const net=network(shape.zones);
  if(!net.points.length)throw RangeError('empty shape');
  const grid=bounds(net.points,step);
  if(!Number.isInteger(grid.n)||grid.n<=0||grid.n>320000)throw RangeError('skin grid budget');
  const field=new Float32Array(grid.n).fill(10000),ids=new Uint8Array(grid.n);
  stamp(field,ids,grid,net.points,net.links);
  const repaired=disambiguate(field,ids,grid);
  const data=contour(field,ids,grid,limit);data.limit=limit;
  creases(data.positions,data.normals,data.index);
  const byID=new Map(net.points.map(p=>[p.i,p]));
  data.colors=[];
  for(let i=0;i<data.sites.length;i++){
    const j=3*i,p=byID.get(data.sites[i]);
    const v=data.positions,n=data.normals;
    const rgb=pigment(p,net.points[0],v[j],v[j+1],v[j+2],n[j+1]);
    data.colors.push(rgb[0],rgb[1],rgb[2]);
  }
  const {index,colors,sites}=data;
  const tmp=new Float32Array(colors.length),weight=new Uint16Array(sites.length);
  for(let pass=0;pass<2;pass++){
    tmp.fill(0);weight.fill(0);
    for(let i=0;i<index.length;i+=3){
      const a=index[i],b=index[i+1],c=index[i+2];
      weight[a]++;weight[b]++;weight[c]++;
      for(let j=0;j<3;j++){
        const A=3*a+j,B=3*b+j,C=3*c+j;
        const s=colors[A]+colors[B]+colors[C];
        tmp[A]+=s;tmp[B]+=s;tmp[C]+=s;
      }
    }
    for(let i=0;i<colors.length;i++)colors[i]=tmp[i]/(3*weight[(i/3)|0]);
  }
  const baseCount=sites.length;
  data.baseCount=baseCount;
  for(let i=0;i<baseCount;i++){
    const k=i*3,x=data.positions[k],y=data.positions[k+1],z=abs(data.positions[k+2]);
    const p=byID.get(data.sites[i]),ny=data.normals[k+1];
    if(p.sense>.2||p.air>.25||p.ink>.35)continue;
    const phase=sin(.9*x+.72*cos(y*.75)+.49*sin(z*1.22));
    const spot=smooth((phase-.32)*1.3)*smooth(1.38-abs(y-1-.125*x-.73*sin(x*.63))*.92);
    const fleck=smooth((sin(x*2.84+.42*sin(y))+sin(y*2.37+z*1.14)+.24*cos(x*2.+z)-1.55)*1.8);
    const scale=1+.075*sin(4.19*x+sin(y*2.42)+cos(z*2.04))+.04*cos(y*4.11+sin(x*8.)+sin(z*.38));
    const tone=[1,.72,.27];
    for(let j=0;j<3;j++){
      const a=lerp(colors[k+j]*scale,tone[j],min(.9,.74*spot+.39*fleck)*clamp(.89+ny));
      colors[k+j]=a*lerp(.77,1.07,smooth((y+9)*.13));
    }
  }
  data.finish=new Array(baseCount).fill(0);
  decorate(data,net.points,step<1?0:step<2?1:2);
  const count=sites.length;
  if(!count||count>65535||index.length/3>limit)throw RangeError('skin index budget');
  const payload=count*38+2*index.length;
  if(payload>bytes)throw RangeError('skin byte budget');
  const occupied=new Set(sites);
  if(net.points.some(p=>!occupied.has(p.i)))throw RangeError('unresolved growth site');
  return {
    position:new Float32Array(data.positions),normal:new Float32Array(data.normals),
    color:new Float32Array(colors),site:new Uint8Array(sites),finish:new Uint8Array(data.finish),
    index:new Uint16Array(index),baseCount,repairs:repaired,gridCells:grid.n,tier,
    triangles:index.length/3,bytes:payload,key:shape.key
  };
}
