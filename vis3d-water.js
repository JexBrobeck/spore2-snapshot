// T57. A single sheet for the ordinary surface and the nursery.
// High 22² × 2 = 968 tris, mid 800, low or narrow 288. One submission.
// The terrain's 65² or smaller depth field costs at most 16,900 bytes.
// No reflection target. A single filtered read per fragment resolves shore.
import * as T from './vendor/three/three.module.min.js';
const datum=.032;
export function createWater(region=false){
  const field=new T.DataTexture(null,1,1,T.RGBAFormat,T.UnsignedByteType);
  field.minFilter=field.magFilter=T.LinearFilter;
  const uniforms={blend:{value:1},bottom:{value:field},clock:{value:0},light:{value:1},rim:{value:new T.Color()},
    sunward:{value:new T.Vector3()},tint:{value:new T.Color()},grid:{value:1},study:{value:0}};
  const mat=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,
    vertexShader:`
      uniform float clock;
      attribute float depthBelow;
      varying vec3 eyeRay;
      varying vec3 waterPoint;
      varying vec2 tileUV;
      void main(){
        vec3 p=position;
        float wave=.039*sin(dot(p.xz,vec2(.42,.91))-clock*1.55);
        #ifndef LIGHT_PATH
          wave+=.021*sin(dot(p.xz,vec2(-1.05,.38))-clock*1.82);
        #endif
        p.y+=wave*smoothstep(0.,.38,depthBelow);
        #ifdef REGION_SEA
          // The orbital mesh ends at sea level. Keep troughs just above it.
          p.y=max(p.y,-.027);
        #endif
        tileUV=uv;
        vec4 pt=modelMatrix*vec4(p,1.);
        #ifdef REGION_SEA
          waterPoint=p+vec3(0.,.032,0.);
          eyeRay=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz-p;
        #else
          waterPoint=pt.xyz;
          eyeRay=cameraPosition-waterPoint;
        #endif
        gl_Position=projectionMatrix*viewMatrix*pt;
      }`,
    fragmentShader:`
      uniform float clock,grid,light,study,blend;
      varying vec3 eyeRay;
      uniform vec3 rim,sunward,tint;
      uniform sampler2D bottom;
      varying vec3 waterPoint;
      varying vec2 tileUV;
      void main(){
        vec2 texel=(vec2(tileUV.x,1.-tileUV.y)*(grid-1.)+.5)/grid;
        vec4 record=texture2D(bottom,texel);
        vec2 packedDepth=record.rg;
        float depth=max(0.,dot(packedDepth,vec2(256.,1.))*(12./257.)-6.+waterPoint.y-.032);
        vec2 p=waterPoint.xz;
        float wave=sin(dot(p,vec2(1.7,5.4))-clock*1.92);
        float chop=sin(dot(p,vec2(3.1,-2.5))+clock*1.28);
        float crest=.54*wave+.46*chop;
        #ifndef LIGHT_PATH
          crest=.72*crest+.28*sin(13.*p.y+4.*p.x+2.*chop-clock*2.4);
        #endif
        vec3 shallow=mix(vec3(.11,.65,.58),tint,.24);
        vec3 deep=mix(vec3(.025,.14,.25),tint,.12);
        // T124. The same recorded RGB ramp as vis3d-globe-core. Keep
        // shallow water legible and let ice cover the bloom afterwards.
        if(record.a>0.){
          float plank=clamp((record.a*255.-1.)/254.,0.,1.);
          deep=(vec3(14.,40.,84.)+plank*vec3(30.,130.,40.))/255.;
          shallow=mix(shallow,deep,.64);
        }
        vec3 c=mix(shallow,deep,1.-exp(-depth*2.5))+.032*crest;
        vec3 n=normalize(vec3(.13*chop,1.,.12*wave));
        vec3 eye=normalize(eyeRay);
        float glint=max(0.,dot(reflect(-eye,n),sunward));
        c+=vec3(.5,.44,.32)*pow(glint,64.)+vec3(.12,.17,.15)*smoothstep(.68,.99,crest);
        float foam=(1.-smoothstep(.003,.044+.022*crest,depth))*(.57+.31*crest);
        c=mix(c,vec3(.9,1.,.93),foam);
        c=mix(c,vec3(238.,243.,247.)/255.,.9*record.b);
        c*=mix(vec3(.24,.37,.54),vec3(1.),light);
        float fog=smoothstep(mix(11.,6.,study),20.,max(abs(p.x),abs(p.y)));
        gl_FragColor=vec4(mix(c,rim,fog),mix(.64,.97,max(foam,smoothstep(.01,.45,depth))));
        #ifdef REGION_SEA
          float edge=max(abs(p.x),abs(p.y));
          gl_FragColor.a*=blend*(1.-smoothstep(18.,22.,edge))*smoothstep(0.,.008,depth);
        #endif
      }`});
  let divisions=0,geometry,tile=null;
  function update(win,size,height,tier,narrow){
    const n=narrow||tier==='low'?12:tier==='mid'?20:22;
    if(n===divisions&&tile===win)return geometry;
    if(n!==divisions){
      geometry?.dispose();
      geometry=new T.PlaneGeometry(size,size,n,n).rotateX(-Math.PI/2);
      geometry.setAttribute('depthBelow',new T.BufferAttribute(new Float32Array((n+1)**2),1));
      mat.defines=n===12?{LIGHT_PATH:1}:{};
      if(region)mat.defines.REGION_SEA=1;
      mat.needsUpdate=true;divisions=n;
    }
    const pos=geometry.attributes.position,d=geometry.attributes.depthBelow;
    for(let i=0;i<d.count;i++){
      const u=Math.round(i%(n+1)*(win.n-1)/n),v=Math.round(Math.floor(i/(n+1))*(win.n-1)/n);
      const ice=(win.ice?.[v*win.n+u]||0)/255;
      const depth=datum-height(win,pos.getX(i),pos.getZ(i));
      d.setX(i,Math.min(depth,.38*(1-ice)));
    }
    d.needsUpdate=true;
    if(tile!==win){
      const g=win.n;
      if(field.image.width!==g){
        field.dispose();
        field.image={width:g,height:g,data:new Uint8Array(g*g*4)};
      }
      const data=field.image.data;
      for(let j=0;j<g;j++)for(let i=0;i<g;i++){
        const depth=datum-height(win,(i/(g-1)-.5)*size,(j/(g-1)-.5)*size);
        const code=Math.round(T.MathUtils.clamp((depth+6)/12,0,1)*65535);
        const offset=4*(j*g+i);
        data[offset]=code>>8;data[offset+1]=code&255;
        data[offset+2]=win.ice?.[j*g+i]||0;
        data[offset+3]=win.bloom?.[j*g+i]||0;
      }
      field.needsUpdate=true;uniforms.grid.value=g;tile=win;
    }
    return geometry;
  }
  function frame(time,sea,fog,sun,shore){
    uniforms.clock.value=time;uniforms.study.value=+shore;
    uniforms.light.value=T.MathUtils.clamp(sun.intensity/2.1,0,1);
    const direction=uniforms.sunward.value.copy(sun.position);
    if(sun.target)direction.sub(sun.target.position);
    direction.normalize();
    uniforms.tint.value.setRGB(sea[0]/255,sea[1]/255,sea[2]/255);
    uniforms.rim.value.copy(fog).convertLinearToSRGB();
  }
  function clear(){
    geometry?.dispose();geometry=null;divisions=0;tile=null;
    field.dispose();
  }
  return {mat,update,frame,clear,datum,dispose(){clear();mat.dispose();}};
}
