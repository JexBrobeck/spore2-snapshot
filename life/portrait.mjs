// One observable subject. The renderer owns a short-lived scene and a
// bounded packet bank. Every displayed label and hit uses the submitted
// record, including while a new surface is being prepared.
import * as T from '../vendor/three/three.module.min.js';
import {coatGeometry,coat,mark,pickSite} from './coat.mjs';
import {skinStream} from './stream.mjs';
import {articulation} from './stance.mjs';
import {cove} from './cove.mjs';
import {describeBody,skinLimits} from './shape.mjs';

const {sin,cos,min,max}=Math;
const now=()=>performance.now();
function paint(mesh,shape,limit){
  const geometry=coatGeometry(mesh,shape,limit);
  if(mesh.shade)geometry.userData.shadow={data:mesh.shade,n:mesh.shadeSize,span:mesh.span};
  return geometry;
}

function bindings(record,geometry){
  const base=geometry.attributes.position.array;
  const rig=articulation(base,record.body.zones,record.form===1);
  // Never animate a cached position buffer. Use the same mutable buffer
  // for every draw and for the raycaster, including after restoration.
  const dynamic=new T.BufferAttribute(base.slice(),3).setUsage(T.DynamicDrawUsage);
  geometry.setAttribute('position',dynamic);
  if(!geometry.boundingBox)geometry.computeBoundingBox();
  geometry.boundingBox.expandByScalar(5);
  geometry.boundingSphere=geometry.boundingBox.getBoundingSphere(new T.Sphere());
  const lift=-geometry.boundingBox.min.y-5+(record.form===1?6:.018);
  return {rig,base,dynamic,lift};
}

function clampHeight(h){return min(.726,max(.24,1-124/h));}
function stageCamera(camera){
  const right=new T.Vector3(),up=new T.Vector3(),forward=new T.Vector3(),center=new T.Vector3();
  let token='',base;
  return (row,w,h,{yaw,tilt,zoom},cssHeight)=>{
    const key=[w,h,yaw,tilt,zoom,cssHeight].join('/');
    if(row.base===base&&key===token)return;
    token=key;base=row.base;
    const c=cos(yaw),s=sin(yaw),u=cos(tilt),v=sin(tilt),ratio=w/h;
    forward.set(s*u,v,c*u);right.set(c,0,-s);up.set(-s*v,u,-c*v);
    let lo=Infinity,hi=-Infinity,bot=Infinity,top=-Infinity;
    for(let i=0;i<base.length;i+=3){
      const x=c*base[i]-s*base[i+2],y=u*(base[i+1]+row.lift)-v*(s*base[i]+c*base[i+2]);
      lo=min(lo,x);hi=max(hi,x);bot=min(bot,y);top=max(top,y);
    }
    // The top and bottom controls occupy CSS pixels even on a high-DPI phone.
    const usable=clampHeight(cssHeight);
    const span=max((hi-lo)/(.82*ratio),(top-bot)/usable,27/min(1,ratio))/zoom;
    center.copy(right).multiplyScalar(.5*(lo+hi)).addScaledVector(up,.5*(top+bot)+span*(cssHeight<440?0:.018));
    camera.position.copy(center).addScaledVector(forward,160);
    camera.lookAt(center);
    camera.top=span/2;camera.bottom=-span/2;
    camera.left=-ratio*span/2;camera.right=ratio*span/2;
    camera.updateProjectionMatrix();camera.updateMatrixWorld();
  };
}

export function portrait(canvas,notify){
  const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
  const gl=renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info');
  const gpu=ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unknown';
  const samples=gl.getParameter(gl.SAMPLES);
  const camera=new T.OrthographicCamera(-1,1,1,-1,1,540);
  const ray=new T.Raycaster(),mouse=new T.Vector2();
  const bank=skinStream({capacity:8*1024**2,queueLimit:2,paint,
    makeWorker:()=>new Worker(new URL('./portrait-worker.mjs',import.meta.url),{type:'module'})});
  let scene,habitat,mat,model,aim,current,pending,accepted,work,closed=false,lost=false;
  let width=1,height=1,cssHeight=1,frames=0,builds=0,releases=0,enters=0,losses=0,restores=0;
  let frame=null,ready=false,preparing=false,workerFailed=false,stamp=0,sharedBytes=0;
  let lastSelect,lastTrace;
  function enter(){
    if(closed||scene||lost)return;
    enters++;stamp++;
    scene=new T.Scene();habitat=cove(scene);mat=coat();aim=stageCamera(camera);
    scene.traverse(o=>{
      if(!o.geometry)return;
      const g=o.geometry;
      sharedBytes+=g.index?.array.byteLength||0;
      for(const attr of Object.values(g.attributes))sharedBytes+=attr.array.byteLength;
      if(o.instanceMatrix)sharedBytes+=o.instanceMatrix.array.byteLength;
      if(o.instanceColor)sharedBytes+=o.instanceColor.array.byteLength;
    });
  }
  function discard(){
    if(model){scene.remove(model);model.geometry.dispose();releases++;}
    model=current=lastSelect=lastTrace=null;
  }
  function exit(){
    stamp++;ready=preparing=false;accepted=pending=null;
    if(!scene)return;
    discard();habitat.dispose();mat.dispose();
    sharedBytes=0;scene=habitat=mat=aim=null;
    renderer.renderLists.dispose();bank.park();
    if(!lost)renderer.setSize(1,1,false);
  }
  function dispose(){
    if(closed)return;
    closed=true;exit();bank.close();renderer.dispose();
    canvas.removeEventListener('webglcontextlost',loss);
    canvas.removeEventListener('webglcontextrestored',restore);
  }
  function loss(e){
    e.preventDefault();lost=true;losses++;exit();notify('lost');
  }
  function restore(){
    if(!lost||closed)return;
    lost=false;restores++;notify('restored');
  }
  canvas.addEventListener('webglcontextlost',loss);
  canvas.addEventListener('webglcontextrestored',restore);

  // A single worker processes at most one request plus the latest intent.
  // A stale completion is useful only as an immutable cache entry.
  function pump(){
    if(!scene||!pending||work||closed||lost)return;
    const row=work=pending;
    const done=()=>{
      work=null;
      if(!scene||closed||lost){bank.park();return;}
      if(row===pending){accepted=row;pending=null;notify('prepared');}
      else pump();
    };
    if(workerFailed){done();return;}
    bank.prepare(row.body).then(done,err=>{
      if(!closed){workerFailed=true;notify('branches',err.message);}
      done();
    });
  }
  function request(record){
    if(!scene||closed||lost)return;
    accepted=null;pending=record;pump();
  }
  function install(row){
    const geometry=workerFailed?coatGeometry({tier:'branches',key:describeBody(row.body).key,
      maxTriangles:skinLimits.focus,maxBytes:2097152},row.body):bank.install(row.body);
    const skin=bindings(row,geometry);
    discard();
    current={...skin,row};model=new T.Mesh(geometry,mat);builds++;
    model.position.y=skin.lift;scene.add(model);
    habitat.setShadow(geometry.userData.shadow??{n:2,data:new Uint8Array(4),span:64});
  }
  function resize(w,h,dpr,narrow){
    cssHeight=h;
    const scale=min(dpr,Math.sqrt((narrow?360000:900000)/(w*h)));
    width=max(1,Math.floor(w*scale));height=max(1,Math.floor(h*scale));
    if(!lost&&scene&&(canvas.width!==width||canvas.height!==height))renderer.setSize(width,height,false);
  }
  function pick(x,y){
    if(!ready||!model||!current.drawn)return null;
    ray.setFromCamera(mouse.set(2*x-1,1-2*y),camera);
    const hit=ray.intersectObject(model,false)[0];
    return hit?pickSite(hit):null;
  }
  function draw(input){
    if(!scene||preparing||lost||closed)return null;
    const t=now(),changed=!!accepted;
    if(accepted){install(accepted);accepted=null;}
    if(!current)return null;
    const {rig,dynamic,row}=current,g=model.geometry;
    const {phase,breath,drive,seconds,view,site,trace,travel=0}=input(row);
    if(lastSelect!==site||lastTrace!==trace){
      lastSelect=site;lastTrace=trace;
      mark(g,site,row.sites[site]?.shared);mat.uniforms.trace.value=trace?1:0;
    }
    if(rig.pose(dynamic.array,phase,breath,drive))dynamic.needsUpdate=true;
    aim(current,width,height,view,cssHeight);
    habitat.frame(view.yaw,seconds,row.form,travel);
    if(!ready){
      // Material compilation is charged to entry. Exiting during a compile
      // must not resurrect an old model or install it in a replacement world.
      const token=stamp;
      preparing=true;
      renderer.compileAsync(scene,camera).then(()=>{
        if(stamp===token&&!closed){preparing=false;ready=true;}
      },err=>{if(stamp===token&&!closed)notify('error',err.message);});
      return null;
    }
    const start=now();
    renderer.render(scene,camera);
    const end=now(),stats=renderer.info.render;
    frame={id:++frames,record:row.key,first:!current.drawn,changed,poseMs:start-t,
      submitMs:end-start,calls:stats.calls,triangles:stats.triangles,pixels:width*height,
      sites:row.body.zones.length,tier:g.userData.tier,supports:rig.supports};
    current.drawn=true;
    return frame.first?row:null;
  }
  function info(){
    return {gpu,samples,enters,builds,releases,frames,
      active:!!scene,prepared:ready,working:!!(work||pending||accepted||preparing),
      lost,losses,restores,workerFailed,bank:bank.stats(),memory:{...renderer.info.memory,
        programs:renderer.info.programs?.length||0,geometry:sharedBytes+(model?.geometry.userData.bytes||0),
        textureBytes:habitat?.textures()||0,rig:current?.rig.bytes||0,rest:habitat?.bytes||0},
      frame:current?.drawn?{...frame}:null};
  }
  return {enter,exit,dispose,request,resize,pick,draw,info};
}
