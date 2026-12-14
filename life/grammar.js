'use strict';
// Data grammar and structural editing. Practice trees have no world execution in L1.
const growth=require('../life-growth');
const LIMITS={growth:{rules:[1,48]},practice:{actions:[1,8]}};
const ops=['jitter','substitute','duplicate','delete','crossover'];
const verbs=['orient','approach','press','draw','hold','release','wait'];
const pick=(rng,n)=>Math.floor(rng()*n);
function requireRange(n,min,max){
  if(!Number.isSafeInteger(n)||n<min||n>max)throw Error('wrong numeric domain');
}
function validate(kind,tree){
  try{
    JSON.stringify(tree); // reject cycles before interpretation
    if(kind==='growth'){
      if('actions' in tree)throw Error('unexpected actions');
      growth.compile(tree);
    }else if(kind==='practice'){
      if('rules' in tree||!Array.isArray(tree.actions))throw Error('expected actions');
      requireRange(tree.actions.length,1,8);
      for(const a of tree.actions){
        requireRange(a.sensor,0,7);
        requireRange(a.low,0,255);requireRange(a.high,a.low,255);
        requireRange(a.duration,1,255);requireRange(a.effort,0,255);
        const [verb,...args]=a.operation;
        if(!verbs.includes(verb))throw Error('unknown operation');
        const hasAxis=verb==='orient'||verb==='press'||verb==='draw';
        const hasContact=verb!=='orient'&&verb!=='wait';
        if(args.length!==Number(hasAxis)+Number(hasContact))throw Error('arity');
        if(hasContact)requireRange(args.shift(),0,255);
        if(hasAxis)requireRange(args.shift(),0,2);
      }
    }else throw Error('unknown grammar');
    return {ok:true};
  }catch(e){return {ok:false,why:e.message.split('\n')[0]};}
}
function sample(kind,rand){
  const n=max=>pick(rand,max);
  if(kind==='growth'){
    const effects=[['bud',[1+n(32),n(32),n(32)],1+n(4),[1,1,n(4),0,0,0,0,0]],
      ['emit',n(2),n(64)],['thicken',n(3),1+n(4)],['route',n(8),n(8)],['reclaim',1+n(255)],['fuse',1+n(32)]];
    return {depth:n(4),age:[n(32),32+n(32)],field:[0,255],spacing:n(64),
      pattern:['single'],effect:effects[n(effects.length)]};
  }
  const verb=verbs[n(verbs.length)],operation=[verb];
  if(verb!=='orient'&&verb!=='wait')operation.push(n(8));
  if(['orient','draw','press'].includes(verb))operation.push(n(3));
  return {sensor:n(8),low:n(128),high:128+n(128),duration:1+n(255),effort:n(256),operation};
}
function sampleHalfFull(kind,rand){
  const part=()=>sample(kind,rand);
  return kind==='growth'?{seed:{field:1,mix:[1,1,0,1,1,0,0,1]},rules:Array.from({length:24},part)}
    :{actions:Array.from({length:4},part)};
}
function edit(kind,source,rand,other){
  const tree=structuredClone(source),key=kind==='growth'?'rules':'actions',rows=tree[key];
  const i=pick(rand,rows.length),op=ops[pick(rand,ops.length)];
  const failure=saturated=>({op,rejected:true,saturated,tree:source});
  switch(op){
    case 'jitter': {
      const name=kind==='growth'?'spacing':'effort',n=rows[i][name];
      rows[i][name]=n===0?1:n===255?254:n+(rand()<.5?-1:1);
      break;
    }
    case 'substitute': rows[i]=sample(kind,rand);break;
    case 'duplicate': rows.splice(i,0,structuredClone(rows[i]));break;
    case 'delete': if(rows.length===1)return failure(false);rows.splice(i,1);break;
    case 'crossover': {
      const donor=other||sampleHalfFull(kind,rand);
      if(!validate(kind,donor).ok)return failure(false);
      const span=1+pick(rand,Math.min(rows.length-i,donor[key].length));
      const from=pick(rand,donor[key].length-span+1);
      rows.splice(i,span,...structuredClone(donor[key].slice(from,from+span)));break;
    }
  }
  if(rows.length>LIMITS[kind][key][1])return failure(true);
  if(!validate(kind,tree).ok||JSON.stringify(tree)===JSON.stringify(source))return failure(false);
  return {tree,op,rejected:false,saturated:false};
}
function sampleFaulty(kind,which){
  const tree=sampleHalfFull(kind,()=>.25);
  if(which==='cycle')tree.back=tree;
  else if(which==='contact')tree.actions[0].operation=['hold',255];
  else if(kind==='growth')tree.rules[0].spacing={seconds:3};
  else tree.actions[0].duration={mass:4};
  return tree;
}
// Resolve only a local index. A missing contact is a failed action, never global lookup.
function reach(index,contacts){return contacts[index]===undefined?{ok:false,reason:'failed reach'}:{ok:true,contact:contacts[index]};}
module.exports={LIMITS,validate,sampleHalfFull,edit,sampleFaulty,reach};
