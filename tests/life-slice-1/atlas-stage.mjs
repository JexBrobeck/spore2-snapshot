import * as T from '../../vendor/three/three.module.min.js';
import {coat,coatGeometry,mark,pickSite} from '../../life/coat.mjs';
import {shadowMap} from '../../life/shadow.mjs';
import {boundsOf} from '../../life/pack.mjs';
import {bay} from './atlas-bay.mjs';

const {sin,cos,min,max}=Math;
export function stage(canvas){
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
  const gl=renderer.getContext(),debug=gl.getExtension('WEBGL_debug_renderer_info');
  canvas.dataset.gpu=debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):'unknown';
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,1,540);
  scene.background=new T.Color(0xd3ede3);
  scene.fog=new T.Fog(0xd9ebe5,172,235);
  const land=bay(scene),surface=coat(),body=new T.Mesh(new T.BufferGeometry(),surface);
  scene.add(body);
  const ray=new T.Raycaster(),unit=new T.Vector3(),p=new T.Vector3();
  const center=new T.Vector3(),forward=new T.Vector3(),horizontal=new T.Vector3(),vertical=new T.Vector3();
  let record=null,width=1,height=1,yaw=.47,elevation=.32,zoom=1,scale=1;
  let ready=false,invalid=false,closed=false,selection=-1,trace=false,same=[];
  let lost=0,restores=0,frames=0,changes=0;
  const ordinary=()=>({yaw,elevation,zoom});
  function refresh(){
    if(!record||invalid||closed)return;
    const c=cos(yaw),s=sin(yaw),u=cos(elevation),v=sin(elevation);
    forward.set(s*u,v,c*u);
    horizontal.set(c,0,-s);
    vertical.set(-s*v,u,-c*v);
    const a=body.geometry.attributes.position.array,dy=body.position.y;
    let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity;
    for(let i=0;i<a.length;i+=3){
      const x=c*a[i]-s*a[i+2],y=u*(a[i+1]+dy)-v*(s*a[i]+c*a[i+2]);
      x0=min(x0,x);x1=max(x1,x);y0=min(y0,y);y1=max(y1,y);
    }
    const aspect=width/height;
    const span=max((x1-x0)/(.855*aspect),(y1-y0)/.79,28/min(1,aspect))/zoom;
    scale=height/span;
    center.copy(horizontal).multiplyScalar((x0+x1)*.5).addScaledVector(vertical,(y0+y1)*.5+span*.005);
    camera.position.copy(center).addScaledVector(forward,160);
    camera.lookAt(center);
    camera.top=span*.5;camera.bottom=-span*.5;
    camera.left=-aspect*span*.5;camera.right=aspect*span*.5;
    camera.updateProjectionMatrix();camera.updateMatrixWorld();
    land.frame(yaw);
    renderer.render(scene,camera);
    frames++;ready=true;
  }
  function resize(){
    width=max(1,canvas.clientWidth);height=max(1,canvas.clientHeight);
    const limit=Math.min(innerWidth,innerHeight)<=540?360000:900000;
    const ratio=min(devicePixelRatio||1,Math.sqrt(limit/(width*height)));
    const w=max(1,Math.floor(width*ratio)),h=max(1,Math.floor(height*ratio));
    if(canvas.width!==w||canvas.height!==h)renderer.setSize(w,h,false);
    refresh();
  }
  function reset(variant=record?.input.variant??0,now=true){
    yaw=[.48,.72,.53][variant];elevation=[.331,.694,.424][variant];zoom=1;
    if(now)refresh();
  }
  function move(dx,dy,factor=1){
    yaw-=dx*.008;elevation=min(1.46,max(.103,elevation+dy*.006));
    zoom=min(2.7,max(.64,zoom*factor));refresh();
  }
  function select(i,on,redraw=true){
    selection=i;trace=on;
    same=record?.sites[i]?.shared??[];
    if(record){
      mark(body.geometry,i,same,!!record.cut);
      surface.uniforms.trace.value=trace?1:0;
    }
    if(redraw)refresh();
  }
  function display(next,i,on){
    const g=coatGeometry(next.mesh,next.body);
    let shadow=next.shadow;
    if(!shadow){
      const position=g.attributes.position.array;
      shadow=shadowMap({position,index:g.index.array,bounds:boundsOf(position)},next.input.small?128:256);
    }
    if(!record||record.input.variant!==next.input.variant)reset(next.input.variant,false);
    const old=body.geometry;
    body.geometry=g;body.position.y=-g.boundingBox.min.y+.004;
    old.dispose();
    land.setShadow(shadow);
    record=next;changes++;
    select(i,on,false);
    refresh();
  }
  function project(i){
    const z=record?.body.zones[i];
    if(!z)return null;
    const a=p.fromArray(z.pos);
    a.y+=body.position.y;
    a.project(camera);
    return {x:(.5+.5*a.x)*width,y:(.5-.5*a.y)*height,z:a.z};
  }
  function pick(x,y){
    if(!ready||invalid)return null;
    if(trace){
      let id=null,best=13**2;
      for(const site of record.sites){
        const q=project(site.index);
        const d=(q.x-x)**2+(q.y-y)**2;
        if(d<best){best=d;id=site.index;}
      }
      if(id!==null)return id;
    }
    ray.setFromCamera(unit.set(x/width*2-1,1-y/height*2,0),camera);
    return pickSite(ray.intersectObject(body,false)[0]);
  }
  function metrics(){
    return {frames,changes,scale,lost,restores,invalid,...ordinary(),pixels:canvas.width*canvas.height,
      calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,
      geometries:renderer.info.memory.geometries,textures:renderer.info.memory.textures,
      programs:renderer.info.programs?.length,geometry:body.geometry.userData,selection,trace};
  }
  function loss(e){
    e.preventDefault();invalid=true;lost++;
    canvas.dispatchEvent(new CustomEvent('atlas-status',{detail:'lost'}));
  }
  function resume(){
    invalid=false;restores++;
    resize();
    canvas.dispatchEvent(new CustomEvent('atlas-status',{detail:'ready'}));
  }
  canvas.addEventListener('webglcontextlost',loss);
  canvas.addEventListener('webglcontextrestored',resume);
  resize();
  return {display,resize,select,move,reset,project,pick,metrics,
    dispose(){
      if(closed)return;
      closed=true;
      canvas.removeEventListener('webglcontextlost',loss);
      canvas.removeEventListener('webglcontextrestored',resume);
      land.dispose();body.geometry.dispose();surface.dispose();
      renderer.dispose();record=null;scene.clear();
    }
  };
}
