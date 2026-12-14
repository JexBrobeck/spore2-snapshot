// Isolated inheritance study. Development, individual damage and selection
// are deliberately separate. Only a frozen program passes to a descendant.
// The fresh starting budgets here come from the experiment, never the game.
import {growthSource} from '../../life/programs.mjs';
import {genealogy} from '../../life/origins.mjs';

export const founders=Object.freeze(['Shore','Current','Reef']);
export const threshold=Object.freeze([118,9,143]);
export const brood=8,limit=12;
const stock=2048,energy=30000,water=50;
const sum=a=>a.reduce((s,x)=>s+x,0);

function integer(x,lo,hi){
  if(!Number.isSafeInteger(x)||x<lo||x>hi)throw RangeError('trial value out of range');
  return x;
}

export function develop(G,program,step=32,gap=5,id=1){
  integer(step,0,64);integer(gap,0,255);
  const b=G.create(program,id,stock,energy*G.Q,water*G.Q);
  for(let age=0;age<step&&!b.dead;age++)G.step(b,program,age<32?5:gap);
  return b;
}

// Change one numeric argument of one birth instruction. A mirror's
// direction is encoded only once. The interpreter emits the whole group.
export function revise(G,program,rule,field,axis,value){
  const original=program.rules[rule]?.effect;
  if(!Number.isInteger(rule)||original?.[0]!=='bud')throw RangeError('birth instruction required');
  const edit=structuredClone(program);
  const e=edit.rules[rule].effect;
  let from;
  if(field==='offset'){
    integer(axis,0,2);from=e[1][axis];e[1][axis]=integer(value,-256,256);
  }else if(field==='amount'){
    from=e[2];e[2]=integer(value,1,32);
  }else if(field==='mix'){
    integer(axis,0,7);from=e[3][axis];e[3][axis]=integer(value,0,255);
  }else throw RangeError('unknown argument');
  if(value===from)throw RangeError('unchanged argument');
  const genome=G.compile(edit);
  return {program:genome,edit:{rule,field,axis,from,to:value}};
}

// An explicit, repeatable player intervention, separate from the random
// trial. Extend the mirrored axis or the largest displacement at that site.
export function extend(G,program,site){
  const rule=site.rule,entry=program.rules[rule];
  if(entry?.effect[0]!=='bud')throw RangeError('select a bud');
  const vector=entry.effect[1];
  const axis=entry.pattern[0]==='mirror'?entry.pattern[1]:
    vector.map(Math.abs).indexOf(Math.max(...vector.map(Math.abs)));
  const from=vector[axis],to=from+(from<0?-3:3);
  return revise(G,program,rule,'offset',axis,to);
}

// Cut one material at the end of this step. Leave one mass unit so local
// attribution stays possible. The result is a snapshot, never a genome.
export function wound(G,body,path){
  const copy=structuredClone(body);
  const z=copy.zones.find(s=>s.path===path);
  if(!z)throw RangeError('site absent');
  const tissue=z.tissue;
  const i=tissue[7]?7:tissue.indexOf(Math.max(...tissue));
  const amount=Math.min(tissue[i],sum(tissue)-1);
  if(amount<1)throw RangeError('no spare tissue');
  G.release(copy,z,i,amount);
  return {body:copy,cut:{path,tissue:i,amount}};
}

export function differences(parent,child){
  const before=new Map(parent.zones.map(z=>[z.path,z]));
  const added=[],changed=[];
  for(const z of child.zones){
    const old=before.get(z.path);
    if(!old)added.push(z.path);
    else if(JSON.stringify(old)!==JSON.stringify(z))changed.push(z.path);
    before.delete(z.path);
  }
  return {added,changed,removed:[...before.keys()]};
}

export function snapshot(G,{variant,age=32,path,mode='intact',program,compare}){
  const base=program??G.compile(growthSource(variant));
  const intact=develop(G,base,age);
  const sites=genealogy(intact);
  const which=intact.zones.findIndex(z=>z.path===path);
  if(which<0&&mode!=='intact')throw RangeError('selected site absent');
  const selected=which>=0?which:0;
  let body=intact,edit=null,cut=null;
  if(mode==='extend'){
    const alt=extend(G,base,sites[selected]);
    body=develop(G,alt.program,age);
    edit=alt.edit;
  }else if(mode==='wound'){
    ({body,cut}=wound(G,intact,intact.zones[selected].path));
  }else if(mode!=='intact')throw RangeError('unknown intervention');
  const ref=compare?develop(G,compare,age):intact;
  const diff=differences(ref,body);
  return {body,sites:body===intact?sites:genealogy(body),diff,edit,cut,
    heat:G.flux(G.contents(body),5).heat,baseHeat:G.flux(G.contents(ref),5).heat,
    cost:body.construction-ref.construction};
}

// Counter-based draws. The same attempt receives the same random numbers
// when revisited or compared under a different exposure. No view, score,
// material name, death count or render admission affects the random tape.
function word(seed,attempt,lane){
  let h=(seed^Math.imul(attempt,0x9e3779b9)^Math.imul(1+lane,0xa511e9b3))>>>0;
  h=Math.imul(h^(h>>>16),0x7feb352d);
  h=Math.imul(h^(h>>>15),0x846ca68b);
  return (h^(h>>>16))>>>0;
}
function proposed(G,parent,tape){
  const pick=(i,n)=>Math.floor(tape[i]*n/4294967296);
  const choices=[];
  for(const [index,r] of parent.program.rules.entries())if(r.effect[0]==='bud')choices.push(index);
  const rule=choices[pick(1,choices.length)];
  const e=parent.program.rules[rule].effect;
  const field=['offset','offset','amount','mix','mix'][pick(2,5)];
  const axis=field==='mix'?pick(3,8):field==='offset'?pick(3,3):null;
  const sign=pick(4,2)?1:-1;
  const delta=field==='amount'?1:1+pick(5,3);
  let value;
  if(field==='offset'){
    const v=e[1];
    value=v[axis]+sign*delta;
    if(Math.abs(value)>256||(!value&&v.every((c,i)=>i===axis||!c)))value=v[axis]-sign*delta;
  }else if(field==='amount'){
    value=e[2]+sign;
    if(value<1||value>32)value=e[2]-sign;
  }else{
    const mix=e[3];
    value=mix[axis]+sign*delta;
    if(value<0||value>255||sum(mix)-mix[axis]+value===0)value=mix[axis]-sign*delta;
  }
  return revise(G,parent.program,rule,field,axis,value);
}

function measure(G,program,gap,id){
  const b=develop(G,program,64,gap,id);
  const tissue=G.contents(b);
  if(sum(tissue)+b.stock+b.debris!==stock||
     b.construction+b.heat+b.upkeep+b.energy!==energy*G.Q||b.water+b.vapour!==water*G.Q)
    throw Error('unbalanced trial');
  return {age:b.age,dead:b.dead,energy:b.energy,heat:b.heat,construction:b.construction,
    upkeep:b.upkeep,tissue,sites:b.zones.length,mass:sum(tissue),capHits:b.capHits,
    stock:b.stock,debris:b.debris,water:b.water,vapour:b.vapour};
}

// The founder is a source of the initial inherited program. Its 64-step record
// is a reference. Only the broods undergo selection.
export function startTrial(G,variant,gap=threshold[variant],seed=1){
  integer(variant,0,founders.length-1);integer(gap,0,255);integer(seed,0,0xffffffff);
  const program=G.compile(growthSource(variant));
  const founder={id:0,parent:null,edit:null,program,result:measure(G,program,gap,0)};
  return {variant,gap,seed,generation:0,records:[founder],members:[0],
    parents:[0],attempts:0,nearCap:0,rejected:[],halt:null};
}

export function advance(G,trial){
  if(trial.halt||!trial.parents.length||trial.generation>=limit)throw RangeError('trial finished');
  const {seed,gap,records,parents}=trial;
  const next={...trial,generation:trial.generation+1,records:[...records],members:[],parents:[],
    rejected:[...trial.rejected]};
  for(let slot=0;slot<brood;slot++){
    const attempt=++next.attempts;
    const tape=Array.from({length:6},(_,lane)=>word(seed,attempt,lane));
    const parent=records[parents[Math.floor(tape[0]*parents.length/4294967296)]];
    const {program,edit}=proposed(G,parent,tape);
    const id=next.records.length;
    const result=measure(G,program,gap,id);
    if(program.rules.length>=44||result.sites>=116)next.nearCap++;
    const row={id,generation:next.generation,attempt,slot,parent:parent.id,program,edit,tape,result};
    if(result.capHits){
      next.rejected.push({attempt,parent:parent.id,tape,edit,reason:'growth cap'});
      if(next.rejected.length*100>next.attempts){next.halt='technical limit';break;}
      continue;
    }
    next.records.push(row);next.members.push(id);
    if(!result.dead)next.parents.push(id);
  }
  if(!next.halt&&!next.parents.length)next.halt='extinct';
  if(!next.halt&&next.generation===limit)next.halt='complete';
  return next;
}
