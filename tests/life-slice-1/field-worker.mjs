import {driver} from './field-driver.mjs';

const receive=driver(packet=>self.postMessage(packet));
let chain=Promise.resolve();
self.onmessage=e=>{
  chain=chain.then(()=>receive(e.data)).catch(error=>self.postMessage({type:'error',message:error.message}));
};
self.postMessage({type:'loaded'});
