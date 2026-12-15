// Presentation only. Positions are always reconstructed from the unposed
// surface. This code cannot move an agent, spend tissue or change a genome.
const {sin,cos,sqrt,PI,min,max,hypot,abs}=Math, tau=2*PI;
const clamp=x=>max(0,min(1,x));
function ramp(a,b,x){const t=clamp((x-a)/(b-a));return t*t*(3-2*t);}

// Discover downward branches ending near the floor. Use actual paid bends
// and endpoints, including an extra pair when the graph grows one.
export function supports(zones){
  const byPath=new Map(zones.map(z=>[z.path,z]));
  const low=min(...zones.map(z=>z.pos[1])),result=[];
  if(low> -5)return result;
  for(const end of zones){
    if(end.pos[1]>low+1||abs(end.pos[2])<2)continue;
    const knee=byPath.get(end.parent),hip=byPath.get(knee?.parent);
    if(!hip||knee.pos[1]<=end.pos[1]||hip.pos[1]<=knee.pos[1])continue;
    if(abs(end.pos[2]-hip.pos[2])>3)continue;
    const [x,y,z]=end.pos,[a,b]=hip.pos,[u,v]=knee.pos;
    const upper=hypot(u-a,v-b),lower=hypot(x-u,y-v);
    if(min(upper,lower)<1||hypot(x-a,y-b)<2)continue;
    result.push({x,y,z,a,b,u,v,upper,lower,sign:(u-a)*(y-b)-(v-b)*(x-a)>=0?1:-1,site:end.path});
  }
  return result;
}

// During support the foot travels backwards at a constant relative speed.
// A cubic return matches that speed at both endpoints, with zero vertical
// velocity at contact. The two diagonal groups overlap during weight shift.
export function strideAt(phase){
  const t=phase-Math.floor(phase),p=.58;
  if(t<p)return [1-2*t/p,0];
  const s=(t-p)/(1-p);
  return [-1+2*ramp(0,1,s)/p-2*(1-p)*s/p,16*s*s*(1-s)*(1-s)];
}

function bend(leg,phase,drive,bob){
  const {x,y,z,a,b,u,v,upper,lower,sign}=leg;
  const [back,lift]=strideAt(phase+((x>=0)===(z>=0)?0:.5));
  const step=min(1.28,(upper+lower)*.15)*drive;
  const dx=back*step,dy=lift*step*.86;
  const rx=x+dx-a,ry=y+dy-b-bob;
  const d=hypot(rx,ry),limit=max(abs(upper-lower)+.01,min(d,upper+lower-.012));
  const along=(upper*upper-lower*lower+limit*limit)/(2*limit);
  const out=sign*sqrt(max(0,upper*upper-along*along));
  // Blend through a near-straight rest pose without flipping the knee.
  const kx=a+(along*rx+out*ry)/d,ky=b+bob+(along*ry-out*rx)/d;
  leg.dx=dx;leg.dy=dy;leg.kx=(kx-u)*drive;leg.ky=(ky-v)*drive;
}

// Scalar weights live next to one mutable render buffer, never in the
// packet bank. Remaining at a given phase is completely motionless.
export function articulation(positions,zones,swim){
  const rest=positions.slice(),n=rest.length/3,legs=swim?[]:supports(zones);
  const data=new Float32Array(n*8),joint=new Int16Array(n*2).fill(-1);
  let bottom=Infinity,back=0,high=0;
  for(let i=0;i<rest.length;i+=3){
    bottom=min(bottom,rest[i+1]);back=min(back,rest[i]);high=max(high,rest[i+1]);
  }
  for(let j=0;j<n;j++){
    const i=3*j,k=8*j,x=rest[i],y=rest[i+1],z=rest[i+2];
    const tail=ramp(.4,1,x/min(-12,back)),wing=ramp(4,21,abs(z));
    const amplitude=tail*(swim?2.5:1.64);
    const wave=x*.134;
    data[k]=amplitude*cos(wave);data[k+1]=amplitude*sin(wave);
    data[k+2]=ramp(bottom+1,bottom+max(3,-bottom),y);
    data[k+3]=ramp(0,max(6,high),y);
    if(swim){
      const lag=(abs(z)-4)*.092+x*.035;
      data[k+4]=wing*3.24*cos(lag);data[k+5]=wing*3.24*sin(lag);
      data[k+6]=wing*Math.sign(z);
    }else{
      let nearest=Infinity,next=Infinity,id=-1,other=-1;
      for(let t=0;t<legs.length;t++){
        const l=legs[t],d=(l.x-x)**2+(l.z-z)**2;
        if(d<nearest){next=nearest;other=id;nearest=d;id=t;}
        else if(d<next){next=d;other=t;}
      }
      if(id<0)continue;
      const l=legs[id],weight=ramp(l.b+1,l.y+1,y)*ramp(32,7,nearest);
      if(weight===0)continue;
      // Blend between close supports. A hard Voronoi boundary would
      // pull adjoining tissue in opposite directions on a six-foot gait.
      joint[2*j]=id;joint[2*j+1]=other;
      data[k+7]=.5*ramp(28,0,next-nearest);
      data[k+4]=weight;
      data[k+5]=ramp(l.v+.7,l.y,y);
      data[k+6]=ramp(bottom+.3,l.v,y)*(1-ramp(l.v,l.b,y));
    }
  }
  let last=NaN,previous=NaN,motion=NaN;
  function pose(out,phase,breath,drive){
    if(last===phase&&previous===breath&&motion===drive)return false;
    last=phase;previous=breath;motion=drive;
    const p=phase*tau,s=sin(p),c=cos(p),air=sin(breath*tau);
    const bob=swim?.49*air:.105*air-.245*drive*s*s;
    const sweep=drive,pulse=air*.16;
    for(const l of legs)bend(l,phase,drive,bob);
    for(let j=0;j<n;j++){
      const i=3*j,k=8*j,x=rest[i],y=rest[i+1],z=rest[i+2];
      let dx=0,dy=bob*data[k+2]+pulse*data[k+3];
      let dz=(data[k]*s+data[k+1]*c)*sweep+z*data[k+3]*pulse*.055;
      if(swim){
        dy+=(data[k+4]*s-data[k+5]*c)*sweep;
        dz-=.5*data[k+6]*s*s*sweep;
      }else if(joint[2*j]>=0){
        const l=legs[joint[2*j]],w=data[k+4],end=data[k+5],knee=data[k+6],mix=data[k+7];
        let sx=end*l.dx+knee*l.kx,sy=end*l.dy+knee*l.ky;
        if(mix){
          const m=legs[joint[2*j+1]];
          sx+=mix*(end*m.dx+knee*m.kx-sx);
          sy+=mix*(end*m.dy+knee*m.ky-sy);
        }
        dx=w*sx;
        dy=dy*(1-w)+w*sy;
        dz*=1-w;
      }
      out[i]=x+dx;out[i+1]=max(bottom,y+dy);out[i+2]=z+dz;
    }
    return true;
  }
  return {pose,supports:legs.length,bytes:data.byteLength+rest.byteLength+joint.byteLength};
}
