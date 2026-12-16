// T56. Inverse globe rotation is supplied by the renderer, including its
// current hour and axial tilt. The tangent axes are east, up and south.
import * as T from './vendor/three/three.module.min.js';

export function tangentSun(out,star,P,k){
  const lon=((k%P.W+.5)/P.W)*2*Math.PI-Math.PI;
  const lat=Math.PI*(.5-(Math.floor(k/P.W)+.5)/P.H);
  const a=Math.sin(lon),b=Math.cos(lon),s=Math.sin(lat),c=Math.cos(lat);
  const horizontal=a*star.x+b*star.z;
  return out.set(b*star.x-a*star.z,c*horizontal+s*star.y,s*horizontal-c*star.y).normalize();
}

// T84-F1: the colours and the hemisphere floor of the close-up's sky, shared with
// the region camera so the frame at the handoff is lit as the close-up will be.
const night=new T.Color(0x0b1738),twilight=new T.Color(0xda8375);
const midnight=new T.Color(0x030923),bounce=new T.Color(0xabbce2);
// T71. Match the atmosphere shader's orange-to-blue daylight ramp. The
// T93 background and the ground fog both use this same linear colour.
const amber=new T.Color(1,.45,.18),blue=new T.Color(.32,.58,1),air=new T.Color();
export function hazeRange(distance){
  return {near:distance+3,far:distance+18};
}
export function skyTint(star,biome,horizon,zenith){
  const day=T.MathUtils.smoothstep(star.y,-.18,.29);
  const dusk=1-T.MathUtils.smoothstep(Math.abs(star.y),.015,.26);
  const [r,g,b]=biome.skyLow;
  horizon.setRGB(r/255,g/255,b/255,T.SRGBColorSpace).lerp(night,1-day).lerp(twilight,.76*dusk);
  air.copy(amber).lerp(blue,T.MathUtils.smoothstep(star.y,-.05,.45));
  horizon.lerp(air,.08*T.MathUtils.smoothstep(star.y,-.3,.35));
  const [x,y,z]=biome.skyTop;
  zenith.setRGB(x/255,y/255,z/255,T.SRGBColorSpace).lerp(midnight,1-day);
  return {day,dusk};
}
// T105. The same altitude curve and sunset colour at both scales.
export function directFor(altitude,dusk,color){
  color.setRGB(1,.96-.38*dusk,.88-.53*dusk);
  return 2.1*T.MathUtils.smoothstep(altitude,-.03,.26);
}
export function hemiFor(day,horizon,biome,color,groundColor){
  color.copy(horizon).lerp(bounce,.45);
  groundColor.setRGB(...biome.ground.map(v=>v/255),T.SRGBColorSpace);
  // T86. Let the cool bounce carry silhouettes at midnight. Keep the
  // same noon energy and a continuous twilight on both sides of the cut.
  return .65+.39*day;
}

// A camera-centred closed dome. Normalised rays hide the edges of its 80
// triangles. One draw, no textures, no additional depth or colour target.
export function createSky(scene,sun,hemi){
  const star=new T.Vector3(),horizon=new T.Color(),zenith=new T.Color();
  const uniforms={star:{value:star},horizon:{value:horizon},zenith:{value:zenith},
    daylight:{value:0},dusk:{value:0}};
  const material=new T.ShaderMaterial({
    uniforms,side:T.BackSide,depthWrite:false,
    vertexShader:`
      varying vec3 ray;
      void main(){
        ray=position;
        gl_Position=(projectionMatrix*vec4(mat3(viewMatrix)*position,1.)).xyww;
      }`,
    fragmentShader:`
      varying vec3 ray;
      uniform vec3 star,horizon,zenith;
      uniform float daylight,dusk;
      float grain(vec3 p){
        vec3 v=fract(p*vec3(.1031,.11369,.13787));
        v+=dot(v,v.yxz+19.19);
        return fract((v.x+v.y)*v.z);
      }
      void main(){
        vec3 d=normalize(ray);
        float up=max(0.,d.y),c=clamp(dot(d,star),0.,1.);
        vec3 sky=mix(horizon,zenith,smoothstep(0.,.82,sqrt(up)));
        float above=smoothstep(-.008,.012,d.y);
        float radial=length(d-star);
        float disc=1.-smoothstep(.014,.018+fwidth(radial),radial);
        sky+=vec3(1.,.35,.11)*dusk*pow(c,7.)*.55;
        sky+=above*(vec3(1.,.72,.4)*pow(c,56.)*.38+
          vec3(1.,.87,.63)*pow(c,440.)*.42+vec3(1.,1.,.85)*disc);
        vec3 p=d*118.,v=fract(p)-.5;
        float spark=step(.974,grain(floor(p)))*(1.-smoothstep(.025,.205,dot(v,v)));
        sky+=vec3(.70,.83,1.)*spark*pow(1.-daylight,4.)*smoothstep(.04,.31,up);
        gl_FragColor=vec4(sky,1.);
        #include <colorspace_fragment>
      }`
  });
  const mesh=new T.Mesh(new T.SphereGeometry(1,8,6),material);
  mesh.name='Local sky';mesh.frustumCulled=false;mesh.renderOrder=-1;
  scene.add(mesh);
  const fallback={x:.6,y:.7,z:.4};
  function update(P,k,direction,biome){
    tangentSun(star,direction||fallback,P,k);
    const {day,dusk}=skyTint(star,biome,horizon,zenith);
    uniforms.daylight.value=day;uniforms.dusk.value=dusk;
    scene.background.copy(horizon);scene.fog.color.copy(horizon);
    sun.position.copy(sun.target.position).addScaledVector(star,40);
    sun.intensity=directFor(star.y,dusk,sun.color);
    hemi.intensity=hemiFor(day,horizon,biome,hemi.color,hemi.groundColor);
    return day;
  }
  function dispose(){mesh.removeFromParent();mesh.geometry.dispose();material.dispose();}
  return {mesh,update,dispose,info:()=>({altitude:star.y,direct:sun.intensity,day:uniforms.daylight.value,dusk:uniforms.dusk.value})};
}
