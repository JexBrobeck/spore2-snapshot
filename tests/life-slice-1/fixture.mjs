// An illustrative genome for T36. The renderer never receives these rules.
export function specimen(G,age=32){
  const rules=[];
  function add(t,depth,f,effect,pattern=['single']){
    rules.push({age:[t,t],depth,field:[f,f],effect,pattern,spacing:2});
  }
  const emit=(t,d,f,n)=>add(t,d,f,['emit',1,n]);
  const bud=(t,d,f,offset,n,m,p)=>add(t,d,f,['bud',offset,n,m],p);
  const pair=['mirror',2],joint=[2,3,0,1,0,0,1,0],tip=[1,1,0,0,0,0,4,0];
  const coat=[2,4,5,1,0,1,0,0],fan=[1,0,1,0,3,0,0,0];
  add(0,0,1,['thicken',0,2]);
  emit(0,0,1,1);
  bud(2,0,1,[6,-2,4],4,joint,pair);
  bud(4,0,1,[-6,-2,4],5,joint,pair);
  bud(6,1,1,[-1,-5,2],2,joint);
  bud(8,2,0,[2,-4,0],2,tip);
  emit(9,0,1,1);
  bud(10,0,1,[9,3,0],7,coat);
  bud(12,1,2,[5,-1,0],3,joint);
  bud(14,1,2,[3,1,3],1,[0,0,0,0,0,0,7,1],pair);
  bud(16,1,2,[-2,5,3],3,fan,pair);
  emit(17,0,1,1);
  bud(18,0,1,[-10,1,0],3,coat);
  emit(19,1,3,3);
  bud(20,1,3,[-6,3,0],2,coat);
  bud(22,2,3,[-5,3,0],3,fan);
  emit(23,0,1,1);
  bud(24,0,1,[0,6,0],3,fan);
  const g=G.compile({seed:{field:1,mix:[9,14,8,5,2,3,0,1]},rules});
  const b=G.create(g,1,2048,30000*G.Q,10*G.Q);
  for(let i=0;i<age;i++)G.step(b,g,5);
  return b;
}
