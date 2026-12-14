import {specimen,specimens} from './fixture.mjs';

const el=id=>document.getElementById(id),canvas=el('view'),G=globalThis.LifeGrowth;
const age=el('age'),cut=el('cut'),panel=el('inspect'),marker=el('marker');
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
const num=i=>String(i).padStart(2,'0');
const camera={yaw:.42,pitch:.49,zoom:1,time:0,wide:false};
const normalMotion=!matchMedia('(prefers-reduced-motion: reduce)').matches;
function message(text){
  el('message').hidden=!text;
  el('message').textContent=text;
}
function failed(error){
  message('Could not draw the habitat. '+error.message);
  console.error(error);
}
function start(){
  if(new URLSearchParams(location.search).has('probe')){
    import('./field-probe.mjs').then(m=>m.install(canvas)).catch(failed);
    return;
  }
  let phone,base,rows,selected=0,site=null,removed=false,playing=false,lastStep=0;
  let pending=0,last=0,dirty=true,refresh=true,closed=false;
  let worker,send,size,transferred=false,ready=false,busy=false,complete=false,sent=-1,revision=0;
  const started=performance.now();
  let roster;
  function receive(data){
    if(closed)return;
    switch(data.type){
      case 'loaded':{
        const offscreen=canvas.transferControlToOffscreen();transferred=true;
        worker.postMessage({type:'init',canvas:offscreen},[offscreen]);return;
      }
      case 'ready':
        canvas.dataset.gpu=data.gpu;
        canvas.dataset.contextMs=data.contextMs;
        ready=true;request();return;
      case 'frame':
        busy=false;complete=data.complete;
        if(data.cold){
          canvas.dataset.first=JSON.stringify({wallMs:performance.now()-started,buildMs:data.buildMs,
            submitMs:data.submitMs,compileMs:data.compileMs});
        }
        canvas.dataset.pixels=data.pixels;
        canvas.dataset.complete=String(complete);
        if(data.revision===revision&&data.site===site)mark(data.point);
        if(!el('message').hidden)message('');
        if(playing||normalMotion||dirty||refresh||!complete)request();
        return;
      case 'hit':
        if(data.revision===revision)choose(data.hit);
        return;
      case 'lost':
        ready=false;busy=false;complete=false;++revision;
        canvas.dataset.complete='false';
        message('Graphics interrupted. Waiting for recovery…');return;
      case 'restored':ready=true;complete=false;sent=-1;size.changed=true;refresh=true;redraw();return;
      case 'error':closed=true;failed(Error(data.message));return;
    }
  }
  function fallback(){
    worker?.terminate();worker=null;
    canvas.dataset.backend='canvas';
    // Only the fallback needs the rendering stack on the page thread.
    import('./field-driver.mjs').then(({driver})=>{
      if(closed)return;
      const run=driver(receive);
      send=packet=>run(packet).catch(e=>{closed=true;failed(e);});
      send({type:'init',canvas});
    }).catch(failed);
  }
  function connect(){
    if(canvas.transferControlToOffscreen&&typeof Worker==='function'&&!location.search.includes('inline')){
      try{
        worker=new Worker(new URL('./field-worker.mjs',import.meta.url),{type:'module'});
        canvas.dataset.backend='worker';
        worker.onmessage=e=>receive(e.data);
        worker.onerror=e=>{
          if(!transferred){
            try{fallback();return;}catch{}
          }
          closed=true;failed(Error(e.message));
        };
        send=packet=>worker.postMessage(packet);
        return;
      }catch{}
    }
    fallback();
  }
  function request(){if(!pending&&!closed&&!busy)pending=requestAnimationFrame(frame);}
  function redraw(){dirty=true;request();}
  function stop(){
    playing=false;
    const label=+age.value===32?'Replay growth':'Play growth';
    el('play').setAttribute('aria-label',label);el('play').title=label;
    el('glyph').setAttribute('d','M7 4l13 8-13 8Z');
  }
  function inspect(path){
    if(!rows||!path){site=null;panel.hidden=marker.hidden=true;return;}
    site=path;const zones=rows[selected].body.zones;
    const i=zones.findIndex(z=>z.path===path),z=zones[i];
    if(!z||camera.wide){panel.hidden=marker.hidden=true;site=null;return;}
    const total=z.tissue.reduce((a,b)=>a+b,0);
    if(!total){panel.hidden=marker.hidden=true;site=null;return;}
    el('site').textContent='Growth site '+num(i+1);
    el('mass').textContent=total+' mass unit'+(total===1?'':'s');
    const list=el('tissues');list.replaceChildren();
    for(const {k,n} of z.tissue.map((n,k)=>({k,n})).sort((a,b)=>b.n-a.n)){
      if(!n)continue;
      const row=document.createElement('div');row.className='row';
      const name=document.createElement('span');name.textContent=G.tissues[k];
      const value=document.createElement('b');value.textContent=n;
      const bar=document.createElement('div'),fill=document.createElement('i');
      bar.className='bar';fill.style.width=100*n/total+'%';bar.append(fill);
      row.append(name,bar,value);list.append(row);
    }
    panel.hidden=false;redraw();
  }
  function mark(p){
    if(!site)return;
    marker.hidden=!p||Math.abs(p[0])>1||Math.abs(p[1])>1;
    if(!marker.hidden){
      marker.style.left=(p[0]+1)*50+'%';marker.style.top=(1-p[1])*50+'%';
    }
  }
  function show(wide,reset=true){
    camera.wide=wide;
    el('single').setAttribute('aria-pressed',!wide);
    el('wide').setAttribute('aria-pressed',wide);
    el('hint').textContent=wide?'Select a specimen to follow its growth':'Drag to orbit · Select a growth site to inspect it';
    if(reset)Object.assign(camera,{yaw:wide?.12:.42,pitch:wide?1.14:.49,zoom:1});
    inspect(null);redraw();
  }
  function resize(){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h)return;
    const narrow=Math.min(w,h)<=600;
    if(narrow!==phone){
      phone=narrow;
      complete=false;sent=-1;
      // The compact layout has fewer slots. Carry the selected resident's
      // original graph and identity across layouts, even for slots 17–40.
      const pinned=base?.[selected];
      // Only completed, read-only graphs are shared. Growth and cuts always
      // rebuild a private subject. The layout only needs to change its slots.
      const count=phone?16:40;
      if(!roster||roster.length<count)roster=specimens(G,count).map(row=>({...row,resident:row.id}));
      base=roster.slice(0,count);
      selected=pinned?.resident??0;
      if(selected>=base.length){
        selected=base.length-1;
        base[selected]={...pinned,id:selected};
      }
      ++revision;
      refresh=true;
    }
    size={w,h,phone,dpr:devicePixelRatio,changed:true};redraw();
  }
  function rebuild(){
    const a=+age.value,resident=base[selected].resident;
    rows=base.slice();
    if(a!==32||removed){
      const b=specimen(G,a,resident%4);
      if(removed)for(const z of b.zones)G.release(b,z,2,z.tissue[2]);
      rows[selected]={...base[selected],body:b};
    }
    const b=rows[selected].body;
    const n=b.zones.filter(z=>z.tissue.some(Boolean)).length;
    el('name').textContent='Specimen '+num(resident+1);
    el('counts').textContent=n+(n===1?' site':' sites')+' · '+G.contents(b).reduce((x,y)=>x+y,0)+' mass units';
    el('time').textContent=a;
    age.style.setProperty('--value',100*a/32+'%');
    cut.setAttribute('aria-pressed',removed);
    cut.querySelector('span').textContent=removed?'Restore fibre':'Remove fibre';
    if(site)inspect(site);
    refresh=false;
  }
  function frame(t){
    pending=0;
    if(closed||document.hidden||!size||busy)return;
    if(!ready){
      // Populate the controls while WebGL starts. Keep the snapshot pending
      // until the renderer can accept its first packet.
      if(refresh)rebuild();
      return;
    }
    try{
      if(playing&&t-lastStep>=260){
        age.value=+age.value+1;lastStep=t;refresh=true;
        if(+age.value===32)stop();
      }
      const update=refresh||sent===-1;
      if(refresh){rebuild();dirty=true;}
      if(dirty||!complete||(normalMotion&&t-last>=32)){
        camera.time=normalMotion?t/1000:0;
        const reload=update&&(sent!==selected||!complete);
        const packet={type:'frame',size:{...size},camera:{...camera},selected,site,
          rows:reload?rows:null,body:update&&!reload?rows[selected].body:null,revision:update||size.changed?++revision:revision};
        busy=true;dirty=false;size.changed=false;sent=selected;last=t;
        send(packet);
      }else if(playing||normalMotion)request();
    }catch(e){closed=true;failed(e);}
  }
  function pick(p){
    if(!ready||sent===-1||refresh)return;
    send({type:'pick',x:2*p.clientX/canvas.clientWidth-1,y:1-2*p.clientY/canvas.clientHeight,revision});
  }
  function choose(hit){
    if(!hit){inspect(null);return;}
    if(hit.id!==selected){
      selected=hit.id;removed=false;age.value=32;stop();refresh=true;
      show(false);
    }else if(camera.wide)show(false);
    else inspect(hit.sites[0]);
  }
  const fingers=new Map();
  let drag=false,since=0;
  const gap=()=>{const [a,b]=fingers.values();return Math.hypot(b.x-a.x,b.y-a.y);};
  function zoom(v){camera.zoom=clamp(v,.68,2.45);redraw();}
  canvas.onpointerdown=e=>{
    if(e.button!==0||!ready)return;
    canvas.setPointerCapture(e.pointerId);
    fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    drag=fingers.size>1;since=0;
  };
  canvas.onpointermove=e=>{
    const f=fingers.get(e.pointerId);
    if(!f)return;
    const delta=fingers.size===2?gap():0,dx=e.clientX-f.x,dy=e.clientY-f.y;
    f.x=e.clientX;f.y=e.clientY;
    since+=Math.hypot(dx,dy);
    if(delta>1){zoom(camera.zoom*gap()/delta);return;}
    if(since<4||fingers.size!==1)return;
    drag=true;camera.yaw-=dx*.009;
    camera.pitch=clamp(camera.pitch+dy*.008,camera.wide?.94:.12,1.48);redraw();
  };
  canvas.onpointerup=e=>{
    const tap=fingers.has(e.pointerId)&&!drag&&fingers.size===1;
    fingers.delete(e.pointerId);if(tap)pick(e);
  };
  canvas.onlostpointercapture=canvas.onpointercancel=e=>fingers.delete(e.pointerId);
  canvas.addEventListener('wheel',e=>{e.preventDefault();zoom(camera.zoom*Math.exp(-e.deltaY*.001));},{passive:false});
  canvas.onkeydown=e=>{
    if(e.key==='ArrowLeft'||e.key==='ArrowRight')camera.yaw+=e.key==='ArrowLeft'?-.18:.18;
    else if(e.key==='ArrowUp'||e.key==='ArrowDown')camera.pitch=clamp(camera.pitch+(e.key==='ArrowUp'?.1:-.1),.12,1.48);
    else if(e.key==='+'||e.key==='=')zoom(camera.zoom*1.1);
    else if(e.key==='-')zoom(camera.zoom/1.1);
    else if(e.key==='Enter'&&rows)inspect(rows[selected].body.zones[0].path);
    else if(e.key==='Home')show(camera.wide);
    else return;
    e.preventDefault();redraw();
  };
  document.addEventListener('keydown',e=>{if(e.key==='Escape')inspect(null);});
  el('single').onclick=()=>show(false);el('wide').onclick=()=>show(true);
  el('close').onclick=()=>inspect(null);el('reset').onclick=()=>show(camera.wide);
  cut.onclick=()=>{removed=!removed;refresh=true;redraw();};
  age.oninput=()=>{stop();refresh=true;redraw();};
  el('play').onclick=()=>{
    if(playing){stop();return;}
    if(+age.value===32){age.value=0;refresh=true;}
    playing=true;lastStep=performance.now();
    el('play').setAttribute('aria-label','Pause growth');el('play').title='Pause growth';
    el('glyph').setAttribute('d','M6 4h4v16H6zM14 4h4v16h-4z');redraw();
  };
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){
      cancelAnimationFrame(pending);pending=0;
    }else{
      if(playing)lastStep=performance.now();
      redraw();
    }
  });
  const observer=new ResizeObserver(resize);
  addEventListener('pagehide',e=>{
    if(e.persisted)return;
    closed=true;observer.disconnect();cancelAnimationFrame(pending);
    if(worker)worker.terminate();else send?.({type:'close'});
  });
  connect();resize();observer.observe(canvas);
}
try{start();}catch(e){failed(e);}
