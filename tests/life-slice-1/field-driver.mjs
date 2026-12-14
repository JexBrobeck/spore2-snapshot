// A single draw in flight. Both backends consume only completed snapshots.
// The worker owns the WebGL context. It has no simulation or game globals.
import * as T from '../../vendor/three/three.module.min.js';
import {field} from './field.mjs';
import {disposeCache} from '../../vis3d-models.js';

export function driver(send){
  let renderer,view,phone,canvas,contextMs,gpu,invalid=false,started=false;
  const clock=()=>performance.now();
  return async function receive(packet){
    const {type}=packet;
    if(type==='init'){
      const t=clock();canvas=packet.canvas;
      renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
      const gl=renderer.getContext(),debug=gl.getExtension('WEBGL_debug_renderer_info');
      gpu=debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):'unknown';
      canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();invalid=true;send({type:'lost'});});
      canvas.addEventListener('webglcontextrestored',()=>{
        invalid=false;started=false;view?.dispose();view=null;
        send({type:'restored'});
      });
      contextMs=clock()-t;
      send({type:'ready',gpu,contextMs});
      return;
    }
    if(type==='close'){
      view?.dispose();disposeCache();renderer?.dispose();
      return;
    }
    if(invalid)return;
    if(type==='pick'){
      send({type:'hit',hit:view?.pick(packet.x,packet.y),revision:packet.revision});
      return;
    }
    const {size,rows,selected,body,camera,site,revision}=packet;
    const t=clock();
    if(!view||phone!==size.phone){
      view?.dispose();phone=size.phone;
      view=field(renderer,phone);
    }
    if(size.changed)view.resize(size.w,size.h,size.dpr);
    if(rows)view.load(rows,selected);
    else if(body&&!view.grow(body))throw Error('incomplete growth update');
    if(!view.complete)view.advance();
    view.pose(camera);
    const ready=clock(),cold=!started;
    if(cold){
      await renderer.compileAsync(view.scene,view.camera);
      if(invalid||!view)return;
      started=true;
    }
    const submit=clock();
    view.draw();
    const done=clock();
    send({type:'frame',revision,complete:view.complete,site,point:site?view.project(selected,site):null,
      pixels:canvas.width*canvas.height,cold,buildMs:ready-t,compileMs:submit-ready,submitMs:done-submit});
  };
}
