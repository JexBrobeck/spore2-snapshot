import '../../life-growth.js';
import {measure} from './field-probe.mjs';

self.onmessage=async e=>{
  try{self.postMessage(await measure(e.data.target,e.data.opts));}
  catch(error){self.postMessage({failure:error.stack||error.message});}
};
