// This worker receives only shape data. It never loads a simulation or RNG.
import {pack,buffers} from './pack.mjs';
self.onmessage=e=>{
  const {serial,zones,tier}=e.data;
  const start=performance.now();
  try{
    const mesh=pack({zones},tier);
    self.postMessage({serial,mesh,buildMs:performance.now()-start},buffers(mesh));
  }catch(error){
    self.postMessage({serial,error:error.message});
  }
};
