// The Wildlife scene has one focus, one fixed cove and no user-supplied
// meshes. Admit their combined cost before submission, including instance
// counts. The envelope is shared with the mixed-scene renderer.
import {DoubleSide} from '../vendor/three/three.module.min.js';
import {envelope} from './crowd.mjs';
import {portraitLimit,shadeSize} from './portrait-packet.mjs';

const MiB=1024**2;
export const bankLimit=8*MiB,snapshotLimit=8*MiB;
const poolKeys=['geometry','textures','targets','cache','snapshots','staging'];

export function viewportBudget(w,h,dpr,small,samples){
  if(![w,h,dpr].every(v=>v>0&&Number.isFinite(v))||
     !Number.isSafeInteger(samples)||samples<0)throw RangeError('viewport input');
  const limits=envelope(small);
  // Allow 4 bytes each for color and depth/stencil, plus a resolved color.
  const perPixel=samples>1?8*samples+4:8;
  const pixels=Math.min(limits.pixels,Math.floor(limits.targets/perPixel));
  const scale=Math.min(dpr,Math.sqrt(pixels/(w*h)));
  // A very narrow viewport still needs one pixel along its shorter axis.
  const width=Math.max(1,Math.min(pixels,Math.floor(w*scale)));
  const height=Math.max(1,Math.min(Math.floor(pixels/width),Math.floor(h*scale)));
  if(!Number.isSafeInteger(width*height)||width*height>pixels)throw RangeError('viewport budget');
  return {limits,width,height,targets:width*height*perPixel};
}

export function scenery(root){
  const row={calls:0,triangles:0,geometry:0};
  root.traverse(o=>{
    if(!o.geometry)return;
    const g=o.geometry;
    if(!o.isMesh||Array.isArray(o.material))throw RangeError('unexpected habitat pass');
    const passes=o.material.transparent&&o.material.side===DoubleSide&&!o.material.forceSinglePass?2:1;
    row.calls+=passes;
    row.triangles+=(g.index?.count??g.attributes.position.count)/3*(o.isInstancedMesh?o.count:1)*passes;
    row.geometry+=g.index?.array.byteLength||0;
    for(const attr of Object.values(g.attributes))row.geometry+=attr.array.byteLength;
    if(o.instanceMatrix)row.geometry+=o.instanceMatrix.array.byteLength;
    if(o.instanceColor)row.geometry+=o.instanceColor.array.byteLength;
  });
  return row;
}

export function admit(view,base,body,rig,rest,textureBytes){
  const {width,height,limits,targets}=view;
  // Conservative reservations for typed payloads. Account for old and new
  // GPU resources during replacement. The 320k grid holds field, IDs and
  // cell indices. Allow three packet blocks for build, scratch and handoff,
  // plus three float shadow planes. JS objects and driver costs are separate.
  const use={
    calls:base.calls+1,triangles:base.triangles+body.triangles,pixels:width*height,
    geometry:base.geometry+body.bytes+portraitLimit,textures:textureBytes+shadeSize**2,targets,
    cache:bankLimit+base.geometry+rest+rig+body.bytes+textureBytes,snapshots:snapshotLimit,
    staging:320000*9+3*portraitLimit+3*4*shadeSize**2
  };
  use.total=poolKeys.reduce((s,k)=>s+use[k],0);
  for(const [name,n] of Object.entries(use)){
    if(!Number.isSafeInteger(n)||n<0||n>limits[name])throw RangeError('Wildlife '+name+' budget');
  }
  return use;
}
