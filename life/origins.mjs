// Read the path assigned on a successful bud in life-growth.js. A site is
// one expression of a rule. The same rule can fire at several parents or
// make multiple copies at one parent. Later thickening may have other causes.
export function originOf(site){
  if(site.path==='0'&&site.parent===null)return {step:0,rule:null,copy:null};
  const match=/^(0(?:\.\d+\.\d+\.\d+)*)\.(\d+)\.(\d+)\.(\d+)$/.exec(site.path);
  if(!match||match[1]!==site.parent||+match[2]>=64||+match[3]>=48||+match[4]>=8)
    throw RangeError('unrecognized development path');
  return {step:1+Number(match[2]),rule:Number(match[3]),copy:Number(match[4])};
}

export function genealogy(body){
  const origins=body.zones.map(originOf),paths=new Map();
  return body.zones.map((site,i)=>{
    const parent=site.parent===null?null:paths.get(site.parent);
    if(parent===undefined||paths.has(site.path))throw RangeError('invalid development order');
    paths.set(site.path,i);
    const {rule}=origins[i],shared=[],siblings=[],children=[];
    for(let j=0;j<origins.length;j++){
      if(body.zones[j].parent===site.path)children.push(j);
      if(j===i||origins[j].rule!==rule)continue;
      shared.push(j);
      if(body.zones[j].parent===site.parent&&origins[i].step===origins[j].step)siblings.push(j);
    }
    return {index:i,parent,...origins[i],shared,siblings,children};
  });
}
