// T44. Local edits to the instructions that run in LifeGrowth. The renderer
// sees their paid results and does not participate in inheritance.
export const streamVersion=1;

// Counter-addressed 32-bit stream. A missed breeding site, a projection or
// a different traversal order never changes a later site's draws.
export function word(world,region,year,slot,channel){
  let h=0x6d2b79f5;
  for(const n of [streamVersion,world,region,year,slot,channel]){
    h=Math.imul(h^(n>>>0),0x9e3779b1);
    h^=h>>>16;h=Math.imul(h,0x7feb352d);
    h^=h>>>15;h=Math.imul(h,0x846ca68b);h^=h>>>16;
  }
  return h>>>0;
}
const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v));

// For the three founders and their descendants, buds use one or two sites
// and all actions have a single age. Count every possible site assuming all
// growth is funded and there are no collisions. Field 0 never changes here.
// Field 1 is emitted on the old graph and inherited on the NEXT interval.
// This is deliberately conservative for unexpressed edits.
export function capacity(source){
  if(source.rules.length>48)return {reject:'rules',sites:0};
  const byAge=Array.from({length:64},()=>[]);
  for(const r of source.rules){
    if(r.age[0]!==r.age[1]||!byAge[r.age[0]])return {reject:'intervals',sites:0};
    if(r.depth>4||r.depth===4&&r.effect[0]==='bud')return {reject:'depth',sites:0};
    if(!['single','mirror'].includes(r.pattern[0])||
       !['emit','bud','thicken','route'].includes(r.effect[0])||
       r.effect[0]==='emit'&&r.effect[1]!==1)throw RangeError('unsupported nursery grammar');
    if(r.effect[0]==='emit'||r.effect[0]==='bud')byAge[r.age[0]].push(r);
  }
  const sites=[{d:0,f:source.seed.field,next:0}];
  for(const actions of byAge){
    if(!actions.length)continue;
    const n=sites.length;
    for(let i=0;i<n;i++){
      const a=sites[i],value=a.next;
      for(const r of actions){
        if(r.depth!==a.d||a.f<r.field[0]||a.f>r.field[1])continue;
        if(r.effect[0]==='emit')a.next=clamp(a.next+r.effect[2],0,255);
        else for(let copy=0;copy<(r.pattern[0]==='mirror'?2:1);copy++){
          sites.push({d:a.d+1,f:value,next:0});
          if(sites.length>128)return {reject:'zones',sites:sites.length};
        }
      }
    }
  }
  return {reject:null,sites:sites.length};
}

export function inherit(program,draw){
  // One proposal per birth. One in eight copies the parent unchanged.
  // Draw indices stay fixed even if a branch of the code does not use one.
  if(draw(1)%8===0)return {source:program,edit:null};
  const eligible=[];
  program.rules.forEach((r,i)=>{if(r.effect[0]==='bud')eligible.push(i);});
  if(!eligible.length)return {source:program,edit:null};
  const rule=eligible[draw(2)%eligible.length],old=program.rules[rule];
  const r=structuredClone(old),e=r.effect,axis=draw(4)%3;
  const sign=draw(5)&1?1:-1;
  let kind,before,after;
  const option=draw(3)%12;
  if(option<5){
    kind='reach';
    before=e[1].slice();
    // Redirect one growth axis in local units. Mirror groups stay intact.
    const delta=sign*(2+draw(6)%5);
    e[1][axis]=clamp(e[1][axis]+delta,-24,24);
    if(!e[1].some(Boolean))e[1][axis]=sign;
    after=e[1].slice();
  }else if(option<8){
    kind='growth';
    before=e[2];
    e[2]=clamp(e[2]+sign*(1+draw(6)%2),1,6);
    if(before===1&&e[2]===1)e[2]=2;
    after=e[2];
  }else if(option<10){
    kind='tissue';
    const m=e[3],available=m.flatMap((n,i)=>n?[i]:[]);
    const from=available[draw(6)%available.length],to=(from+1+draw(7)%7)%8;
    const n=Math.min(m[from],1+draw(8)%3);
    before=m.slice();m[from]-=n;m[to]+=n;after=m.slice();
  }else if(option===10){
    kind='timing';before=r.age[0];after=clamp(before+sign*(1+draw(6)%3),0,31);
    r.age=[after,after];
  }else{
    kind='branching';before=r.pattern.slice();
    const axes=e[1].flatMap((n,i)=>n?[i]:[]);
    r.pattern=before[0]==='mirror'?['single']:['mirror',axes[draw(6)%axes.length]];
    after=r.pattern.slice();
  }
  // A clipped edit can be neutral. Record it, never resample it.
  const rules=program.rules.slice();rules[rule]=r;
  const changed=JSON.stringify(before)!==JSON.stringify(after);
  return {source:{seed:program.seed,rules},edit:{kind,rule,before,after,changed}};
}
