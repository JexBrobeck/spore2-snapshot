// Three.js handoff for a disposable growth snapshot. Geometry attributes,
// lights and selection are presentation state only. The caller owns disposal.
import * as T from '../vendor/three/three.module.min.js';
import {describeBody,buildSurface,branchSites} from './body.mjs';

export function coatGeometry(packet,body,uploadLimit=2097152){
  const shape=describeBody(body);
  if(shape.key!==packet.key)throw RangeError('stale skin');
  const max=Math.min(uploadLimit,packet.maxBytes);
  if(!Number.isSafeInteger(max)||max<1||!Number.isSafeInteger(packet.maxTriangles)||packet.maxTriangles<1)
    throw RangeError('invalid upload budget');
  let g,site,finish,ao;
  if(packet.tier==='branches'){
    // Preserve disconnected branches as individual closed site surfaces
    // with only the graph's own joins. A failure never inserts a stand-in.
    // Include the four additional bytes per vertex in the reservation.
    const cap=Math.floor(max*36/40);
    for(const tier of ['near','far']){
      try{g=buildSurface(shape,tier,cap);}
      catch(e){if(e instanceof RangeError&&e.message==='geometry budget'&&tier==='near')continue;throw e;}
      if(g.index.count/3<=packet.maxTriangles)break;
      g.dispose();g=null;
    }
    if(!g)throw RangeError('branch triangle budget');
    site=branchSites(g,shape);
    finish=new Uint8Array(site.length);
    ao=new Uint8Array(site.length).fill(255);
  }else{
    ({site,finish,ao}=packet);
    if(packet.bytes+site.length>max||packet.triangles>packet.maxTriangles)throw RangeError('skin upload budget');
    if(packet.position.length!==site.length*3||packet.normal.length!==packet.position.length||
       packet.color.length!==packet.position.length||packet.index.length!==packet.triangles*3||
       finish.length!==site.length||ao.length!==site.length)throw RangeError('incomplete skin');
    g=new T.BufferGeometry();
    for(const name of ['position','normal','color'])g.setAttribute(name,new T.BufferAttribute(packet[name],3));
    g.setIndex(new T.BufferAttribute(packet.index,1));
    const box=packet.bounds;
    g.boundingBox=new T.Box3(new T.Vector3(...box.low),new T.Vector3(...box.high));
    g.boundingSphere=g.boundingBox.getBoundingSphere(new T.Sphere());
  }
  g.setAttribute('site',new T.BufferAttribute(site,1));
  g.setAttribute('finishCode',new T.BufferAttribute(finish,1));
  g.setAttribute('access',new T.BufferAttribute(ao,1,true));
  g.setAttribute('marked',new T.BufferAttribute(new Uint8Array(site.length),1));
  g.userData={tier:packet.tier,attempts:packet.attempts,triangles:g.index.count/3,
    bytes:g.index.array.byteLength+Object.values(g.attributes).reduce((s,a)=>s+a.array.byteLength,0)};
  if(g.userData.bytes>max||g.userData.triangles>packet.maxTriangles){
    g.dispose();throw RangeError('geometry budget');
  }
  return g;
}

export function mark(g,selected,shared=[],injured=false){
  const groups=new Uint8Array(128);
  for(const j of shared)groups[j]=2;
  if(Number.isInteger(selected)&&selected>=0&&selected<128)groups[selected]=injured?3:1;
  const {marked,site}=g.attributes;
  for(let i=0;i<marked.count;i++)marked.array[i]=groups[site.array[i]];
  marked.needsUpdate=true;
}

// For a smooth seam, pick the vertex with largest barycentric contribution.
// A hit identifies part of the rendered surface. It is never a physics hit.
export function pickSite(hit){
  if(!hit?.face)return null;
  const p=hit.object.worldToLocal(hit.point.clone());
  if(hit.object.isInstancedMesh){
    const m=new T.Matrix4();hit.object.getMatrixAt(hit.instanceId,m);
    p.applyMatrix4(m.invert());
  }
  const {position,site}=hit.object.geometry.attributes;
  const {a,b,c}=hit.face;
  const point=i=>new T.Vector3().fromBufferAttribute(position,i);
  const t=T.Triangle.getBarycoord(p,point(a),point(b),point(c),new T.Vector3());
  if(!t)return null;
  return site.getX(t.x>=t.y&&t.x>=t.z?a:t.y>=t.z?b:c);
}

export function coat(){
  return new T.ShaderMaterial({
    vertexColors:true,fog:true,
    uniforms:T.UniformsUtils.merge([T.UniformsLib.fog,{
      trace:{value:0},sun:{value:new T.Vector3(-.55,1,.48).normalize()}
    }]),
    vertexShader:`
      attribute float finishCode, access, marked;
      varying vec3 tint, dir, coord, eye;
      varying vec3 accent;
      varying float gloss, occlusion;
      #include <fog_pars_vertex>
      void main(){
        vec4 object=vec4(position,1.);
        vec3 n=normal;
        #ifdef USE_INSTANCING
          object=instanceMatrix*object;
          n=mat3(instanceMatrix)*n;
        #endif
        vec4 world=modelMatrix*object;
        vec4 mvPosition=viewMatrix*world;
        gl_Position=projectionMatrix*mvPosition;
        dir=normalize(mat3(modelMatrix)*n);
        eye=isOrthographic?vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]):cameraPosition-world.xyz;
        tint=color;
        coord=position;
        gloss=float(abs(finishCode-2.)<.4);
        occlusion=access;
        accent=vec3(float(marked==1.),float(marked==2.),float(marked==3.));
        #include <fog_vertex>
      }`,
    fragmentShader:`
      uniform vec3 sun;
      uniform float trace;
      varying vec3 tint, dir, coord, eye, accent;
      varying float gloss, occlusion;
      #include <fog_pars_fragment>
      float sat(float a){return clamp(a,0.,1.);}
      float spec(vec3 n,vec3 v,vec3 l,float power){
        return pow(sat(dot(n,normalize(l+v))),power);
      }
      void main(){
        vec3 n=normalize(dir),v=normalize(eye);
        vec3 albedo=tint;
        float edge=pow(1.-sat(dot(n,v)),3.);
        float key=sat((dot(n,sun)+.24)/1.24);
        vec3 rimDir=normalize(vec3(.26,.57,-1.));
        float back=sat(dot(n,rimDir));
        float fill=.55+.45*n.y;
        vec3 hemi=mix(vec3(.68,.60,.51),vec3(.68,.81,.95),fill);
        vec3 warm=vec3(1.,.83,.64);
        float sheen=spec(n,v,sun,21.);
        float fine=sin(coord.x*8.+sin(coord.z*5.))+sin(coord.y*11.+sin(coord.x*7.));
        vec3 matte=albedo*(hemi*.89+warm*key*.90+vec3(.41,.38,.30)*back);
        float bounce=.16+.16*sat(dot(n,v));
        matte+=albedo*vec3(.81,.91,1.)*bounce;
        float roll=spec(n,v,normalize(vec3(.88,.64,.44)),9.);
        matte+=vec3(.078,.065,.051)*roll;
        matte*=1.+fine*.014;
        matte+=warm*.037*sheen+(.085+.23*back)*vec3(1.,.84,.59)*edge;
        matte+=vec3(1.,.73,.45)*.12*spec(n,v,rimDir,16.);
        vec3 wet=albedo*(hemi*.69+warm*key*1.08)+vec3(.012,.025,.042)*fill;
        wet+=vec3(.30,.48,.56)*edge*.67;
        // Two finite catchlights on paid sense-rich tips.
        vec3 r=reflect(-v,n);
        float hit=smoothstep(.942,.956,dot(r,sun));
        float small=smoothstep(.982,.994,dot(r,normalize(vec3(.9,.4,-.58))));
        wet+=warm*(hit*1.06+spec(n,v,sun,47.)*.12)+vec3(.79,.92,1.)*(small*.87+.13*spec(n,v,normalize(vec3(.70,.28,1.)),65.));
        vec3 lit=mix(matte,wet,gloss)*occlusion;
        vec3 mark=accent.x*vec3(1.,.46,.069)+accent.y*vec3(.075,.85,.86)+accent.z*vec3(1.,.19,.065);
        float chosen=sat(accent.x+accent.y+accent.z);
        lit*=mix(1.,.57+.43*chosen,trace);
        lit+=mark*trace*(.24+.62*edge+.28*key);
        gl_FragColor=vec4(lit,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`
  });
}
