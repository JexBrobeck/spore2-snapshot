const R='C:/Users/Brendan/AppData/Local/Temp/cog-r1a/research/cognition-001/lib/';
const B0=require(R+'brain-b0'), B1=require(R+'brain-b1'), G=require(R+'genome'), I=require(R+'integrity'), V=require(R+'validate'), P=require(R+'provenance');
const NH=8,NW=138,NW1=202;
const inp=new Float64Array(14); inp[7]=1; inp[0]=0.4;
const S=(h,t)=>({h:Float64Array.from(h),t:t===undefined?0:t});

console.log('--- Q7: impairment transition / recovery / successive evaluations');
const w=G.initB1(77,{});
for(let j=0;j<NH;j++) w[NW+3*NH+j]=1.5;   // node3 reads all
let s=B1.freshState();
const outs=[],states=[];
for(let k=0;k<6;k++){
  const mask = k<2 ? I.intact() : k<4 ? I.fromLesions([{node:3,value:0.5}]) : I.intact();
  const o=B1.evaluate(w,s,inp,{nh:8,mask});
  s=o.state; outs.push(o.outputs.map(v=>+v.toFixed(6))); states.push(+s.h[3].toFixed(6));
}
console.log('  outputs per step:',JSON.stringify(outs));
console.log('  node3 stored per step:',states.join(', '));
// recovery residue: does returning to intact restore the intact trajectory?
let s2=B1.freshState();
for(let k=0;k<2;k++) s2=B1.evaluate(w,s2,inp,{nh:8}).state;
let s3=s2; for(let k=0;k<2;k++) s3=B1.evaluate(w,s3,inp,{nh:8,mask:I.fromLesions([{node:3,value:0.5}])}).state;
const recovered=B1.evaluate(w,s3,inp,{nh:8}).outputs;
const neverDamaged=B1.evaluate(w,s2,inp,{nh:8}).outputs;
console.log('  after recovery vs never-damaged (same step):',JSON.stringify(recovered.map(v=>+v.toFixed(6))),'vs',JSON.stringify(neverDamaged.map(v=>+v.toFixed(6))),'differ:',!(Object.is(recovered[0],neverDamaged[0])&&Object.is(recovered[1],neverDamaged[1])));

console.log('--- Q8: numerical discrimination — an altered evaluator must be rejected by equivalence');
// a numerically altered copy of brainRun, exercised through the same oracle path
const fs=require('fs'),crypto=require('crypto');
const src=fs.readFileSync('C:/Users/Brendan/AppData/Local/Temp/cog-r1a/sim.js','utf8');
function slice(t,name){const st=t.indexOf('function '+name+'(');let i=t.indexOf('{',st),d=0;for(;i<t.length;i++){const c=t[i];if(c==='{')d++;else if(c==='}'){d--;if(d===0){i++;break}}}return t.slice(st,i);}
const orig=slice(src,'brainRun');
const altered=orig.replace('Math.tanh(b)','Math.tanh(b) * 0.999999');
console.log('  text changed:',orig!==altered);
console.log('  fingerprintsDiffer(orig, altered):',P.fingerprintsDiffer(orig,altered));
const BRAIN={NI:14,NH:8,NO:2,NW:138};
function mk(text){const _bh=new Float64Array(8),_bo=[0,0];const fn=new Function('BRAIN','_bh','_bo',text+'\nreturn brainRun;')(BRAIN,_bh,_bo);return (p,i,n)=>{fn(p,i,n);return [_bo[0],_bo[1]];};}
const A=mk(orig), B=mk(altered);
let same=0,diffN=0,worst=0;
for(let k=0;k<200;k++){
  const r=G.rng(k+1); const p=new Float32Array(NW); for(let i=0;i<NW;i++)p[i]=r()*6-3;
  const v=new Float64Array(14); for(let i=0;i<14;i++)v[i]=r()*2-1; v[7]=1;
  const a=A(p,v,8), b=B(p,v,8);
  if(Object.is(a[0],b[0])&&Object.is(a[1],b[1])) same++; else { diffN++; worst=Math.max(worst,Math.abs(a[1]-b[1])); }
}
console.log('  altered evaluator: exact matches '+same+'/200, differs '+diffN+', largest output diff '+worst.toExponential(2));
console.log('  -> equivalence comparison detects the altered evaluator:',diffN>0);

console.log('--- Q9: counter at MAX_SAFE_INTEGER then increment');
const o=B1.evaluate(G.initB1(5,{}),S([0,0,0,0,0,0,0,0],Number.MAX_SAFE_INTEGER),inp,{nh:8});
console.log('  next t =',o.state.t,'safe:',Number.isSafeInteger(o.state.t));
