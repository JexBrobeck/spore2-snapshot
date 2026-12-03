const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const P=require(path.join(process.env.ISOLATION_TOOLS,'lib/page'));

module.exports=async(page,log)=>{
  await require(process.env.ISOLATION_BOOTSTRAP).waitForBootstrap(page);
  const local=await page.evaluate(async()=>{
    const {createSurface}=await import('/vis3d-surface.js');
    const {THREE}=await import('/vis3d-models.js');
    const {createShaderReadiness}=await import('/vis3d-shader-readiness.js');
    const renderer=new THREE.WebGLRenderer({canvas:document.createElement('canvas')});
    const size=24*24,focus=300;
    const planet={W:24,H:24,p:{seed:42},elev:new Float32Array(size).fill(110),biome:new Uint8Array(size).fill(8),
      Tmean:new Float32Array(size).fill(10),plantTot:new Float32Array(size).fill(.7),
      species:[{id:1,L:{stem:2,leaves:2},color:[90,150,70],cover:new Float32Array(size).fill(.8)}],
      fungi:[{id:2,fungus:true,L:{stalk:1,cap:2,digest:1},color:[180,130,90],cover:new Float32Array(size).fill(.4)}],animals:[]};
    const sn={planet,system:{},focus,tier:'low',patch:{agents:[]}};
    const staged=createSurface({stagedEntry:true}),sync=createSurface({});
    const capture=surface=>{
      let state;
      surface.render({render(scene,cam){
        state={camera:cam.position.toArray(),content:scene.children[0].children.map(mesh=>({
          kind:mesh.userData.kind,count:mesh.count,
          pos:Array.from(mesh.geometry.attributes.position.array),
          matrices:mesh.instanceMatrix?Array.from(mesh.instanceMatrix.array):null
        }))};
      }});
      return state;
    };
    try{
      staged.enter(sn);staged.frame(sn,.016,renderer);staged.frame(sn,.016,renderer);
      const began=staged.shaderInfo();
      planet.species[0].cover[focus]=.35;
      planet.fungi[0].cover[focus]=.2;
      planet.plantTot[focus]=.4;
      planet.elev[focus]+=4;
      let complete=false;
      for(let i=0;i<80&&!complete;i++){
        complete=staged.frame(sn,.016,renderer);
        if(!complete)await new Promise(resolve=>requestAnimationFrame(resolve));
      }
      if(!complete) throw Error('staged frame unavailable');
      sync.enter(sn);sync.frame(sn,.016);
      const same=JSON.stringify(capture(staged))===JSON.stringify(capture(sync));
      const ready=staged.shaderInfo(),frames=staged.preparationInfo().frames,at=staged.debug().frame.at;

      const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera();
      const geometry=new THREE.BoxGeometry(),mat=new THREE.MeshStandardMaterial();
      const ordinary=new THREE.Mesh(geometry,mat), instanced=new THREE.InstancedMesh(geometry,mat,1);
      scene.add(ordinary,instanced);
      const prior=new Set(renderer.info.programs);
      renderer.compile(scene,cam);
      const reused=renderer.info.programs.filter(program=>!prior.has(program));
      const original=new Map(reused.map(program=>[program,program.isReady]));
      const polled=new Set();
      for(const program of reused)program.isReady=()=>{polled.add(program.id);return true;};
      const second=createShaderReadiness();
      second.begin(renderer,scene,cam);second.poll();
      const variants={created:reused.map(p=>p.id),polled:[...polled],telemetry:second.info()};
      for(const [p,isReady] of original)p.isReady=isReady;
      mat.dispose();geometry.dispose();
      return {ecology:{began,ready,frames,at,same},variants};
    }finally{staged.dispose();sync.dispose();renderer.dispose();}
  });
  log(JSON.stringify(local));
  assert.equal(local.ecology.same,true);
  assert.equal(local.ecology.frames,2);
  assert.equal(local.ecology.at,.016);

  await page.evaluate(P.pause);
  assert.ok((await page.evaluate(P.loadFixture,{text:fs.readFileSync('tests/fixtures/settled.s2w.txt','utf8')})).ok);
  await page.evaluate(P.pause);
  const {i,j}=await page.evaluate(P.findTile);
  assert.ok((await page.evaluate(P.goView,{view:'globe'})).ok);
  assert.ok((await page.evaluate(P.set3d,{on:true})).active);
  await page.waitForFunction(()=>__vis3d.info()?.triangles>0);
  const warnings=[];
  page.on('console',message=>{if(message.type()==='warning')warnings.push(message.text());});
  await page.evaluate(({i,j})=>{
    const gl=document.getElementById('map3d').getContext('webgl2');
    if(!gl.getExtension('KHR_parallel_shader_compile'))throw Error('parallel extension unavailable');
    const proto=WebGL2RenderingContext.prototype;
    const original=proto.getProgramParameter,del=proto.deleteProgram,banner=__banner;
    const evidence={polls:0,deleted:0,messages:[],started:performance.now()};
    window.__deadlineProbe=evidence;
    proto.getProgramParameter=function(program,pname){
      if(this===gl&&pname===0x91b1){evidence.polls++;return false;}
      return Reflect.apply(original,this,[program,pname]);
    };
    proto.deleteProgram=function(program){
      if(this===gl)evidence.deleted++;
      return Reflect.apply(del,this,[program]);
    };
    window.__banner=function(message,...args){evidence.messages.push(message);return banner(message,...args);};
    evidence.restore=()=>{proto.getProgramParameter=original;proto.deleteProgram=del;window.__banner=banner;};
    probeAt={i,j};diveExact=true;setView('close');
  },{i,j});
  try{
    await page.waitForFunction(()=>!__vis3d.active()&&__vis3d.info()?.shaderReadiness?.state==='failed',{},{timeout:15000});
    const actual=await page.evaluate(async()=>{
      const raw=__deadlineProbe;
      const beforeRetry=raw.messages.slice();
      const shader=__vis3d.info().shaderReadiness;
      const active=__vis3d.active(),using3d=document.body.classList.contains('using3d'),lost=__vis3d.lost();
      const canvas=document.getElementById('map');
      const context=canvas.getContext('2d');
      const retry=await __vis3d.enable();
      climbOut();
      return {beforeRetry,messages:raw.messages.slice(),elapsedMs:performance.now()-raw.started,polls:raw.polls,
        deleted:raw.deleted,shader,active,using3d,lost,canvas2D:!!context,retry,afterClimb:view};
    });
    log(JSON.stringify({deadline:actual,warnings}));
    assert.equal(actual.lost,false);
    assert.equal(actual.using3d,false);
    assert.ok(actual.canvas2D);
    assert.ok(actual.polls>0&&actual.deleted>0&&actual.shader.elapsedMs>=1000);
    assert.match(actual.shader.reason,/deadline/); assert.match(actual.beforeRetry.at(-1),/too long/i); assert.match(actual.messages.at(-1),/too long/i);
    log('Observed real deadline, disposal and clean fallback. Messaging and reused variants require separate verdict in report.');
  }finally{await page.evaluate(()=>__deadlineProbe.restore());}
  return {passed:2,failed:0};
};
