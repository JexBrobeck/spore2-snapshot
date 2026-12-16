// Reconstructed coastal grit, stone and water light on the existing terrain.
// These are sub-cell visual details. None is a resource or a mapped point.
// Both materials reuse the live surface grid. The pebbles share one draw.
const vert=`
  varying vec3 ground;
  void main(){
    vec4 wp=modelMatrix*vec4(position,1.);
    ground=wp.xyz;
    gl_Position=projectionMatrix*viewMatrix*wp;
  }`;
const common=`
  varying vec3 ground;
  uniform vec3 earth,haze;
  uniform float seconds,daylight;
  float hash(vec2 p){
    vec3 q=fract(vec3(p.xyx)*vec3(.1013,.1137,.1175));
    q+=dot(q,q.yzx+31.7);
    return fract((q.x+q.y)*q.z);
  }
  float swell(vec2 p){
    vec2 i=floor(p),f=fract(p);
    f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),
        mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
  }
  vec3 air(vec3 c){
    float rim=max(abs(ground.x),abs(ground.z));
    return mix(c*mix(vec3(.22,.31,.48),vec3(1.),daylight),haze,smoothstep(6.,19.,rim));
  }
`;
const sediment=common+`
  void main(){
    vec2 p=ground.xz;
    float patchy=swell(p*.82),grain=swell(p*21.);
    float fleck=hash(floor(p*94.));
    vec3 n=normalize(cross(dFdx(ground),dFdy(ground)));
    float light=.36+.60*max(.04,dot(n,normalize(vec3(-.3,.9,.36))));
    float ridge=sin(p.y*18.+p.x*5.+4.*swell(p*1.72));
    float line=smoothstep(.90,1.,ridge);
    float height=ground.y-.032;
    float wet=1.-smoothstep(-.01,.22,height+patchy*.09-.05);
    vec3 sand=mix(vec3(.74,.57,.39),vec3(.96,.83,.62),patchy);
    vec3 sunlit=mix(sand,earth,smoothstep(.10,1.2,height)*.71);
    vec3 beach=mix(sunlit,vec3(.30,.58,.53),wet*.55);
    vec3 c=beach*(light+.092*(grain-.5)+.034*line+.048*(fleck-.5));
    c+=vec3(.03,.11,.106)*smoothstep(.86,.99,grain);
    float tide=.008*sin(seconds*.95+p.x*.82+p.y*.58);
    c+=vec3(.14,.16,.13)*(1.-smoothstep(.003,.022,abs(height-tide)))*(.4+.6*grain);
    gl_FragColor=vec4(air(c),1.);
  }`;
const sea=common+`
  void main(){
    float t=seconds*.23;
    vec2 p=ground.xz;
    float band=swell(p*vec2(1.1,2.25)-vec2(0.,t));
    float wave=sin(p.y*10.+p.x*2.+5.*band-t*3.);
    float sheen=smoothstep(.94,1.,wave)*smoothstep(.39,.73,band);
    vec3 blue=mix(vec3(.045,.32,.39),vec3(.125,.68,.65),swell(.34*p+vec2(t*.17,0.)));
    blue+=vec3(.32,.29,.19)*sheen+vec3(.032,.05,.04)*wave;
    gl_FragColor=vec4(air(blue),.68+sheen*.22);
  }`;
export function shorebed(T,group){
  const uniforms={earth:{value:new T.Vector3()},haze:{value:new T.Vector3(.71,.818,.84)},seconds:{value:0},daylight:{value:1}};
  const land=new T.ShaderMaterial({uniforms,vertexShader:vert,fragmentShader:sediment});
  const surf=new T.ShaderMaterial({uniforms,vertexShader:vert,fragmentShader:sea,
    transparent:true,depthWrite:false});
  const shape=new T.IcosahedronGeometry(1,0),normals=shape.attributes.normal;
  const vertex=new Float32Array(normals.count*3);
  for(let i=0;i<normals.count;i++){
    const light=.58+.38*(normals.getY(i)*.82-normals.getX(i)*.33+normals.getZ(i)*.32);
    vertex.set([light*1.04,light,light*.93],i*3);
  }
  shape.setAttribute('color',new T.BufferAttribute(vertex,3));
  const mat=new T.MeshBasicMaterial({vertexColors:true,fog:true});
  const rocks=new T.InstancedMesh(shape,mat,195);
  rocks.name='Reconstructed beach clasts';
  rocks.frustumCulled=false;
  group.add(rocks);
  let tile=null,base=null;
  const tmp=new T.Object3D(),color=new T.Color();
  const airColour=new T.Color();
  function update(win,p,profile,height,seconds,fog,daylight=1){
    uniforms.daylight.value=daylight;
    if(fog){
      airColour.copy(fog).convertLinearToSRGB();
      uniforms.haze.value.set(airColour.r,airColour.g,airColour.b);
    }
    uniforms.seconds.value=seconds;
    if(tile===win&&base===profile)return;
    tile=win;base=profile;
    uniforms.earth.value.set(...profile.ground.map(n=>n/255));
    let seed=((p.p.seed|0)+win.k*389)>>>0;
    const next=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};
    const palette=[0x405861,0x4c726f,0x95674d,0xf6d598,0xafa787,0x5b747c,0xce9569];
    let index=0;
    for(let i=0;i<39;i++){
      const a=next()*Math.PI*2,r=i<13?2.8+next()*1.75:4+next()*10;
      const x=Math.cos(a)*r,z=Math.sin(a)*r;
      const volume=(r<4.55?.14:.35+(r-4.5)*.14)*(.5+next());
      const tint=palette[Math.floor(next()*palette.length)];
      for(let j=0;j<5;j++){
        const u=x+(next()-.5)*minSpread(volume),v=z+(next()-.5)*minSpread(volume);
        const size=volume*(.16+.8*next())/(1+.4*j);
        tmp.position.set(u,height(win,u,v),v);
        tmp.rotation.set(.12*next(),a+.6*next(),.26*(next()-.5));
        tmp.scale.set(size*1.3,size*(.56+next()*.6),size);
        tmp.updateMatrix();rocks.setMatrixAt(index,tmp.matrix);
        color.set(tint).multiplyScalar(.8+.46*next());
        rocks.setColorAt(index,color);index++;
      }
    }
    rocks.instanceColor.needsUpdate=true;rocks.instanceMatrix.needsUpdate=true;
  }
  function minSpread(v){return Math.max(.54,2.4*v);}
  function dispose(){
    group.remove(rocks);rocks.dispose();shape.dispose();mat.dispose();land.dispose();surf.dispose();
  }
  return {update,dispose,rocks,land,surf};
}
