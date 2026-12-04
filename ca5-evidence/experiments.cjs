'use strict';
const fs=require('node:fs');
const path=require('node:path');
const {execFileSync}=require('node:child_process');
const {createHash}=require('node:crypto');
const root=path.resolve('bl-main');
const pin=execFileSync('git',['-C',root,'rev-parse','HEAD'],{encoding:'utf8'}).trim();
if(pin!=='5011a3cdb8b1c3cf463a0aa8e23e1f124cb43ad5'||process.env.GAME||execFileSync('git',['-C',root,'status','--porcelain'],{encoding:'utf8'}).trim())throw Error('Base checkout mismatch');
const {S,Saves,openFixture}=require(path.join(root,'tests/lib.js'));
const C=require(path.join(root,'culture.js'));
const Ledger=require(path.join(root,'ledger.js'));
const log=(tag,result)=>console.log(tag,JSON.stringify(result));
const fixture=name=>openFixture(name+'.s2w.txt');
const selection=process.argv[2];
const capture=(tag,run)=>{if(selection&&selection!==tag)return;try{log(tag,run());}catch(e){log(tag+' GAP',e.stack);}};
const fp=p=>Saves.hash({x:Object.fromEntries(Object.entries(p.snapshot()).filter(([k])=>k!=='stageMs'))});
log('environment',{pin,node:process.version,fixtures:Object.fromEntries(['mature','wartorn'].map(n=>[n,createHash('sha256').update(fs.readFileSync(path.join(root,'tests/fixtures',n+'.s2w.txt'))).digest('hex')]))});

capture('TECH-T1',()=>{
  const p0=fixture('wartorn').cur;
  const candidates=sp=>C.SKILLS.filter(sk=>!sp.skills[sk.id]&&C.check(sp,sk.id,new Set(Object.keys(sp.skills))).ok&&p0.canWork(sp,sk.id));
  const person=p0.animals.find(sp=>sp.skills.language&&candidates(sp).length>=2);
  if(!person)throw Error('No speaking lineage has two eligible projects');
  const [a,b]=candidates(person).map(sk=>sk.id);
  const result=[];
  for(const [label,from,to,mode] of [['A-to-B',a,b,'idea'],['B-to-A',b,a,'idea'],['same-A',a,a,'idea'],['same-B',b,b,'idea'],['natural-switch',a,b,'natural'],['invalid-lineage',a,b,'reject'],['known-skill-fallback',a,'language','idea']]){
    const p=fixture('wartorn').cur, sp=p.animals.find(v=>v.id===person.id), inactive=from===a?b:a;
    sp.learning={id:from,prog:0.37};sp.progress={[inactive]:0.61};
    const state=()=>structuredClone({learning:sp.learning,progress:sp.progress,rs:p.rs});
    const before=state();
    let response;
    if(mode==='natural'){
      while(p.stepIndex()%Math.max(1,Math.round(10/p.yearStep()))!==sp.id%Math.max(1,Math.round(10/p.yearStep())))p.year+=p.yearStep();
      const original=p._pickByNeed;
      p._pickByNeed=function(who,choices,...args){return who===sp?choices.find(choice=>choice.id===to)||original.call(this,who,choices,...args):original.call(this,who,choices,...args);};
      try{p.growCulture();}finally{delete p._pickByNeed;}
      response={selected:sp.learning?.id};
    }else response=p.teach(mode==='reject'?-1:sp.id,to,'tell','idea');
    result.push({label,from,to,before,response,after:state()});
  }
  return {id:person.id,projects:[a,b],result};
});

capture('CL-010 design',()=>{
  return [true,false].map(protect=>{
    const p=fixture('mature').cur;
    if(p.animals.length!==12)throw Error('Expected twelve fixture lineages');
    if(protect)for(const sp of p.animals)sp.peopleOf={id:-1,name:'Scratch protection control'};
    const before=p.animals.map(sp=>sp.id), k=p.elev.findIndex(e=>e<=0);
    const out=p.designAnimalAt(k,0,{},'herb');
    return {protect,before,out,after:p.animals.map(sp=>sp.id),record:p.deadLines?.chain.at(-1),rng:p.rs};
  });
});

capture('CL-010 split',()=>{
  return [false,true].map(connect=>{
    const p=fixture('mature').cur, parent=p.animals.find(sp=>sp.skills.language);
    const first=p.settlements.find(st=>st.sp===parent.id);
    const other=p.settlements.find(st=>st.sp===parent.id&&st.id!==first.id);
    if(!other)throw Error('Missing second town');
    const district=structuredClone(other), home=structuredClone(first);
    home.size=1000;district.size=100;
    district.k=home.k%p.W+((Math.floor(home.k/p.W)+20)%p.H)*p.W;
    parent.cover[district.k]=0.3;
    p.settlements=[home,district];p.routes=connect?[{a:home.k,b:district.k}]:[];
    const sum=sp=>sp.cover.reduce((a,b)=>a+b,0);
    const state=()=>({towns:p.settlements.map(s=>({id:s.id,sp:s.sp,k:s.k,size:s.size})),animals:p.animals.length,cover:sum(parent),pop:parent.pop,rs:structuredClone(p.rs)});
    const before=state();
    p.splitPeoples();
    const cutoff=structuredClone(p.cutoff);
    p.year+=49;p.splitPeoples();
    const at49=state();
    p.year++;p.splitPeoples();
    const final=state(), daughter=p.animals.find(sp=>sp.peopleOf?.id===parent.id&&sp.born===p.year);
    return {connect,before,cutoff,at49,final,daughter:daughter&&{id:daughter.id,cover:sum(daughter),pop:daughter.pop},sumCover:final.cover+(daughter?sum(daughter):0),sumPop:final.pop+(daughter?.pop||0)};
  });
});

capture('CL-010 ordinary evolution',()=>{
  const line=S.ALINES.findIndex(x=>x.id==='tail');
  return [
    {count:11,eligible:false,gain:false,rare:true},
    {count:12,eligible:true,gain:false,rare:true},
    {count:12,eligible:false,gain:false,rare:true},
    {count:12,eligible:true,gain:false,rare:false},
    {count:12,eligible:true,gain:true,rare:false}
  ].map(cfg=>{
    const p=fixture('mature').cur, par=p.animals[0];
    p.animals=p.animals.slice(0,cfg.count);
    p.settlements=[];
    const k=p.elev.findIndex(e=>e<=0);
    if(k<0)throw Error('Sea site missing');
    const L=Object.fromEntries(S.ALINES.map(l=>[l.id,0]));
    const real=p.makeAnimal({tOpt:p.Tmean[k],tW:14},L,'herb',null);
    const savedId=p._spId;
    Object.assign(par,{L,land:false,diet:'herb',g:real.g,wits:1,grasp:0.3,share:0.2});
    p.p.geo=0;p.p.mutRate=1;p.artMut[k]=1;
    p.animTot.fill(0);p.animTot[k]=0.25;
    let victim;
    for(const [i,sp] of p.animals.entries()){
      sp.land=false;sp.cover.fill(0);sp.suit.fill(0.4);
      sp.low=0;sp.share=0.1;sp.wits=1;sp.grasp=0.3;sp.born=p.year-100;
      if(i===1&&cfg.eligible){victim=sp;sp.wits=0;sp.share=cfg.rare?0.005:0.04;}
    }
    par.cover[k]=0.25;
    const random=[(k+0.5)/p.N,0,0.5,...Array(8).fill(0.5),...(cfg.gain?[0.1,(line+0.5)/S.ALINES.length,0.1]:[0.5,0.5])];
    let draws=0,candidate=null,suitCalls=0;
    const make=p.makeAnimal;
    p.rand=()=>{draws++;return random.length?random.shift():0.5;};
    p.makeAnimal=function(...args){candidate=make.apply(this,args);return candidate;};
    p.animalSuit=sp=>{suitCalls++;sp.suit.fill(1);};
    const before=p.animals.map(a=>a.id);
    p.evolveAnimals();
    const after=p.animals.map(a=>a.id);
    return {cfg,before,after,victim:victim?.id,candidate:candidate&&{id:candidate.id,tail:candidate.L.tail,placed:candidate.cover[k]},savedId,draws,suitCalls,archive:p.deadLines?.chain.at(-1)};
  });
});

const townView=p=>p.settlements.map(t=>({
  id:t.id,born:t.born,k:t.k,sp:t.sp,size:t.size,target:t.target,tier:t.tier,recordedLand:t.land,
  radius:Math.round(Math.min(7,2+Math.sqrt(Math.max(0,t.size||0))/30))
}));
function footprint(p,t){
  const sp=p.animals.find(a=>a.id===t.sp), cells=[];
  if(!sp)return {cells,food:0};
  let food=0;
  for(let dy=-t.radius;dy<=t.radius;dy++)for(let dx=-t.radius;dx<=t.radius;dx++){
    if(dx*dx+dy*dy>t.radius*t.radius)continue;
    const j=Math.floor(t.k/p.W)+dy;
    if(j<0||j>=p.H)continue;
    const k=j*p.W+(t.k%p.W+dx+p.W)%p.W;
    if((p.elev[k]>0)!==sp.land)continue;
    cells.push(k);
    food+=Math.min(2,(p.npp[k]||(sp.land?0:p.plank[k]))/0.5);
  }
  const qualities=Object.fromEntries(['farming','seafarm','herding','pottery','wheel'].map(k=>[k,sp.skills[k]?.q||0]));
  return {cells,food,qualities,cFood:sp.cFood,social:sp.social,cover:sp.cover[t.k]};
}
const events=(p,id)=>Ledger.entries(p).filter(e=>e.id>id).filter(e=>['founded','abandoned'].includes(e.k));
const lastId=p=>Ledger.entries(p).at(-1)?.id||0;
const views=p=>{
  const assigned=new Map(), plots=new Map();
  for(let k=0;k<p.N;k++)if(p.owner[k]){
    const id=p.settlements[p.owner[k]-1]?.id;
    if(!assigned.has(id))assigned.set(id,[]);
    assigned.get(id).push(k);
  }
  const towns=townView(p).map(t=>{
    const disk=footprint(p,t);
    for(const k of disk.cells)plots.set(k,(plots.get(k)||0)+1);
    return {...t,...disk,assigned:assigned.get(t.id)||[],full:!!t.target&&t.size>=0.85*t.target};
  });
  return {animals:p.animals.length,animalPop:p.animals.reduce((n,sp)=>n+(sp.pop||0),0),towns,
    sharedFoodTiles:[...plots.values()].filter(n=>n>1).length};
};

function foundingObservation(p,event){
  const st=p.settlements.find(t=>t.id===event.t), sp=p.animals.find(a=>a.id===event.p);
  if(!st||!sp)return null;
  const existing=p.settlements.filter(t=>t!==st);
  const parents=existing.filter(t=>t.sp===sp.id&&t.target&&t.size>=0.85*t.target);
  const close=(a,b,dx,dy,strict)=>{
    const di=Math.abs(a%p.W-b%p.W), dj=Math.abs(Math.floor(a/p.W)-Math.floor(b/p.W)), x=Math.min(di,p.W-di);
    return strict ? x<dx&&dj<dy : x<=dx&&dj<=dy;
  };
  const storage=['farming','herding','seafarm','pottery'].some(k=>sp.skills[k]);
  const counts={suitableCoverAndHabitat:0,steadyFoodOrStorage:0,withinFullParentRange:0,freeOfExistingTown:0};
  for(let k=0;k<p.N;k++){
    if(sp.cover[k]<0.12||(p.elev[k]>0)!==sp.land||p.elev[k]<-300)continue;
    counts.suitableCoverAndHabitat++;
    const rel=p.nppM?.[k]>0?1-Math.sqrt(Math.max(0,p.nppV[k]))/p.nppM[k]:0.5;
    if(!storage&&rel<0.8)continue;
    counts.steadyFoodOrStorage++;
    if(parents.length&&!parents.some(t=>close(t.k,k,10,7,false)))continue;
    counts.withinFullParentRange++;
    if(!existing.some(t=>close(t.k,k,5,4,true)))counts.freeOfExistingTown++;
  }
  return {town:st.id,people:sp.id,existing:existing.length,storage,counts,
    fullParents:parents.map(t=>t.id),fullParentsNearSite:parents.filter(t=>close(t.k,st.k,10,7,false)).map(t=>t.id)};
}
capture('GROW-T1',()=>['mature','wartorn'].map(name=>{
  const p=fixture(name).cur,q=fixture(name).cur,traces=[],founding=[];
  const add=Ledger.add;
  Ledger.add=function(world,kind,event){
    if(world===p&&kind==='founded')founding.push(foundingObservation(p,event));
    return add.call(this,world,kind,event);
  };
  p.sliced=q.sliced=false;
  for(const key of ['growSettlements','growCivil']){
    const original=p[key];
    p[key]=function(...args){
      const before=views(p), marker=lastId(p), foundAt=founding.length;
      const result=original.apply(p,args);
      traces.push({stage:key,year:p.year,before,after:views(p),events:events(p,marker),founding:founding.slice(foundAt)});
      return result;
    };
  }
  try{p.runYears(3);}finally{delete p.growSettlements;delete p.growCivil;Ledger.add=add;}
  q.runYears(3);
  return {name,pace:p.p.geo,control:{instrumented:fp(p),untouched:fp(q)},traces};
}));

capture('GROW-T2',()=>{
  const conditions=[
    {label:'full',size:950,limit:1,pace:1,site:true,competitor:false},
    {label:'below-threshold',size:5,limit:1,pace:1,site:true,competitor:false},
    {label:'no-site',size:950,limit:1,pace:1,site:false,competitor:false},
    {label:'competing-lineage',size:950,limit:1,pace:1,site:true,competitor:true},
    {label:'149-towns',size:950,limit:149,pace:1,site:true,competitor:false},
    {label:'150-towns',size:950,limit:150,pace:1,site:true,competitor:false},
    {label:'history-pace',size:950,limit:1,pace:10,site:true,competitor:false}
  ];
  return conditions.map(cfg=>{
    const p=fixture('mature').cur, sp=p.animals.find(a=>a.skills.language&&a.land);
    const base=p.settlements.find(t=>t.sp===sp.id);
    const i=base.k%p.W,j=Math.floor(base.k/p.W);
    const land=(x,y)=>y>=0&&y<p.H&&(p.elev[y*p.W+((x+p.W)%p.W)]>0);
    const near=[];
    for(let dy=-7;dy<=7;dy++)for(let dx=-10;dx<=10;dx++){
      if((Math.abs(dx)>=5||Math.abs(dy)>=4)&&land(i+dx,j+dy))near.push((j+dy)*p.W+(i+dx+p.W)%p.W);
    }
    if(!near.length)throw Error('No controlled founding site');
    p.p.geo=cfg.pace;p.npp.fill(0.55);
    sp.cover.fill(0);sp.cover[base.k]=0.5;
    if(cfg.site)for(const k of near)sp.cover[k]=0.5;
    p.animals=[sp];
    const donor={...base,size:cfg.size,vigor:1,dike:0};
    p.settlements=[donor];
    if(cfg.competitor){
      const rival=structuredClone(sp);rival.id=++p._spId;rival.name='Control competitor';
      p.animals.push(rival);
    }
    const occupied=new Set([donor.k,...near]);
    for(let k=0;p.settlements.length<cfg.limit&&k<p.N;k++){
      if(occupied.has(k)||p.elev[k]<=0)continue;
      sp.cover[k]=0.05;
      p.settlements.push({...donor,id:++p._stId,k,size:5,target:0});
    }
    const measure=()=>({donor:townView(p).find(t=>t.id===donor.id),count:p.settlements.length,animalPop:sp.pop});
    const stages=[];
    for(let at=0;at<3;at++){
      const before=measure(), marker=lastId(p);
      p.growSettlements();
      stages.push({before,after:measure(),events:events(p,marker),born:townView(p).filter(t=>t.born===p.year)});
      p.year+=p.yearStep();
    }
    return {cfg,sites:near.length,stages};
  });
});

capture('LOAD-T1 model',()=>{
  const f=fixture('wartorn'), p=f.cur, stored=f.g.system.bodies[f.g.cur].planet;
  const view=s=>structuredClone({year:s.year,step:s.step_,pending:s._jd,towns:s.settlements?.map(t=>[t.id,t.sp,t.k,t.size,t.target,t.tier]),events:s.events,log:s.animals?.map(a=>[a.id,a.log])});
  const prior=view(stored), restored=view(p.snapshot());
  const different=Object.keys(prior).filter(k=>JSON.stringify(prior[k])!==JSON.stringify(restored[k]));
  let boundary=p;
  if(!p._job?.length){
    boundary=fixture('wartorn').cur;
    const steps=48-boundary.step_%48;
    for(let n=0;n<steps;)if(boundary.step()!==false)n++;
  }
  const q=S.Planet.restore(Saves.fromTree(JSON.parse(JSON.stringify(Saves.toTree(boundary.snapshot()))),[]));
  const step=r=>{
    const before=view(r.snapshot());
    if(!r._job?.length)return {before,noPendingStage:true};
    const stage=r._jd.i, slices=[];
    for(let count=0;count<200&&r._jd?.i===stage;count++){
      r._jobStep();
      slices.push({i:r._jd?.i??null,gy:r._jd?.gy??null});
    }
    return {before,after:view(r.snapshot()),slices,completed:r._jd?.i!==stage,hash:fp(r)};
  };
  return {different,storedYear:prior.year,storedPending:prior.pending,restoredPending:restored.pending,
    boundaryWasStored:boundary===p,unbroken:step(boundary),roundTrip:step(q)};
});
