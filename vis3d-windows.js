// T68. Use the same local sun, night mask and cloud attenuation as the
// globe markers. Only the T66 occupiedPane triangles can emit light.
import * as T from './vendor/three/three.module.min.js';
import {tangentSun} from './vis3d-sky.js';
const bindings=new WeakMap(),east=new T.Vector3();
export function windowLight(P,k,direction){
  const altitude=tangentSun(east,direction,P,k).y;
  return (1-T.MathUtils.smoothstep(altitude,-.22,.12))*
    (1-.6*T.MathUtils.clamp(P.cloud?.[k]||0,0,1));
}
function bind(mesh,P,k){
  const g=mesh.geometry,mask=g.attributes.occupiedPane,pos=g.attributes.position;
  const cells=new Map(),gain=new T.BufferAttribute(new Uint8Array(pos.count),1,true);
  gain.setUsage(T.DynamicDrawUsage);g.setAttribute('lamplight',gain);
  for(let a=0;a<mask.count;a+=3){
    if(!mask.getX(a))continue;
    // A lot never reaches a cell boundary. Round one vertex of the pane,
    // then assign the entire triangle to that cell, including across ±180°.
    const i=(k%P.W+Math.round(pos.getX(a)*9/44)+P.W)%P.W;
    const j=Math.floor(k/P.W)+Math.round(pos.getZ(a)*9/44);
    const cell=j*P.W+i;
    if(!cells.has(cell))cells.set(cell,[]);
    cells.get(cell).push(a);
  }
  const mat=mesh.material;
  mat.customProgramCacheKey=()=> 'T68-occupied';
  mat.onBeforeCompile=sh=>{
    sh.vertexShader='attribute float lamplight; varying float glow;\n'+
      sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n glow=lamplight;');
    sh.fragmentShader='varying float glow;\n'+sh.fragmentShader.replace('#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\n totalEmissiveRadiance+=vec3(1.,.52,.14)*glow;');
  };
  mat.needsUpdate=true;
  const b={cells,gain};bindings.set(g,b);return b;
}
export function lightWindows(group,P,k,direction){
  if(!direction)return;
  for(const m of group.children){
    if(m.userData.layer!=='settlements'||!m.geometry?.attributes.occupiedPane)continue;
    const {cells,gain}=bindings.get(m.geometry)??bind(m,P,k);
    let changed=false;
    for(const [cell,triangles] of cells){
      const level=Math.round(255*windowLight(P,cell,direction));
      if(gain.array[triangles[0]]===level)continue;
      for(const i of triangles)gain.array.fill(level,i,i+3);
      changed=true;
    }
    if(changed)gain.needsUpdate=true;
  }
}
