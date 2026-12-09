const R='C:/Users/Brendan/AppData/Local/Temp/cog-r1a/research/cognition-001/lib/';
const B0=require(R+'brain-b0'), B1=require(R+'brain-b1'), G=require(R+'genome'), P=require(R+'provenance');
const fs=require('fs');
const src=fs.readFileSync('C:/Users/Brendan/AppData/Local/Temp/cog-r1a/sim.js','utf8');
function slice(t,name){const st=t.indexOf('function '+name+'(');let i=t.indexOf('{',st),d=0;for(;i<t.length;i++){const c=t[i];if(c==='{')d++;else if(c==='}'){d--;if(d===0){i++;break}}}return t.slice(st,i);}
const orig=slice(src,'brainRun');
const altered=orig.replace('_bo[1] = 1 / (1 + Math.exp(-b));','_bo[1] = 1 / (1 + Math.exp(-b)) * 0.999999;');
console.log('altered differs from original text:',orig!==altered);
console.log('fingerprintsDiffer:',P.fingerprintsDiffer(orig,altered));
const BRAIN={NI:14,NH:8,NO:2,NW:138};
function mk(text){const _bh=new Float64Array(8),_bo=[0,0];const fn=new Function('BRAIN','_bh','_bo',text+'\nreturn brainRun;')(BRAIN,_bh,_bo);return (p,i,n)=>{fn(p,i,n);return [_bo[0],_bo[1]];};}
const A=mk(orig),B=mk(altered);
let same=0,diffN=0,worst=0;
for(let k=0;k<200;k++){
  const r=G.rng(k+1); const p=new Float32Array(138); for(let i=0;i<138;i++)p[i]=r()*6-3;
  const v=new Float64Array(14); for(let i=0;i<14;i++)v[i]=r()*2-1; v[7]=1;
  const a=A(p,v,8), b=B(p,v,8);
  if(Object.is(a[0],b[0])&&Object.is(a[1],b[1])) same++; else {diffN++; worst=Math.max(worst,Math.abs(a[1]-b[1]));}
}
console.log('altered evaluator vs pinned: exact '+same+'/200, differs '+diffN+', largest diff '+worst.toExponential(2));
console.log('=> an equivalence check on outputs rejects the altered evaluator:',diffN>0);
// and B0 vs the altered one, as the tests do it
let b0diff=0;
for(let k=0;k<200;k++){
  const r=G.rng(k+1); const p=new Float32Array(138); for(let i=0;i<138;i++)p[i]=r()*6-3;
  const v=new Float64Array(14); for(let i=0;i<14;i++)v[i]=r()*2-1; v[7]=1;
  const mine=B0.evaluate(p,B0.freshState(),v,{nh:8}).outputs, ref=B(p,v,8);
  if(!(Object.is(mine[0],ref[0])&&Object.is(mine[1],ref[1]))) b0diff++;
}
console.log('=> C1.1 would FAIL against the altered evaluator in',b0diff,'/200 cases');

console.log('--- ops accounting 284 / 420 / 428');
const inp=new Float64Array(14); inp[7]=1;
console.log('  B0 ops =',B0.evaluate(G.initB0(1,{}),B0.freshState(),inp,{nh:8}).ops);
for(const nh of [8,7,6,4]) console.log('  B1 nh='+nh+' ops =',B1.evaluate(G.initB1(1,{}),B1.freshState(),inp,{nh}).ops,' (per-node 4+nh model:',nh*(14*2+nh*2+4)+8*4+4,')');
console.log('  R1 reported 428; R1a reports',B1.evaluate(G.initB1(1,{}),B1.freshState(),inp,{nh:8}).ops);
console.log('  R1 end-of-loop term was 4 + NH = 12; R1a end-of-loop term is 4');
