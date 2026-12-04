'use strict';
const {GAME,Saves,openFixture,check,done}=require('./lib.js');
const {Patch,Roamer}=require(GAME+'/closeup.js');
const {Stage,COLONY_GOAL}=require(GAME+'/cells.js');
const P=()=>openFixture('mature.s2w.txt').cur;
const fingerprint=p=>Saves.hash({planet:p.snapshot()});
const rng=p=>Saves.hash({x:[p.rs,p._rs,p._ws]});
const negative=process.argv.includes('--negative');
const predationOnly=process.argv.includes('--predation-only');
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
if (!predationOnly && !process.argv.includes('--audit-only')) {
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
}
}

function preparedRoamer(p, test) {
  const roamer = new Roamer(p);
  roamer.pick = () => test.patch.k;
  roamer.step(0);
  const patch = roamer.patch;
  patch.lineages = test.patch.lineages;
  patch.agents = test.patch.agents;
  patch.t = 2;
  return roamer;
}
function reports(patch) {
  const a = patch.agents[0];
  patch.agents = [a];
  patch.food = [];
  patch.foodMax = 0;
  a.mem.told = { x: a.x, y: a.y, by: 999, kind: 'a neighbour', t: patch.t };
  patch.ate(a);
  a.mem.told = { x: a.x, y: a.y, by: 998, kind: 'a neighbour', t: patch.t };
  patch.step(.01);
}
if (!predationOnly && (!negative || process.argv.includes('--audit-only'))) {
  {
    const p = P(), { patch, sp } = wave(p);
    const initial = fingerprint(p), beforeRng = rng(p);
    const ok = sp.newsOK || 0, bad = sp.newsBad || 0;
    reports(patch);
    check('WP-F01 both news outcomes execute locally', patch.newsPaid === 1 && patch.newsEmpty === 1);
    check('WP-F01 passive successful and unsuccessful reports preserve planet and RNG',
      (sp.newsOK || 0) === ok && (sp.newsBad || 0) === bad && fingerprint(p) === initial && rng(p) === beforeRng);
    const reopened = new Patch(p, patch.k);
    reopened.intervene(null);
    check('WP-F01 reopening does not carry old pending news', fingerprint(p) === initial);
    const action = patch.intervene(null);
    const applied = fingerprint(p);
    patch.intervene(null);
    check('WP-F01 explicit Intervene applies both outcomes once',
      !!action && sp.newsOK === ok + 1 && sp.newsBad === bad + 1 && fingerprint(p) === applied);
  }
  {
    const p = P(), test = wave(p), { sp } = test;
    const roamer = preparedRoamer(p, test);
    const ok = sp.newsOK || 0, bad = sp.newsBad || 0;
    reports(roamer.patch);
    check('WP-F01 autonomous patch applies both outcomes directly', sp.newsOK === ok + 1 && sp.newsBad === bad + 1);
  }
  {
    // Legacy-compatible state through the real save tree and planet restore.
    const source = P(), speaking = source.animals.find(a => a.skills?.language);
    const k = speaking.cover.indexOf(Math.max(...speaking.cover));
    delete speaking.lang;
    const p = source.constructor.restore(Saves.fromTree(JSON.parse(JSON.stringify(Saves.toTree(source.snapshot()))), []));
    const sp = p.animals.find(a => a.id === speaking.id);
    const before = fingerprint(p), beforeRng = rng(p);
    const patch = new Patch(p, k);
    check('WP-F02 passive legacy speaking-lineage Patch consumes no planet RNG and creates no language',
      !!sp.skills.language && patch.lineages.includes(sp) && !sp.lang && fingerprint(p) === before && rng(p) === beforeRng);
    const roamer = new Roamer(p);
    roamer.pick = () => k;
    roamer.step(1);
    check('WP-F02 autonomous visit still initializes legacy language', !!sp.lang && rng(p) !== beforeRng);
  }
  for (const suppress of [false, true]) {
    const p = P(), test = wave(p), { sp } = test;
    sp.learning = { id: 'tools', prog: .11 };
    const roamer = preparedRoamer(p, test);
    const original = p.teach;
    let calls = 0;
    Object.defineProperty(p, 'teach', { value(id, skill, mode, source) {
      if (id === sp.id && skill === 'tools' && source === 'idea') {
        calls++;
        if (suppress) return { ok: false, why: 'autonomous teaching control' };
      }
      return original.call(this, id, skill, mode, source);
    }});
    const before = sp.learning.prog;
    roamer.step(1);
    const progress = sp.learning.prog;
    check(suppress ? 'WP-F03 suppressing only autonomous teaching removes the research increment' :
      'WP-F03 matched autonomous Roamer applies real progress to tools', calls === 1 && roamer.patch.took === 1 &&
      sp.learning.id === 'tools' && (suppress ? progress === before : progress > before),
      'one intended teach call and isolated research result', JSON.stringify({ calls, before, progress, took: roamer.patch.took }));
  }
}
if (!negative || predationOnly) {
  function predation(autonomous) {
    const p = P();
    const sp = p.animals.find(a => a.skills?.language && p.settlements.some(town => town.sp === a.id));
    const k = p.settlements.find(town => town.sp === sp.id).k;
    let patch = new Patch(p, k);
    if (autonomous) {
      const roamer = new Roamer(p);
      roamer.pick = () => k;
      roamer.step(0);
      patch = roamer.patch;
    }
    const [victim, witness] = patch.agents.filter(a => a.sp === sp && a.alive);
    patch.agents = [victim, witness];
    witness.x = victim.x;
    witness.y = victim.y;
    const before = fingerprint(p), random = rng(p), memory = JSON.stringify(sp.memory);
    patch.die(victim, 'caught by a test predator');
    return {p, sp, patch, witness, victim, before, random, memory};
  }

  const passive = predation(false);
  const {p, sp, patch, witness, victim, before, random, memory} = passive;
  check('WP-F04 witnessed predation still has local effects',
    !victim.alive && patch.traumas === 1 && witness.log.some(entry => /caught by a test predator/.test(entry.text)));
  check('WP-F04 passive predation preserves lineage memory, authoritative state and RNG',
    JSON.stringify(sp.memory) === memory && fingerprint(p) === before && rng(p) === random && patch.hasPendingPredationMemory);
  new Patch(p, patch.k).intervene(null);
  check('WP-F04 reopening discards the watched story', fingerprint(p) === before);

  const active = predation(true);
  check('WP-F04 autonomous Roamer immediately applies the matched witnessed story',
    JSON.stringify(active.sp.memory) !== active.memory && !active.patch.hasPendingPredationMemory);

  const action = patch.intervene(null);
  const applied = fingerprint(p);
  check('WP-F04 explicit Intervene applies the same story as the Roamer',
    /story of a hunt/.test(action) && JSON.stringify(sp.memory) === JSON.stringify(active.sp.memory));
  patch.intervene(null);
  check('WP-F04 explicit Intervene clears and cannot replay the pending story',
    !patch.hasPendingPredationMemory && fingerprint(p) === applied);

  const stale = predation(false);
  stale.p.settlements = stale.p.settlements.filter(town => town.sp !== stale.sp.id);
  const staleBefore = fingerprint(stale.p);
  stale.patch.intervene(null);
  check('WP-F04 Intervene drops a story if the lineage no longer has a settlement',
    fingerprint(stale.p) === staleBefore && !stale.patch.hasPendingPredationMemory);
}
if (!negative || predationOnly) {
  const Memory = require(GAME + '/memory.js');
  function memoryCase() {
    const p = P();
    const sp = p.animals.find(a => a.skills?.language && p.settlements.some(town => town.sp === a.id));
    const k = p.settlements.find(town => town.sp === sp.id).k;
    const patch = new Patch(p, k);
    const agents = patch.agents.filter(a => a.sp === sp && a.alive).slice(0, 3);
    if (agents.length !== 3) throw Error('Expected three live agents from the speaking settlement');
    for (const a of agents) { a.x = 40; a.y = 40; }
    patch.agents = agents;
    return {p, sp, patch, agents};
  }
  const reason = 'caught by a matched predator';
  const story = victim => 'the tale of #' + victim.id + ', ' + reason;
  const memo = (p, text, age, weight) => ({kind:'story', text, w0:weight, t:(p.clock || 0)-age,
    year:p.year-age, geo:p.geoYears || 0});
  {
    const {p, sp, patch, agents} = memoryCase();
    const text = story(agents[0]);
    sp.memory = [memo(p, text, 0, .05)];
    const expected = structuredClone(sp);
    Memory.remember(p, expected, 'story', text, .3);
    Memory.remember(p, expected, 'story', text, .3);
    patch.die(agents[0], reason);
    patch.intervene(null);
    check('WP-F04a one death with two witnesses applies two original strengthening increments',
      patch.traumas === 2 && JSON.stringify(sp.memory) === JSON.stringify(expected.memory),
      JSON.stringify(expected.memory), JSON.stringify(sp.memory));
  }
  {
    const {p, sp, patch, agents} = memoryCase();
    const first = story(agents[0]), second = story(agents[1]);
    sp.memory = [memo(p, first, 30, 1),memo(p, second, 60, 2)];
    const expected = structuredClone(sp);
    Memory.remember(p, expected, 'story', first, .3); // first victim has two witnesses
    Memory.remember(p, expected, 'story', first, .3);
    Memory.remember(p, expected, 'story', second, .3); // second victim has one
    patch.die(agents[0], reason);
    patch.die(agents[1], reason);
    patch.intervene(null);
    check('WP-F04a distinct deaths matching older stories replay through ordered remember calls at the same time',
      patch.traumas === 3 && JSON.stringify(sp.memory) === JSON.stringify(expected.memory),
      JSON.stringify(expected.memory), JSON.stringify(sp.memory));
  }
  {
    const {sp, patch} = memoryCase();
    sp.memory = [];
    for (let i = 1; i <= 130; i++) patch.recordPredation(sp, 'report ' + i);
    const dropped = patch.droppedPredationMemoryCount;
    patch.intervene(null);
    check('WP-F04a overflow keeps the first 128 reports and clears the dropped count on Intervene',
      dropped === 2 && sp.memory[0]?.text === 'report 128' && patch.droppedPredationMemoryCount === 0);
  }
}
done();
