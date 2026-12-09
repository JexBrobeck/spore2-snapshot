const R='C:/Users/Brendan/AppData/Local/Temp/cog-r1a/research/cognition-001/lib/';
const B1=require(R+'brain-b1'), G=require(R+'genome'), I=require(R+'integrity'), B1R1=require(R+'brain-b1-r1');
const NH=8,NW=138,NW1=202;
const inp=new Float64Array(14); inp[7]=1; inp[0]=0.4;
const S=(h,t)=>({h:Float64Array.from(h),t:t===undefined?0:t});
const w=G.initB1(21,{});
for(let j=0;j<NH;j++) w[NW+4*NH+j]=2;
for(let h=0;h<NH;h++) w[NW+h*NH+4]=3;
const prior=[0,0,0,0,0.9,0,0,0], zeroed=[0,0,0,0,0,0,0,0];
const mask=I.fromLesions([4]);
const a=B1.evaluate(w,S(prior),inp,{nh:8,mask}), r=B1.evaluate(w,S(zeroed),inp,{nh:8,mask});
console.log('R1a masked vs zeroed ref:',JSON.stringify(a.outputs),JSON.stringify(r.outputs),'equal:',Object.is(a.outputs[0],r.outputs[0])&&Object.is(a.outputs[1],r.outputs[1]));
const leak=B1R1.evaluate(w,S(prior),inp,{nh:8,mask}), leakRef=B1R1.evaluate(w,S(zeroed),inp,{nh:8,mask});
console.log('R1 evaluator (plant) vs zeroed ref:',JSON.stringify(leak.outputs),JSON.stringify(leakRef.outputs),'differs:',!(Object.is(leak.outputs[0],leakRef.outputs[0])&&Object.is(leak.outputs[1],leakRef.outputs[1])));
// does the R1a check detect the plant only because of the leak, or for another reason?
console.log('R1a and R1 differ in state/h only? compare cutInactive/ops:',a.ops,leak.ops);
// impairment double-scale: stored value after mask 0.5, then read next step with mask 0.5 again
const w2=G.initB1(77,{}); for(let j=0;j<NH;j++) w2[NW+3*NH+j]=1.5;
let s=B1.freshState();
for(let k=0;k<3;k++) s=B1.evaluate(w2,s,inp,{nh:8,mask:I.fromLesions([{node:3,value:0.5}])}).state;
const stored=s.h[3];
// what does the next step read?
console.log('stored node3 after 3 steps at m=0.5:',stored.toFixed(6));
console.log('retained() returns the same value (no rescale):',B1.retained(s.h,3,8,I.fromLesions([{node:3,value:0.5}])).toFixed(6));
