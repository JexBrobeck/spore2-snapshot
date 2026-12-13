'use strict';
// Input goes to a candidate adapter. Expected records never do.
const {isDeepStrictEqual:eq}=require('node:util');
const {skill,purity}=require('./model.cjs');
const T=require('../lib'), Lives=require('../../lives'), Folk=require('../../folk');
const adapter=process.argv[2]?require(require('path').resolve(process.argv[2])):{};
const rows=[], missing=new Set();
const counts={};
function test(id,label,ok){
  const row=counts[id]||=( {pass:0,fail:0} );
  row[ok?'pass':'fail']++;
  if(!ok){console.error('FAIL',id,label);process.exitCode=1;}
}
function vector(id,hook,input,expect,mutants=[],accept=x=>eq(expect,x)){
  rows.push({id,hook,input,accept});
  test(id,hook+' reference',accept(expect));
  for(const m of mutants)test(id,hook+' mutant',!accept(m));
}
const open=()=>T.openFixture('mature.s2w.txt').cur;
const town={tile:6070,homes:[{s:0},{s:1,d:.1},{s:1,d:.7},{s:2},{s:3}],works:{walls:2,stores:1}};
const plan={tile:6070,houses:['occupied','empty','decayed','ruined','footings'],bays:{walls:2,stores:1}};
vector(1,'town',town,plan,[{...plan,houses:plan.houses.slice(1)},{...plan,houses:[...plan.houses,'empty']},
  {...plan,houses:plan.houses.with(2,'empty')},{...plan,bays:{walls:1,stores:1}}]);
vector(1,'town',{...town,homes:[],size:420},{...plan,houses:[]},[{...plan,houses:['occupied']}]);
const cast={world:'w',planet:'p',kind:'cast-person',id:7},life={...cast,kind:'kept-life'};
for(const [id,evidence,state,last=7] of [
  [7,'live','living'],[7,'individual death','dead'],[7,'link','historical'],
  [7,'committed','no longer retained'],[7,null,'provenance unavailable'],[4,null,'provenance unavailable'],
  [8,null,'never recorded'],[0,null,'never recorded'],[-1,null,'never recorded'],
  [1.5,null,'never recorded'],[8,null,'provenance unavailable',null]]){
  const subject={...cast,id};
  vector(2,'resolve',{subject,last,evidence},{subject,state},
    [{subject:{...life,id},state},{subject,state:state==='dead'?'living':'dead'}]);
}
vector(2,'resolve',{world:'other',subject:cast},'refused',['living']);
for(const route of ['navigate','exportImport','saveReload','matchedContinuation']){
  const skills=[3,5].map(owner=>({...cast,kind:'skill',id:'pottery',owner}));
  const refs=[cast,life,...skills,{...cast,kind:'settlement'},{...cast,kind:'event'}];
  vector(2,'identities',{route,refs},refs,[[life,cast,...refs.slice(2)],refs.with(2,skills[1])]);
}
const members={settle:4,cast:[1],kept:[1,2],drawn:[1,2,3]};
vector(4,'population',members,{total:4,represented:[1,2]},[{total:7,represented:[1,2]},{total:4,represented:[1,1,2]}]);
const original=open().animals.find(a=>a.skills?.pottery);
for(const mode of ['known','developing','available','blocked']){
  const sp={...original,skills:{...original.skills},learning:null};
  if(mode!=='known')delete sp.skills.pottery;
  if(mode==='developing')sp.learning={id:'pottery',prog:.35};
  if(mode==='blocked')sp.grasp=.25;
  const loss={event:18,kind:'historical'}, truth=skill(sp,'pottery',loss);
  vector(5,'knowledge',{sp,id:'pottery',loss},truth,[{...truth,state:'invented'},{...truth,loss:null},{...truth,why:['wrong anatomy']}]);
}
vector(6,'reopenAdvance',{fixture:'mature',steps:5000},{lineage:16,skill:'healers',event:247},
  [{lineage:16,skill:'healers',event:null}]);
const foreign={otherLineage:'pottery',otherTown:'siege'};
for(const [source,form] of Object.entries({personal:'recollection',current:'present',lineage:'shared',town:'community',brain:'qualified',missing:'unknown'})){
  for(const language of [true,false]){
    const owned=source==='missing'?{}:{[source]:'record-1'};
    const truth={subject:cast,form:language?form:'gesture',fact:owned[source]??null};
    const input={subject:cast,language,source,owned,foreign};
    const readWorld=x=>({...truth,fact:x.foreign.otherLineage});
    vector(7,'answer',input,truth,[{...truth,subject:life},{...truth,fact:'imagined'},readWorld(input),
      {...truth,fact:foreign.otherTown},...language?[]:[{...truth,form:'recollection',text:'I was there'}]]);
  }
}
for(const status of ['alive','dead','moved','unavailable']){
  const record={status,home:status==='moved'?2:1,role:'weaver',age:42};
  const truth={people:1,current:status==='unavailable'?null:record,independentRolls:0};
  vector(9,'association',{cast:truth.current,biography:{...record,status:'alive',home:1},annualPasses:3},truth,
    [{...truth,people:2},{...truth,independentRolls:1},{...truth,current:{...record,status:'alive',home:9}}]);
}
const story=[{kind:'personal',subject:cast},{kind:'linked',event:13},{kind:'reconstructed'},{kind:'unavailable'}];
vector(10,'chronology',{subject:cast,events:[13],aggregateDeaths:1,preFollow:true},story,
  [story.with(1,{kind:'linked',event:99}),story.with(3,{kind:'death',subject:cast}),story.with(2,{kind:'personal'})]);
const below=({samples,limit})=>samples.length===4&&samples.every(n=>Number.isFinite(n)&&n<=limit);
test(11,'at boundary',below({samples:[1,2,3,4],limit:4}));
test(11,'bounded leak rejected',!below({samples:[1,3,4,5],limit:4}));
async function main(){
  for(const {id,hook,input,accept} of rows){
    if(!adapter[hook]){missing.add(hook);continue;}
    test(id,'candidate '+hook,accept(await adapter[hook](structuredClone(input))));
  }
  if(!adapter.routes?.length)missing.add('routes');
  else for(const route of adapter.routes){
    const p=open();Lives.follow(p,Folk.person(p,p.settlements[0],0));
    test(8,route.name,purity(p,q=>{
      const result=route.read(q);
      if(result?.then)throw Error('route must finish synchronously while paused');
    }).every(Boolean));
    if(route.question){
      test(7,route.name+' declaration',!!route.evidence?.length&&!!route.capability);
      for(const r of rows.filter(r=>r.id===7))test(7,route.name,r.accept(await route.answer(structuredClone(r.input))));
    }
  }
  if(!adapter.ceilings?.length)missing.add('frozenCeilings');
  else for(const c of adapter.ceilings){
    const valid=xs=>xs.length===c.count&&xs.every(x=>Number.isFinite(x)&&x<=c.limit);
    test(11,c.name,valid(c.samples)&&c.mutant.length===c.count&&c.mutant.some(x=>x>c.limit));
  }
  console.log(JSON.stringify(counts));console.log('PENDING',Array.from(missing).join(', '));
  if(missing.size&&!process.exitCode)process.exitCode=2;
}
main().catch(e=>{console.error(e);process.exitCode=1;});
