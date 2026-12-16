// A separate presentation setting. These props never supply organisms,
// food, collision results or environment values to the inheritance trial.
import * as T from '../../vendor/three/three.module.min.js';
import {plantGeometry,disposeCache} from '../../vis3d-models.js';

const {sin,cos,PI}=Math;

function beach(tex){
  return new T.ShaderMaterial({
    uniforms:{shadow:{value:tex},span:{value:88}},
    vertexShader:`
      varying vec2 p;
      varying float depth;
      void main(){
        p=position.xz;
        vec4 v=modelViewMatrix*vec4(position,1.);
        depth=-v.z;
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader:`
      varying vec2 p;
      varying float depth;
      uniform sampler2D shadow;
      uniform float span;
      float hash(vec2 p){
        vec3 q=fract(vec3(p.xyx)*vec3(.1043,.1157,.0973));
        q+=dot(q,q.yzx+33.33);
        return fract((q.x+q.y)*q.z);
      }
      float noise(vec2 p){
        vec2 a=floor(p),b=fract(p);b=b*b*(3.-2.*b);
        return mix(mix(hash(a),hash(a+vec2(1.,0.)),b.x),
                   mix(hash(a+vec2(0.,1.)),hash(a+vec2(1.)),b.x),b.y);
      }
      void main(){
        float r=length(p);
        float jitter=noise(p*.069)-.5;
        float c=length(p*vec2(.99,.90))+jitter*5.+sin(p.x*.29+.07*p.y)*.79;
        float water=smoothstep(31.,37.,c);
        float wave=sin(p.y*2.4+.54*p.x+3.*jitter+sin(p.x*.89+.30*p.y));
        float foam=smoothstep(.78,1.,wave);
        float fade=smoothstep(34.,70.,r);
        float glitter=.18*foam*smoothstep(.4,.76,noise(p*.49))*(1.-fade);
        vec3 sea=mix(vec3(.20,.64,.59),vec3(.13,.42,.44),fade)+jitter*.072;
        sea+=glitter;
        sea+=.18*exp(-abs(c-35.+wave*.33)*2.);
        float grain=noise(p*4.)-.5;
        float ridge=sin(p.y*2.1+.44*p.x+1.8*sin(p.x*.23)+jitter*2.);
        vec3 sand=mix(vec3(.92,.792,.59),vec3(.71,.562,.371),smoothstep(9.,36.,r));
        sand+=.044*jitter+.027*grain+.009*ridge;
        vec3 floorCol=mix(sand,sea,water);
        float penumbra=texture2D(shadow,p/span+vec2(.5)).r;
        floorCol*=1.-vec3(.94,.91,.86)*penumbra;
        float haze=smoothstep(169.,233.,depth);
        floorCol=mix(floorCol,vec3(.734,.874,.826),haze*.94);
        gl_FragColor=vec4(floorCol,1.);
        #include <colorspace_fragment>
      }`
  });
}

function rosette(){
  const parts=[];
  for(let i=0;i<12;i++){
    const a=i*PI*2/12;
    const h=2.08+.63*sin(i*4.17),r=h*.48;
    const color=[[24,88,65],[37,120,84],[82,144,70],[65,146,116]][i%4];
    parts.push({shape:'leafSucculent',pos:[r*sin(a),h*.67,r*cos(a)],rot:[.62*cos(a),0,-.62*sin(a)],
      scale:[.36,h*.93,.27],color});
  }
  for(const i of [-1,0,1]){
    const h=i===0?5:3.9;
    parts.push({shape:'cyl',pos:[i*.35,h*.5,0],rot:[0,0,-i*.17],scale:[.09,h,.09],color:[50,91,47]});
    parts.push({shape:'leafSucculent',pos:[i*.71,h,0],rot:[0,0,-i*.17],
      scale:[.36,.76,.36],color:i?[209,70,27]:[241,118,35]});
  }
  return plantGeometry({parts},0);
}

function tex(data,n){
  const t=new T.DataTexture(data,n,n,T.RedFormat);
  t.minFilter=t.magFilter=T.LinearFilter;
  t.needsUpdate=true;return t;
}

export function bay(scene){
  let seed=37012;
  const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  const group=new T.Group(),props=new T.Group();
  scene.add(group);group.add(props);
  const floor=beach(tex(new Uint8Array(4),2));
  group.add(new T.Mesh(new T.PlaneGeometry(720,720).rotateX(-PI*.5),floor));
  const sun=new T.DirectionalLight(0xffedd5,1.92);
  sun.position.set(-.55,1,.48);
  group.add(sun,new T.HemisphereLight(0xfffff7,0xb8a584,1.77));
  const rocks=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),new T.MeshStandardMaterial({
    roughness:.92,flatShading:true}),92);
  const leaves=new T.InstancedMesh(rosette(),new T.MeshStandardMaterial({vertexColors:true,roughness:.85}),18);
  const shade=new T.InstancedMesh(new T.PlaneGeometry(2,2).rotateX(-PI*.5),
    new T.ShaderMaterial({
      transparent:true,depthWrite:false,
      vertexShader:`varying vec2 uv0;void main(){uv0=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
      fragmentShader:`varying vec2 uv0;void main(){float a=max(0.,1.-dot(uv0,uv0));gl_FragColor=vec4(.16,.138,.118,.35*a*a);}`
    }),110);
  const m=new T.Matrix4(),v=new T.Vector3(),q=new T.Quaternion(),s=new T.Vector3(),e=new T.Euler();
  const pose=(x,y,z,a,w,h,d)=>m.compose(v.set(x,y,z),q.setFromEuler(e.set(0,a,0)),s.set(w,h,d));
  const tones=[0x8d8e7e,0xe6ceaa,0xc19f79,0xbba989,0x998e7c,0xb88460];
  for(let i=0;i<92;i++){
    const a=rand()*2*PI,r=21+rand()*17;
    const x=r*cos(a),z=r*sin(a),k=.058+(.53+1.53*(r>30))*rand()**3;
    const angle=rand()*PI;
    rocks.setMatrixAt(i,pose(x,.06*k,z,angle,k*1.4,k*(.41+.38*rand()),k));
    rocks.setColorAt(i,new T.Color(tones[Math.floor(rand()*tones.length)]));
    shade.setMatrixAt(i,pose(x+.23*k,.014,z-.1*k,angle,k*2.4,1,k*1.66));
  }
  for(let i=0;i<18;i++){
    const a=(i+.24*rand())*2*PI/18,r=30+rand()*4;
    const x=r*cos(a),z=r*sin(a),k=.33+.71*rand();
    leaves.setMatrixAt(i,pose(x,-.23,z,rand()*PI,k,k,k));
    shade.setMatrixAt(92+i,pose(x+.34*k,.011,z-.25*k,0,k*3.65,1,k*2.7));
  }
  for(const inst of [rocks,leaves,shade]){
    inst.frustumCulled=false;props.add(inst);
  }
  const original={rocks:rocks.instanceMatrix.array.slice(),leaves:leaves.instanceMatrix.array.slice(),
    shade:shade.instanceMatrix.array.slice()};
  function setShadow(packet){
    const {n,span,data}=packet,t=floor.uniforms.shadow;
    if(t.value.image.width!==n){
      t.value.dispose();t.value=tex(data,n);
    }else{t.value.image.data=data;t.value.needsUpdate=true;}
    floor.uniforms.span.value=span;
  }
  // Keep tall foreground props clear of an examined site at grazing angles.
  function frame(yaw){
    const sx=sin(yaw),sz=cos(yaw);
    for(const [tag,obj] of [['rocks',rocks],['leaves',leaves],['shade',shade]]){
      const a=original[tag],b=obj.instanceMatrix.array;
      b.set(a);
      for(let p=0;p<a.length;p+=16){
        const h=a[p+12]*sx+a[p+14]*sz;
        const across=Math.abs(a[p+12]*sz-a[p+14]*sx);
        if(h>0&&across<24){
          const f=Math.min(1,Math.max(0,(across-19)/5));
          b[p+5]*=f;
          if(f<.02)b[p+13]=-1;
        }
      }
      obj.instanceMatrix.needsUpdate=true;
    }
  }
  return {
    setShadow,frame,
    dispose(){
      group.traverse(o=>{
        o.geometry?.dispose();o.material?.dispose();
        if(o.isInstancedMesh)o.dispose();
      });
      floor.uniforms.shadow.value.dispose();scene.remove(group);
      disposeCache();
    }
  };
}
