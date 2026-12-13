export async function mount(canvas){
  const T=await import('./vendor/three/three.module.min.js');
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false});
  renderer.setPixelRatio(Math.min(1.7,devicePixelRatio));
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
  const water=ball(world,0x39a8ac,0,-.95,0,90,.64,85);
  // A low spit of sand with a scalloped waterline.
  const beach=group(world,-1.8,0,-2.2);
  for(const [c,y,r] of [[0xb8f2d6,-.33,7.25],[0x64c8bc,-.30,7.12],[0xffcf87,-.22,6.86],[0xf6c075,-.11,6.62],[0xfad18a,-.05,6.42]]){
    post(beach,c,0,y-.06,0,r,r+.09,.12,54);
  }
  const foam=[];
  for(let i=0;i<110;i++){
    const x=rand()*33-16,z=rand()*23-15;
    if(Math.hypot(x+1.8,z+2.2)>7.3)foam.push(ball(world,i%3?0x82e1cc:0xfff4c9,x,-.30,z,rand()*.42+.05,.018,.035));
  }
  for(let i=0;i<21;i++){
    const x=i*1.8-17,z=-15-rand()*6,h=rand()*3+1;
    rock(world,i%2?0x568d80:0x6f9982,x,-.7,z,3,h,2);
  }
  function plant(x,z,size){
    const p=group(world,x,0,z);p.scale.setScalar(size);
    for(let j=0;j<7;j++){
      const leaf=group(p,0,0,0);leaf.rotation.y=j*2.4;
      ball(leaf,[green,0x6f9846,0x9cb540][j%3],0,.24,.19,.114,.42,.066).rotation.x=.52+j*.095;
    }
  }
  function hut(x,z,s){
    const p=group(world,x,0,z);p.scale.setScalar(s);p.rotation.y=-x*.14;
    shadow(p,.2,.2,1.56,1.18);
    post(p,0xe5a763,0,.72,0,.96,1.12,1.44,16);
    post(p,wood,0,.21,0,1.11,1.14,.16,16);
    ball(p,wood,0,.45,1.02,.48,.78,.13);
    ball(p,0x392b31,0,.39,1.08,.38,.73,.13);
    for(const a of [-1,1]){
      post(p,wood,a*.73,.72,.81,.055,.075,1.45);
      ball(p,0x734434,a*.72,.89,.85,.18,.2,.11);
    }
    for(let i=0;i<4;i++){
      const r=1.54-i*.35;
      post(p,[0x87452d,0xb7582c,0xd67832,0xea9c3a][i],0,1.61+i*.30,0,r-.51,r,.54,14);
      for(let j=0;j<14;j++){
        const a=(j+.5)*Math.PI/7;
        ball(p,i%2?0xd68137:0xb65b2b,Math.sin(a)*(r-.11),1.39+i*.30,Math.cos(a)*(r-.11),.125,.145,.12);
      }
    }
    post(p,wood,0,2.89,0,.045,.07,.72);
    ball(p,0x218075,.23,3,0,.33,.13,.07).rotation.z=-.22;
  }
  for(let i=0;i<28;i++){
    let x=rand()*11-7,z=-4.6-rand()*2;
    if(Math.hypot(x+1.8,z+2.2)>6)continue;
    rock(world,i%2?0x397857:0x628c48,x,.26,z,.7,rand()+.42,.82);
  }
  hut(-2.55,-3.55,1.03);hut(.25,-4.72,.78);hut(-5.28,-2,.82);
  function palm(x,z,h){
    const p=group(world,x,0,z);p.rotation.z=x<0?.17:-.18;
    for(let j=0;j<8;j++)post(p,j%2?wood:0xa45e36,0,h*(j+.5)/8,0,.105,.144,h/8+.04);
    for(let j=0;j<10;j++){
      const leaf=group(p,0,h,0);leaf.rotation.y=j*2.4;
      const c=[0x19705a,0x498a44,0x84a840][j%3];
      ball(leaf,c,0,.14,.56,.27,.105,.83).rotation.x=-.24;
      ball(leaf,c,0,.05,1.45,.23,.09,.61).rotation.x=.54;
    }
    for(let j=0;j<3;j++)ball(p,reed,.25-j*.23,h-.12,.12,.19,.25,.2);
    plant(x,z,1.2);
  }
  palm(2.58,-3.5,3.38);palm(-4.33,-1.4,3.82);
  for(let i=0;i<44;i++){
    let x=rand()*11-7,z=rand()*8-5;
    if(Math.hypot(x+1.8,z+2.2)>6.1||Math.abs(x)<2.3&&z>-2.8)continue;
    if(i%3)plant(x,z,.45+rand());
    else rock(world,0x9f7964,x,.1,z,.45,.43,.4);
  }
  for(let i=0;i<95;i++){
    let x=rand()*10-6,z=rand()*7-3.2;
    if(Math.hypot(x+1.8,z+2.2)<6.2)ball(world,i%3?0xe3aa65:cream,x,.012,z,.025+rand()*.065,.017,.04);
  }
  // Each maker has articulated ears, hands, head and plume.
  function maker(x,z,s,fur,scarf){
    const body=group(world,x,0,z);body.scale.setScalar(s);
    shadow(body,.12,.02,.72,.44);shadow(body,.04,.04,.49,.3);
    const torso=group(body,0,.9,0),head=group(torso,0,.68,.05);
    const tail=group(body,0,.48,-.23);
    ball(tail,fur,-.63,.03,-.14,.61,.25,.22).rotation.z=-.24;
    ball(tail,cream,-1.11,.3,-.13,.37,.22,.205).rotation.z=-.81;
    ball(torso,fur,0,-.08,0,.49,.62,.42);
    ball(torso,cream,0,-.12,.22,.38,.47,.24);
    ball(torso,scarf,0,.28,0,.51,.17,.48);
    ball(torso,scarf,-.33,.10,.32,.14,.34,.09).rotation.z=-.4;
    ball(torso,0xffc24c,-.21,.25,.45,.096,.097,.055);
    ball(head,fur,0,.12,0,.705,.615,.57);
    const eyes=[],ears=[],arms=[];
    for(const side of [-1,1]){
      const ear=group(head,side*.46,.43,-.09);ear.rotation.z=-side*.46;ears.push(ear);
      ball(ear,fur,0,.31,0,.19,.45,.16);
      ball(ear,0x973938,0,.34,.081,.129,.323,.10);
      ball(head,cream,.23*side,-.064,.367,.34,.268,.21);
      const eye=group(head,.285*side,.152,.48);eyes.push(eye);
      ball(eye,0x35232a,0,0,0,.134,.167,.088);
      ball(eye,0xfff6dd,-.035,.06,.079,.041,.045,.02);
      ball(head,dark,side*.31,.36,.413,.102,.029,.03).rotation.z=side*.19;
      for(let j=0;j<3;j++)ball(head,0xa95b36,side*(.34+.05*j),-.058+.04*(j%2),.56-.023*j,.016,.016,.016);
      ball(body,fur,.24*side,.32,0,.2,.31,.19);
      ball(body,dark,.25*side,.14,.105,.217,.136,.29);
      const arm=group(torso,.42*side,.14,.02);arms.push(arm);
      ball(arm,fur,0,-.19,.11,.147,.284,.158).rotation.x=-.46;
      for(let k=-1;k<=1;k++)ball(arm,dark,k*.077,-.386,.26,.059,.116,.071);
    }
    ball(head,cream,0,-.073,.50,.274,.16,.176);
    ball(head,dark,0,.004,.664,.108,.071,.056);
    ball(head,dark,0,-.15,.644,.069,.018,.018);
    for(let j=0;j<3;j++)ball(head,fur,j*.102-.09,.692,-.04,.087,.204-j*.022,.109).rotation.z=.62;
    return {body,head,tail,eyes,ears,arms,torso};
  }
  const hero=maker(-.58,.32,1.04,0xe2782c,0x107e81);
  const friend=maker(1.31,-1,.75,0x8d6761,0xb33b29);
  friend.body.rotation.y=-.49;hero.body.rotation.y=.26;
  function basket(x,y,z){
    const p=group(world,x,y,z);shadow(p,0,0,.61,.43);
    post(p,wood,0,.22,0,.53,.38,.44,20);
    for(let i=0;i<5;i++)post(p,i%2?0xb76d35:reed,0,.074+i*.083,0,.42+i*.034,.405+i*.034,.062,20);
    post(p,0x673b30,0,.438,0,.48,.48,.014,20);
    return p;
  }
  const pot=basket(.76,0,1.17),clams=[];
  for(let j=0;j<10;j++){
    const a=j*2.4,r=j<6?.31:.15;
    const shell=group(pot,Math.sin(a)*r,.46+.047*j,Math.cos(a)*r);clams.push(shell);
    for(let k=-2;k<=2;k++)ball(shell,k%2?0xffba93:0xfff0cd,k*.049,0,0,.046,.067,.156).rotation.y=k*.19;
  }
  const sieve=basket(-1.67,0,.94);sieve.scale.set(1,.35,1);
  for(let j=-3;j<=3;j++)for(let k=0;k<2;k++){
    const strip=ball(sieve,cream,k?j*.106:0,.52,k?0:j*.106,.012,.024,.44-Math.abs(j)*.03);
    strip.rotation.y=k?0:Math.PI/2;
  }
  const bed=group(world,1.55,0,2.27);
  for(let j=0;j<12;j++){
    const a=j*Math.PI/6;
    rock(bed,0x986349,.86*Math.cos(a),.06,.41*Math.sin(a),.17,.14,.14);
    ball(bed,cream,.49*Math.cos(a),.042,.22*Math.sin(a),.09,.065,.07);
  }
  const practice=basket(1.84,0,-.19);practice.scale.setScalar(.68);
  // Batch the still scenery by shared geometry and paint. Moving parts stay independent.
  const batches=new Map();
  world.updateMatrixWorld(true);
  for(const root of world.children.slice()){
    if([hero.body,friend.body,water,bed,pot,sieve,practice,...foam].includes(root))continue;
    root.traverse(o=>{
      if(!o.isMesh||o.material.transparent)return;
      const key=o.geometry.uuid+o.material.uuid;
      if(!batches.has(key))batches.set(key,[]);
      batches.get(key).push(o);
    });
  }
  for(const objects of batches.values()){
    if(objects.length<2)continue;
    const first=objects[0],pack=new T.InstancedMesh(first.geometry,first.material,objects.length);
    objects.forEach((o,i)=>{pack.setMatrixAt(i,o.matrixWorld);o.removeFromParent()});
    world.add(pack);
  }
  let start=0,prior=0,close=false,phase=0,reduced=matchMedia('(prefers-reduced-motion: reduce)').matches,focus=0,last=-1;
  const v=new T.Vector3();
  function draw(ms){
    if(ms-last<32&&ms!==0)return;
    last=ms;
    const t=reduced?0:ms/1000;
    const ratio=canvas.clientWidth/Math.max(1,canvas.clientHeight);
    const height=Math.max(7.55,6.65/ratio)*(1-.42*focus);
    camera.left=-height*ratio/2;camera.right=-camera.left;camera.top=height/2;camera.bottom=-height/2;
    v.set(-.47*focus,1.17+.19*focus,.13*focus);
    camera.position.copy(v).add(new T.Vector3(0,6.1-focus*2,12));
    camera.lookAt(v);camera.updateProjectionMatrix();
    for(const [j,a] of [hero,friend].entries()){
      const u=t*2.55+j*3;
      a.torso.position.y=.9+Math.sin(u)*.022;
      a.head.rotation.z=.065*Math.sin(u*.52);
      a.head.rotation.y=.16*Math.sin(.62*u)+(!j&&close?-.22:0);
      a.tail.rotation.y=.34*Math.sin(u*.74);
      a.eyes.forEach(e=>e.scale.y=Math.sin(u*1.1)>.988?.09:1);
      a.ears.forEach((e,i)=>e.rotation.x=.08*Math.sin(u+i));
      a.arms[1].rotation.x=-.45+.33*Math.sin(u);
    }
    foam.forEach((o,i)=>o.scale.y=.017+.014*Math.sin(t*1.9+i));
    if(!reduced){
      const f=Math.max(0,Math.min(1,(ms-start)/740));
      const bounce=Math.sin(f*Math.PI);
      hero.torso.rotation.x=bounce*.41;
      hero.arms[0].rotation.x=-bounce*1.45;
      friend.head.rotation.x=bounce*.25;
      clams.forEach((c,i)=>{
        const lift=i>=prior?Math.sin(Math.PI*Math.min(1,Math.max(0,(f-.068*(i-prior))*1.43))):0;
        c.position.y=.46+.047*i+lift*.80;
        c.rotation.x=lift;
      });
    }
    renderer.render(world,camera);
  }
  function resize(){renderer.setSize(canvas.clientWidth,canvas.clientHeight,false);draw(0)}
  new ResizeObserver(resize).observe(canvas);resize();
  renderer.setAnimationLoop(ms=>{
    if(document.hidden)return;
    focus+=((close?1:0)-focus)*(reduced?1:.115);
    if(!reduced||Math.abs(focus-(close?1:0))>.001)draw(ms);
  });
  function zoom(){close=!close;if(reduced){focus=Number(close);draw(0)}return close}
  canvas.addEventListener('click',e=>{
    const r=canvas.getBoundingClientRect(),ray=new T.Raycaster();
    ray.setFromCamera({x:2*(e.clientX-r.left)/r.width-1,y:1-2*(e.clientY-r.top)/r.height},camera);
    if(ray.intersectObject(hero.body,true).length)document.querySelector('#look').click();
  });
  return {zoom,update(s){
    start=performance.now();
    prior=clams.filter(c=>c.visible).length;
    phase=s.path.length;
    clams.forEach((c,i)=>c.visible=i<s.food);
    sieve.visible=s.net;practice.visible=s.taught;bed.visible=s.seeded;
    friend.body.position.x=s.taught?1.02:1.54;
    friend.body.position.z=s.taught?-.25:-1.42;
    sun.color.setHex([0xffedc6,0xffdaac,0xff9e71,0xffefc7][phase]);
    sun.position.x=[-5,-2,7,-7][phase];
    water.material.color.setHex([0x39a8ac,0x258c99,0x766583,0x34acab][phase]);
    canvas.setAttribute('aria-label','Eshimi by the water with '+s.food+' clams'+(s.taught?' and an apprentice':'')+(s.seeded?' beside a planted bed':''));
    draw(0);
  }};
}
