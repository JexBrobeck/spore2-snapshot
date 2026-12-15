// One growth snapshot in, one owned surface packet out. No planet, UI or
// animation. The work queue, capacity and cancellation live in stream.mjs.
import {pack,buffers} from './pack.mjs';
import {shadowMap} from './shadow.mjs';

self.onmessage=({data:{serial,zones,tier}})=>{
  const start=performance.now();
  try{
    const mesh=pack({zones},tier);
    if(mesh.position){
      const {data,n,span}=shadowMap(mesh,256);
      mesh.shade=data;mesh.shadeSize=n;mesh.span=span;
    }
    self.postMessage({serial,mesh,buildMs:performance.now()-start},buffers(mesh));
  }catch(e){self.postMessage({serial,error:e.message});}
};
