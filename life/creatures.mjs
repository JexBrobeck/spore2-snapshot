import {lattice,latticeCost,coat} from './lattice.mjs';
import {articulation,supports} from './stance.mjs';
import {anchor,ease} from './handoff.mjs';
import {regional} from './region.mjs';
import {observe,select} from './subjects.mjs';

// VIEW-CONTRACT §4. Create a separate layer per tangent frame. Disposing
// either side of a handoff cannot affect the other or the underlying study.
const ceiling=Object.freeze({draws:6,tris:40000,instances:6,gpuMiB:8});
const vertices=23552,grid=4,patch=(grid+1)**2,shadowTris=grid*grid*2;
const bytes=vertices*19+ceiling.tris*6+6*(patch*24+shadowTris*6);
const U=44/9;
const {cos,sin,min,max,abs}=Math;
const limit=(v,cap)=>Number.isFinite(v)?max(0,min(cap,v)):cap;
const slots=[[0,1.18,-.32],[-1.77,-.62,.55],[1.8,-.82,2.65]];
const nursery=[[-1.77,1.51,-.36],[0,-1.75,.15],[1.73,1.25,2.65]];

const bodyVertex=`
  attribute vec3 enamel;
  attribute vec4 finish;
  varying vec4 coatData;
  varying vec3 place,paint;
  void main(){
    vec4 wp=modelMatrix*vec4(position,1.);
    place=wp.xyz;paint=enamel;
    coatData=vec4(mat3(modelMatrix)*finish.xyz,finish.w);
    gl_Position=projectionMatrix*viewMatrix*wp;
  }`;
const bodyFragment=`
  varying vec4 coatData;
  varying vec3 place,paint;
  uniform float fade;
  void main(){
    if(fade<1. && fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))>fade)discard;
    vec3 facet=normalize(cross(dFdx(place),dFdy(place)));
    float clay=smoothstep(.08,.93,coatData.w);
    vec3 soft=coatData.xyz*inversesqrt(max(.00001,dot(coatData.xyz,coatData.xyz)));
    vec3 n=normalize(mix(facet,soft,clay));
    vec3 v=normalize(cameraPosition-place);
    vec3 l=normalize(vec3(-.34,.83,.52));
    float light=max(0.,dot(n,l));
    float sheen=pow(max(0.,dot(n,normalize(l+v))),mix(31.,6.,clay))*(1.-.85*clay);
    float rim=pow(1.-clamp(dot(n,v),0.,1.),3.);
    vec3 sky=mix(vec3(.42,.32,.36),vec3(.75,.94,.98),.5+.5*n.y);
    vec3 base=pow(paint,vec3(2.2))*(sky*.74+vec3(.97,.83,.66)*light);
    base+=vec3(.29,.24,.17)*sheen+vec3(.17,.30,.36)*rim*(.3+max(0.,n.y))*(1.-.82*clay);
    gl_FragColor=vec4(base,1.);
    #include <colorspace_fragment>
  }`;
const shadeVertex=`
  attribute vec3 printCoord;
  varying vec3 q;
  void main(){
    q=printCoord;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }`;
const shadeFragment=`
  varying vec3 q;
  uniform float fade;
  void main(){
    float r=length(q.xy);
    float s=1.-smoothstep(.05,.92,r);
    float ink=.69*s*s;
    float w=max(.006,fwidth(r));
    float ring=q.z*(1.-smoothstep(w*.45,w*1.6,abs(r-.82)));
    gl_FragColor=vec4(mix(vec3(.008,.015,.029),vec3(1.,.72,.26),ring),max(ink,.79*ring)*fade);
    #include <colorspace_fragment>
  }`;
function upload(a,n){
  a.clearUpdateRanges();if(n)a.addUpdateRange(0,n);
  a.needsUpdate=true;
}
function buffer(T,group,shade=false){
  const g=new T.BufferGeometry(),n=shade?patch*6:vertices;
  const attr=(name,data,norm=false,size=3)=>{
    const a=new T.BufferAttribute(data,size,norm).setUsage(T.DynamicDrawUsage);
    g.setAttribute(name,a);return a;
  };
  const pos=attr('position',new Float32Array(n*3));
  const finish=shade?null:attr('finish',new Int8Array(n*4),true,4);
  const col=shade?attr('printCoord',new Float32Array(n*3)):attr('enamel',new Uint8Array(n*3),true);
  const index=new T.BufferAttribute(new Uint16Array((shade?shadowTris*6:ceiling.tris)*3),1);
  index.setUsage(T.DynamicDrawUsage);g.setIndex(index);g.setDrawRange(0,0);
  g.boundingSphere=new T.Sphere(new T.Vector3(),125);
  const mat=new T.ShaderMaterial({uniforms:{fade:{value:1}},
    vertexShader:shade?shadeVertex:bodyVertex,fragmentShader:shade?shadeFragment:bodyFragment,
    transparent:shade,depthWrite:!shade,side:shade?T.DoubleSide:T.FrontSide});
  mat.forceSinglePass=true;
  const mesh=new T.Mesh(g,mat);
  mesh.userData.familyPass=true;
  if(shade)mesh.renderOrder=2;
  mesh.name=shade?'Shoreline shadows':'Living growth';
  mesh.frustumCulled=false;mesh.visible=false;group.add(mesh);
  return {mesh,pos,col,index,finish,dispose(){group.remove(mesh);g.dispose();mat.dispose();}};
}
function shape(a,tier){
  const zones=a.body.zones,m=lattice(zones,tier,a.look);
  const swimming=supports(zones).length===0&&m.depth>6;
  const rig=articulation(m.position,zones,swimming);
  return {m,rig,swimming,key:shapeKey(a,tier),bytes:m.bytes+rig.bytes};
}
function shapeKey(a,tier){
  // In the nursery all development actions finish by age 32. A later
  // injury changes the key even when no zone was entirely lost.
  return [a.identity,tier,min(32,a.body.age),a.body.damage].join('/');
}

// A reconstructed sub-cell pose, never a position, reach or velocity claim.
// Substrate motion and breathing are presentation, including in projections.
function locate(ctx,cell,row,t){
  const {actor:a,model:{m,swimming}}=row;
  const young=a.generation>row.year;
  const [sx,sz,bearing]=(young?nursery:slots)[a.slot];
  const phase=t*(.45+.04*a.slot)+a.id*.61;
  const health=a.body.performance/65536;
  const wander=.08+.15*health;
  let u=sx+wander*sin(phase),v=sz+.65*wander*cos(phase*.75);
  const gather=ease(ctx.handoff??0);
  if(gather){
    const target=anchor(a.line);
    u+=(target.x-u)*gather;v+=(target.z-v)*gather;
  }
  const point=ctx.cellToLocal(cell.i+u/U,cell.j+v/U);
  const yaw=bearing+.19*cos(phase);
  const breadth=max(m.maxX-m.minX,m.depth*2);
  const grow=young?.59+.32*min(1,a.body.age/32):1;
  let scale=grow*min(.077,2.88/max(1,breadth),1.84/max(1,m.top-m.bottom));
  scale+=(min(scale,.54/max(1,breadth,m.top-m.bottom))-scale)*gather;
  const y=max(point.y,.034)+(swimming?.11+.04*sin(phase*3):.018);
  return {u,v,x:point.x,y,z:point.z,yaw,scale,phase,health};
}
function print(shadow,ctx,cell,row,point,n,focus){
  const {m}=row.model;
  const {u,v,yaw,scale}=point,C=cos(yaw),S=sin(yaw);
  const a=max(.32,(m.maxX-m.minX)*scale*.66);
  const b=max(.24,m.depth*scale*1.35,a*.53);
  const p=shadow.pos.array,t=shadow.col.array,index=shadow.index.array;
  let next=n*shadowTris*3;
  for(let i=0;i<=grid;i++)for(let j=0;j<=grid;j++){
    const x=j*2/grid-1,z=i*2/grid-1;
    const q=ctx.cellToLocal(cell.i+(u+C*a*x+S*b*z)/U,cell.j+(v-S*a*x+C*b*z)/U);
    const k=patch*n+i*(grid+1)+j;
    p[3*k]=q.x;p[3*k+1]=max(q.y,.034)+.012;p[3*k+2]=q.z;
    t[3*k]=x;t[3*k+1]=z;t[3*k+2]=focus?1:0;
    if(i<grid&&j<grid){
      const hi=k+grid+1;
      index[next++]=k;index[next++]=hi;index[next++]=k+1;
      index[next++]=k+1;index[next++]=hi;index[next++]=hi+1;
    }
  }
}

export function homeCell(P){
  return globalThis.__habitats?.location(P)??-1;
}
export function createCreatureLayer(host=globalThis.__habitats){
  let body=null,shadow=null,mark=null,time=0,planet=null,shown=null,last='',rows=[],ctx3=null;
  let count=0,allocated=0,cost={};
  function reset(){
    last='';shown=null;rows=[];count=0;
    if(body)body.mesh.visible=false;
    if(shadow)shadow.mesh.visible=false;
    cost={draws:0,tris:0,instances:0,bytes:allocated,rig:0,ids:[]};
  }
  function dispose(){
    body?.dispose();shadow?.dispose();mark?.dispose();body=shadow=mark=ctx3=planet=null;
    time=0;allocated=0;reset();
  }
  function build(ctx){
    dispose();ctx3=ctx.THREE;
    if(ctx.level==='region'&&ctx.P)return frame(ctx,{planet:ctx.P},0);
  }
  function frame(ctx,snap,dt){
    const p=snap?.planet??ctx.P;
    if(planet!==p){reset();planet=p;}
    if(ctx.level==='region'){
      if(body){body.dispose();shadow.dispose();body=shadow=null;allocated=0;reset();}
      if(!p){mark?.dispose();mark=null;allocated=0;reset();return cost;}
      if(ctx.fade<=0){
        reset();
        cost.bytes=mark?.hide()??0;
        return cost;
      }
      mark??=regional(ctx3,ctx.group,host);
      cost=mark.render(ctx,p,dt);
      return cost;
    }
    if(mark){mark.dispose();mark=null;allocated=0;reset();}
    const k=p&&host?host.location(p):-1;
    if(k<0||ctx.fade<=0){reset();return;}
    const cell={i:k%p.W,j:Math.floor(k/p.W)};
    const origin=ctx.cellToLocal(cell.i,cell.j);
    if(!origin||!Number.isFinite(origin.x+origin.y+origin.z)||
       max(abs(origin.x),abs(origin.z))>19){reset();return;}
    const allowed=ctx.budget??{};
    const draws=limit(allowed.draws,ceiling.draws),tris=limit(allowed.tris,ceiling.tris);
    const slots=limit(allowed.instances,ceiling.instances);
    if(draws<1||slots<1||bytes>limit(allowed.gpuMiB,ceiling.gpuMiB)*1048576){reset();return;}
    const scene=observe(p,host);
    if(!scene?.frame.residents.length){reset();return;}
    if(!body){
      body=buffer(ctx3,ctx.group);shadow=buffer(ctx3,ctx.group,true);
      allocated=bytes;
    }
    const near=ctx.tier==='low'||ctx.narrow?3:7;
    const focus=scene.focus;
    const people=scene.frame.residents.slice().sort((a,b)=>Number(b.id===focus)-Number(a.id===focus)||a.id-b.id).slice(0,slots);
    const lowest=people.map(a=>latticeCost(a.body.zones.length,'far').triangles);
    const minimum=lowest.reduce((s,n)=>s+n,0);
    const cast=draws>=2&&tris>=minimum+shadowTris*people.length;
    const cap=tris-(cast?shadowTris*people.length:0);
    const stamp=[scene.revision,scene.locked,scene.focus,scene.site,ctx.level,near,slots,cap,cast].join('/');
    if(stamp!==last){
      const previous=rows;rows=[];let used=0;count=0;
      for(const [i,a] of people.entries()){
        const reserve=lowest.slice(i+1).reduce((s,n)=>s+n,0);
        const n=a.body.zones.length;
        let tier=i===0?'focus':i<=near?'near':'far';
        if(tier==='focus'&&latticeCost(n,tier).triangles+reserve+used>cap)tier='near';
        if(tier==='near'&&latticeCost(n,tier).triangles+reserve+used>cap)tier='far';
        const c=latticeCost(n,tier);
        if(c.triangles+used>cap||count+c.vertices>vertices)continue;
        const found=previous.find(r=>r.model.key===shapeKey(a,tier));
        const model=found?.model??shape(a,tier);
        const {m}=model;
        rows.push({actor:a,tier,model,start:count,year:Math.floor(scene.frame.tick/48)});
        const colors=body.col.array;
        colors.set(m.color,3*count);
        if(scene.site&&a.id===focus){
          const selected=a.body.zones.findIndex(z=>z.path===scene.site);
          for(let j=0;j<m.site.length;j++)if(m.site[j]===selected)colors.set([255,245,164],3*(count+j));
        }
        for(let j=0;j<m.index.length;j++)body.index.array[3*used+j]=count+m.index[j];
        used+=c.triangles;count+=c.vertices;
      }
      upload(body.index,used*3);upload(body.col,count*3);
      body.mesh.geometry.setDrawRange(0,used*3);
      shadow.mesh.geometry.setDrawRange(0,cast?rows.length*shadowTris*3:0);
      last=stamp;
      cost={draws:rows.length?(cast?2:1):0,tris:used+(cast?shadowTris*rows.length:0),
        instances:rows.length,bytes:allocated,rig:rows.reduce((s,r)=>s+r.model.bytes,0),
        ids:rows.map(r=>r.actor.id),tiers:rows.map(r=>r.tier),tick:scene.frame.tick,omitted:people.length-rows.length};
    }
    shown=scene;
    time+=min(.08,max(0,dt||0));
    body.mesh.visible=!!rows.length;shadow.mesh.visible=cast&&!!rows.length;
    body.mesh.material.uniforms.fade.value=ctx.fade??1;
    shadow.mesh.material.uniforms.fade.value=(ctx.fade??1)*(1-ease(ctx.handoff??0));
    for(const [i,row] of rows.entries()){
      const {actor:a,model:{m,rig},start}=row;
      const point=locate(ctx,cell,row,time);
      const {x,y,z,scale,yaw,phase,health}=point;
      if(cast)print(shadow,ctx,cell,row,point,i,a.id===focus);
      rig.pose(m.position,phase*1.7,phase*.84,.17+.52*health);
      const src=m.position,dst=body.pos.array,C=cos(yaw)*scale,S=sin(yaw)*scale;
      for(let j=0,k=3*start;j<src.length;j+=3,k+=3){
        dst[k]=x+C*src[j]+S*src[j+2];
        dst[k+1]=y+scale*(src[j+1]-m.bottom);
        dst[k+2]=z-S*src[j]+C*src[j+2];
      }
      coat(body.finish.array,dst,start,m);
    }
    if(cast){
      upload(shadow.pos,rows.length*patch*3);upload(shadow.col,rows.length*patch*3);
      upload(shadow.index,rows.length*shadowTris*3);
    }
    upload(body.pos,count*3);
    upload(body.finish,count*4);
    return cost;
  }
  function pick(camera,nx,ny){
    if(!body?.mesh.visible||!shown||shown!==observe(planet,host))return null;
    const ray=new ctx3.Raycaster();
    ray.setFromCamera({x:nx,y:ny},camera);
    const hit=ray.intersectObject(body.mesh,false)[0];
    if(!hit)return null;
    const v=hit.face.a,row=rows.find(r=>v>=r.start&&v<r.start+r.model.m.site.length);
    if(!row)return null;
    const site=row.model.m.site[v-row.start],path=row.actor.body.zones[site].path;
    if(!select(planet,row.actor.id,path,host))return null;
    return {resident:row.actor.id,site,path};
  }
  return {id:'creatures',owner:'gpt(astra)',levels:['region','ground'],budget:ceiling,
    build,frame,dispose,pick,info:()=>structuredClone(cost)};
}
