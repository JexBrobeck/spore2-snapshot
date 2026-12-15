// The worker can construct this packet without importing a renderer.
// Exact shape keys keep a stale packet from replacing a newer body.
import {sculpt} from './skin.mjs';
import {describeBody,skinLimits} from './shape.mjs';

export function boundsOf(position){
  const low=[Infinity,Infinity,Infinity],high=[-Infinity,-Infinity,-Infinity];
  for(let j=0;j<position.length;j+=3){
    for(let k=0;k<3;k++){
      low[k]=Math.min(low[k],position[j+k]);
      high[k]=Math.max(high[k],position[j+k]);
    }
  }
  return {low,high};
}

// A small accessibility approximation. Darken concave seams where other
// paid zones cover the upper hemisphere. It affects light, never tissue.
function ambient(mesh,body){
  const zones=body.zones;
  const packed=new Float32Array(4*zones.length);
  for(let i=0;i<zones.length;i++){
    const z=zones[i],r=Math.cbrt(z.tissue.reduce((a,b)=>a+b,0));
    packed.set(z.pos,i*4);
    packed[4*i+3]=r*r;
  }
  const {position:p,normal:n,site,finish}=mesh;
  const ao=new Uint8Array(site.length);
  for(let i=0;i<site.length;i++){
    const k=3*i,x=p[k],y=p[k+1],z=p[k+2],nx=n[k],ny=n[k+1],nz=n[k+2];
    let blocked=0;
    for(let j=0;j<packed.length;j+=4){
      if(j===site[i]*4)continue;
      const a=packed[j]-x,b=packed[j+1]-y,c=packed[j+2]-z;
      const d=a*a+b*b+c*c,q=packed[j+3];
      if(d>42*q||q===0)continue;
      const toward=a*nx+b*ny+c*nz;
      if(toward<0)continue;
      blocked+=toward/Math.sqrt(d+.01)*q/(d+q);
    }
    ao[i]=Math.round(255*Math.max(.43,1/(1+blocked*(finish[i]===2?.24:.80))));
  }
  return ao;
}

export function pack(body,tier='focus',budgets={}){
  const attempts=[],key=describeBody(body).key;
  const order=Object.keys(skinLimits);
  if(!order.includes(tier))throw RangeError('unknown skin tier');
  const maxTriangles=budgets.triangles??skinLimits[tier],maxBytes=budgets.bytes??2097152;
  if(!Number.isSafeInteger(maxTriangles)||maxTriangles<1||maxTriangles>skinLimits[tier]||
     !Number.isSafeInteger(maxBytes)||maxBytes<1||maxBytes>2097152)throw RangeError('invalid upload budget');
  // A host without a worker can still request the bounded site mesh. Keep
  // the same key, limits and admission checks as a contour rejection.
  if(budgets.branches===true){
    attempts.push({tier,reason:'branch detail requested'});
    return {key,tier:'branches',attempts,maxTriangles,maxBytes};
  }
  // Never substitute a neighbor, edit a site, or reroll an offspring after
  // a visual rejection. Fall back only to the same graph at lower detail.
  for(const level of order.slice(order.indexOf(tier))){
    let mesh;
    try{
      mesh=sculpt(body,level,{triangles:Math.min(maxTriangles,skinLimits[level]),bytes:maxBytes});
    }catch(e){
      if(!(e instanceof RangeError)||![
        'triangle budget','skin index budget','skin byte budget','unresolved growth site',
        'ambiguous skin boundary','unresolved skin crease','empty contour triangle',
        'skin grid budget','clipped skin','disconnected growth sites'
      ].includes(e.message))throw e;
      attempts.push({tier:level,reason:e.message});
      if(e.message==='disconnected growth sites')break;
      continue;
    }
    if(mesh.key!==key)throw Error('growth changed during build');
    const bytes=mesh.bytes+mesh.site.length;
    // The dynamic mark byte is allocated on the receiving side.
    if(bytes+mesh.site.length>maxBytes){
      attempts.push({tier:level,reason:'ambient byte budget'});continue;
    }
    return {...mesh,bytes,ao:ambient(mesh,body),bounds:boundsOf(mesh.position),attempts,maxTriangles,maxBytes};
  }
  return {key,tier:'branches',attempts,maxTriangles,maxBytes};
}

export function buffers(packet){
  return Object.values(packet).filter(v=>ArrayBuffer.isView(v)).map(v=>v.buffer);
}
