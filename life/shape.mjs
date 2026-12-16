// Upper bounds apply even when the requested tier takes a fallback.
export const skinLimits=Object.freeze({focus:24000,near:6800,far:2050});

// Use complete values rather than a lossy hash or body ID. Capture once per
// submission. Only shape data crosses the boundary into a delayed build.
export function describeBody(body){
  if(!Array.isArray(body?.zones)||body.zones.length>128)throw RangeError('invalid site count');
  const paths=new Set();
  const pathOK=p=>typeof p==='string'&&p.length>0&&p.length<=128;
  const vec=(v,n,min)=>Array.isArray(v)&&v.length===n&&Array.from(v).every(x=>Number.isSafeInteger(x)&&x>=min&&x<=2147483647);
  const zones=Array.from(body.zones,site=>{
    const {path,parent,pos,axes,tissue,links}=site??{};
    if(!pathOK(path)||paths.has(path)||!(parent===null||pathOK(parent))||
       !vec(pos,3,-2147483648)||!vec(axes,3,1)||!vec(tissue,8,0)||
       !Array.isArray(links)||links.length>128||!Array.from(links).every(pathOK))
      throw RangeError('invalid growth site');
    paths.add(path);
    return {path,parent,pos:pos.slice(),axes:axes.slice(),tissue:tissue.slice(),links:links.slice()};
  });
  return {zones,key:JSON.stringify(zones)};
}
