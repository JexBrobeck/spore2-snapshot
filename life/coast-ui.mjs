// A camera shortcut and a read-only family card on the game canvas. The
// global bridge can be replaced by T43's camera command at the handoff.
import {observe,select,inheritance} from './subjects.mjs';
import {names,outline,season} from './nursery.mjs';
import {originOf} from './origins.mjs';
const byId=id=>document.getElementById(id);
let stage=byId('stage');
const ui=document.createElement('div');
ui.id='shore-camera';ui.hidden=true;
ui.innerHTML=`
  <button type="button" id="find-life" aria-label="Follow life on this planet">
    <svg aria-hidden="true" width="26" height="26" viewBox="0 0 32 32" fill="none">
      <path d="M3 12V7q0-4 4-4h5m8 0h5q4 0 4 4v5M3 20v5q0 4 4 4h5m8 0h5q4 0 4-4v-5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
      <path d="m8 16 6-6 7 1 4 5-7 7-5-1z" fill="#ffd17b"/>
      <path d="m8 16 9 1-3-7m3 7 8-1-7 7z" fill="#ad7446"/>
    </svg>
    <span>Follow life</span>
  </button>
  <section id="shore-card" aria-label="Shoreline family" hidden>
    <div id="shore-more" hidden>
      <p id="sh-inherited" role="status"></p>
      <div class="sh-samples">
        <figure><canvas width="300" height="126" id="sh-parent"></canvas><figcaption id="sh-then"></figcaption></figure>
        <figure><canvas width="300" height="126" id="sh-offspring"></canvas><figcaption id="sh-now"></figcaption></figure>
      </div>
      <p id="sh-flight"></p>
      <div id="sh-counts" aria-label="Surviving young by family"></div>
      <small id="sh-note">Session only. Loading a world starts a new family.</small>
    </div>
    <div class="sh-top">
      <button class="sh-step" id="sh-prev" aria-label="Previous resident">‹</button>
      <div class="sh-name">
        <span id="sh-gen"></span>
        <strong id="sh-title"></strong>
      </div>
      <button class="sh-step" id="sh-next" aria-label="Next resident">›</button>
      <button id="sh-family" aria-controls="shore-more" aria-expanded="false">Family</button>
      <button id="sh-out" aria-label="Return to orbit" title="Return to orbit">↗</button>
    </div>
    <p id="sh-status"></p>
    <div class="sh-meter"><i id="sh-elapsed"></i></div>
  </section>
  <p id="sh-warning" role="status" hidden></p>`;
(stage??document.body).append(ui);
const card=byId('shore-card'),more=byId('shore-more'),find=byId('find-life');
const title=byId('sh-title'),detail=byId('sh-status'),family=byId('sh-family');
const revision=byId('sh-gen'),bar=byId('sh-elapsed'),warning=byId('sh-warning');
const colors=['#007d79','#6754af','#cd5739'];
let inspected=null,tracking=null,requesting=false,handle=null,lastView=null,displayed=null;
let auto=new URLSearchParams(location.search).has('lineage'),warningTimer;
const entered=()=>!byId('welcome')||byId('welcome').hidden;
function warn(text){
  clearTimeout(warningTimer);warning.textContent=text;warning.hidden=false;
  warningTimer=setTimeout(()=>{warning.hidden=true;},4500);
}
function expanded(value){
  family.setAttribute('aria-expanded',String(value));more.hidden=!value;
  displayed=null;
}
function reset(){
  tracking=null;inspected=null;requesting=false;handle=null;displayed=null;
  const out=byId('sh-out');
  out.textContent='↗';out.title='Return to orbit';out.setAttribute('aria-label',out.title);
  stage?.classList.remove('following-life');
  card.hidden=true;find.hidden=false;expanded(false);
}
function leave(){
  if(inspected){reset();return;}
  if(!tracking&&!requesting)return;
  reset();window.__vis3d?.apply();
  find.focus({preventScroll:true});
}
function unavailable(){
  queueMicrotask(()=>{leave();warn('The 3D shoreline could not load. Your world is still running.');});
}
async function follow(){
  if(tracking||requesting)return;
  const p=window.__planet;
  if(!p||!(window.__habitats?.location(p)>=0)){
    warn('Follow life on a home world with an ice-free shore.');return;
  }
  if(window.__sheet&&stage?.classList.contains('ls-phone'))window.__sheet(null);
  requesting=true;
  try{
    const active=await window.__vis3d?.enable();
    if(!requesting||p!==window.__planet)return;
    if(!active){warn('Following life needs WebGL 2. Your world is still available.');return;}
    if(window.__sys().view!=='globe')setView('globe');
    tracking=p;displayed=null;find.hidden=true;warning.hidden=true;
    stage?.classList.add('following-life');
    window.__vis3d.apply();
    paint(observe(p));
    byId('sh-next').focus({preventScroll:true});
  }catch(e){console.warn('Shoreline camera unavailable',e);unavailable();}
  finally{requesting=false;}
}
function focus(p,v){
  return p&&p===tracking&&v==='globe'?window.__habitats.location(p):-1;
}
function controls(planet,v){
  // The frame can be constructed after boot and module evaluation.
  if(!stage&&(stage=byId('stage')))stage.append(ui);
  if(tracking&&(tracking!==planet||v!=='globe'||!window.__vis3d?.active())){
    reset();window.__vis3d?.apply();
  }
  if(inspected&&(planet!==inspected||v!=='close'||!window.__vis3d?.active()))reset();
  const hidden=!(v==='surface'||v==='globe'||(v==='close'&&inspected))||!entered()||window.__wildlife?.active();
  if(lastView!==hidden){lastView=hidden;ui.hidden=hidden;}
  if(!hidden&&auto&&window.__habitats?.location(planet)>=0){
    auto=false;follow();
  }
}
function profile(canvas,sample,color,rule,scale){
  const ctx=canvas.getContext('2d');
  if(!ctx)return;
  ctx.clearRect(0,0,300,126);ctx.lineCap='round';
  const project=([,x,y,z])=>[150+scale*(x+z*.33),67-scale*(y+z*.24)];
  for(const point of sample){
    const [parent,,,,mass,siteRule]=point,[x,y]=project(point);
    const [u,v]=parent===-1?[x-.1,y]:project(sample[parent]);
    ctx.strokeStyle=siteRule===rule?'#ca621e':color;
    ctx.lineWidth=Math.max(2,Math.cbrt(mass)*scale*.86);
    ctx.beginPath();ctx.moveTo(u,v);ctx.lineTo(x,y);ctx.stroke();
    ctx.fillStyle='#fdfaf0';ctx.beginPath();ctx.arc(x,y,1.5,0,Math.PI*2);ctx.fill();
  }
}
function comparison(v){
  const a=v.subject,f=v.frame;
  byId('sh-inherited').textContent=names[a.line]+' family · '+inheritance(a);
  const parent=a.ancestor?.points??[],now=outline(a.body);
  const scale=Math.min(6,...parent.concat(now).map(([,x,y,z])=>
    Math.min(132/(1+Math.abs(x+.33*z)),49/(1+Math.abs(y+.24*z)))));
  const locus=a.edit?.changed?a.edit.rule:-2;
  profile(byId('sh-parent'),parent,'#748c85',locus,scale);
  profile(byId('sh-offspring'),now,colors[a.line],locus,scale);
  byId('sh-parent').parentElement.hidden=!a.parent;
  byId('sh-then').textContent='Parent #'+a.parent+' · '+parent.length+' sites then';
  byId('sh-now').textContent=names[a.line]+' #'+a.id+' · '+now.length+' sites now';
  const birth=f.events.find(e=>e.kind==='birth'&&e.id===a.id);
  const n=birth?.tickets.find(t=>t.id===a.parent)?.eggs;
  const total=birth?.tickets.reduce((s,t)=>s+t.eggs,0);
  const single=n!==undefined?'Parent #'+a.parent+' could fund '+n+' of '+total+' possible eggs. ':'';
  const measured=f.last?f.last.temp+' °C · '+Math.round(a.intake/65536)+' energy taken in · '+Math.round(a.body.performance*100/65536)+'% performance.':'The first three adults have arrived.';
  byId('sh-flight').textContent=single+measured;
  const counts=byId('sh-counts'),recent=f.years.slice(-8);
  counts.replaceChildren();
  const line=document.createElement('span');
  line.textContent=recent.length?'Young each year':'No completed year yet';
  counts.append(line);
  for(const y of recent){
    const column=document.createElement('span');
    column.title='Year '+y.year+' · '+names.map((n,i)=>n+' '+y.young[i]).join(', ');
    column.setAttribute('aria-label',column.title);
    for(let i=0;i<3;i++)for(let j=0;j<y.young[i];j++){
      const dot=document.createElement('i');dot.style.background=colors[i];column.append(dot);
    }
    counts.append(column);
  }
}
function paint(v){
  if(!v||displayed===v)return;
  displayed=v;card.hidden=false;
  const {frame:f,subject:a}=v;
  const blocked=f.halt||v.locked;
  family.disabled=!a;
  byId('sh-prev').disabled=byId('sh-next').disabled=f.residents.length<2;
  if(!a){
    expanded(false);revision.textContent='Shoreline';title.textContent=f.halt||'No residents';
    detail.textContent=f.halt==='No survivors'?'The last family died out.':'This study is no longer advancing.';
    bar.style.transform='scaleX(0)';return;
  }
  const label=names[a.line];
  card.style.setProperty('--family',colors[a.line]);
  title.textContent=label+' #'+a.id;
  revision.textContent='Generation '+a.generation+(a.pending?' · preview':' · '+a.body.zones.length+' sites');
  let message=a.parent?inheritance(a):'Founder · Tap a branch to see where it grew';
  if(v.site!==null){
    const index=a.body.zones.findIndex(z=>z.path===v.site);
    const z=a.body.zones[index],o=originOf(z);
    message='Site '+index+' · '+(o.rule===null?'Seed tissue':'Rule '+(o.rule+1)+' at growth step '+o.step)+' · '+z.tissue.reduce((n,x)=>n+x,0)+' mass';
  }
  if(blocked)message=f.halt||'Deep time · Switch it off to resume the family';
  else if(a.body.shortfall)message='Short of supplies · '+Math.round(100*a.body.performance/65536)+'% performance';
  detail.textContent=message;
  bar.style.transform='scaleX('+((f.tick%season)/season)+')';
  if(!more.hidden)comparison(v);
}
function move(d){
  const target=tracking??inspected;
  if(!target)return;
  const v=observe(target),a=v?.frame.residents;
  if(!a?.length)return;
  const j=a.indexOf(v.subject);
  select(target,a[(j+d+a.length)%a.length].id);
  paint(observe(target));
}
function present(group,layer,camera,p){
  handle={group,layer,camera,p};
  if(tracking===p||inspected===p)paint(observe(p));
}
function pick(px,py){
  if(!handle||handle.p!==window.__planet)return false;
  const r=byId('map3d').getBoundingClientRect();
  const hit=handle.layer.pick(handle.camera,2*(px-r.left)/r.width-1,1-2*(py-r.top)/r.height);
  if(hit){
    if(!tracking){
      inspected=handle.p;find.hidden=true;ui.hidden=false;lastView=false;
      stage?.classList.add('following-life');
      const out=byId('sh-out');
      out.textContent='×';out.title='Close family card';out.setAttribute('aria-label',out.title);
    }
    expanded(true);paint(observe(handle.p));more.scrollTop=0;
  }
  return !!hit;
}
find.addEventListener('click',follow);
byId('sh-out').addEventListener('click',leave);
byId('sh-prev').addEventListener('click',()=>move(-1));
byId('sh-next').addEventListener('click',()=>move(1));
family.addEventListener('click',()=>{expanded(more.hidden);paint(observe(tracking??inspected));});
document.addEventListener('keydown',e=>{
  if(!(tracking||inspected)||e.defaultPrevented||e.key!=='Escape'||window.__wildlife?.active())return;
  if(!more.hidden)expanded(false);else leave();
});
byId('views')?.addEventListener('click',e=>{if(tracking&&e.target.closest('[data-v]'))leave();},true);
window.__shoreCamera=Object.freeze({controls,focus,follow,leave,pick,present,unavailable,
  release(group){if(handle?.group===group){handle=null;if(inspected)reset();}},active:()=>!!tracking});
