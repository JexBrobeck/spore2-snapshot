import assert from 'node:assert/strict';
import {articulation,strideAt} from '../../life/stance.mjs';
import {pack} from '../../life/pack.mjs';
import G from '../../life-growth.js';
import {grownBody} from '../../life/programs.mjs';

function orientation(p,i,j,k){
  const x=p[j]-p[i],y=p[j+1]-p[i+1],z=p[j+2]-p[i+2];
  const u=p[k]-p[i],v=p[k+1]-p[i+1],w=p[k+2]-p[i+2];
  return [y*w-z*v,z*u-x*w,x*v-y*u];
}
for(const t of [0,.58]){
  for(let i=0;i<2;i++){
    const left=strideAt(t-1e-5)[i],center=strideAt(t)[i],right=strideAt(t+1e-5)[i];
    assert(Math.abs(left+right-2*center)<1e-7,'contact velocity');
  }
}
for(let j=0;j<=100;j++){
  const p=j/100;
  assert(strideAt(p)[1]===0||strideAt(p+.5)[1]===0);
}
for(const tier of ['focus','near','far'])for(const form of [0,1,2]){
  const body=grownBody(G,32,form),m=pack(body,tier);
  const rig=articulation(m.position,body.zones,form===1);
  assert.equal(rig.supports,[4,0,6][form]);
  const out=m.position.slice();
  assert(rig.pose(out,0,0,0));assert(out.every((v,i)=>v===m.position[i]),'rest pose drift');
  assert(!rig.pose(out,0,0,0));
  let worst=1,negative=0,maxOffset=0,airborne=0;
  for(let t=0;t<48;t++){
    rig.pose(out,t/48,t/64,1);
    let low=Infinity;
    for(let i=0;i<out.length;i+=3){
      assert(Number.isFinite(out[i]+out[i+1]+out[i+2]));
      low=Math.min(low,out[i+1]);
      maxOffset=Math.max(maxOffset,Math.hypot(out[i]-m.position[i],out[i+1]-m.position[i+1],out[i+2]-m.position[i+2]));
    }
    assert(low>=m.bounds.low[1]);if(form!==1&&low>m.bounds.low[1]+.005)airborne++;
    for(let n=0;n<m.index.length;n+=3){
      const i=3*m.index[n],j=3*m.index[n+1],k=3*m.index[n+2];
      const [x,y,z]=orientation(m.position,i,j,k),[a,b,c]=orientation(out,i,j,k);
      const dot=(x*a+y*b+z*c)/(Math.hypot(x,y,z)*Math.hypot(a,b,c));
      if(!(dot>0))negative++;
      worst=Math.min(worst,dot);
    }
  }
  rig.pose(out,0,0,0);assert(out.every((v,i)=>v===m.position[i]),'rest pose drift');
  console.log(tier,form,{negative,airborne,worst,maxOffset,rigBytes:rig.bytes});
  assert.equal(negative,0,'orientation changed');
  assert.equal(airborne,0,'lost floor contact');
  assert(maxOffset>1&&maxOffset<5&&rig.bytes<=640*1024);
}
