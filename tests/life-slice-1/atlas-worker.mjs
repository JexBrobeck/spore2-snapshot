import '../../life-growth.js';
import {atlasBuilder,transferable} from './atlas-builder.mjs';
const build=atlasBuilder(globalThis.LifeGrowth);
self.onmessage=({data:{id,input}})=>{
  try{
    const result=build(input);
    self.postMessage({id,result},transferable(result));
  }catch(e){self.postMessage({id,error:e.message});}
};
self.postMessage({loaded:true});
