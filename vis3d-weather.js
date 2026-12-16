// T58. Rain is annual mm, not an observation of a storm. Reconstruct a
// shower only under current cloud over wet cells. No simulation clock or RNG.
import * as T from './vendor/three/three.module.min.js';
export const sunThroughCloud=cloud=>1-.55*cloud;
export function weatherAt(P,k,small){
  const cloud=T.MathUtils.clamp(P.cloud?.[k]||0,0,1);
  const wet=T.MathUtils.smoothstep(P.rain?.[k]||0,700,1600);
  const shower=wet*T.MathUtils.smoothstep(cloud,.42,.86);
  return {cloud,lines:Math.round((small?192:768)*shower)};
}

export function createWeather(scene){
  const cover={value:0},seconds={value:0};
  // Evaluate the same moving shadow at the vertices of each existing grid.
  // Materials remain owned by the terrain, water and nursery respectively.
  const bound=new WeakSet();
  function shade(mat){
    if(bound.has(mat))return;
    bound.add(mat);
    mat.onBeforeCompile=sh=>{
      sh.uniforms.cloudCover=cover;sh.uniforms.cloudTime=seconds;
      sh.vertexShader=`uniform float cloudCover,cloudTime;
        varying float transmittance,rimAir;
      `+sh.vertexShader.replace(/void main\s*\(\s*\)\s*\{/, `void main(){
        vec2 drift=position.xz-vec2(.83,.32)*cloudTime;
        float bank=sin(.45*drift.x+sin(.51*drift.y))+cos(.38*drift.y-.14*drift.x);
        rimAir=smoothstep(14.,21.5,max(abs(position.x),abs(position.z)));
        transmittance=1.-.34*cloudCover*smoothstep(-.8,1.,bank)*(1.-rimAir);
      `);
      // Only standard ground needs an edge blend. Water and nursery already
      // resolve their rim to the same sky colour in their own shaders.
      if(mat.isMeshStandardMaterial)sh.fragmentShader=sh.fragmentShader.replace('#include <fog_fragment>',`
        #include <fog_fragment>
        #ifdef USE_FOG
          gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,rimAir);
        #endif
      `);
      sh.fragmentShader='varying float transmittance,rimAir;\n'+sh.fragmentShader.replace(/}\s*$/, 'gl_FragColor.rgb*=transmittance;\n}');
    };
  }
  const points=new Float32Array(768*6);
  for(let i=0;i<768;i++){
    const x=34*((i*.754877666)%1-.5),z=34*((i*.569840296)%1-.5),y=(i*.41731)%1;
    points.set([x,y,z,x+.037,y,z],6*i);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.BufferAttribute(points,3));
  const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,
    uniforms:{seconds,brightness:{value:1}},
    vertexShader:`
      uniform float seconds;
      varying float opacity;
      void main(){
        float h=fract(position.y-seconds*.58);
        float tip=mod(float(gl_VertexID),2.);
        vec3 p=vec3(position.x-h*2.,h*15.-2.-.25*tip,position.z);
        vec4 eye=modelViewMatrix*vec4(p,1.);
        opacity=(.16+.27*tip)*smoothstep(1.,4.,-eye.z);
        gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader:`varying float opacity;
      uniform float brightness;
      void main(){gl_FragColor=vec4(vec3(.73,.88,1.)*brightness,opacity);}`});
  const rain=new T.LineSegments(g,mat);
  rain.visible=false;rain.frustumCulled=false;rain.renderOrder=2;scene.add(rain);
  let current={cloud:0,lines:0};
  function frame(P,k,small,time,sky,sun,hemi,day){
    current=weatherAt(P,k,small);
    const {cloud,lines}=current;
    cover.value=cloud;seconds.value=time;
    // sky.update resets these each frame, including on a clear cell.
    const u=sky.mesh.material.uniforms;
    const dim=1-.48*cloud;
    u.horizon.value.multiplyScalar(dim);u.zenith.value.multiplyScalar(dim);
    scene.fog.color.multiplyScalar(dim);scene.background.multiplyScalar(dim);
    sun.intensity*=sunThroughCloud(cloud);hemi.intensity*=1-.16*cloud*day;
    mat.uniforms.brightness.value=.45+.55*day;
    rain.visible=lines>0;g.setDrawRange(0,lines*2);
  }
  return {shade,frame,info:()=>({...current}),dispose(){rain.removeFromParent();g.dispose();mat.dispose();}};
}
