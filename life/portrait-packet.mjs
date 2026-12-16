import {pack} from './pack.mjs';

// Reserve the same shadow texture and upload ceiling for a complete surface
// and its site-level substitute. Geometry checks include the selection bytes.
export const shadeSize=256;
export const portraitLimit=1024**2;
export function portraitPacket(body,tier='focus',branches=false){
  return pack(body,tier,{bytes:portraitLimit-shadeSize**2,branches});
}
