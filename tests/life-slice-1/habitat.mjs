// A deterministic mixed-pass fixture, separate from any live world or save.
// Tide pools, basalt pieces, plants and shadows all count against the body view.
import * as T from '../../vendor/three/three.module.min.js';
import {plantGeometry} from '../../vis3d-models.js';

const {sin,cos,PI,max,min,abs,hypot}=Math;
const clamp=x=>max(0,min(1,x));
const mix=(a,b,t)=>a+(b-a)*t;
const dune=(x,z)=>.55*sin(.102*x+.8*cos(.08*z))+.32*sin(.15*z+.3*sin(.23*x))+.18*cos(.26*x-.08*z);
function height(x,z){
  const r=hypot(x,z);
  const inlet=abs(z+34+9*sin(.052*x+.9)+3*sin(.17*x));
  const channel=abs(x-41-9*cos(.05*z)+6*sin(.14*z));
  const pool=abs(r-85+12*dune(x,z));
  const beach=min(inlet-5,channel-6,pool-5,142-r);
  const land=clamp((beach+6)/14);
  return mix(-2.4,1.3+1.7*dune(x,z),land)*clamp((r-22)/10);
}
function generator(seed){
  return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
}
const pick=(list,t)=>list[Math.floor(t*list.length)];
const matrix=new T.Matrix4(),point=new T.Vector3(),rot=new T.Quaternion(),size=new T.Vector3(),angles=new T.Euler();
function pose(x,y,z,yaw,rx,ry,rz){
  rot.setFromEuler(angles.set(0,yaw,0));
  return matrix.compose(point.set(x,y,z),rot,size.set(rx,ry,rz));
}
function tile(phone,skin){
  // The detailed bodies reserve up to 69k triangles in a narrow view.
  // Both ground and water consume this grid. Keep all residents visible.
  const n=phone?(skin?44:76):112;
  const g=new T.PlaneGeometry(344,344,n,n).rotateX(-PI/2);
  const p=g.attributes.position,colors=new T.BufferAttribute(new Float32Array(3*p.count),3);
  const shallow=new T.Color(0x509a91),sand=new T.Color(0xe9c191),pale=new T.Color(0xffebbc);
  const moss=new T.Color(0x7d9f70),clay=new T.Color(0xd59b69),c=new T.Color();
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),z=p.getZ(i),y=height(x,z),drift=dune(x+80,z+26);
    // Stretch only the outer, submerged strip to the far horizon.
    if(Math.abs(x)>171||Math.abs(z)>171)p.setXYZ(i,x*6,-2.4,z*6);
    else p.setY(i,y);
    c.copy(sand).lerp(pale,.45+.28*drift).lerp(clay,clamp(.24-.32*dune(x,z)));
    c.lerp(moss,clamp((y-.6)*.58+.35*drift)).lerp(shallow,clamp(-y*.7));
    colors.setXYZ(i,c.r,c.g,c.b);
  }
  g.setAttribute('color',colors);g.computeVertexNormals();
  return g;
}
function reeds(){
  const parts=[],rand=generator(12);
  for(let j=0;j<9;j++){
    const a=2*PI*j/9+.2*rand(),h=2.8+3.7*rand();
    parts.push({shape:'leafBlade',pos:[sin(a)*.8,h*.42,cos(a)*.8],
      scale:[1.7,h,1.5],rot:[.46*cos(a),0,-.46*sin(a)],
      color:pick([[19,85,57],[49,119,69],[95,165,83],[16,62,51]],rand())});
  }
  for(let i of [-1,1]){
    parts.push({shape:'cyl',pos:[i*.46,3,0],scale:[.12,6,.12],rot:[0,0,-i*.15],color:[50,85,35]});
    parts.push({shape:'leafSucculent',pos:[i*.91,6.2,0],scale:[.45,1,.45],rot:[0,0,-i*.15],color:[236,84,29]});
  }
  return plantGeometry({parts},0);
}
function waterMaterial(clock){
  const mat=new T.MeshBasicMaterial({color:0x53c5c3,transparent:true,opacity:.8,depthWrite:false});
  mat.onBeforeCompile=shader=>{
    shader.uniforms.tide=clock;
    shader.vertexShader='varying vec3 shore;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      'shore=position; vec3 transformed=vec3(position.x,-.42,position.z);');
    shader.fragmentShader='varying vec3 shore; uniform float tide;\n'+shader.fragmentShader.replace(
      '#include <color_fragment>',`
        vec2 p=shore.xz;
        float d=max(0.,-.42-shore.y);
        float w=sin(.72*p.y+.26*p.x+sin(p.x*.57+.5*tide)+tide*.46);
        float crest=smoothstep(.94,1.,w)*(.24+.19*sin(p.x*1.27+tide*.27))*(1.-smoothstep(140.,195.,length(p)));
        float lip=1.-smoothstep(.025,.138,d+.045*w);
        vec3 col=mix(vec3(.10,.68,.59),vec3(.014,.28,.37),smoothstep(.06,2.2,d));
        diffuseColor=vec4(mix(col,vec3(.95,1.,.88),min(1.,.86*lip+.44*crest)),.76+.18*lip);
      `);
  };
  return mat;
}
function shadowTexture(){
  const n=64,data=new Uint8Array(n*n*4);
  for(let i=0;i<n*n;i++){
    const r=hypot((i%n+.5)/32-1,(Math.floor(i/n)+.5)/32-1);
    const a=clamp(1-r*r);
    data.set([255,255,255,Math.round(255*a*a*a)],4*i);
  }
  const t=new T.DataTexture(data,n,n);
  t.minFilter=t.magFilter=T.LinearFilter;t.needsUpdate=true;
  return t;
}
export function geometryBytes(g){
  return Object.values(g.attributes).reduce((sum,a)=>sum+a.array.byteLength,g.index?.array.byteLength??0);
}
export function habitat(scene,phone,clock,bodyCount,skin=false){
  const parts=[],rand=generator(7172),owned=new Set();
  const track=m=>{parts.push(m);scene.add(m);owned.add(m.geometry);owned.add(m.material);return m;};
  const band=tile(phone,skin);
  const land=track(new T.Mesh(band,new T.MeshStandardMaterial({vertexColors:true,roughness:1})));
  land.name='terrain';
  const water=track(new T.Mesh(band,waterMaterial(clock)));
  water.name='water';
  const stoneCount=phone?95:175,leafCount=phone?44:85;
  const rocks=track(new T.InstancedMesh(new T.DodecahedronGeometry(1,0),
    new T.MeshStandardMaterial({roughness:.98,flatShading:true}),stoneCount));
  rocks.name='objects';
  const plants=track(new T.InstancedMesh(reeds(),new T.MeshStandardMaterial({vertexColors:true,roughness:.91}),leafCount));
  plants.name='plants';
  const map=shadowTexture();owned.add(map);
  const shade=new T.MeshBasicMaterial({color:0x432c33,opacity:.32,map,transparent:true,depthWrite:false});
  const blobs=track(new T.InstancedMesh(new T.PlaneGeometry(2,2).rotateX(-PI/2),shade,
    stoneCount+leafCount+128+bodyCount));
  blobs.name='contact shadows';
  blobs.frustumCulled=false;blobs.count=0;
  function blob(x,y,z,rx,rz){
    blobs.setMatrixAt(blobs.count++,pose(x,y+.074,z,0,rx,1,rz));
  }
  const rockTones=[0x947e72,0x6c6460,0xc28359,0xb39c7f,0xf0cc95,0x766966];
  for(let i=0;i<stoneCount;i++){
    const a=2*PI*rand(),r=17+rand()**1.8*121;
    const x=cos(a)*r,z=sin(a)*r,y=height(x,z);
    const k=(r<32?.18:.4)+(r<32?.92:4.5)*rand()**2;
    rocks.setMatrixAt(i,pose(x,y,z,rand()*PI,k*1.3,k*(.45+rand()*.45),k));
    rocks.setColorAt(i,new T.Color(pick(rockTones,rand())));
    blob(x,y,z,k*2.3,k*1.65);
  }
  for(let i=0;i<leafCount;i++){
    const a=rand()*2*PI,r=24+rand()**1.6*103;
    const x=r*cos(a),z=r*sin(a),y=height(x,z),k=(r<37?.32:.65)*(.7+1.4*rand());
    plants.setMatrixAt(i,pose(x,y-.18,z,rand()*PI,k,k,k));
    plants.setColorAt(i,new T.Color().setScalar(.72+.55*rand()));
    blob(x,y,z,k*3.7,k*2.5);
  }
  for(const m of parts)m.frustumCulled=false;
  const fixed=blobs.count;
  const geometry=[...new Set(parts.map(m=>m.geometry))].reduce((s,g)=>s+geometryBytes(g),0)+
    parts.reduce((s,m)=>s+(m.instanceMatrix?.array.byteLength||0)+(m.instanceColor?.array.byteLength||0),0);
  const fixedTris=parts.slice(0,-1).reduce((s,m)=>s+(m.count||1)*(m.geometry.index?.count??m.geometry.attributes.position.count)/3,0);
  // The same tile backs both land and the water surface. Storage is shared,
  // but the two submissions both consume their full triangle allowance.
  const reserve={triangles:fixedTris+2*blobs.instanceMatrix.count,calls:parts.length,geometry,
    textures:map.image.data.byteLength,cache:geometry,staging:geometry};
  return {
    reserve,parts,floor:(x,z)=>max(-.42,height(x,z)),
    reset(){blobs.count=fixed;},blob,
    commit(){blobs.instanceMatrix.needsUpdate=true;},
    triangles:()=>fixedTris+2*blobs.count,
    dispose(){
      for(const m of parts){m.removeFromParent();if(m.isInstancedMesh)m.dispose();}
      for(const item of owned)item.dispose();
      parts.length=0;owned.clear();
    }
  };
}
