export async function mount(canvas){
  const T=await import('./vendor/three/three.module.min.js');
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false});
  renderer.setPixelRatio(Math.min(1.5,devicePixelRatio));
  const world=new T.Scene(),camera=new T.OrthographicCamera(-5,5,5,-5,.01,90);
  const sky=new T.Color(0xffe4b2),sun=new T.DirectionalLight(0xffedc6,2.05);
  sun.position.set(-5,9,4);
  world.add(new T.HemisphereLight(0xfff7e1,0xc5acac,1.78),sun);
  world.background=sky;
  world.fog=new T.FogExp2(0xffe3b7,.016);
  const mats=new Map(), sphere=new T.SphereGeometry(1,16,12),stone=new T.DodecahedronGeometry(1,0);
  const group=(p,x,y,z)=>{const g=new T.Group();g.position.set(x,y,z);p.add(g);return g};
  function shape(p,geo,c,x,y,z,w=1,h=1,d=1){
    if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c,roughness:.94}));
    const o=new T.Mesh(geo,mats.get(c));o.position.set(x,y,z);o.scale.set(w,h,d);p.add(o);return o;
  }
  const ball=(p,c,...args)=>shape(p,sphere,c,...args);
  const rock=(p,c,...args)=>shape(p,stone,c,...args);
  const tubes=new Map();
  function post(p,c,x,y,z,top,base,h,n=10){
    const key=[top,base,h,n].join();
    if(!tubes.has(key))tubes.set(key,new T.CylinderGeometry(top,base,h,n));
    return shape(p,tubes.get(key),c,x,y,z);
  }
  let seed=73;
  const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  const dark=0x402c32,cream=0xffe4ae,wood=0x8e4931,reed=0xd68d41,green=0x236a55;
  const shade=new T.MeshBasicMaterial({color:0x703827,opacity:.20,transparent:true,depthWrite:false});
  function shadow(p,x,z,w,d){
    const m=new T.Mesh(sphere,shade);m.scale.set(w,.012,d);m.position.set(x,.018,z);p.add(m);
  }
  function plant(x,z,size){
    const p=group(stage,x,0,z);p.scale.setScalar(size);
    for(let j=0;j<7;j++){
      const leaf=group(p,0,0,0);leaf.rotation.y=j*2.4;
      ball(leaf,[green,0x6f9846,0x9cb540][j%3],0,.24,.19,.114,.42,.066).rotation.x=.52+j*.095;
    }
  }

  const stage=group(world,0,0,0),globe=group(world,0,1.25,0)
  const map=new T.DataTexture(),earth=new T.Mesh(new T.SphereGeometry(1.84,72,48),new T.MeshStandardMaterial({map}))
  map.colorSpace=T.SRGBColorSpace
  globe.add(earth)
  const pin=ball(globe,0xff5428,0,0,0,.083,.083,.083)
  const dot=ball(globe,cream,0,0,0,.046,.046,.046)
  const mix=(a,b,t)=>new T.Color(a).lerp(new T.Color(b),t).getHex()
  let yaw=0,pitch=0,rotation=.55,model,drag,mode=false
  let cells,W,anchor
  function planet(data,width,k){
    cells=atob(data);W=width
    const raw=cells,pixels=new Uint8Array(raw.length*4)
    for(let j=0;j<raw.length;j++){
      const n=raw.charCodeAt(j),h=n-100
      const c=n===255?0xf2fcff:n<100?mix(0x113e67,0x41cbc8,n/96):
        mix(mix(0xffca78,0x259451,(h%16)/15),0xb19c8b,Math.floor(h/16)/8)
      pixels.set([c>>16,(c>>8)&255,c&255,255],j*4)
    }
    map.dispose();map.image={data:pixels,width,height:width/2};map.flipY=true;map.needsUpdate=true
    const u=(k%width+.5)/width,v=(Math.floor(k/width)+.5)/(width/2)
    const pos=new T.Vector3().setFromSphericalCoords(1,Math.PI*v,2*Math.PI*u-Math.PI/2)
    pin.position.copy(pos).multiplyScalar(1.87);dot.position.copy(pos).multiplyScalar(1.94)
    yaw=-Math.atan2(pos.x,pos.z);pitch=Math.asin(pos.y)-.26

  }
  function biome(a,site){
    const water=!a.land,cold=site.temp<3
    const ground=water?0x3daead:cold?0xcde4d7:mix(0xe9b366,0x91ad52,site.veg/100)
    world.background.setHex(water?0x97dcdc:0xffe6af)
    post(stage,ground,0,-.21,0,8,8,.4,52)
    for(let j=0;j<18;j++){
      const x=rand()*15-7.5,z=-3-rand()*3
      rock(stage,mix(ground,0x28586c,.35+rand()*.42),x,0,z,1.2,.35+rand()*1.8,1)
    }
    for(let j=0;j<28;j++){
      const x=rand()*9-4.5,z=rand()*6-3
      if(Math.abs(x)<1.9&&z>-.9)continue
      if(!cold&&rand()<site.veg/125)plant(x,z,.48+rand())
      else rock(stage,mix(ground,0x435d65,.38),x,.05,z,.24,.18,.21)
    }
    for(let j=0;j<46;j++){
      const x=rand()*8-4,z=rand()*6-3
      ball(stage,mix(ground,cream,.34),x,.002,z,water?.19:.044,.009,.022)
    }
    if(!water&&!cold){
      post(stage,mix(ground,0xffd795,.65),0,0,0,1.94,2,.022,38)
      for(let j=0;j<7;j++){
        const x=(j%2?1:-1)*(1.35+rand()*2),z=-2.7+rand()*.6
        if(rand()>.01*site.veg)continue
        post(stage,wood,x,.65,z,.08,.15,1.35)
        for(let i=0;i<3;i++)rock(stage,[0x23675a,0x448753,0x85a648][i],x,1.12+i*.37,z,.72-i*.1,.66,.62-i*.08)
      }
    }
  }
  function creature({L:l,color,g,diet,land,speed}){
    const base=(color[0]<<16)|(color[1]<<8)|color[2],coat=mix(base,0xffc263,.12)
    const pale=mix(base,0xffedc8,.81),tip=mix(base,dark,.72)
    const paws=l.ends===1,wing=l.limbs===3,sea=!land,fuzzy=l.skin===2
    const size=[.65,.84,1][l.size],leg=l.limbs===2,feet=.38+speed.land*.15
    const body=group(stage,0,sea?.83:wing?.66:feet+.48,0)
    body.scale.setScalar(size)
    if(land&&!wing)body.position.y=(feet+.48)*size
    shadow(stage,.15,0,1.24*size,.59*size);shadow(stage,0,0,.89*size,.45*size)
    const length=.77+.014*g.tW+(sea?.22:0),width=.39+.05*l.digest+(fuzzy?.12:0)
    const head=group(body,0,sea?.08:.36+.067*l.brain,length*.66)
    head.scale.setScalar(.82+.083*l.brain)
    const limbs=[],eyes=[],ears=[]
    ball(body,coat,0,0,0,width,width,length)
    ball(body,pale,0,-.17,.15,width*.92,width*.73,length*.78)
    ball(head,coat,0,.12,0,.7,.62,.574)
    const nose=diet==='carn'?.25:.11
    const tail=group(body,0,.02,-length*.78)
    if(l.tail){
      tail.rotation.y=.5
      const curl=l.tail===2
      for(let i=0;i<14;i++){
        const u=i/13,r=(curl?.102:(fuzzy?.34:.20)+.057*Math.sin(u*3))*(1-.45*u**5)
        ball(tail,i>10?pale:coat,-.16*u,.08+.46*u*u,-u*(curl?.78:1.22),r,r,.22)
      }
      if(curl)ball(tail,tip,-.16,.67,-.64,.11,.11,.19)
      if(sea)ball(tail,base,0,0,-1.05,.1,.49,.22)
    }
    for(const d of [-1,1]){
      if(land&&l.eyes){
        const ear=group(head,d*.434,.47,-.09),h=.13+.078*l.eyes+.065*Number(paws)+.0025*g.tOpt
        ears.push(ear);ear.rotation.z=-d*.39
        ball(ear,coat,0,h*.69,0,.204,h,.149)
        ball(ear,tip,0,h*1.29,0,.13,h*.55,.099)
        ball(ear,mix(base,0xff9897,.47),0,h*.77,.075,.129,h*.77,.105)
      }
      ball(head,pale,d*.255,-.092,.354,.346,.265,.212)
      if(l.eyes){
        const eye=group(head,d*.30,.145,.484);eyes.push(eye)
        eye.scale.x=l.eyes===1?.57:1
        ball(eye,0x241b28,0,0,0,.128,.157,.091)
        ball(eye,0xfff8e8,-.032,.05,.078,.044,.047,.018)
        if(l.eyes===2)ball(head,tip,d*.33,.363,.402,.098,.026,.032).rotation.z=d*.21
      }
      if(l.skin===1)for(let j=0;j<5;j++)rock(body,mix(coat,cream,.19+j*.045),d*width*.91,.095,-.42+j*.17,.06,.106,.098)
      if(fuzzy)for(let j=0;j<6;j++)ball(head,coat,d*.52,.29-j*.092,.09,.22,.149,.21)
      if(leg)for(const end of [-1,1]){
        const limb=group(body,d*width*.59,-.23,end*length*.52);limbs.push(limb)
        ball(limb,coat,0,-feet*.44,0,.172,feet*.81,.183)
        ball(limb,tip,0,-feet-.106,.039,.172,.139,paws?.237:.18)
        if(l.ends===3&&end>0)for(let j=-1;j<=1;j++)ball(limb,dark,j*.094,-feet-.13,.18,.047,.083,.12)
        if(paws)for(let j=-1;j<=1;j++)ball(limb,pale,j*.082,-feet-.125,.232,.042,.05,.046)
      }
      if(wing||l.limbs===1){
        const fin=group(body,d*.33,.06,0);limbs.push(fin)
        for(let j=0;j<(wing?5:2);j++)
          ball(fin,j%2?base:coat,d*(wing?.54:.28),0,-.18*j,wing?.72-j*.069:.41,.082,.18).rotation.z=d*.35
      }
    }
    if(l.reach===0){
      ball(head,pale,0,-.09,.523,.255,.172,nose)
      ball(head,dark,0,-.018,.514+nose,.102,.069,.061)
      ball(head,dark,0,-.17,.499+nose,.068,.014,.019)
    }else if(l.reach===1)ball(head,reed,0,-.072,.59,.22,.14,.339)
    else for(let i=0;i<6;i++)ball(head,coat,0,-.04-i*.104,.58+.14*Math.sin(i*.61),.138,.152,.145)
    if(fuzzy)for(let i=-2;i<=2;i++)ball(head,coat,i*.109,.69,0,.11,.164,.1).rotation.z=.6
    return {body,eyes,head,tail,limbs,ears,wing,sea,speed:land?speed.land:speed.water,level:body.position.y}
  }
  // Reuse meshes and materials across the static ground.
  function batch(){
    const bins=new Map()
    stage.updateMatrixWorld(true)
    for(const o of stage.children.slice()){
      if(!o.isMesh)continue
      const key=o.geometry.uuid+o.material.uuid
      if(!bins.has(key))bins.set(key,[])
      bins.get(key).push(o)
    }
    for(const a of bins.values())if(a.length>1){
      const pack=new T.InstancedMesh(a[0].geometry,a[0].material,a.length)
      a.forEach((o,i)=>{pack.setMatrixAt(i,o.matrix);o.removeFromParent()})
      stage.add(pack)
    }
  }
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
  let last=0,dirty=true
  function draw(ms){
    if(!model||document.hidden||(!dirty&&(reduced||mode||ms-last<30)))return
    dirty=false;last=ms
    const m=model,t=reduced?0:ms*.001*(.86+m.speed*.47)
    m.body.rotation.y=rotation
    m.body.position.y=m.level+Math.sin(t*2)*(m.sea||m.wing?.059:.014)
    m.head.rotation.y=.13*Math.sin(t*.9)
    m.head.rotation.z=.05*Math.sin(t*1.42)
    m.tail.rotation.x=.14*Math.sin(t*2)
    m.eyes.forEach(o=>o.scale.y=Math.sin(t*2.13)>.99?.075:1)
    if(m.sea||m.wing)m.limbs.forEach((o,i)=>o.rotation.z=(i?1:-1)*.35*Math.sin(t*4))
    globe.rotation.set(pitch,yaw,0,'XYZ')
    globe.visible=mode;stage.visible=!mode
    const begin=performance.now()
    renderer.render(world,camera)
    if(window.frameTrace)window.frameTrace.push([ms,performance.now()-begin,renderer.info.render.calls])
    canvas.dataset.calls=renderer.info.render.calls
  }
  function resize(){
    const w=canvas.clientWidth,h=canvas.clientHeight,ratio=w/h,H=Math.max(5.24,5.13/ratio)
    renderer.setPixelRatio(Math.min(1.5,devicePixelRatio,Math.sqrt(420000/(w*h))))
    renderer.setSize(w,h,false)
    camera.left=-H*ratio/2;camera.right=-camera.left;camera.top=H/2;camera.bottom=-H/2
    camera.position.set(0,4.37,12);camera.lookAt(0,1.25,0);camera.updateProjectionMatrix()
    dirty=true
  }
  new ResizeObserver(resize).observe(canvas);resize()
  renderer.setAnimationLoop(draw)
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);anchor=[e.clientX,e.clientY];drag=[e.clientX,e.clientY]}
  canvas.onpointercancel=()=>{drag=anchor=null}
  canvas.onpointerup=e=>{
    drag=null
    if(!mode||!anchor||Math.hypot(e.clientX-anchor[0],e.clientY-anchor[1])>6)return
    const r=canvas.getBoundingClientRect(),ray=new T.Raycaster()
    ray.setFromCamera({x:2*(e.clientX-r.left)/r.width-1,y:1-2*(e.clientY-r.top)/r.height},camera)
    const hit=ray.intersectObject(earth)[0]
    if(!hit)return
    const k=Math.min(W/2-1,Math.floor((1-hit.uv.y)*W/2))*W+Math.floor(hit.uv.x*W)%W
    const n=cells.charCodeAt(k)
    const terrain=n===255?'Ice':n<100?'Ocean':((n-100)%16<4?'Sparse ground':(n-100)%16<10?'Mixed growth':'Dense growth')
    document.querySelector('#climate').textContent='Cell '+k+' · '+terrain
  }
  canvas.onpointermove=e=>{
    if(!drag)return
    let dx=(e.clientX-drag[0])*.014,dy=(e.clientY-drag[1])*.014
    if(mode){yaw+=dx;pitch=Math.max(-1.8,Math.min(1.8,pitch+dy))}
    else rotation+=dx
    drag=[e.clientX,e.clientY];dirty=true
  }
  return {update(a,site,data,w,showMap){
    stage.traverse(o=>{if(o.isInstancedMesh)o.dispose()});stage.clear()
    seed=site.k+1;biome(a,site);batch();model=creature(a)
    mode=showMap;rotation=.62;planet(data,w,site.k)
    if(mode)world.background.setHex(0x163e46)
    dirty=true;draw(performance.now())
  }}
}


