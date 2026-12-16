// One observable subject. The renderer owns a short-lived scene and a
// bounded packet bank. Every displayed label and hit uses the submitted
// record, including while a new surface is being prepared.
import * as T from '../vendor/three/three.module.min.js';
import {coatGeometry,coat,mark,pickSite} from './coat.mjs';
import {skinStream} from './stream.mjs';
import {articulation} from './stance.mjs';
import {cove} from './cove.mjs';
import {boundsOf} from './pack.mjs';
import {shadowMap} from './shadow.mjs';
import {viewportBudget,scenery,admit,bankLimit} from './portrait-limits.mjs';
import {portraitPacket,portraitLimit,shadeSize} from './portrait-packet.mjs';

const {sin,cos,min,max}=Math;
const now=()=>performance.now();
function paint(mesh,shape,limit){
  const geometry=coatGeometry(mesh,shape,limit);
  const position=geometry.attributes.position.array;
  try{
    const shadow=mesh.shade?{data:mesh.shade,n:mesh.shadeSize,span:mesh.span}:
      shadowMap({position,index:geometry.index.array,bounds:boundsOf(position)},shadeSize);
    if(shadow.n!==shadeSize||shadow.data.byteLength!==shadeSize**2||
       geometry.userData.bytes+shadow.data.byteLength>portraitLimit)throw RangeError('portrait upload budget');
    geometry.userData.shadow=shadow;
  }catch(e){geometry.dispose();throw e;}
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
  let renderer,gpu,samples;
  function startRenderer(){
    if(renderer)return;
    renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
    const gl=renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info');
    gpu=ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unknown';
    samples=gl.getParameter(gl.SAMPLES);
    canvas.addEventListener('webglcontextlost',loss);
    canvas.addEventListener('webglcontextrestored',restore);
  }
  const camera=new T.OrthographicCamera(-1,1,1,-1,1,540);
  const ray=new T.Raycaster(),mouse=new T.Vector2();
  const bank=skinStream({capacity:bankLimit,queueLimit:2,paint,
    makeWorker:()=>new Worker(new URL('./portrait-worker.mjs',import.meta.url),{type:'module'})});
  let scene,habitat,mat,model,aim,current,pending,accepted,work,closed=false,lost=false;
  let width=1,height=1,cssHeight=1,frames=0,builds=0,releases=0,enters=0,losses=0,restores=0;
  let frame=null,ready=false,failures=0,stamp=0,sharedBytes=0;
  let lastSelect,lastTrace,parked=null,coves=0,baseCost,reservation;
  let viewport=viewportBudget(1,1,1,true,0);
  function preparePrograms(record){
    // Shader selection needs the fog, lights, material and object kind.
    // An empty geometry allocates no site, buffer or draw. Remove it
    // synchronously after compilation starts, before any real render.
    habitat.frame(0,0,record.form,0);
    const probe=new T.Mesh(new T.BufferGeometry(),mat);
    scene.add(probe);
    try{
      // Start program compilation while the mesh worker runs. compileAsync
      // would keep polling disposed materials if the visitor closes now.
      renderer.compile(scene,camera);
      ready=true;
    }finally{
      scene.remove(probe);probe.geometry.dispose();
    }
  }
  function enter(record){
    if(closed||scene||lost)return;
    enters++;stamp++;
    if(parked){
      ({scene,habitat,mat,sharedBytes,baseCost}=parked);parked=null;
      aim=stageCamera(camera);
      request(record);preparePrograms(record);
      return;
    }
    scene=new T.Scene();
    // Let the worker build the first paid body while the main thread
    // creates the graphics context and habitat. No work before entry.
    request(record);
    startRenderer();
    habitat=cove(scene);mat=coat();aim=stageCamera(camera);coves++;
    baseCost=scenery(scene);sharedBytes=baseCost.geometry;
    preparePrograms(record);
  }
  function discard(){
    if(model){scene.remove(model);model.geometry.dispose();releases++;}
    model=current=lastSelect=lastTrace=reservation=null;
  }
  function exit(){
    // A repeated visit may reuse one CPU cove, one material and the
    // displayed packet. Incomplete visits retain nothing. All GPU objects
    // and workers are released even when the CPU template survives.
    const keep=scene&&!closed&&!lost&&ready&&current?.drawn&&!current.failed&&
      !work&&!pending&&!accepted&&bank.keepOnly(current.row.body);
    stamp++;ready=false;accepted=pending=work=null;
    if(!keep){bank.clear();parked=null;}
    if(!scene)return;
    discard();habitat?.release();mat?.dispose();
    if(keep)parked={scene,habitat,mat,sharedBytes,baseCost};
    sharedBytes=0;scene=habitat=mat=aim=null;
    renderer?.renderLists.dispose();
    if(!lost)renderer?.setSize(1,1,false);
  }
  function dispose(){
    if(closed)return;
    closed=true;exit();bank.close();renderer?.dispose();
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
  // One worker, one pending intent. A rejection belongs to this request
  // alone. A callback from a previous visit must not clear new work.
  function pump(){
    if(!scene||!pending||work||closed||lost)return;
    const row=work=pending,token=stamp;
    const done=failed=>{
      if(token!==stamp||work!==row)return;
      work=null;
      if(failed){
        failures++;
        // A packet-level error can come from a still-running worker.
        // Retry with a fresh worker on the next request, preserving hits.
        bank.park();
      }
      if(row!==pending){pump();return;}
      accepted={row,failed};pending=null;notify('prepared');
    };
    bank.prepare(row.body).then(()=>done(false),()=>done(true));
  }
  function request(record){
    if(!scene||closed||lost)return;
    accepted=null;pending=record;pump();
  }
  function install({row,failed}){
    const geometry=failed?paint(portraitPacket(row.body,'focus',true),row.body):bank.install(row.body);
    const skin=bindings(row,geometry);
    discard();
    current={...skin,row,failed};model=new T.Mesh(geometry,mat);builds++;
    model.position.y=skin.lift;scene.add(model);
    habitat.setShadow(geometry.userData.shadow);
    reserve();
  }
  function reserve(){
    if(!current)return;
    reservation=admit(viewport,baseCost,model.geometry.userData,current.rig.bytes,habitat.bytes,habitat.textures());
  }
  function resize(w,h,dpr,narrow){
    cssHeight=h;
    viewport=viewportBudget(w,h,dpr,narrow,samples??0);
    ({width,height}=viewport);
    reserve();
    if(!lost&&scene&&(canvas.width!==width||canvas.height!==height))renderer.setSize(width,height,false);
  }
  function pick(x,y){
    if(!ready||!model||!current.drawn)return null;
    ray.setFromCamera(mouse.set(2*x-1,1-2*y),camera);
    const hit=ray.intersectObject(model,false)[0];
    return hit?pickSite(hit):null;
  }
  function draw(input){
    if(!scene||!ready||lost||closed)return null;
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
    const start=now();
    renderer.render(scene,camera);
    const end=now(),stats=renderer.info.render;
    frame={id:++frames,record:row.key,first:!current.drawn,changed,poseMs:start-t,
      submitMs:end-start,calls:stats.calls,triangles:stats.triangles,pixels:width*height,
      sites:row.body.zones.length,tier:g.userData.tier,supports:rig.supports,
      shadowBytes:g.userData.shadow.data.byteLength,uploadBytes:g.userData.bytes+g.userData.shadow.data.byteLength};
    current.drawn=true;
    return frame.first?{...row,tier:g.userData.tier,failed:current.failed}:null;
  }
  function info(){
    return {gpu,samples,enters,builds,releases,frames,coves,
      reservation:reservation?{...reservation}:null,
      parkedBytes:parked?parked.sharedBytes+parked.habitat.bytes+parked.habitat.textures():0,
      active:!!scene,prepared:ready,working:!!(work||pending||accepted),
      lost,losses,restores,failures,workerFailed:!!current?.failed,bank:bank.stats(),memory:{...renderer?.info.memory,
        programs:renderer?.info.programs?.length||0,geometry:sharedBytes+(model?.geometry.userData.bytes||0),
        textureBytes:habitat?.textures()||0,rig:current?.rig.bytes||0,rest:habitat?.bytes||0},
      frame:current?.drawn?{...frame}:null};
  }
  const busy=()=>!!(work||pending||accepted);
  return {enter,exit,dispose,request,resize,pick,draw,info,busy};
}
