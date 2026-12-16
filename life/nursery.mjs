import {growthSource} from './programs.mjs';
import {appearance,familyAppearances} from './appearance.mjs';
import {capacity,inherit,word,streamVersion} from './heredity.mjs';

// A single shoreline population, three annual brood sites, parents and
// offspring together until year end. No legacy animal is counted twice.
// The legacy world supplies measured weather, never a fabricated resident.
export const season=48;
export const names=Object.freeze(['Shore','Current','Reef']);
const Q=65536,birthDays=[4,9,14],sum=a=>a.reduce((s,n)=>s+n,0);
const founder=[2048,30000*Q,12*Q],egg=[384,2600*Q,2*Q];
const limit=[2048,30000*Q,16*Q],zeros=()=>[0,0,0];
const give=(to,from)=>{for(let i=0;i<3;i++)to[i]+=from[i];};
const debit=(to,from)=>{
  if(from.some((v,i)=>v>to[i]))throw Error('unfunded reservation');
  for(let i=0;i<3;i++)to[i]-=from[i];
};
const positive=n=>Number.isSafeInteger(n)&&n>=0;
const stores=b=>[b.stock,b.energy,b.water];
const byId=(a,b)=>a.id-b.id;

// Integer largest remainders. Unused shares (full stores) leave with the
// outgoing tide. A body's assay never takes another actor's unused share.
function divide(total,candidates){
  const weight=sum(candidates.map(c=>c.weight));
  if(!weight||!total)return;
  let left=total;
  for(const c of candidates){
    const n=total*c.weight;
    if(!Number.isSafeInteger(n))throw RangeError('supply intermediate');
    const f=Math.floor(n/weight);
    c.share=f;c.rem=n-f*weight;left-=f;
  }
  for(const c of candidates.slice().sort((a,b)=>b.rem-a.rem||a.id-b.id)){
    if(!left)break;
    c.share++;left--;
  }
}

// Exchange outside the centre intercepts more of the moving water. Saturate
// with finite transport tissue. Only previously paid sites can feed.
// The units are model parameters, not measured biological constants.
export function capture(body,current){
  let area=0,transport=0;
  for(const {tissue,pos} of body.zones){
    const reach=Math.min(24,Math.abs(pos[current])+Math.abs(pos[1]));
    area+=tissue[4]*(16+reach);transport+=tissue[3];
  }
  const flow=Math.min(32+transport,Math.floor(144*area/(640+area)));
  return 1+Math.floor(flow*body.performance/Q);
}

// One-way forcing. Quantize once when crossing from the floating-point
// climate into this study. No camera, renderer time or page RNG is read.
export function weather(p,k){
  const whole=(x,lo,hi)=>Math.max(lo,Math.min(hi,Math.round(x)));
  const temp=whole(p.Ts[k],-100,100);
  const ice=whole(p.ice[k]*256,0,256);
  const green=whole(p.veg[k]*256,0,256);
  const wet=p.elev[k]<0?256:whole(p.soil[k]*256,0,256);
  const cloud=whole(p.cloud[k]*256,0,256);
  const current=p.curU[Math.floor(k/p.W)]<0?0:2;
  const light=256-Math.floor(cloud/2);
  const open=p.life&&p.p.ocean>0?256-ice:0;
  const available=Math.floor((64+wet+green)*open/256);
  return {temp,wet,ice,green,current,delta:Math.min(30,1+Math.floor(Math.abs(21-temp)/4)),
    supply:[Math.floor(available*3/4),Math.floor(available*light/36)*Q,available*256]};
}

// Pick a single reproducible, inhabited coastal cell. Prefer a temperate
// lowland shore where surface plants can share the view. No reselection on
// subsequent climate changes or when the player moves the camera.
export function shoreline(p){
  if(!p.life||!(p.p.ocean>0))return -1;
  let chosen=-1,best=-Infinity;
  for(let k=p.W;k<p.N-p.W;k++){
    const land=p.elev[k]>=0;
    const x=k%p.W;
    if(!land||p.ice[k]>=0.5||p.Ts[k]<1||p.Ts[k]>39)continue;
    if(![k-p.W,k+p.W,k+(x?-1:p.W-1),k+(x===p.W-1?1-p.W:1)].some(j=>p.elev[j]<0))continue;
    const score=Math.round(240*p.veg[k]+128*p.soil[k]-Math.abs(p.Ts[k]-21)*6-p.elev[k]/30);
    if(score>best){best=score;chosen=k;}
  }
  return chosen;
}

// Compact paid shape at one specific event. Keep only each living child's
// direct parent at that birth. Viewing a chart never adds to the archive.
export function outline(body){
  const indices=new Map();
  return body.zones.map((z,i)=>{
    indices.set(z.path,i);
    const path=z.path.split('.');
    return [z.parent===null?-1:indices.get(z.parent),...z.pos,sum(z.tissue),
      z.parent===null?-1:Number(path.at(-2))];
  });
}

export function nursery({G,world,region,mutation=true,reverse=false,trace=null,propose=inherit}){
  if(!Number.isSafeInteger(world)||!positive(region)||G.Q!==Q)throw RangeError('world key');
  const founders=names.map((_,i)=>G.compile(growthSource(i)));
  const pool=zeros(),input=zeros(),out=zeros(),spent=zeros();
  const census={births:0,proposed:0,rejected:0,near:0,empty:0,changed:0,
    deaths:0,retired:0,activations:0,returns:0};
  let tick=0,epoch=0,halt=null,active=[],reserved=[],last=null;
  const events=[],years=[];
  const key=(epoch,slot)=>JSON.stringify([world,region,epoch,slot]);
  const ordered=a=>reverse?a.slice().reverse():a;
  const emit=e=>{events.push(e);if(events.length>36)events.shift();};
  function reserve(slot,generation,line,parent,program,edit,share,saved=null,ancestor=null){
    const id=generation*3+slot+1;
    if(!positive(id)||id>2147483647)throw RangeError('resident id');
    const item={id,slot,generation,line,parent,program,edit,ancestor,identity:key(generation,slot),
      reservation:key(epoch,slot),share:share.slice(),saved};
    if(reserved.some(a=>a.reservation===item.reservation)||active.some(a=>a.id===id))
      throw Error('duplicate reservation');
    give(pool,item.share);reserved.push(item);
  }
  for(let i=0;i<3;i++){
    give(input,founder);reserve(i,0,i,null,founders[i],null,founder);
  }
  function accounts(b){
    return [b.stock+b.debris+sum(G.contents(b)),b.energy+b.construction+b.upkeep+b.heat,b.water+b.vapour];
  }
  function materialize(r){
    const {share,saved,...info}=r;
    if(saved)return {...info,body:saved};
    const body=G.create(info.program,info.id,...share);
    // Founders arrive mature and fully charged to the opening balance.
    // No prehistory, ancestors or local climate observations are inferred.
    if(!info.generation)for(let i=0;i<32;i++)G.step(body,info.program,5);
    return {...info,body};
  }
  function promote(){
    if(!reserved.length)return;
    const draw=zeros();
    for(const r of reserved)give(draw,r.share);
    debit(pool,draw);
    let live;
    try{live=reserved.map(materialize);}
    catch(e){give(pool,draw);throw e;}
    active.push(...live);active.sort(byId);reserved=[];
    census.activations+=live.length;
    if(trace)trace('promotion',structuredClone(live));
  }
  function feed(w){
    give(input,w.supply);
    const incoming=w.supply.slice();
    const candidates=ordered(active).map(a=>({id:a.id,actor:a,
      weight:capture(a.body,w.current),got:zeros()}));
    // Freeze intake capacities for everyone before any resident grows.
    for(let i=0;i<3;i++){
      for(const c of candidates)c.share=0;
      divide(w.supply[i],candidates);
      for(const c of candidates){
        const grant=Math.min(c.share,limit[i]-stores(c.actor.body)[i]);
        c.got[i]=grant;incoming[i]-=grant;
      }
    }
    give(out,incoming);
    for(const c of candidates){
      const a=c.actor,b=a.body,[mass,energy,water]=c.got;
      b.stock+=mass;b.energy+=energy;b.water+=water;
      a.intake=energy;a.weight=c.weight;
      G.step(b,a.program,w.delta);
      if(b.capHits)throw Error('admitted program exceeded capacity');
    }
  }
  function retire(a,reason){
    const b=a.body;
    give(out,[b.stock+b.debris+sum(G.contents(b)),b.energy,b.water]);
    give(spent,[0,b.construction+b.upkeep+b.heat,b.vapour]);
    if(reason==='loss')census.deaths++;
    else census.retired++;
    emit({tick,kind:reason,id:a.id,line:a.line,generation:a.generation,damage:b.damage});
    epoch++;
  }
  function breed(slot,year){
    const generation=year+1;
    const draw=n=>word(world,region,generation,slot,n);
    const tickets=ordered(active).filter(a=>a.generation===year).map(a=>{
      const b=a.body;
      // Tickets are whole affordable eggs after growth and maintenance.
      const paid=Math.min(...stores(b).map((value,i)=>Math.floor(value/egg[i])));
      return {id:a.id,eggs:Math.floor(paid*b.performance/Q)};
    }).sort(byId);
    const total=sum(tickets.map(t=>t.eggs));
    if(!total){
      census.empty++;emit({tick,slot,generation,kind:'empty',tickets});return;
    }
    const roll=draw(0);
    let selected=Math.floor(roll*total/4294967296);
    const winner=tickets.find(t=>(selected-=t.eggs)<0);
    const parent=active.find(a=>a.id===winner.id);
    const {source,edit}=mutation?propose(parent.program,draw):{source:parent.program,edit:null};
    const cap=capacity(source);
    census.proposed++;
    if(cap.sites>=116||source.rules.length>=44)census.near++;
    if(cap.reject){
      census.rejected++;
      emit({tick,kind:'technical',generation,slot,reason:cap.reject,edit});
      if(census.rejected*100>census.proposed)halt='Growth limit reached';
      return;
    }
    const program=source===parent.program?source:G.compile(source);
    const b=parent.body,remaining=stores(b);
    debit(remaining,egg);
    // The parent's stores leave once, before a pending body can appear.
    [b.stock,b.energy,b.water]=remaining;
    epoch++;reserve(slot,generation,parent.line,parent.id,program,edit,egg,null,{age:b.age,points:outline(b)});
    const child=reserved.at(-1);
    census.births++;if(edit?.changed)census.changed++;
    emit({tick,kind:'birth',slot,id:child.id,parent:parent.id,line:child.line,
      generation,roll,tickets,edit});
  }
  function transfer(year){
    const parents=active.filter(a=>a.generation===year),young=active.filter(a=>a.generation>year);
    const tally=actors=>names.map((_,i)=>actors.filter(a=>a.line===i).length);
    years.push({year:year+1,parents:tally(parents),young:tally(young),
      residents:young.map(a=>({id:a.id,parent:a.parent,line:a.line,zones:a.body.zones.length,
        mass:sum(G.contents(a.body)),heat:a.body.heat,damage:a.body.damage,edit:a.edit}))});
    if(years.length>20)years.shift();
    for(const a of parents)retire(a,'retirement');
    // The annual boundary returns the young and their exact obligations to
    // the cohort. The next scheduled visit restores each identity only once.
    epoch++;active=[];
    for(const a of young){
      reserve(a.slot,a.generation,a.line,a.parent,a.program,a.edit,accounts(a.body),a.body,a.ancestor);
      census.returns++;
    }
  }
  function totals(){
    const balance=pool.slice();
    for(const a of active)give(balance,accounts(a.body));
    give(balance,out);give(balance,spent);
    return {count:reserved.length+active.length,balance,input:input.slice(),pool:pool.slice(),
      out:out.slice(),spent:spent.slice()};
  }
  function check(){
    const t=totals();
    if(t.count!==3+census.births-census.deaths-census.retired||t.count>6||
       t.balance.some((v,i)=>!positive(v)||v!==t.input[i])||
       [...pool,...out,...spent].some(v=>!positive(v)))throw Error('unbalanced nursery');
    return t;
  }
  function step(w){
    if(halt)return false;
    if(!Array.isArray(w.supply)||w.supply.length!==3||
      !w.supply.every((v,i)=>positive(v)&&v<=[1000000,2147483647,2147483647][i])||
      !positive(w.delta)||w.delta>255||![0,2].includes(w.current))throw RangeError('climate tape');
    const year=Math.floor(tick/season),day=tick%season+1;
    promote();tick++;last={...w,supply:w.supply.slice()};
    feed(w);
    for(const a of active)if(a.body.dead)retire(a,'loss');
    active=active.filter(a=>!a.body.dead);
    const slot=birthDays.indexOf(day);
    if(slot>=0)breed(slot,year);
    if(day===season)transfer(year);
    if(!check().count)halt='No survivors';
    return true;
  }
  function state(){
    return structuredClone({streamVersion,world,region,tick,epoch,halt,last,census,input,out,spent,
      active,reserved,pool,events,years});
  }
  function view(){
    // Snapshot only. A projection cannot spend, allocate an identity, resolve
    // a brood site or modify a body through the returned object.
    const show=(a,pending)=>({id:a.id,slot:a.slot,generation:a.generation,line:a.line,
      parent:a.parent,identity:a.identity,reservation:a.reservation,pending,edit:a.edit,ancestor:a.ancestor,
      body:a.body,look:appearance(a.program),intake:a.intake??0});
    const residents=[...active.map(a=>show(a,false)),...reserved.map(r=>show(materialize(r),true))];
    return structuredClone({world,region,tick,epoch,halt,last,census,residents,years,events});
  }
  const abundance=()=>reserved.length+active.length;
  // A detached regional census. Do not develop a reserved body just to
  // count it. Transfer moves each resident between these sets exactly once.
  function counts(){
    const n=names.map(()=>0);
    for(const a of active)n[a.line]++;
    for(const r of reserved)n[r.line]++;
    return n;
  }
  const looks=()=>familyAppearances(active,reserved);
  return Object.freeze({step,state,view,totals,check,abundance,counts,looks,revision:()=>tick});
}
