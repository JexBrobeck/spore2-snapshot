// The field guide's illustrative habitat. Props have no game identity and
// cannot be harvested. The same local lighting is used around a live model.
import * as T from '../vendor/three/three.module.min.js';
import {plantGeometry} from '../vis3d-models.js';

const {sin,cos,PI}=Math;
function texture(data,n,wrap=false){
  const tex=new T.DataTexture(data,n,n,T.RedFormat);
  if(wrap)tex.wrapS=tex.wrapT=T.RepeatWrapping;
  tex.minFilter=tex.magFilter=T.LinearFilter;tex.needsUpdate=true;return tex;
}
function sand(uniforms){
  return new T.ShaderMaterial({uniforms,
    vertexShader:`
      varying vec2 p;
      varying float depth;
      void main(){
        p=position.xz;
        vec4 mv=modelViewMatrix*vec4(position,1.);
        depth=-mv.z;gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader:`
      varying vec2 p;
      varying float depth;
      uniform sampler2D printMap,grain;
      uniform vec3 horizon;
      uniform float span,clock,ocean,reef,travel;
      float value(vec2 a){return texture2D(grain,(a+.5)/128.).r;}
      void main(){
        float t=clock;
        vec2 q=p+vec2(travel,0.);
        float r=length(p);
        float spot=value(q*.11)-.5;
        float noise=value(q*5.)-.5;
        float bars=sin(q.y*1.7+q.x*.44+1.6*sin(q.x*.26)+spot*2.);
        float tide=sin(t*.64);
        float shore=length(p*vec2(.92,1.06))+4.8*spot+sin(p.x*.32+.15*p.y)*1.28+tide*.6;
        float edge=smoothstep(30.,34.,shore);
        vec3 sand=mix(vec3(.87,.703,.49),vec3(.65,.476,.268),smoothstep(8.,34.,r));
        sand+=.083*spot+.039*noise+.012*bars;
        float wave=sin(q.y*2.3+q.x*.47+4.*spot+sin(q.x*.72+.28*q.y+t*.32)-t*.41);
        float sparkle=smoothstep(.89,.995,wave);
        float far=smoothstep(33.,80.,r);
        float glitter=.23*sparkle*smoothstep(.42,.71,value(q*.49))*(1.-far*.6);
        vec3 sea=mix(vec3(.126,.61,.53),vec3(.028,.31,.365),far)+spot*.083+glitter;
        sea+=.39*exp(-abs(shore-32.-wave*.33)*1.22);
        vec3 surface=mix(sand,sea,edge);
        float ripples=abs(sin(q.x*.49+.83*spot+t*.39+sin(q.y*.72+spot))+
                          cos(q.y*.39+t*.17+sin(q.x*.29+q.y*.37-.38*t)));
        float light=1.-smoothstep(.01,.16,ripples);
        vec3 bottom=mix(vec3(.24,.52,.51),vec3(.54,.65,.44),reef);
        bottom*=1.+.20*spot+.063*noise+.035*bars;
        bottom+=vec3(.13,.20,.18)*light*(.4+value(q*.18));
        bottom=mix(bottom,mix(vec3(.02,.25,.30),vec3(.073,.42,.40),reef),smoothstep(6.,52.,r));
        surface=mix(surface,bottom,ocean);
        float shade=texture2D(printMap,p/span+.5).r;
        surface*=1.-vec3(.97,.93,.81)*shade*(1.-ocean*.36+reef*.31);
        surface=mix(surface,horizon,smoothstep(179.,248.-ocean*20.,depth));
        gl_FragColor=vec4(surface,1.);
        #include <colorspace_fragment>
      }`
  });
}

function blossom(){
  const parts=[];
  for(let i=0;i<11;i++){
    const a=i*2*PI/11,h=1.85+.71*sin(i*4.17),r=h*.56;
    const color=[[29,100,75],[50,128,84],[96,153,72],[72,153,118]][i%4];
    parts.push({shape:'leafSucculent',pos:[r*sin(a),h*.62,r*cos(a)],
      rot:[.73*cos(a),0,-.73*sin(a)],scale:[.32,h*.9,.27],color});
  }
  for(const i of [-1,0,1]){
    const h=i===0?5:3.9;
    parts.push({shape:'cyl',pos:[i*.35,h*.5,0],rot:[0,0,-i*.17],scale:[.081,h,.081],color:[50,91,47]});
    parts.push({shape:'leafSucculent',pos:[i*.71,h,0],rot:[0,0,-i*.17],
      scale:[.34,.79,.36],color:i?[211,69,23]:[252,139,39]});
  }
  return plantGeometry({parts},0);
}

// Curled, folded blades. The raised midrib gives two light-facing planes.
function blades(random){
  const pos=[],colour=[],index=[];
  for(let j=0;j<10;j++){
    const a=j*2.4,h=3+random()*9,w=.46+.42*random(),lean=1+random()*2.3;
    const tint=new T.Color([0x257d76,0x498c65,0x96b855,0x237666,0x60ac83][j%5]);
    for(let k=0;k<=7;k++){
      const t=k/7,l=lean*(.17+t)+.69*sin(5*t+j),b=a+1.1*t;
      const width=w*(.05+Math.pow(sin(PI*t),.65)),id=pos.length/3;
      for(const side of [-1,0,1]){
        const u=side*width,r=side===0?l-.19*width:l;
        pos.push(r*sin(a)+u*cos(b),h*t,r*cos(a)-u*sin(b));
        const f=(.31+t*.98)*(side===0?1.13:1);
        colour.push(tint.r*f,tint.g*f,tint.b*f);
      }
      if(k)for(let s=id;s<id+2;s++)index.push(s-3,s-2,s,s,s-2,s+1);
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colour,3));
  g.setIndex(index);g.computeVertexNormals();return g;
}

export function cove(scene){
  let seed=74271;
  const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  const group=new T.Group();scene.add(group);
  const grain=texture(Uint8Array.from({length:128*128},()=>random()*256),128,true);
  const u={clock:{value:0},ocean:{value:0},reef:{value:0},travel:{value:0},
    printMap:{value:texture(new Uint8Array(4),2)},span:{value:64},
    horizon:{value:new T.Color()},grain:{value:grain}};
  group.add(new T.Mesh(new T.PlaneGeometry(980,980).rotateX(-PI*.5),sand(u)));
  const sun=new T.DirectionalLight(0xffefcf,1.78);
  sun.position.set(-.55,1,.48);
  group.add(sun,new T.HemisphereLight(0xfffff7,0xbaa184,1.52));
  const plantMat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  plantMat.onBeforeCompile=s=>{
    s.uniforms.clock=u.clock;
    s.vertexShader='uniform float clock;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      float a=clock*.87+instanceMatrix[3].x*.2+position.y*.24;
      transformed.xz+=vec2(sin(a),cos(a*1.29))*.025*position.y;
    `);
  };
  const rockMat=new T.MeshLambertMaterial({flatShading:true});
  const nearRock=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),rockMat,84);
  const farRock=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),rockMat,40);
  const plants=new T.InstancedMesh(blossom(),plantMat,17);
  const grass=new T.InstancedMesh(blades(random),plantMat,46);
  const shade=new T.InstancedMesh(new T.PlaneGeometry(2,2).rotateX(-PI*.5),
    new T.ShaderMaterial({
      transparent:true,depthWrite:false,
      vertexShader:`varying vec2 xy;void main(){xy=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
      fragmentShader:`varying vec2 xy;void main(){float a=max(0.,1.-dot(xy,xy));gl_FragColor=vec4(.12,.16,.14,.46*a*a);}`
    }),200);
  const m=new T.Matrix4(),v=new T.Vector3(),q=new T.Quaternion(),s=new T.Vector3(),e=new T.Euler();
  const pose=(x,y,z,a,w,h,d)=>m.compose(v.set(x,y,z),q.setFromEuler(e.set(0,a,0)),s.set(w,h,d));
  const tones=[0x747e71,0xe1c797,0xb7946c,0xbba989,0x917c69,0xb87b57];
  const batches=[nearRock,farRock,plants,grass,shade];
  let shadows=0;
  function place(obj,i,x,y,z,angle,w,h,d,shadow){
    obj.setMatrixAt(i,pose(x,y,z,angle,w,h,d));
    shade.setMatrixAt(shadows++,pose(x+.18*w,.012,z-.12*d,angle,shadow,1,shadow*.74));
  }
  for(let i=0;i<84;i++){
    const a=random()*2*PI,r=19+random()*16;
    const x=r*cos(a),z=r*sin(a),k=.064+(.51+2.04*(r>28))*random()**3;
    place(nearRock,i,x,.046*k,z,random()*PI,k*1.44,k*(.42+.5*random()),k,k*2.37);
    nearRock.setColorAt(i,new T.Color(tones[Math.floor(random()*tones.length)]));
  }
  for(let i=0;i<40;i++){
    const a=(Math.floor(i/5)+random()*.37)*PI/4,r=68+random()*25,k=4+random()*7;
    place(farRock,i,r*cos(a),-k*.36,r*sin(a),random()*PI,k*1.28,k*(.65+random()*.79),k,0);
    farRock.setColorAt(i,new T.Color(i%3?0x716c55:0x738957));
  }
  for(let i=0;i<17;i++){
    const a=(i+random()*.64)*2*PI/17,r=26+random()*5,k=.45+.78*random();
    place(plants,i,r*cos(a),-.23,r*sin(a),random()*PI,k,k,k,k*3.81);
  }
  for(let i=0;i<46;i++){
    const a=(i+random())*2*PI/46,r=(i%3?32:49)+random()*7,k=(r>43?1.25:.27)+.9*random();
    place(grass,i,r*cos(a),-.43,r*sin(a),random()*PI,k,k,k,k*4.4);
  }
  shade.count=shadows;
  const original=batches.map(obj=>obj.instanceMatrix.array.slice());
  for(const inst of batches){inst.frustumCulled=false;group.add(inst);}
  const bytes=original.reduce((n,b)=>n+b.byteLength,0);
  function setShadow({data,n,span}){
    const t=u.printMap;
    if(t.value.image.width!==n){t.value.dispose();t.value=texture(data,n);}
    else{t.value.image.data=data;t.value.needsUpdate=true;}
    u.span.value=span;
  }
  let previous,theme=-1;
  function frame(yaw,seconds,form,distance){
    u.clock.value=seconds;u.travel.value=distance;
    if(theme!==form){
      previous=undefined;
      theme=form;u.ocean.value=Number(form!==0);u.reef.value=Number(form===2);
      const c=[0xcdebe2,0x65c3cd,0x9bd9ce][form];
      scene.background=new T.Color(c);scene.fog=new T.Fog(c,174,form===0?230:218);
      u.horizon.value.setHex(c);
      rockMat.color.setHex([0xffffff,0x8eced2,0xe6ceb7][form]);
      plantMat.color.setHex([0xffffff,0x97dce9,0xffe4c7][form]);
    }
    if(previous===yaw)return;
    previous=yaw;
    const sx=sin(yaw),sz=cos(yaw);
    // A deliberately open foreground at every azimuth. Keep tall decoration
    // behind the silhouette. The helpers are excluded from picking.
    for(let j=0;j<batches.length;j++){
      const obj=batches[j],a=original[j],b=obj.instanceMatrix.array;
      b.set(a);
      for(let p=0;p<a.length;p+=16){
        const h=a[p+12]*sx+a[p+14]*sz;
        const across=Math.abs(a[p+12]*sz-a[p+14]*sx);
        if(obj===farRock&&form===0){b[p+13]=-90;continue;}
        if(obj===grass&&form===0){
          b[p+5]*=.57;
          if(across<21&&h<0)b[p+5]*=.49;
        }
        if(h>0){
          const f=Math.min(1,Math.max(0,(across-22)/8));
          if(f<.025||h>43)b[p+13]=-90;
          else if(obj!==shade)b[p+5]*=f;
        }
      }
      obj.instanceMatrix.needsUpdate=true;
    }
  }
  return {frame,setShadow,bytes,
    textures:()=>grain.image.data.byteLength+u.printMap.value.image.data.byteLength,
    // Drop all driver resources on leave. The single CPU template can be
    // resubmitted with its original transforms on a later visit.
    release(){
      group.traverse(o=>{if(o.isInstancedMesh)o.dispose();o.geometry?.dispose();});
      for(const mat of new Set(group.children.map(o=>o.material)))mat?.dispose();
      grain.dispose();u.printMap.value.dispose();
      u.printMap.value=texture(new Uint8Array(4),2);
    }};
}
