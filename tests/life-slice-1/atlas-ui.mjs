import {stage} from './atlas-stage.mjs';
import {founders,threshold,limit} from './descent.mjs';

const G=globalThis.LifeGrowth;
const $=id=>document.getElementById(id);
const all=q=>Array.from(document.querySelectorAll(q));
const show=(id,visible)=>$(id).toggleAttribute('hidden',!visible);
const pressed=(control,on)=>control.setAttribute('aria-pressed',String(!!on));
const say=(id,s)=>{$(id).textContent=s;};
const sum=xs=>xs.reduce((a,b)=>a+b,0);
const fmt=n=>Math.round(n).toLocaleString('en-US');
const amount=(n,s)=>n+' '+s+(n===1?'':'s');
const pad=n=>String(n).padStart(2,'0');
const palette=['#6d827c','#719f8d','#ca9b45','#a45f3b','#389799','#c7b173','#815c69','#227260'];
const axis=['forward','vertical','sideways'];
const canvas=$('view'),links=$('links');
const state={variant:0,age:32,mode:'intact',path:null,generation:0,gap:118,seed:1,slot:0,parent:false};
let view,worker,inline,online=false,watchdog,requested=0,busy=false,waiting=null,backend='worker';
let record=null,index=0,trace=false,preferred=null,playing=false,playTimer=0;
let started=performance.now(),disposed=false;

function button(label,fn,title){
  const b=document.createElement('button');b.textContent=label;b.onclick=fn;
  if(title)b.setAttribute('aria-label',title);
  return b;
}
function fail(error){
  say('message',error);show('message',true);
  show('busy',false);stop();
  canvas.dataset.error=error;
}
function post(){
  if(busy||!waiting||disposed||(worker&&!online))return;
  const packet=waiting;waiting=null;busy=true;
  if(worker){
    try{worker.postMessage(packet);return;}
    catch(e){fallback(packet);return;}
  }
  setTimeout(async()=>{
    try{
      inline??=(await import('./atlas-builder.mjs')).atlasBuilder(G);
      receive({id:packet.id,result:inline(packet.input)});
    }catch(e){receive({id:packet.id,error:e.message});}
  },0);
}
function fallback(packet){
  if(!worker&&backend==='inline')return;
  clearTimeout(watchdog);worker?.terminate();worker=null;
  busy=false;backend='inline';
  if(!waiting&&packet)waiting=packet;
  if(!waiting)request();else post();
}
function request(){
  show('label-hover',false);
  const small=Math.min(innerWidth,innerHeight)<=540;
  waiting={id:++requested,input:{...state,small}};
  show('busy',true);
  canvas.setAttribute('aria-busy','true');
  post();
}
function receive({id,result,error}){
  busy=false;
  if(disposed)return;
  if(id!==requested){post();return;}
  canvas.setAttribute('aria-busy','false');
  show('busy',false);
  if(error){fail('The study paused. '+error);return;}
  try{
    const t=performance.now();
    const {body,trial,sites,input}=result;
    let chosen;
    if(trial){
      state.generation=trial.generation;
      chosen=sites.findIndex(r=>r.rule===trial.child.edit.rule);
    }else if(preferred){
      chosen=body.zones.findIndex(z=>z.path===preferred);
      if(chosen<0)chosen=sites.length-1;
    }else{
      chosen=body.zones.findIndex(z=>z.tissue[7]>1);
      if(chosen<0)chosen=sites.length-1;
      preferred=body.zones[chosen].path;
    }
    index=Math.max(0,chosen);
    const same=trial?sites.filter(r=>r.rule===trial.child.edit.rule).map(r=>r.index):null;
    const selection=trial&&same.length===0?-1:index;
    view.display(result,selection,trace);
    record=result;
    if(!trial)state.path=body.zones[index].path;
    if(!view.metrics().invalid)show('message',false);
    delete canvas.dataset.error;
    refresh();
    const done=performance.now();
    const info=view.metrics();
    Object.assign(canvas.dataset,{
      ready:'true',id:String(id),backend,variant:input.variant,age:body.age,sites:body.zones.length,
      tier:result.mesh.tier,generation:trial?.generation||0,subject:trial?(input.parent?trial.source.id:trial.child.id):'founder',
      timing:JSON.stringify({...result.timing,apply:done-t,first:canvas.dataset.first?undefined:done-started}),
      metrics:JSON.stringify(info)
    });
    canvas.dataset.first??=String(done-started);
    if(playing){
      if(input.age>=32||trial)stop();
      else playTimer=setTimeout(()=>seek(state.age+1,false),Math.max(55,177-result.timing.total));
    }
  }catch(e){console.error(e);fail('Could not display the specimen. '+e.message);}
}

function connections(){
  links.replaceChildren();
  if(!trace||!record)return;
  const {sites,trial}=record;
  const route=sites[index],rule=trial?trial.child.edit.rule:route.rule;
  const pts=sites.map(row=>view.project(row.index));
  const parts=[];
  function node(name,attrs){
    const el=document.createElementNS('http://www.w3.org/2000/svg',name);
    for(const [key,value] of Object.entries(attrs))el.setAttribute(key,value);
    parts.push(el);
  }
  for(const row of sites){
    if(row.parent===null)continue;
    const p=pts[row.parent],q=pts[row.index];
    const on=row.rule===rule;
    node('line',{x1:p.x,y1:p.y,x2:q.x,y2:q.y,stroke:on?'#fefbd9':'#132f2e',
      'stroke-width':on?2.1:1.3,'stroke-opacity':on?.94:.46});
  }
  for(const row of sites.slice().sort((a,b)=>Number(a.index===index)-Number(b.index===index))){
    const q=pts[row.index],focus=row.index===index&&row.rule===rule,same=row.rule===rule;
    const color=focus?record.cut?'#fc7343':'#ffbf49':same?'#56e1ec':'#f9f8ed';
    if(focus||same)node('circle',{cx:q.x,cy:q.y,r:focus?12:9,fill:'none',stroke:'#ffffee','stroke-width':1.65});
    node('circle',{cx:q.x,cy:q.y,r:focus?7:same?5.6:3.25,fill:color,stroke:'#123e37','stroke-width':1.45});
  }
  links.append(...parts);
}
function redraw(){
  connections();
  if(view)canvas.dataset.metrics=JSON.stringify(view.metrics());
}
function traceOn(on){
  trace=on;pressed($('trace'),trace);
  pressed($('focus-rule'),trace);
  $('focus-rule').querySelector('span').textContent=trace?'Hide growth trace':'Trace this rule';
  if(record){
    const trial=record.trial;
    const noBirth=trial&&!record.sites.some(s=>s.rule===trial.child.edit.rule);
    view.select(noBirth?-1:index,trace);redraw();
  }
}
function choose(i){
  if(!record||busy||record.trial||!record.sites[i])return;
  stop();
  preferred=record.body.zones[i].path;
  state.path=preferred;
  if(state.mode!=='intact'){
    state.mode='intact';trace=true;request();return;
  }
  index=i;traceOn(true);anatomy();
}
function anatomy(){
  const {body,sites,input,edit,cut,diff}=record;
  const row=sites[index],z=body.zones[index],seed=row.rule===null;
  const n=1+row.shared.length;
  canvas.dataset.site=index+1;canvas.dataset.path=z.path;
  say('source',founders[input.variant]+'  /  Authored founder');
  say('title','Site '+pad(index+1));
  say('birth',seed?'The starting site supplies the first growth signals.':
    'Grew from site '+(row.parent+1)+' at step '+row.step+'.');
  say('rule',seed?'Seed tissue':'Rule '+(row.rule+1));
  say('copies',seed?'Root':amount(n,'site'));
  const repeated=n-row.siblings.length-1;
  const explanation=seed?'The root has no parent. Follow a branch to see which rule made it.':
    row.siblings.length?
      row.siblings.length===1&&!repeated?'These two sites grew as a mirrored pair. Varying their rule can move both.':
      'This rule grew '+(row.siblings.length+1)+' copies together.'+(repeated?' It also ran at other sites.':''):
      repeated?'The same instruction grew branches at '+n+' different parents.':
      'This instruction has grown a single site so far.';
  say('origin',explanation);
  const peers=$('peers');peers.replaceChildren();
  if(row.parent!==null)peers.append(button('↑ '+(row.parent+1),()=>choose(row.parent),'Parent site '+(row.parent+1)));
  for(const i of [index,...row.shared].sort((a,b)=>a-b)){
    const b=button('Site '+(i+1),()=>choose(i));
    if(i===index)b.className='here';
    pressed(b,i===index);peers.append(b);
  }
  if(n===1&&row.children.length){
    const j=row.children[0];
    peers.append(button('↓ '+(j+1),()=>choose(j),'First child site '+(j+1)));
  }
  say('units',amount(sum(z.tissue),'unit'));
  $('bar').replaceChildren();$('tissues').replaceChildren();
  z.tissue.forEach((count,i)=>{
    if(!count)return;
    const segment=document.createElement('i');
    segment.style.setProperty('--color',palette[i]);segment.style.flex=count;
    $('bar').append(segment);
    const line=document.createElement('div'),dot=document.createElement('i'),b=document.createElement('b');
    line.className='tissue';dot.className='swatch';dot.style.setProperty('--color',palette[i]);
    b.textContent=count;line.append(dot,document.createTextNode(G.tissues[i]),b);$('tissues').append(line);
  });
  $('prev-site').disabled=sites.length<2;$('next-site').disabled=sites.length<2;
  $('extend').disabled=seed;
  $('cut').disabled=!cut&&sum(z.tissue)<=1;
  pressed($('extend'),!!edit);pressed($('cut'),!!cut);
  show('restore',!!(edit||cut));
  const changes=diff.changed.length+diff.added.length+diff.removed.length;
  const heat=record.heat-record.baseHeat;
  if(edit){
    say('explain','Rule '+(edit.rule+1)+' moved its '+axis[edit.axis]+' offset from '+edit.from+' to '+edit.to+
      '. Regrowth changed '+amount(changes,'site')+' including any dependent branches. '+(record.cost===0?'Construction cost stayed the same.':'Construction cost changed by '+fmt(record.cost/G.Q)+'.'));
  }else if(cut){
    say('explain',amount(cut.amount,'unit')+' of '+G.tissues[cut.tissue]+' moved from site '+(index+1)+' to debris. The rule stayed intact. '+
      (heat===0?'Heat loss stayed the same.':'Heat loss '+(heat>0?'rose':'fell')+' by '+Math.abs(heat/G.Q).toFixed(2)+' per step.'));
  }else say('explain',seed?'You can cut tissue here. Select a branch to vary its birth rule.':
    'Vary the inherited instruction to regrow the body, or cut tissue from this site alone.');
}
function describeEdit(edit){
  const name=edit.field==='offset'?axis[edit.axis]+' offset':edit.field==='amount'?'growth amount':G.tissues[edit.axis]+' per unit';
  return name[0].toUpperCase()+name.slice(1)+' changed from '+edit.from+' to '+edit.to+'.';
}
function setGapOptions(){
  const d=threshold[state.variant];
  const options=[[0,'None'],[5,'Mild'],[d,'Edge'],[d+1,'Colder'],[255,'Extreme']];
  $('gap').replaceChildren(...options.map(([value,name])=>new Option(name+' · '+value,value)));
  $('gap').value=String(state.gap);
}
function trialNotes(){
  const {trial:t,input,diff}=record;
  delete canvas.dataset.site;delete canvas.dataset.path;
  const {source,child}=t,subject=input.parent?source:child;
  say('trial-name',founders[input.variant]+' lineage');
  say('which',subject.id?'Individual '+subject.id:'Founder');
  say('generation','Generation '+t.generation);
  $('back').disabled=t.generation<=1;
  $('gap').value=String(t.gap);$('seed').value=String(t.seed);
  say('survived',t.survived+' of '+t.members.length+' survived');
  const brood=$('brood');brood.replaceChildren();
  for(const row of t.members){
    const b=button(String(row.slot+1),()=>browse(t.generation,row.slot),
      'Offspring '+(row.slot+1)+', individual '+row.id+(row.result.dead?', died':', survived'));
    b.className=row.result.dead?'dead':'';
    pressed(b,row.id===child.id);brood.append(b);
  }
  say('locus','Rule '+(child.edit.rule+1));
  say('chance',child.result.dead?'Died at step '+child.result.age:'Survived');
  $('chance').classList.toggle('failed',child.result.dead);
  pressed($('focus-rule'),trace);
  $('focus-rule').querySelector('span').textContent=trace?'Hide growth trace':'Trace this rule';
  const from=source.id?'Parent '+source.id:'Founder';
  say('delta',from+' → offspring '+child.id+'. '+describeEdit(child.edit));
  const n=diff.added.length+diff.removed.length+diff.changed.length;
  say('effect',n?amount(n,'site')+' differed at step 32.':"The edit didn't change a site by step 32.");
  const left=source.result,right=child.result;
  $('result').replaceChildren();
  const rows=[['At exposure end',source.id?'Parent':'Founder','Offspring'],
    ['Energy left',fmt(left.energy/G.Q),fmt(right.energy/G.Q)],
    ['Heat lost',fmt(left.heat/G.Q),fmt(right.heat/G.Q)],
    ['Build cost',fmt(left.construction/G.Q),fmt(right.construction/G.Q)],
    ['Upkeep',fmt(left.upkeep/G.Q),fmt(right.upkeep/G.Q)]];
  const axes=[2,4];
  if(child.edit.field==='mix'&&!axes.includes(child.edit.axis))axes.push(child.edit.axis);
  for(const i of axes){
    const tissue=G.tissues[i];
    rows.push([tissue[0].toUpperCase()+tissue.slice(1),left.tissue[i],right.tissue[i]]);
  }
  for(const [j,row] of rows.entries()){
    const tr=document.createElement('tr');
    for(const [i,value] of row.entries()){
      const cell=document.createElement(!i||!j?'th':'td');cell.textContent=value;
      if(i===(input.parent?1:2))cell.className='active';
      tr.append(cell);
    }
    $('result').append(tr);
  }
  const last=t.halt;
  $('next').disabled=!!last||t.generation>=limit;
  const reason=last==='extinct'?'No survivors. Try a milder exposure or a new seed.':
    last==='complete'?'Trial complete after 12 generations. Revisit the family below.':
    last==='technical limit'?'Trial stopped at a technical limit.':'Each survivor has the same chance to become a parent.';
  say('stop',reason);
  $('chain').replaceChildren();
  for(const a of t.chain){
    const label=a.id?'Gen. '+a.generation+'  ·  Individual '+a.id+'  ·  Rule '+(a.edit.rule+1):'Authored founder';
    const b=button(label,()=>a.id?browse(a.generation,a.slot):browse(1,t.chain.at(-2).slot,true));
    $('chain').append(b);
  }
  const count=document.createElement('p');
  count.textContent=t.attempts+' proposals · '+t.rejected+' rejected · '+t.nearCap+' near a limit';
  $('chain').append(count);
}
function refresh(){
  const {trial,body,input,mesh}=record;
  const mode=!!trial;
  pressed($('trace'),trace);pressed($('inheritance'),mode);pressed($('development'),!mode);
  pressed($('parent'),input.parent);pressed($('child'),!input.parent);
  for(const b of all('[data-variant]'))pressed(b,+b.dataset.variant===input.variant);
  for(const id of ['play','timeline','anatomy'])show(id,!mode);
  for(const id of ['compare','trial'])show(id,mode);
  show('quality',mesh.tier!=='focus');
  say('quality',mesh.tier==='branches'?'Branch view · same individual':'Reduced detail · same individual');
  say('counts',amount(body.zones.length,'site')+' · '+fmt(sum(G.contents(body)))+' mass');
  $('age').value=body.age;say('step',body.age);
  $('tip').querySelector('span').textContent=mode?'Drag to turn · Compare family':'Drag to turn · Tap a site';
  if(mode)trialNotes();else anatomy();
  redraw();
}

function stop(){
  clearTimeout(playTimer);playing=false;
  show('play-icon',true);show('pause-icon',false);
  $('play').setAttribute('aria-label','Replay growth');$('play').title='Replay growth';
}
function seek(age,manual=true){
  if(manual)stop();
  state.mode='intact';state.age=age;
  $('age').value=age;say('step',age);
  request();
}
function play(){
  if(playing){stop();return;}
  if(state.generation)return;
  playing=true;
  show('play-icon',false);show('pause-icon',true);
  $('play').setAttribute('aria-label','Pause growth');$('play').title='Pause growth';
  seek(state.age>=32?0:state.age+1,false);
}
function browse(generation,slot=0,parent=false){
  stop();
  Object.assign(state,{mode:'intact',generation,slot,parent,age:32,path:null});
  request();
}
function changeMode(trial){
  stop();trace=false;preferred=null;
  document.querySelector('.sheet').scrollTop=0;
  browse(trial?1:0);
}
function changeVariant(v){
  if(state.variant===v)return;
  state.variant=v;state.gap=threshold[v];preferred=null;trace=false;
  setGapOptions();browse(state.generation?1:0);
}
function act(mode){
  if(!record||record.trial||busy)return;
  stop();trace=true;
  state.mode=state.mode===mode?'intact':mode;
  state.path=record.body.zones[index].path;
  preferred=state.path;request();
}
function bind(){
  $('development').onclick=()=>{if(state.generation)changeMode(false);};
  $('inheritance').onclick=()=>{if(!state.generation)changeMode(true);};
  for(const b of all('[data-variant]'))b.onclick=()=>changeVariant(+b.dataset.variant);
  $('trace').onclick=$('focus-rule').onclick=()=>traceOn(!trace);
  $('in').onclick=()=>{view.move(0,0,1.18);redraw();};
  $('out').onclick=()=>{view.move(0,0,1/1.18);redraw();};
  $('reset').onclick=()=>{view.reset();redraw();};
  $('age').oninput=e=>seek(+e.target.value);
  $('play').onclick=play;
  $('extend').onclick=()=>act('extend');$('cut').onclick=()=>act('wound');
  $('restore').onclick=()=>act('intact');
  $('prev-site').onclick=()=>choose((index+record.sites.length-1)%record.sites.length);
  $('next-site').onclick=()=>choose((index+1)%record.sites.length);
  $('gap').onchange=e=>{state.gap=+e.target.value;browse(1);};
  $('seed').onchange=e=>{state.seed=+e.target.value;browse(1);};
  $('restart').onclick=()=>browse(1);
  $('back').onclick=()=>browse(Math.max(1,state.generation-1));
  $('next').onclick=()=>{if(!busy&&!record.trial.halt)browse(state.generation+1);};
  $('parent').onclick=()=>browse(state.generation,state.slot,true);
  $('child').onclick=()=>browse(state.generation,state.slot,false);
  $('help').onclick=()=>{stop();$('notes').showModal();};
  $('got-it').onclick=$('close').onclick=()=>$('notes').close();
  $('notes').onclick=e=>{
    const box=$('notes').getBoundingClientRect();
    if(e.target===$('notes')&&(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom))$('notes').close();
  };
  canvas.onkeydown=e=>{
    const action={ArrowLeft:[-14,0],ArrowRight:[14,0],ArrowUp:[0,14],ArrowDown:[0,-14],
      '+':[0,0,1.12],'=':[0,0,1.12],'-':[0,0,1/1.12]}[e.key];
    if(action){e.preventDefault();view.move(...action);redraw();}
    else if(e.key==='Home'){e.preventDefault();view.reset();redraw();}
    else if(e.key===' '){e.preventDefault();play();}
  };
  const pointers=new Map();
  let hover=0;
  function cancelHover(){
    cancelAnimationFrame(hover);hover=0;show('label-hover',false);
  }
  function pointAt(e){
    if(!record||busy||state.generation||playing||e.pointerType!=='mouse')return;
    cancelAnimationFrame(hover);
    hover=requestAnimationFrame(()=>{
      const r=canvas.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
      const hit=view.pick(x,y);
      if(hit===null){show('label-hover',false);return;}
      const row=record.sites[hit];
      say('label-hover','Site '+(hit+1)+(row.rule===null?' · Seed':' · Rule '+(row.rule+1)));
      const label=$('label-hover');show('label-hover',true);
      label.style.left=Math.max(6,Math.min(x+14,r.width-label.offsetWidth-6))+'px';
      label.style.top=Math.max(5,y-42)+'px';
    });
  }
  canvas.onpointerleave=cancelHover;
  const span=()=>{
    const [a,b]=pointers.values();
    return b?Math.max(1,Math.hypot(a.x-b.x,a.y-b.y)):1;
  };
  let moved=false;
  canvas.onpointerdown=e=>{
    if(e.button!==0)return;
    cancelHover();
    if(!pointers.size)moved=false;else moved=true;
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY});
  };
  canvas.onpointermove=e=>{
    const p=pointers.get(e.pointerId);if(!p){pointAt(e);return;}
    const before=span();
    const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;
    if(Math.hypot(p.x-p.sx,p.y-p.sy)>5)moved=true;
    if(!moved)return;
    if(pointers.size===1)view.move(dx,dy);
    else view.move(0,0,span()/before);
    redraw();
  };
  canvas.onpointerup=e=>{
    if(!pointers.has(e.pointerId))return;
    pointers.delete(e.pointerId);
    if(!moved&&!pointers.size&&!state.generation){
      const rect=canvas.getBoundingClientRect();
      const hit=view.pick(e.clientX-rect.left,e.clientY-rect.top);
      if(hit!==null)choose(hit);
    }
  };
  canvas.onpointercancel=canvas.onlostpointercapture=e=>{pointers.delete(e.pointerId);};
  canvas.addEventListener('wheel',e=>{
    if(e.ctrlKey||e.deltaY===0)return;
    e.preventDefault();view.move(0,0,Math.exp(-e.deltaY*.0012));redraw();
  },{passive:false});
  canvas.addEventListener('atlas-status',({detail})=>{
    if(detail==='lost'){
      stop();show('message',true);say('message','Restoring the 3D view…');
    }else{
      if(record)show('message',false);
      redraw();
    }
  });
  const observer=new ResizeObserver(()=>{view.resize();redraw();});
  observer.observe(canvas);
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden)stop();else{view.resize();redraw();}
  });
  window.addEventListener('pagehide',e=>{
    stop();
    if(!e.persisted){
      disposed=true;clearTimeout(watchdog);worker?.terminate();observer.disconnect();view.dispose();record=null;
    }
  });
}
try{
  view=stage(canvas);bind();setGapOptions();
  if(new URLSearchParams(location.search).has('inline'))backend='inline';
  else try{
    worker=new Worker(new URL('./atlas-worker.mjs',import.meta.url),{type:'module'});
    watchdog=setTimeout(()=>fallback(),6500);
    worker.onmessage=e=>{
      if(e.data.loaded){clearTimeout(watchdog);online=true;post();}
      else receive(e.data);
    };
    worker.onerror=e=>{e.preventDefault();fallback();};
    worker.onmessageerror=()=>fallback();
  }catch{backend='inline';}
  request();
}catch(e){fail('Could not open the 3D study. '+e.message);}
