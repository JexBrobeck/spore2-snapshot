// T69. One reconstructed mooring per eligible town. Never a voyage,
// population or catch. Boats.card and the recorded shore are read only.
import * as T from './vendor/three/three.module.min.js';
const {sin,cos,min,max}=Math;
export function moorings(ctx,api=globalThis.Boats??globalThis.window?.Boats){
  const {P,focus}=ctx,{W,H}=P;
  const out=[],used=new Set();
  if(!api||!P.elev)return out;
  for(const st of P.settlements||[]){
    const sp=P.animals?.find(a=>a.id===st.sp);
    if(!sp?.boat)continue;
    const seed=Math.imul(st.k+13,2654435761)^(P.seed??P.p?.seed??0);
    for(let n=0;n<4;n++){
      const [u,v]=[[1,0],[0,1],[-1,0],[0,-1]][(seed+n)&3];
      const x=(st.k%W+W+u)%W,z=Math.floor(st.k/W)+v,k=z*W+x;
      const d=Math.abs(x-focus%W);
      if(z<0||z>=H||min(d,W-d)>4||Math.abs(z-Math.floor(focus/W))>4||
         used.has(k)||!(P.elev[k]<0))continue;
      const p=ctx.cellToLocal(x,z);
      if(!(p.y<.032))continue;
      const card=api.card(sp);
      if(!card)break;
      out.push({k,x:p.x,z:p.z,yaw:(seed>>>0)*1.462918079e-9,depth:.032-p.y,card});
      used.add(k);break;
    }
    if(out.length>=(ctx.phone||ctx.tier==='low'?4:10))break;
  }
  return out;
}
// T57 phase and depth attenuation, sampled at bow and stern for rigid pitch.
function wave(x,z,t,depth,small){
  return .032+(.039*sin(.42*x+.91*z-t*1.55)+(small?0:.021*sin(-1.05*x+.38*z-t*1.82)))*
    T.MathUtils.smoothstep(depth,0,.38);
}
function hull(row,pos,col){
  const b=row.card,raft=b.form==='raft',keel=b.form==='framed ship'||b.form==='iron ship';
  const wood=b.form==='iron ship'?0x465562:0x864d31;
  const w=raft?.24:b.form==='dugout'?.087:keel?.19:.15;
  const length=min(3.1,.6+.21*Math.sqrt(max(1,b.len)));
  row.length=length;row.start=pos.length;
  const tri=(a,b,c,hex)=>{
    const tint=new T.Color(hex);
    for(const v of [a,b,c]){pos.push(...v.map(x=>x*length));col.push(tint.r,tint.g,tint.b);}
  };
  const quad=(a,b,c,d,h)=>{tri(a,b,c,h);tri(c,d,a,h);};
  function shell(x,width,l,h){
    const y=raft?.046:.09;
    const deck=[[-1,1],[-1,-1],[1,-1],[1,1]].map(([u,v])=>[x+width*u,y,l*v*(raft?.48:.33)]);
    if(!raft){deck.splice(1,0,[x,y+.06,l*.53]);deck.splice(4,0,[x,y+.02,-l*.48]);}
    for(let i=0;i<deck.length;i++){
      const a=deck[i],b=deck[(i+1)%deck.length];
      tri(a,b,[x,y,0],0xd5975b);
      tri(b,a,[x,keel?-.17:-.065,0],h);
    }
  }
  shell(b.twin?-.14:0,w*(b.twin?.6:1),1,wood);
  if(b.twin||b.outrig){
    const x=b.twin?.14:w+.18;
    shell(x,b.twin?w*.6:.028,b.twin?1:.58,wood);
    for(const z of [-.18,.18])quad([-.15,.096,z],[x,.096,z],[x,.096,z+.022],[-.15,.096,z+.022],wood);
  }
  if(b.sail>0){
    const top=.3+.49*b.sail;
    quad([-.012,.08,0],[.012,.08,0],[.012,top,0],[-.012,top,0],wood);
    tri([0,top,0],[.035,.17,0],[.28,.19,.11],0xffe2a4);
    tri([-.018,top-.06,0],[-.22,.23,-.06],[-.018,.23,0],0xbf592e);
  }
  row.end=pos.length;
}
export function createBoats(){
  let mesh,rows=[],base,stamp,stats;
  function dispose(){
    if(mesh){mesh.removeFromParent();mesh.material.dispose();mesh.geometry.dispose();}
    stats={draws:0,triangles:0,count:0};mesh=base=stamp=null;rows=[];
  }
  function build(ctx){
    dispose();
    stamp=[ctx.P,ctx.P.year,ctx.P.settlements,ctx.focus,ctx.phone,ctx.tier,ctx.tile?.win];
    rows=moorings(ctx);
    if(!rows.length)return;
    const pos=[],col=[];for(const r of rows)hull(r,pos,col);
    base=new Float32Array(pos);
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage));
    g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.computeVertexNormals();
    mesh=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,flatShading:true}));
    mesh.frustumCulled=false;mesh.userData.layer='boats';ctx.group.add(mesh);
    stats={draws:1,count:rows.length,triangles:pos.length/9};
  }
  function frame(ctx){
    if(!stamp||[ctx.P,ctx.P.year,ctx.P.settlements,ctx.focus,ctx.phone,ctx.tier,ctx.tile?.win].some((x,i)=>stamp[i]!==x))build(ctx);
    if(!mesh)return;
    const dst=mesh.geometry.attributes.position;
    for(const r of rows){
      const c=cos(r.yaw),s=sin(r.yaw),half=r.length*.45;
      const sea=d=>wave(r.x+s*d,r.z+c*d,ctx.time||0,r.depth,ctx.phone||ctx.tier==='low');
      const front=sea(half),back=sea(-half),tilt=Math.atan2(front-back,2*half);
      const a=cos(tilt),b=sin(tilt);
      for(let i=r.start;i<r.end;i+=3){
        const x=base[i],y=base[i+1],z=base[i+2],along=a*z-b*y;
        dst.setXYZ(i/3,r.x+c*x+s*along,(front+back)/2+a*y+b*z,r.z-s*x+c*along);
      }
    }
    dst.needsUpdate=true;
  }
  return {id:'boats',levels:['ground'],owner:'gpt(astra)',budget:{ground:{draws:1,tris:320}},
    build,frame,dispose,stats:()=>({...stats})};
}
