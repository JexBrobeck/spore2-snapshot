import * as T from '../../vendor/three/three.module.min.js';
import {bodyLayer,envelope} from '../../life/crowd.mjs';
import {habitat} from './habitat.mjs';
import {specimen} from './fixture.mjs';

const {sin,cos,PI,max,min}=Math;
export function specimens(G,count,{age=32,cut=false,selected=0,independent=false}={}){
  const forms=new Map();
  return Array.from({length:count},(_,id)=>{
    const variant=id===0?0:id%4;
    const chosen=id===selected;
    const key=chosen?'subject':independent?id:variant;
    if(!forms.has(key)){
      const body=specimen(G,chosen?age:32,variant);
      if(chosen&&cut)for(const z of body.zones)G.release(body,z,2,z.tissue[2]);
      forms.set(key,body);
    }
    return {id,body:forms.get(key)};
  });
}

function layout(rows,phone){
  const near=phone?3:7,n=rows.length;
  return rows.map(({id,body})=>{
    let r=0,yaw=0,a=0,scale=1;
    if(id){
      const close=id<=near;
      const outer=n>50&&id>near+28;
      const count=close?near:n>50?(outer?n-near-29:28):n-near-1;
      r=close?56:outer?106:n>50?76:92;
      const i=id-(close?1:near+1+(outer?28:0));
      a=(i/count)*2*PI+(close?.2:.05);
      yaw=1.6-a+.57*sin(id*38);
      scale=close?.42:count>34?.235:.27;
    }
    return {id,body,x:sin(a)*r,z:cos(a)*r,yaw,scale};
  });
}

function coatMaterial(){
  const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.82});
  material.onBeforeCompile=s=>{
    s.vertexShader='varying vec3 sitePosition;\n'+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nsitePosition=position;');
    s.fragmentShader='varying vec3 sitePosition;\n'+s.fragmentShader
      .replace('#include <color_fragment>',`
        #include <color_fragment>
        float wave=sin(sitePosition.x*1.62+sin(sitePosition.z*.98)*1.3+sitePosition.y*.56);
        float vein=smoothstep(.58,.98,wave);
        diffuseColor.rgb*=.86+.23*vein;
      `).replace('#include <opaque_fragment>',`
        float rim=pow(1.-max(dot(normalize(vViewPosition),normal),0.),3.);
        outgoingLight+=vec3(.19,.13,.078)*rim;
        #include <opaque_fragment>
      `);
  };
  return material;
}

export function field(renderer,phone){
  const scene=new T.Scene(),clock={value:0},limit=envelope(phone);
  const camera=new T.OrthographicCamera(-1,1,1,-1,1,750);
  scene.background=new T.Color(0xb9dfdb);
  scene.fog=new T.Fog(0xc1e3da,270,365);
  const sun=new T.DirectionalLight(0xffedc6,2.05);
  sun.position.set(-5,9,4);
  const rim=new T.DirectionalLight(0xffd697,1.25);
  rim.position.set(1,4,-6);
  scene.add(new T.HemisphereLight(0xfff7e1,0xc5acac,1.78),sun,rim);
  const material=coatMaterial();
  const raycaster=new T.Raycaster();
  let env=null,layer=null,entries=[],focus=null,target=new T.Vector3();
  let exposed=0,activeIDs=new Set(),closed=false,dirty=false;
  function resize(width,height,dpr){
    const ratio=min(dpr,Math.sqrt(limit.pixels/(width*height)));
    const w=max(1,Math.floor(width*ratio)),h=max(1,Math.floor(height*ratio));
    renderer.setSize(w,h,false);
    if(w*h>limit.pixels)throw RangeError('pixel budget');
  }
  function release(){
    layer?.dispose();env?.dispose();
    layer=env=null;focus=null;entries=[];activeIDs.clear();exposed=0;
  }
  function place(m,id,index,tier,geo){
    const q=entries[id],s=q.scale;
    const floor=env.floor(q.x,q.z);
    q.y=floor-geo.boundingBox.min.y*s+.05;
    m.makeRotationY(q.yaw).scale(pointScale.setScalar(s)).setPosition(q.x,q.y,q.z);
    q.matrix.copy(m);
    activeIDs.add(id);
  }
  const pointScale=new T.Vector3();
  function load(rows,selected=0,{scaleTrial=false}={}){
    if(closed)throw Error('closed field');
    if(!rows[selected]||rows.some((r,i)=>r.id!==i))throw RangeError('invalid fixture identity');
    const next=layout(rows,phone);
    for(const q of next)q.matrix=new T.Matrix4();
    const selectedEntry=next[selected];
    const sorted=[selectedEntry,...next.filter(q=>q!==selectedEntry).sort((a,b)=>
      (a.x-selectedEntry.x)**2+(a.z-selectedEntry.z)**2-(b.x-selectedEntry.x)**2-(b.z-selectedEntry.z)**2||a.id-b.id)];
    const makeup=!env||entries.length!==rows.length;
    const t=performance.now();
    // Reuse the habitat on scrubs. Do not leave a partial group behind if
    // input validation or resource admission fails.
    if(makeup)release();
    if(!env)env=habitat(scene,phone,clock,rows.length);
    const terrainMs=performance.now()-t;
    const reserve={...env.reserve,pixels:renderer.domElement.width*renderer.domElement.height};
    let candidate;
    try{candidate=bodyLayer(scene,material,sorted,{phone,reserve,scaleTrial});}
    catch(e){if(makeup)release();throw e;}
    layer?.dispose();activeIDs.clear();
    layer=candidate;entries=next;focus=selectedEntry;dirty=true;
    return {terrainMs,planMs:performance.now()-t-terrainMs};
  }
  const pt=new T.Vector3();
  function shadows(){
    env.reset();
    for(const id of activeIDs){
      const q=entries[id],s=q.scale,floor=env.floor(q.x,q.z);
      if(q!==focus){env.blob(q.x,floor,q.z,17*s,10*s);continue;}
      for(const z of q.body.zones){
        const r=1.52*Math.cbrt(z.tissue.reduce((a,b)=>a+b,0))*s;
        if(!r)continue;
        pt.fromArray(z.pos).applyMatrix4(q.matrix);
        const h=max(0,pt.y-floor-r),size=r*1.78+h*.19;
        env.blob(pt.x+.18*h,floor,pt.z-.12*h,size,size*.88);
      }
    }
    env.commit();dirty=false;
  }
  function advance(){
    if(!layer)throw Error('no active view');
    const result=layer.advance(place);
    if(result.builds||dirty)shadows();
    return result;
  }
  function grow(body){
    if(!layer?.done)return false;
    if(layer.replaceFocus(body,place)){focus.body=body;shadows();}
    return true;
  }
  function pose({yaw=.36,pitch=.31,zoom=1,wide=false,time=0}={}){
    clock.value=time;
    const aspect=renderer.domElement.width/renderer.domElement.height;
    const half=(wide?max(154,127/aspect):max(27,29.5/aspect)*focus.scale)/zoom;
    const angle=wide?max(pitch,1.03):pitch;
    if(wide)target.set(0,0,0);
    else target.set(focus.x,env.floor(focus.x,focus.z)+10.7*focus.scale,focus.z);
    camera.position.set(260*sin(yaw)*cos(angle),260*sin(angle),260*cos(yaw)*cos(angle)).add(target);
    camera.lookAt(target);
    scene.fog.near=260+(wide?110:18*focus.scale);
    scene.fog.far=260+(wide?260:126*focus.scale);
    if(exposed!==half||camera.right!==half*aspect){
      exposed=half;
      const lift=half*(wide?.15:aspect<1?.08:.10);
      Object.assign(camera,{left:-half*aspect,right:half*aspect,top:half-lift,bottom:-half-lift});
      camera.updateProjectionMatrix();
    }
  }
  async function prepare(){
    // The first streamed body is a single mesh. Request the instanced
    // shader too, before the first shared batch would block a later draw.
    let shape;
    if(entries.length>1)scene.traverse(o=>{if(o.material===material&&!o.isInstancedMesh)shape??=o.geometry;});
    if(!shape)return renderer.compileAsync(scene,camera);
    const batch=new T.InstancedMesh(shape,material,1);
    batch.visible=false;
    scene.add(batch);
    try{await renderer.compileAsync(scene,camera);}
    finally{batch.removeFromParent();batch.dispose();}
  }
  function draw(){renderer.render(scene,camera);}
  function counts(){
    const s=layer.stats();
    return {...s,sceneTriangles:s.triangles+env.triangles(),sceneCalls:s.draws+env.reserve.calls,
      sceneBytes:s.geometry+s.matrices+env.reserve.geometry,reserve:env.reserve};
  }
  function pick(x,y){
    raycaster.setFromCamera({x,y},camera);
    const hit=layer.pick(raycaster);
    if(!hit)return null;
    // Do not select the far side of the patch through an opaque ridge.
    const blocker=raycaster.intersectObjects(env.parts.filter(m=>m.name!=='contact shadows'&&m.name!=='water'),false)[0];
    if(blocker&&blocker.distance<hit.distance)return null;
    return hit;
  }
  function project(id,path){
    const q=entries[id],z=q?.body.zones.find(z=>z.path===path);
    if(!z||!activeIDs.has(id))return null;
    return pt.fromArray(z.pos).applyMatrix4(q.matrix).project(camera).toArray();
  }
  function dispose(){
    if(closed)return;
    release();material.dispose();scene.clear();closed=true;
  }
  return {scene,camera,prepare,resize,load,advance,grow,pose,draw,counts,pick,project,release,dispose,
    get complete(){return !!layer?.done;},get focus(){return focus;},get parts(){return env?.parts;}};
}
