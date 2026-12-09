const R='C:/Users/Brendan/AppData/Local/Temp/cog-r1a/research/cognition-001/lib/';
const B0=require(R+'brain-b0'), B1=require(R+'brain-b1'), G=require(R+'genome'), I=require(R+'integrity'), V=require(R+'validate'), P=require(R+'provenance');
const NH=8,NW=138;
const w=G.initB1(31,{}); const inp=new Float64Array(14); inp[7]=1; inp[0]=0.4;
const S=(h,t)=>({h:Float64Array.from(h),t:t===undefined?0:t});

console.log('--- Q1: counter upper bound (RANGES declares MAX_SAFE_INTEGER)');
for(const t of [Number.MAX_SAFE_INTEGER, Number.MAX_SAFE_INTEGER+2, 2**53, 1e21, Infinity]){
  try{V.checkCounter(t,'t');console.log('  ACCEPTED t='+t);}catch(e){console.log('  rejected t='+t+' -> '+e.message.slice(0,50));}
}
console.log('  RANGES.counter =',V.RANGES.counter);
try{const o=B1.evaluate(w,S([0,0,0,0,0,0,0,0],Number.MAX_SAFE_INTEGER+2),inp,{nh:8});console.log('  evaluator accepted unsafe counter, next t =',o.state.t);}catch(e){console.log('  evaluator rejected unsafe counter');}

console.log('--- Q2: missing / null counter and recurrent state');
for(const [lbl,st] of [['h only, no t',{h:new Float64Array(NH)}],['t undefined',{h:new Float64Array(NH),t:undefined}],['t null',{h:new Float64Array(NH),t:null}]]){
  try{const o=B1.evaluate(w,st,inp,{nh:8});console.log('  ACCEPTED '+lbl+' -> next t='+o.state.t);}catch(e){console.log('  rejected '+lbl+' -> '+e.message.slice(0,40));}
}
console.log('--- Q3: B1 deserialization with absent/null state');
const rec=()=>JSON.parse(JSON.stringify(G.serialize(w,B1.freshState(),{kind:'B1'})));
for(const [lbl,mut] of [['state deleted',r=>{delete r.state;return r;}],['state null',r=>{r.state=null;return r;}],['state {h:[]}',r=>{r.state={h:[],t:0};return r;}]]){
  const r=mut(rec());
  try{const b=G.deserialize(r);console.log('  ACCEPTED '+lbl+' -> state='+(b.state?JSON.stringify({n:b.state.h.length,t:b.state.t}):'null'));}catch(e){console.log('  rejected '+lbl+' -> '+e.message.slice(0,45));}
}
// can a B1 with null state be evaluated?
try{const b=G.deserialize((()=>{const r=rec();delete r.state;return r;})());B1.evaluate(b.params,b.state,inp,{nh:8});console.log('  evaluating a B1 record without state: ACCEPTED');}catch(e){console.log('  evaluating a B1 record without state: rejected -> '+e.message.slice(0,40));}

console.log('--- Q4: inactive slots with malformed/nonzero history');
for(const [lbl,h] of [['nonzero inactive',[0,0,0,0,0,0.8,0,0]],['NaN inactive',[0,0,0,0,0,NaN,0,0]],['out-of-range inactive',[0,0,0,0,0,5,0,0]]]){
  try{B1.evaluate(w,S(h),inp,{nh:4});console.log('  ACCEPTED nh=4 '+lbl);}catch(e){console.log('  rejected nh=4 '+lbl+' -> '+e.message.slice(0,45));}
}
console.log('--- Q5: signed zero contract');
console.log('  SIGNED_ZERO.preserved =',G.SIGNED_ZERO.preserved);
const wz=Float32Array.from(w); wz[5]=-0;
const rt=G.deserialize(JSON.parse(JSON.stringify(G.serialize(wz,null,{kind:'B1'}))));
console.log('  -0 in params survives round trip:',Object.is(rt.params[5],-0),'(is +0:',Object.is(rt.params[5],0),')');
const r2=JSON.parse(JSON.stringify(G.serialize(w,null,{kind:'B1'}))); r2.signedZero=true;
try{const b=G.deserialize(r2);console.log('  a record declaring signedZero=true is accepted without check:',b.kind);}catch(e){console.log('  rejected: '+e.message);}
console.log('--- Q6: git blob id vs pinned object');
const recs=P.audit();
const {execSync}=require('child_process');
for(const r of recs){
  const pinned=execSync('git rev-parse 38e1ac2c78b87981cbcb6fb03f99d1d87c00781e:'+r.file,{cwd:'C:/Users/Brendan/AppData/Local/Temp/cog-r1a',encoding:'utf8'}).trim();
  console.log('  '+r.file.padEnd(12),'wt-blob',r.gitBlobId.slice(0,12),'pinned',pinned.slice(0,12),r.gitBlobId===pinned?'MATCH':'DIFF');
  console.log('     raw',r.rawSha256.slice(0,16),'canonical',r.canonicalSha256.slice(0,16),'lineEnding',r.lineEnding);
}
