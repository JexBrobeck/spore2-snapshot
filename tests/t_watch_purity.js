'use strict';
const {GAME,Saves,openFixture,check,done}=require('./lib.js');
const {Patch,Roamer}=require(GAME+'/closeup.js');
const {Stage,COLONY_GOAL}=require(GAME+'/cells.js');
const P=()=>openFixture('mature.s2w.txt').cur;
const fingerprint=p=>Saves.hash({planet:p.snapshot()});
const rng=p=>Saves.hash({x:[p.rs,p._rs,p._ws]});
const negative=process.argv.includes('--negative');
function wave(p,n=4,agree=3,skill='tools'){
  const sp=p.animals.find(a=>a.id===12);
  const k=sp.cover.indexOf(Math.max(...sp.cover));
  const patch=new Patch(p,k);
  patch.lineages=[sp];patch.agents=[];
  for(let i=0;i<n;i++){
    patch.spawn(sp);
    const a=patch.agents.at(-1);
    a.x=50+i*110;a.y=130;a.e=a.max*0.9;a.talkCool=10;
    a.insight=i<agree?skill:null;
  }
  patch.t=2;
  return {sp,patch,process:()=>patch.step(0.01)};
}
function cells(p){
  const k=p.elev.findIndex(e=>e<=0);
  return new Stage(p,k);
}
function forceWild(stage){
  stage.cells=[stage.me];
  for(let i=0;i<3;i++)stage.spawn({ecm:1,adhesion:1},60+i*35,60,false);
  return stage.wildSeed();
}
{
  const p=P(), test=wave(p), {patch,sp}=test;
  const before=fingerprint(p), random=rng(p);
  check('WP-A01 research-capable close-up has talk enabled',patch.talk&&p.canWork(sp,'tools')&&!sp.skills.tools);
  check('WP-A02 four living individuals, three agreeing',patch.agents.length===4&&patch.agents.filter(a=>a.alive&&a.insight==='tools').length===3);
  test.process();
  check('WP-A03 the shared-insight wave executes',patch.took===1&&patch.agents.every(a=>!a.insight));
  check('WP-A04 forced wave leaves the authoritative planet unchanged',fingerprint(p)===before);
  check('WP-A05 forced wave leaves planet RNG unchanged',rng(p)===random);
  if(!negative){
    const p2=P(), visit=wave(p2);visit.process();
    const again=new Patch(p2,visit.patch.k);
    check('WP-A06 reopening discards pending local ideas',again.pendingIdeas.size===0&&fingerprint(p2)===before);
    const watch=wave(p);
    watch.sp.learning={id:'shelter',prog:.37};watch.sp.progress={tools:.61};
    watch.process();
    const message=watch.patch.intervene(null);
    check('WP-A08 Intervene applies one pending idea and clears it',!!message&&watch.patch.pendingIdeas.size===0&&watch.sp.learning.prog>.61);
    const after=fingerprint(p);watch.patch.intervene(null);
    check('WP-A08 repeat Intervene cannot replay the idea',fingerprint(p)===after);
    check('WP-A11 Intervene preserves active and retained projects',watch.sp.learning.id==='tools'&&watch.sp.progress.shelter===.37&&!Object.hasOwn(watch.sp.progress,'tools'));
    const sp2=visit.sp, research=sp2.learning?.prog||0;
    sp2.taught=-1;
    const r=p2.teach(sp2.id,'tools','tell');
    check('WP-A09 direct answer remains effective',r.ok&&r.prog>research);
  }
}
{
  const p=P();p.animals=[];
  const before=fingerprint(p), beforeRng=rng(p), stage=cells(p);
  check('F-08a Cells entry consumes no planet RNG',rng(p)===beforeRng&&fingerprint(p)===before);
  const eligible=forceWild(stage);
  check('F-08 forced eligible wild cells stay local',!!eligible&&p.animals.length===0&&fingerprint(p)===before,
    'eligible local colony, zero planetary animals', JSON.stringify({eligible:!!eligible,animals:p.animals.length,wildFounded:p.wildFounded||0}));
  if(!negative){
    for(let i=0;i<3;i++)cells(p);
    check('F-08a repeated Cells entry preserves planet and RNG',fingerprint(p)===before&&rng(p)===beforeRng);
    for(let i=0;i<2400;i++)stage.step(0.05);
    check('F-08 120 simulated seconds of Cells watching preserve planet',stage.t>=119.99&&fingerprint(p)===before);
    const release=cells(p);
    release.me.colony=Array.from({length:COLONY_GOAL},()=>({c:{ecm:1,adhesion:1},dx:0,dy:0}));
    release.divisions=1;
    release.checkGoals();
    const committed=release.release();
    check('F-08 explicit colony Release still founds a planetary lineage',committed.ok&&p.animals.length===1);
  }
}
if(!negative){
  for(const [n,agree,known] of [[3,3,false],[5,2,false],[4,3,true]]){
    const p=P(), test=wave(p,n,agree);
    if(known)test.sp.skills.tools={q:1};
    const before=fingerprint(p);
    test.process();
    check('WP-A10 guard '+[n,agree,known].join('/'),test.patch.took===0&&test.patch.pendingIdeas.size===0&&fingerprint(p)===before);
  }
  {
    const p=P(), test=wave(p);
    test.process();
    test.sp.skills.tools={q:1};
    const before=fingerprint(p);
    test.patch.intervene(null);
    check('WP-A10 Intervene revalidates already-known ideas without fallback',fingerprint(p)===before&&test.patch.pendingIdeas.size===0);
  }
  {
    const watched=P(), control=P(), a=wave(watched);
    a.process();cells(watched);
    let n=0;
    for(const horizon of [48,480,4800]){
      while(n<horizon){
        while(watched.step()===false){}
        while(control.step()===false){}
        n++;
      }
      check('WP-A07 and Cells continuation at '+horizon+' matched successful steps',fingerprint(watched)===fingerprint(control));
    }
  }
  {
    const p=P(), a=wave(p);
    const roamer=new Roamer(p);
    roamer.pick=()=>a.patch.k;
    roamer.step(0);
    const patch=roamer.patch;
    patch.lineages=a.patch.lineages;patch.agents=a.patch.agents;patch.t=2;
    const before=fingerprint(p);
    roamer.step(1);
    check('Autonomous roamer still applies its world idea',patch.took===1&&patch.pendingIdeas.size===0&&fingerprint(p)!==before);
  }
}
done();
