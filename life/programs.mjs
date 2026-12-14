// Three illustrative inherited programs. Every visible site goes through the
// interpreter. No labels or details about the renderer enter a growth rule.
export function growthSource(variant=0){
  const rules=[];
  const rule=(t,d,f,effect,pattern=['single'],spacing=1)=>{
    rules.push({age:[t,t],depth:d,field:[f,f],spacing,pattern:[...pattern],effect});
  };
  const bud=(t,d,f,x,y,z,n,m,p)=>rule(t,d,f,['bud',[x,y,z],n,[...m]],p);
  const signal=(t,d,f,v)=>rule(t,d,f,['emit',1,v]);
  const thicken=(t,d,f,i,v)=>rule(t,d,f,['thicken',i,v]);
  const pair=['mirror',2],axis=['mirror',0];
  const trunk=[7,13,4,3,2,3,2,0],joint=[4,2,2,1,0,0,1,0];
  const sole=[1,2,1,0,0,0,3,0],feel=[1,1,0,1,0,0,2,5];
  const ridge=[3,2,0,0,0,0,6,0],fin=[1,1,0,1,5,0,2,0];
  let mix;
  switch(variant){
    case 0:{
      mix=[24,32,14,9,6,12,9,0];
      thicken(0,0,1,0,2);
      signal(0,0,1,1);
      bud(1,0,1,-7,-1,0,2,trunk);
      thicken(2,1,1,0,1);
      signal(2,0,1,1);
      bud(3,0,1,7,2,0,2,trunk);
      signal(3,1,1,1);
      signal(4,1,2,2);
      // Two load-bearing pairs with bent distal branches.
      bud(5,1,1,-1,-3,5,2,joint,pair);
      bud(5,1,2,-1,-5,5,2,joint,pair);
      bud(6,2,1,-2,-5,0,1,joint);
      bud(6,2,2,-1,-6,0,1,joint);
      bud(7,3,0,2,-2,0,2,sole);
      thicken(8,4,0,0,1);
      // A broad field of matrix develops beyond the leading bud.
      signal(8,1,2,1);
      bud(9,1,2,6,1,0,3,[5,9,1,2,1,1,2,0]);
      thicken(10,2,3,2,1);
      signal(10,2,3,11);
      bud(11,2,3,5,-1,0,2,[2,6,0,2,1,1,1,0]);
      signal(11,2,3,-7);
      bud(12,2,3,2,2,5,1,feel,pair);
      rule(13,3,4,['route',7,1]);
      // A taper extends from the rear and bifurcates.
      signal(12,1,1,4);
      bud(13,1,1,-6,1,0,2,joint);
      signal(14,2,5,8);
      bud(15,2,5,-6,2,0,1,joint);
      bud(16,3,8,-4,3,2,1,fin,pair);
      // Local channel six controls a fan, with smaller terminal branches.
      signal(15,1,2,3);
      bud(16,1,2,2,3,5,1,[3,4,0,1,3,1,1,0],pair);
      bud(17,2,6,-3,4,0,1,fin);
      bud(18,2,6,-5,1,0,1,fin);
      bud(19,2,6,-2,6,0,1,fin);
      signal(20,0,1,5);
      bud(21,0,1,0,6,0,1,ridge);
      bud(23,0,1,-5,5,0,1,ridge);
      bud(25,0,1,-10,4,0,1,ridge);
      thicken(27,0,1,0,1);
      thicken(29,1,1,2,1);
      bud(30,3,11,2,2,2,1,[0,0,0,1,0,0,1,1],pair);
      break;
    }
    case 1:{
      // Broad lateral sweeps with a narrow central body and long taper.
      mix=[9,28,4,6,15,6,2,0];
      const paddle=[2,6,0,1,2,1,2,0],edge=[2,2,0,1,4,0,2,0];
      signal(0,0,1,1);
      thicken(1,0,1,0,3);
      bud(2,0,1,-7,1,0,2,paddle);
      signal(2,0,1,1);
      bud(3,0,1,7,0,0,2,paddle);
      signal(4,1,2,1);
      bud(5,1,2,5,-1,0,3,[2,6,1,2,2,3,1,0]);
      bud(6,2,1,2,2,4,1,[1,0,0,3,0,0,3,3],pair);
      bud(7,2,1,5,-1,0,1,paddle);
      signal(7,1,1,3);
      bud(8,1,1,-6,2,0,1,paddle);
      signal(9,2,3,8);
      bud(10,2,3,-6,2,0,1,joint);
      bud(11,3,8,-5,3,0,1,edge);
      signal(10,0,1,1);
      bud(11,0,1,2,1,6,2,paddle,pair);
      bud(12,0,1,0,2,10,2,paddle,pair);
      bud(13,0,1,-3,4,14,2,paddle,pair);
      bud(14,0,1,-7,6,18,1,edge,pair);
      signal(14,1,3,4);
      bud(15,1,3,-6,0,0,1,paddle);
      bud(16,1,3,-11,1,0,1,edge);
      thicken(17,1,3,0,6);
      thicken(18,2,4,0,5);
      thicken(19,0,1,2,3);
      signal(20,1,2,5);
      bud(21,1,2,-2,-4,4,1,joint,pair);
      bud(22,2,6,-3,-1,0,1,sole);
      signal(22,0,1,4);
      bud(23,0,1,-5,-4,4,1,joint,pair);
      bud(24,1,7,-3,-1,0,1,sole);
      bud(25,0,1,3,4,0,1,ridge);
      bud(26,0,1,-2,4,0,1,ridge);
      thicken(28,2,1,2,3);
      break;
    }
    case 2:{
      mix=[29,9,3,5,4,6,23,0];
      const plate=[9,5,1,0,1,1,8,0],strut=[4,1,2,1,0,0,2,0];
      signal(0,0,1,1);
      thicken(1,0,1,2,3);
      bud(2,0,1,5,0,0,2,plate,axis);
      signal(3,0,1,1);
      bud(4,0,1,0,4,0,2,plate);
      signal(5,1,2,3);
      bud(6,1,2,4,0,0,1,plate,axis);
      thicken(7,2,3,2,3);
      thicken(8,1,2,2,5);
      bud(9,1,2,0,3,0,1,ridge);
      signal(10,1,1,4);
      bud(11,1,1,0,1,7,1,strut,pair);
      signal(12,2,4,5);
      bud(13,2,4,0,-4,0,1,strut);
      bud(14,3,5,1,-4,0,1,sole);
      signal(14,0,1,2);
      bud(15,0,1,0,2,9,1,strut,pair);
      signal(16,1,4,6);
      bud(17,1,4,0,-5,0,1,strut);
      bud(18,2,6,1,-4,0,1,sole);
      signal(17,0,1,3);
      bud(18,0,1,9,-1,0,2,[6,6,1,1,1,0,2,0]);
      signal(19,1,7,7);
      bud(20,1,7,4,1,0,1,joint);
      bud(21,2,7,1,2,3,1,[1,2,0,1,0,0,1,6],pair);
      bud(21,2,7,2,-1,2,1,fin,pair);
      bud(22,1,7,1,4,0,1,fin);
      bud(24,0,1,-10,1,0,1,ridge);
      thicken(25,1,7,2,2);
      bud(26,2,3,0,2,0,1,ridge);
      break;
    }
    default:throw RangeError('unknown program');
  }
  return {seed:{field:1,mix},rules};
}

export function grownBody(G,age=32,variant=0){
  if(!Number.isInteger(age)||age<0||age>64)throw RangeError('invalid growth step');
  const g=G.compile(growthSource(variant));
  const body=G.create(g,1,2048,30000*G.Q,50*G.Q);
  for(let i=0;i<age;i++)G.step(body,g,5);
  return body;
}
