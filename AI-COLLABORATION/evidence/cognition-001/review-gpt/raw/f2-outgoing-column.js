const R='C:/Users/Brendan/AppData/Local/Temp/cog-r1b/research/cognition-001/lib/';
const B1=require(R+'brain-b1'), G=require(R+'genome'), I=require(R+'integrity');
const NH=8, NW=138, node=4;
const w=G.initB1(21,{});
for(let j=0;j<NH;j++) w[NW+node*NH+j]=2;   // node4 reads everyone (row)
for(let h=0;h<NH;h++) w[NW+h*NH+node]=3;   // everyone reads node4 (column)
const inp=new Float64Array(14); inp[7]=1; inp[0]=0.5;
// Build a state in which node4 holds a NONZERO value: one step, intact.
const s0=B1.evaluate(w,B1.freshState(),inp,{nh:8}).state;
console.log('state.h before lesion:',Array.from(s0.h).map(v=>+v.toFixed(6)));
console.log('node4 prev =',s0.h[node]);
const mask=I.fromLesions([node]);
const a=B1.evaluate(w,s0,inp,{nh:8,mask});
// B: identical genome/state/mask, but the OUTGOING column of node4 is scrambled
const w2=Float32Array.from(w); for(let h=0;h<NH;h++) w2[NW+h*NH+node]=-9;
const b=B1.evaluate(w2,s0,inp,{nh:8,mask});
console.log('A masked, column intact  :',a.outputs);
console.log('B masked, column -9      :',b.outputs);
console.log('DIFFERS:',!(Object.is(a.outputs[0],b.outputs[0])&&Object.is(a.outputs[1],b.outputs[1])));
console.log('A.state.h:',Array.from(a.state.h).map(v=>+v.toFixed(6)));
// C: the same, but from an all-zero state (no retained value): leakage must vanish
const z={h:new Float64Array(NH),t:0};
const c=B1.evaluate(w,z,inp,{nh:8,mask}), d=B1.evaluate(w2,z,inp,{nh:8,mask});
console.log('from zero state, column scramble changes nothing:',Object.is(c.outputs[0],d.outputs[0])&&Object.is(c.outputs[1],d.outputs[1]));
console.log('\nchanged indices:',Array.from({length:NH},(_,h)=>NW+h*NH+node).join(','));
