const path=require('path');const ROOT=process.cwd();const A00=path.join(ROOT,'research','cognition-a00-001');
const plants=require(path.join(A00,'lib','plants.js'));
const names=['disabledLeak','inactiveLeak','clearAll','resurrect','retainInactive','doubleScale','alias','scale','bias','order'];
const cases=[
 ['disabledLeak',[{seed:41,A:8,mask:[0,1,1,1,1,1,1,1],t:0}],'state'],
 ['inactiveLeak',[{seed:42,A:3,mask:[1,1,1,1,1,1,1,1],t:0}],'state'],
 ['clearAll',[{seed:43,A:8,mask:[1,1,1,1,1,1,1,1],t:0}],'state'],
 ['resurrect',[{seed:44,A:8,mask:[0,1,1,1,1,1,1,1],t:4},{seed:45,A:8,mask:[1,1,1,1,1,1,1,1],t:5}],'state'],
 ['retainInactive',[{seed:46,A:3,mask:[1,1,1,1,1,1,1,1],t:0}],'state'],
 ['doubleScale',[{seed:47,A:8,mask:[0.5,1,1,1,1,1,1,1],t:0}],'state'],
 ['alias',[{seed:48,A:8,mask:[1,1,1,1,1,1,1,1],t:0}],'alias'],
 ['scale',[{seed:49,A:8,mask:[1,1,1,1,1,1,1,1],t:0}],'outputs'],
 ['bias',[{seed:50,A:8,mask:[1,1,1,1,1,1,1,1],t:0}],'outputs'],
 ['order',[{seed:51,A:8,mask:[1,1,1,1,1,1,1,1],t:0}],'outputs']
];
const res={};
for(const [name,specs,expect] of cases){
  const frames=specs.map(s=>plants.frame({kindId:'B1-8',seed:s.seed,A:s.A,state:{h:[0.3,-0.2,0.1,0.05,-0.1,0.2,0,0],t:s.t},integrity:s.mask}));
  const v=plants.compareRun(name,frames);
  const fm=v.firstMismatch;
  res[name]={expect,mismatches:v.mismatches,of:v.frames,reason:fm&&fm.reason,outputsDiffer:fm&&fm.outputsDiffer,stateDiffer:fm&&fm.stateDiffer,
    meetsExpect: expect==='alias'?(fm&&fm.reason==='the result aliases the caller state'):expect==='outputs'?(fm&&fm.outputsDiffer===true&&fm.stateDiffer===false):(fm&&fm.stateDiffer===true)};
}
console.log(JSON.stringify(res,null,1));
