'use strict';
const T=require('../lib'), L=require('../../lives'), F=require('../../folk'), C=require('../../culture');
const open=()=>T.openFixture('mature.s2w.txt').cur;
const person=(p,i=0)=>F.person(p,p.settlements[0],i);
const follow=p=>L.follow(p,person(p));
const stamp=(p,omit=false)=>{
  const s=p.snapshot();
  if(omit){delete s.lives;delete s.lifeSeq;}
  return JSON.stringify(p.rs)+'/'+T.Saves.hash({x:s});
};
function advance(p,n){
  for(let i=0;i<n;)if(p.step()!==false)i++;
}
function purity(p,route){
  const before=stamp(p), ref=T.roundTrip(p);
  route(p);
  const same=stamp(p)===before;
  advance(p,48);advance(ref,48);
  return [same,stamp(p)===stamp(ref)];
}
function skill(sp,id,loss=null){
  const known=new Set(Object.keys(sp.skills)), r=C.check(sp,id,known);
  if(known.has(id))return {state:'known',quality:sp.skills[id].q,loss};
  if(sp.learning?.id===id)return {state:'developing',progress:sp.learning.prog,loss};
  return r.ok?{state:'available',loss}:{state:'blocked',why:r.why,loss};
}
function yearly(p,suppress=false){
  const real=L.year;let calls=0,eligible=false,progress=false;
  L.year=(world,seats)=>{
    const life=world.lives[0], last=life.last;
    const ready=life.alive&&world.year>last&&(world.p.geo||0)<=30;
    calls++;
    if(!suppress)real(world,seats);
    if(ready){eligible=true;progress=life.last===world.year&&life.last>last;}
  };
  let n=0;
  try{while(n<144&&!eligible){advance(p,1);n++;}}
  finally{L.year=real;}
  return {n,calls,eligible,progress};
}
function run(check){
  for(const mutant of [false,true]){
    const p=open();follow(p);const r=yearly(p,mutant);
    check(3,mutant?'reject suppressed annual':'autonomous year',r.eligible&&r.progress!==mutant,r);
  }
  let p=open();
  const pop=q=>JSON.stringify(q.settlements.map(s=>[s.id,s.size,s.hh,s.homes]));
  const before=pop(p);follow(p);
  check(4,'follow preserves settlement records',before===pop(p));
  p.settlements[0].size++;
  check(4,'reject population creation',before!==pop(p));
  const sp=open().animals.find(a=>a.skills?.pottery);
  check(5,'known takes precedence',skill(sp,'tools').state==='known');
  const contrast={...sp,skills:{...sp.skills},learning:null,grasp:.25};
  delete contrast.skills.pottery;
  const blocked=skill(contrast,'pottery');
  check(5,'low grasp capability contrast',blocked.state==='blocked'&&blocked.why.includes(C.NEEDS.hands.fail),blocked);
  contrast.grasp=sp.grasp;
  check(5,'eligible',skill(contrast,'pottery').state==='available');
  contrast.learning={id:'pottery',prog:.2};
  check(5,'developing',skill(contrast,'pottery').progress===.2);
  for(const [name,route] of [
    ['browse',q=>{L.byId(q,q.lives[0].id);C.check(sp,'pottery',new Set(Object.keys(sp.skills)));}],
    ['write',q=>q.settlements[0].size++],
    ['spoken',q=>L.spoken(q,q.lives[0],'where')]]){
    p=open();follow(p);
    const r=purity(p,route);
    check(8,name,r.every(v=>v===(name==='browse')),r);
  }
  p=open();let ref=open();
  const f=person(p), first=L.follow(p,f);
  check(9,'allowed writes only',!!first&&stamp(p,true)===stamp(ref,true));
  const repeated=q=>{const old=stamp(q),l=L.follow(q,{...f});return l?.id===first.id&&old===stamp(q);};
  check(9,'re-represented repeat',repeated(p));
  for(let i=1;i<=3;i++){
    const r=yearly(p);advance(ref,r.n);
    check(9,'matched annual '+i,r.eligible&&r.progress&&stamp(p,true)===stamp(ref,true),r);
    if(i===1){
      p=T.roundTrip(p);ref=T.roundTrip(ref);
      check(9,'repeat after reload',repeated(p));
      const dup=T.roundTrip(p);dup.lives.push({...dup.lives[0]});
      const unique=q=>q.lives.filter(l=>l.key===f.key).length===1;
      check(9,'reject duplicate after reload',unique(p)&&!unique(dup));
    }
  }
  p=open();
  for(let i=0;i<L.MAXLIVE;i++)L.follow(p,person(p,i));
  const atCap=stamp(p);
  check(9,'refusal is inert',p.lives.length===L.MAXLIVE&&!L.follow(p,person(p,90))&&atCap===stamp(p));
  p=open();const original=stamp(p,true);
  const badFollow=q=>{q.rand();follow(q);};
  badFollow(p);check(9,'reject RNG draw',original!==stamp(p,true));
}
module.exports={run,skill,purity};
if(require.main===module)run((id,name,ok,data)=>{
  console.log(id,ok?'PASS':'FAIL',name,JSON.stringify(data||''));
  if(!ok)process.exitCode=1;
});
