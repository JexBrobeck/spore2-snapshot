// T114 A. Read only the inherited instructions. No lineage labels,
// selection state, elapsed time, RNG or references to a planet.
const unit=x=>Math.min(1,Math.max(0,x));
const sum=a=>a.reduce((n,v)=>n+v,0);
export function appearance(program){
  const seed=program.seed.mix,base=Math.max(1,sum(seed));
  let count=0,reach=0,width=0,growth=0,pairs=0,age=0,spacing=0,contrast=0,last=0;
  const tissue=Array(8).fill(0);
  for(const {effect,pattern,age:interval,spacing:gap} of program.rules){
    if(effect[0]!=='bud')continue;
    const [,delta,amount,mix]=effect;
    const length=Math.hypot(...delta);
    if(count)contrast+=Math.abs(length-last);
    last=length;
    reach+=length;width+=Math.abs(delta[2]);growth+=amount;
    pairs+=Number(pattern[0]==='mirror');age+=interval[0];spacing+=gap;
    for(let i=0;i<8;i++)tissue[i]+=mix[i];
    count++;
  }
  const n=Math.max(1,count),mass=Math.max(1,sum(tissue));
  return {
    soft:unit(.15+1.5*(seed[0]-seed[4])/base+1.4*(tissue[0]-tissue[4])/mass),
    girth:unit(.5+.28*(growth/n-1.5)+.06*(5-reach/n)),
    taper:unit(.13+reach/(11*n)),
    span:unit(.85*pairs/n+width/(8*n)),
    bands:unit(.1+contrast/(7*n)+.09*(spacing/n-1)),
    phase:unit(age/(32*n)),
    warm:unit(3.8*seed[6]/base+1.2*tissue[6]/mass-.37),
    violet:unit(5.2*seed[4]/base+1.3*tissue[4]/mass-.4)
  };
}

// Average the current residents, including undeveloped reservations.
// All results belong to the caller. Even identical programs share no state.
export function familyAppearances(active,reserved){
  const means=[],counts=[];
  const people=[...active,...reserved].sort((a,b)=>a.id-b.id);
  for(const {line,program} of people){
    const sample=appearance(program);
    if(!means[line]){means[line]=sample;counts[line]=1;continue;}
    const m=means[line],n=++counts[line];
    for(const key of Object.keys(m))m[key]+=(sample[key]-m[key])/n;
  }
  return means;
}

export function blendPigment(a,b,c,look){
  return a.map((v,i)=>{
    const cool=v+(b[i]-v)*look.violet;
    return cool+(c[i]-cool)*look.warm;
  });
}
