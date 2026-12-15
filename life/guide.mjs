// The game owns time. Field-guide examples have their own small tissue
// ledgers. Camera controls, idle motion and scrubbing only affect this view.
import {growthSource} from './programs.mjs';
import {genealogy} from './origins.mjs';
import {portrait} from './portrait.mjs';
import {snapshotLimit} from './portrait-limits.mjs';

const forms=['Shore','Current','Reef'];
const colours=['#657c76','#71a095','#d39e4b','#b96851','#5987b6','#976794','#855c6c','#187566'];
const paths={
  back:'M20 12H4m7-7-7 7 7 7',left:'M14 6l-6 6 6 6',right:'M10 6l6 6-6 6',
  minus:'M5 12h14',plus:'M5 12h14M12 5v14',
  play:'M7 4.5 19 12 7 19.5Z',pause:'M7 5h3v14H7zM14 5h3v14h-3z',
  reset:'M4 9a8.5 8.5 0 1 1 .8 8M4 3v6h6',
  trace:'M10 7a2.5 2.5 0 1 1 4 0 2.5 2.5 0 0 1-4 0Zm-4 8 4.6-6.6m7.4 6.6-4.6-6.6M2 17a3 3 0 1 0 6 0 3 3 0 1 0-6 0Zm14 0a3 3 0 1 0 6 0 3 3 0 1 0-6 0Z',
  rotate:'M8 16c-4-.7-6-2.2-6-4s4.5-4 10-4 10 1.8 10 4-3.5 3.7-8 4m2-3-3 3 3 3M9 12h.1m3 0h.1m3 0h.1',
  wave:'M2 12h4l3-8 5 16 3-8h5',
  globe:'M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0Zm0 0h18m-9-9c-5 5-5 13 0 18 5-5 5-13 0-18Z'
};
const icon=name=>'<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="'+(name==='play'||name==='pause'?'currentColor':'none')+'"><path d="'+paths[name]+'"/></svg>';
const control=(id,name,label)=>'<button id="wl-'+id+'" aria-label="'+label+'" title="'+label+'">'+icon(name)+'</button>';
const shell=()=>`
  <div class="wl-bar">
    <div class="wl-start">
      <button id="wl-back" aria-label="Return to world" autofocus>${icon('back')}<span>World</span></button>
      <h1>Wildlife</h1>
    </div>
    <div class="wl-mode" id="wl-mode">Field guide</div>
    <div class="wl-time" aria-label="World clock">
      <span id="wl-time"></span><span id="wl-rate" hidden></span>
      ${control('run','pause','Pause world')}
      <select id="wl-speed" aria-label="World speed">
        <option value="1">1×</option><option value="4">4×</option>
        <option value="16">16×</option><option value="64">64×</option>
      </select>
    </div>
  </div>
  <div class="wl-main">
    <div class="wl-field">
      <canvas id="wl-canvas" aria-label="Grown body. Drag or use arrow keys to orbit. Tap the body to inspect a site." tabindex="0"></canvas>
      <div class="wl-top">
        <div id="wl-forms" class="wl-pill" role="group" aria-label="Example growth programs">
          ${forms.map((label,i)=>'<button data-form="'+i+'"><i></i>'+label+'</button>').join('')}
        </div>
        <button id="wl-motion" class="wl-pill" aria-label="Animate the illustration" title="Animate the illustration">${icon('wave')}<span>Motion</span></button>
      </div>
      <div class="wl-tools">
        <button id="wl-detail" class="wl-pill" aria-live="polite" hidden></button>
        <span class="wl-help">${icon('rotate')} Drag to turn · Tap a site</span>
        <div class="wl-pill">
          ${control('minus','minus','Zoom out')}${control('reset','reset','Reset view')}${control('plus','plus','Zoom in')}
        </div>
      </div>
      <p id="wl-status" role="status">Growing the first example…</p>
    </div>
    <div class="wl-track" id="wl-track">
      <button id="wl-grow" aria-label="Replay growth">${icon('play')}</button>
      <div class="wl-range">
        <div><label for="wl-age" id="wl-label">Growth step</label><span id="wl-step"></span>
          <span id="wl-totals"></span></div>
        <input type="range" id="wl-age" min="0" max="32" value="32" step="1" aria-labelledby="wl-label">
      </div>
    </div>
    <aside class="wl-info" aria-label="Body inspection">
      <div class="wl-caption" id="wl-caption"></div>
      <div class="wl-heading">
        <h2 id="wl-title">Growth</h2>
        ${control('prev','left','Previous site')}${control('next','right','Next site')}
      </div>
      <p id="wl-birth"></p>
      <div class="wl-source">
        <div class="wl-row"><strong id="wl-rule"></strong><button id="wl-trace" aria-pressed="false">${icon('trace')}<span>Trace</span></button></div>
        <p id="wl-why"></p>
        <div id="wl-related"></div>
      </div>
      <div class="wl-tissue">
        <div class="wl-row"><h3>Local tissue</h3><span id="wl-mass"></span></div>
        <div id="wl-mix" aria-hidden="true"></div>
        <div id="wl-amounts"></div>
      </div>
      <div class="wl-cost">
        <div class="wl-row"><h3>Heat loss</h3><span>Per step · gap 5</span></div>
        <div><span>Intact</span><div><i id="wl-intact"></i></div><b id="wl-heat"></b></div>
        <div><span>No fibre</span><div><i id="wl-bare"></i></div><b id="wl-noheat"></b></div>
        <p id="wl-build"></p>
      </div>
      <p class="wl-note" id="wl-note">These examples grow from written rules with their own supplies. Watching them adds nothing to your world.</p>
    </aside>
  </div>`;

// Keep a single private cursor. Rewinding regrows from the same supplies.
// A returned frame is detached from subsequent steps.
function examples(G){
  let genome,cursor,last,bytes=0;
  // At most one form's 33 requested frames. Dragging backwards reuses
  // immutable snapshots. The advancing cursor is never handed to a painter.
  const frames=new Map();
  return (form,age)=>{
    if(last!==form){
      genome=G.compile(growthSource(form));last=form;cursor=null;frames.clear();bytes=0;
    }
    if(frames.has(age))return frames.get(age);
    if(!cursor||age<cursor.age){
      let prev=age-1;
      while(prev>=0&&!frames.has(prev))prev--;
      cursor=prev<0?G.create(genome,1,2048,30000*G.Q,50*G.Q):structuredClone(frames.get(prev).body);
    }
    while(cursor.age<age&&!cursor.dead)G.step(cursor,genome,5);
    const body=structuredClone(cursor);
    const row={key:'guide/'+form+'/'+age,form,body,sites:genealogy(body)};
    // Count both bytes of each serialized code unit. The cursor and
    // previous display can coexist when switching forms.
    const size=2*JSON.stringify(row).length;
    if(size>snapshotLimit/4||bytes+size>snapshotLimit/2)throw RangeError('guide snapshots');
    frames.set(age,row);bytes+=size;
    return row;
  };
}

const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const fresh=form=>({yaw:[.48,.72,.53][form],tilt:[.326,.685,.415][form],zoom:1});
const num=n=>n.toLocaleString('en-US');
function count(n,unit){return num(n)+' '+unit+(n===1?'':'s');}

export function guide(root,close){
  const G=globalThis.LifeGrowth;
  let example,scrubbing=false;
  root.innerHTML=shell();
  const el=id=>root.querySelector('#wl-'+id);
  const put=(id,s)=>{const e=el(id);if(e.textContent!==s)e.textContent=s;};
  const on=(id,fn)=>el(id).addEventListener('click',fn);
  const pressed=(b,v)=>b.setAttribute('aria-pressed',String(v));
  const canvas=el('canvas'),toggle=el('run'),motion=el('motion'),slider=el('age'),grow=el('grow');
  const options=[...el('forms').querySelectorAll('button')];
  const pointers=new Map();
  let view,visible=false,animating=!matchMedia('(prefers-reduced-motion: reduce)').matches;
  let raf=0,last=0,elapsed=0,nextStep=0,growing=false,serial=0;
  let displayed,wanted,form=0,age=32,site=17,trace=false,camera=fresh(form);
  let playingNow,worldText='',rateAt=0,changed=true,needSize=true,invalid=false,loading=0;
  function alert(text=''){
    put('status',text);el('status').hidden=!text;
  }
  function resize(){
    needSize=false;
    const r=canvas.getBoundingClientRect();
    if(r.width>0&&r.height>0)view?.resize(r.width,r.height,devicePixelRatio||1,Math.min(innerWidth,innerHeight)<=540);
    changed=true;
  }
  function worldClock(){
    const P=window.__planet,nowPlaying=document.getElementById('play')?.getAttribute('aria-pressed')==='true';
    if(playingNow!==nowPlaying){
      toggle.innerHTML=icon(nowPlaying?'pause':'play');
      const name=nowPlaying?'Pause world':'Play world';
      toggle.title=name;toggle.setAttribute('aria-label',name);playingNow=nowPlaying;
    }
    const level=String(window.Clock?.speed||1);
    if(el('speed').value!==level)el('speed').value=level;
    if(performance.now()>=rateAt){
      rateAt=performance.now()+500;
      const measured=window.Clock?.reached();
      const rate=el('rate'),behind=nowPlaying&&measured?.behind;
      rate.hidden=!behind;
      if(behind)put('rate',measured.x.toFixed(1)+'× reached');
    }
    const key=P.year+'/'+P.p.seed;
    if(worldText!==key){
      worldText=key;
      const sys=window.__sys(),name=sys.system.bodies[sys.cur].name;
      put('time',name+' · Year '+num(P.year));
    }
  }
  function replay(value){
    growing=value;
    const label=value?'Pause growth':age===32?'Replay growth':'Play growth';
    grow.title=label;grow.setAttribute('aria-label',label);grow.innerHTML=icon(value?'pause':'play');
  }
  function renderSite(){
    if(!displayed)return;
    const {body,sites,form}=displayed;
    const selected=sites[site],part=body.zones[site],total=part.tissue.reduce((a,b)=>a+b,0);
    const {shared,parent,rule,step,siblings}=selected;
    put('caption',forms[form]+'  /  Example body');put('title','Site '+(site+1));
    put('birth',parent===null?'The first site starts the growth sequence.':
      'Grew from site '+(parent+1)+' at step '+step+'.');
    put('rule',rule===null?'Starting tissue':'Rule '+(rule+1));
    put('why',parent===null?'The starting mix supplies the first signal.':
      siblings.length===1&&shared.length===1?'One instruction grew a mirrored pair. Trace it to find both sites.':
      shared.length?'This instruction grew '+(shared.length+1)+' sites. Trace it to see where it acted.':
      'This instruction has grown one site so far.');
    const related=el('related');related.replaceChildren();
    function link(n,label){
      const b=document.createElement('button');b.textContent=label+' '+(n+1);
      b.addEventListener('click',()=>select(n,true));related.append(b);
    }
    if(parent!==null)link(parent,'Parent');
    if(shared.length)link(shared.find(i=>i>site)??shared[0],shared.length===1?'Pair':'Related');
    if(selected.children.length)link(selected.children[0],'Child');
    put('mass',count(total,'unit'));
    const mix=el('mix'),amounts=el('amounts');
    mix.replaceChildren();amounts.replaceChildren();
    part.tissue.forEach((mass,i)=>{
      if(!mass)return;
      const segment=document.createElement('span'),name=document.createElement('span');
      segment.style.flex=mass;segment.style.background=colours[i];mix.append(segment);
      const dot=document.createElement('i'),val=document.createElement('b');
      dot.style.background=colours[i];val.textContent=mass;
      name.append(dot,G.tissues[i][0].toUpperCase()+G.tissues[i].slice(1),val);
      amounts.append(name);
    });
    pressed(el('trace'),trace);
    el('prev').disabled=el('next').disabled=sites.length<2;
    canvas.dataset.site=String(site+1);
    changed=true;
  }
  function select(n,highlight=true){
    if(!displayed)return;
    const length=displayed.sites.length;
    site=(n+length)%length;trace=highlight;renderSite();
  }
  function budget(body){
    // Only the comparison vector loses its fibre. Read the heat calculation
    // directly from the interpreter without stepping or editing this body.
    const tissue=G.contents(body),base=G.flux(tissue,5).heat/G.Q;
    tissue[2]=0;
    const exposed=G.flux(tissue,5).heat/G.Q;
    put('heat',num(+base.toFixed(1)));put('noheat',num(+exposed.toFixed(1)));
    el('intact').style.width=(exposed?100*base/exposed:0)+'%';
    el('bare').style.width=exposed?'100%':'0%';
    put('build','Growth has cost '+num(body.construction/G.Q)+' energy so far.');
  }
  function installed(row){
    const old=displayed;displayed=row;
    if((!old&&serial===1)||(old&&old.form!==row.form)){
      site=row.body.zones.findIndex(z=>z.tissue[7]>0);
    }else if(growing||(old&&row.body.age<old.body.age&&site>=row.sites.length))site=row.sites.length-1;
    site=clamp(site,0,row.sites.length-1);
    canvas.dataset.record=row.key;
    put('step',row.body.age+' / 32');
    put('totals',count(row.sites.length,'site')+' · '+num(2048-row.body.stock-row.body.debris)+' mass');
    const detail=el('detail');
    detail.hidden=row.tier==='focus';
    detail.disabled=!row.failed;
    if(!detail.hidden){
      detail.textContent=row.failed?'Branches · Retry':'Reduced detail';
      detail.title=row.failed?'Showing the same growth sites as branches. Retry the full surface.':
        'Showing the same growth sites at a lower detail level to fit the scene.';
    }
    loading=0;alert();renderSite();budget(row.body);
  }
  function request(enter=false){
    scrubbing=false;
    const row=example(form,age);
    wanted=row.key;slider.value=age;
    slider.setAttribute('aria-valuetext','Step '+age+' of 32');
    options.forEach((b,i)=>pressed(b,i===form));
    if(enter)view.enter(row);else view.request(row);
    changed=true;loading=performance.now();
  }
  function move(dx,dy,scale=1){
    camera.yaw-=dx*.008;
    camera.tilt=clamp(camera.tilt+dy*.006,.095,1.48);
    camera.zoom=clamp(camera.zoom*scale,.61,2.65);
    changed=true;
  }
  function toggleMotion(){
    animating=!animating;pressed(motion,animating);changed=true;
  }
  on('back',close);
  on('run',()=>{document.getElementById('play').click();worldClock();});
  el('speed').addEventListener('change',()=>window.__setSpeed(Number(el('speed').value)));
  for(const [i,b] of options.entries())b.addEventListener('click',()=>{
    if(i===form)return;
    form=i;age=32;trace=false;camera=fresh(form);replay(false);request();
  });
  on('grow',()=>{
    if(!growing&&age===32){age=0;trace=false;request();}
    nextStep=performance.now()+235;replay(!growing);
  });
  slider.addEventListener('input',()=>{
    age=Number(slider.value);replay(false);
    // Coalesce device-rate input to one build intent per visible frame.
    wanted='guide/'+form+'/'+age;scrubbing=true;
  });
  on('detail',()=>{if(displayed?.failed&&displayed.key===wanted)request();});
  on('motion',toggleMotion);
  on('prev',()=>select(site-1));on('next',()=>select(site+1));
  on('trace',()=>select(site,!trace));
  on('minus',()=>move(0,0,.83));on('plus',()=>move(0,0,1.2));
  on('reset',()=>{camera=fresh(form);changed=true;});
  canvas.addEventListener('keydown',e=>{
    switch(e.key){
      case 'ArrowLeft':move(-22,0);break;
      case 'ArrowRight':move(22,0);break;
      case 'ArrowUp':move(0,22);break;
      case 'ArrowDown':move(0,-22);break;
      case '+':case '=':move(0,0,1.16);break;
      case '-':move(0,0,.86);break;
      case 'Home':camera=fresh(form);changed=true;break;
      default:return;
    }
    e.preventDefault();e.stopPropagation();
  });
  canvas.addEventListener('wheel',e=>{
    e.preventDefault();move(0,0,Math.exp(clamp(-e.deltaY*.002,-.35,.35)));
  },{passive:false});
  let wasPair=false;
  const gap=()=>{
    const [a,b]=pointers.values();
    return Math.max(1,Math.hypot(a.x-b.x,a.y-b.y));
  };
  canvas.addEventListener('pointerdown',e=>{
    if(e.button!==0)return;
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,length:0,record:displayed});
    wasPair=pointers.size>1;
    try{canvas.setPointerCapture(e.pointerId);}catch{}
  });
  canvas.addEventListener('pointermove',e=>{
    const a=pointers.get(e.pointerId);if(!a)return;
    const dx=e.clientX-a.x,dy=e.clientY-a.y,before=pointers.size===2?gap():0;
    a.x=e.clientX;a.y=e.clientY;a.length+=Math.hypot(dx,dy);
    if(before)move(0,0,gap()/before);
    else if(pointers.size===1)move(dx,dy);
  });
  canvas.addEventListener('pointerup',e=>{
    const a=pointers.get(e.pointerId);pointers.delete(e.pointerId);
    if(!a||a.length>7||wasPair||a.record!==displayed)return;
    const r=canvas.getBoundingClientRect();
    const hit=view.pick((e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height);
    if(hit!==null)select(hit);
  });
  for(const ev of ['pointercancel','lostpointercapture'])canvas.addEventListener(ev,e=>pointers.delete(e.pointerId));
  const resizer=new ResizeObserver(()=>{needSize=true;});
  document.addEventListener('visibilitychange',()=>{last=0;changed=true;needSize=true;});
  function error(message){
    invalid=true;
    alert('The 3D view is unavailable. Return to your world to continue.');
    console.warn('Wildlife view',message);
  }
  function event(kind,message){
    if(kind==='lost'){displayed=null;invalid=true;alert('Waiting for graphics to return…');}
    if(kind==='restored'){
      invalid=false;
      if(visible){request(true);resize();}
    }
    if(kind==='prepared')changed=true;
    if(kind==='error')error(message);
  }
  function pose(row){
    return {site:Math.min(site,row.sites.length-1),trace,view:camera,
      seconds:elapsed,phase:elapsed/(row.form===1?1.95:1.37),breath:elapsed/3.1,
      drive:row.form===1?.86:row.body.age>=8?.82:0};
  }
  function paintWildlife(t){
    if(!visible)return;
    raf=requestAnimationFrame(paintWildlife);
    if(invalid||document.hidden)return;
    try{
      if(needSize)resize();
      const dt=last?clamp((t-last)/1000,0,.08):0;last=t;
      if(animating)elapsed+=dt;
      worldClock();
      // Finish showing the current scrub sample before submitting the
      // latest one. Constant input must not starve every worker reply.
      if(scrubbing&&!view.busy()){
        if(displayed?.key===wanted)scrubbing=false;
        else request();
      }
      if(growing&&t>=nextStep&&displayed?.key===wanted){
        age++;nextStep=t+235;
        if(age>=32){age=32;replay(false);}
        request();
      }
      if(changed||animating||displayed?.key!==wanted){
        changed=false;
        const painted=view.draw(pose);
        if(painted)installed(painted);
      }
      if(loading&&t-loading>700&&displayed?.key!==wanted){
        alert('Growing the surface…');loading=0;
      }
    }catch(e){error(e);}
  }
  function enter(){
    if(visible)return;
    view??=portrait(canvas,event);
    visible=true;serial++;worldText='';last=0;rateAt=0;invalid=view.info().lost;
    example=examples(G);
    el('detail').hidden=true;
    if(!invalid)request(true);
    resizer.observe(canvas);resize();worldClock();
    alert(invalid?'Waiting for graphics to return…':'Preparing wildlife…');pressed(motion,animating);replay(false);
    raf=requestAnimationFrame(paintWildlife);
    el('back').focus({preventScroll:true});
  }
  function leave(){
    if(!visible)return;
    visible=false;cancelAnimationFrame(raf);pointers.clear();
    resizer.disconnect();view.exit();displayed=null;wanted=null;
    example=null;scrubbing=false;
    delete canvas.dataset.record;replay(false);
  }
  return {enter,leave,info:()=>({...view?.info(),visible,serial,animating,growing,site:site+1,trace,
    form,age,wanted,displayed:displayed?.key,view:{...camera}})};
}
