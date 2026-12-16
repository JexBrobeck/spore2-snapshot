// T53. Project immutable populations to a bounded set of occupied cells.
// No page, RNG, simulation callbacks, terrain projection or Three.js here.
(function(root){
  'use strict';
  const colours=[[44,160,144],[105,100,174],[208,91,63]];
  const {min,max,floor}=Math;
  const bound=(n,cap)=>n==null?cap:Number.isFinite(n)?max(0,min(cap,floor(n))):0;
  const mod=(i,w)=>((i%w)+w)%w;
  const distance=(i,j,w,focus)=>{
    const dx=mod(i-focus%w+floor(w/2),w)-floor(w/2);
    const dz=j-floor(focus/w);
    return {r:max(Math.abs(dx),Math.abs(dz)),d:dx*dx+dz*dz};
  };
  // Same initial abundance proxy as Patch in closeup.js, before agents
  // are spawned. Cover measures occupancy, not a census of individuals.
  function projected(sp,k,home){
    const n=Math.round(sp.cover[k]*([18,10,6][sp.L?.size]??10));
    return max(home?.sp===sp.id?10+2*home.tier:0,min(22,max(2,n)));
  }
  function populations(P,focus,radius,home,counts){
    const {W,H}=P,rows=[];
    if(!Number.isInteger(focus)||focus<0||focus>=W*H)return rows;
    const radiusCells=bound(radius,Math.max(W,H)),ci=focus%W,cj=floor(focus/W);
    if(home>=0&&home<W*H&&distance(home%W,floor(home/W),W,focus).r<=radiusCells){
      for(let line=0;line<3;line++){
        const n=counts?.[line]||0;
        if(n>0)rows.push({key:'family/'+line,line,colour:colours[line],shape:line,
          cells:[{k:home,n,d:0}],total:n});
      }
    }
    if(!P.animals?.length)return rows;
    const towns=new Map((P.settlements||[]).map(t=>[t.k,t]));
    const cells=[];
    // Visit a wrapped longitude and each polar row at most once.
    const width=min(W,2*radiusCells+1);
    for(let j=max(0,cj-radiusCells);j<=min(H-1,cj+radiusCells);j++){
      for(let x=0;x<width;x++){
        const i=mod(ci-radiusCells+x,W),k=j*W+i;
        cells.push({k,d:distance(i,j,W,focus).d});
      }
    }
    const wild=[];
    for(const sp of P.animals){
      if(!sp.cover)continue;
      const occupied=[];
      let total=0;
      for(const {k,d} of cells){
        if(!(sp.cover[k]>.01)||sp.land!==(P.elev[k]>0))continue;
        const n=projected(sp,k,towns.get(k));
        occupied.push({k,n,d});total+=n;
      }
      if(!occupied.length)continue;
      occupied.sort((a,b)=>a.d-b.d||b.n-a.n||a.k-b.k);
      const shape=!sp.land?1:sp.L?.limbs===3?2:0;
      wild.push({key:'animal/'+sp.id,id:sp.id,shape,colour:sp.color??colours[shape],cells:occupied,total});
    }
    wild.sort((a,b)=>a.cells[0].d-b.cells[0].d||b.total-a.total||a.id-b.id);
    return rows.concat(wild);
  }

  // First reserve one silhouette per admitted lineage. Fill its distribution
  // nearest cell first in rounds, without spending the last draw twice.
  function plan(rows,ctx){
    const {budget:b={}}=ctx,phone=ctx.phone||ctx.tier==='low';
    const slots=bound(b.instances,phone?12:32);
    const triangles=min(bound(b.tris,40000),bound(ctx.triBudget,40000));
    const bytes=bound((b.gpuMiB??8)*1048576,8*1048576);
    let draws=min(bound(b.draws,6),slots,rows.length);
    // Each tapered facet group has 8 triangles. Positions and linear
    // colours are two float3 attributes. Instance matrices use 64 bytes.
    const fit=t=>min(floor(triangles/t),floor(bytes/(t*72+64)));
    draws=min(draws,fit(8));
    const tris=fit(24)>=draws?24:8;
    let left=min(slots,floor(triangles/tris),floor((bytes-draws*tris*72)/64));
    const result=rows.slice(0,draws).map(row=>({row,count:0,tris}));
    for(let i=0;left>0;i++){
      let any=false;
      for(const batch of result){
        if(!left)break;
        if(batch.row.cells.length>i){batch.count++;left--;any=true;}
      }
      if(!any)break;
    }
    return result;
  }
  const api={populations,plan};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  else root.Vis3DCreatureRegion=api;
})(globalThis);
