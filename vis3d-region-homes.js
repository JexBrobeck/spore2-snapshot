// T67. Region implementation for createSettlementsLayer(regionHomes()).
// Three pitched roofs per symbol. Only location and population are records.
export function regionHomes(){
  let batch,stats={draws:0,triangles:0,towns:0,ruins:0};
  function dispose(){
    if(batch){batch.removeFromParent();batch.geometry.dispose();batch.material.dispose();batch=null;}
    stats={draws:0,triangles:0,towns:0,ruins:0};
  }
  function make(T,capacity){
    const points=[],colors=[];
    for(const [x,z,w] of [[-.52,.17,.43],[.47,.3,.39],[.14,-.48,.52]]){
      const ring=[[-1,-1],[-1,1],[1,1],[1,-1]];
      for(let i=0;i<4;i++){
        for(const [u,v] of [ring[i],ring[(i+1)%4],[0,0]]){
          points.push(x+w*u,u===0?1.6*w:.1,z+w*v);
          const k=[.68,1,.86,.53][i];colors.push(k,k,k);
        }
      }
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(points,3));
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    batch=new T.InstancedMesh(g,new T.MeshBasicMaterial({vertexColors:true,transparent:true,
      depthWrite:false,side:T.DoubleSide,forceSinglePass:true}),capacity);
    batch.frustumCulled=false;batch.name='Settlement roofs';batch.userData.layer='settlements';
    batch.instanceMatrix.setUsage(T.DynamicDrawUsage);
  }
  function frame(ctx){
    const {P,THREE:T,focus,group}=ctx;
    const cap=Math.floor(Math.min(ctx.triBudget??4000,ctx.budget?.tris??4000,4000)/12);
    const fade=Math.min(1,Math.max(ctx.fade??1,0));
    stats={draws:0,triangles:0,towns:0,ruins:0};
    if(batch)batch.visible=false;
    if(cap<1||ctx.budget?.draws===0||!fade)return stats;
    const radius=ctx.radius??12,rows=[];
    for(const list of [P.settlements,P.ruins])for(const st of list||[]){
      if(!Number.isInteger(st.k)||st.k<0||st.k>=P.W*P.H)continue;
      const i=st.k%P.W,j=Math.floor(st.k/P.W);
      const dx=((i-focus%P.W+P.W*1.5)%P.W)-P.W/2,dz=j-Math.floor(focus/P.W);
      if(Math.max(Math.abs(dx),Math.abs(dz))>radius)continue;
      const ruin=list===P.ruins||!!(st.homes?.length&&st.homes.every(h=>h.s>=2));
      rows.push({i,j,dx,dz,st,ruin,dist:dx*dx+dz*dz});
    }
    if(!rows.length)return stats;
    rows.sort((a,b)=>a.dist-b.dist||a.st.k-b.st.k);
    if(!batch||batch.instanceMatrix.count<cap){dispose();make(T,cap);}
    if(batch.parent!==group)group.add(batch);
    let n=0;
    const pose=new T.Object3D(),paint=new T.Color();
    const t=Math.max(0,Math.min(1,ctx.handoff??0));
    for(const {i,j,dx,dz,st,ruin} of rows){
      if(n>=cap)break;
      const q=ctx.cellToLocal(i,j);
      if(!q||!Number.isFinite(q.x+q.y+q.z))continue;
      const size=.54+Math.min(.96,.09*Math.log2(1+Math.max(0,st.size??st.n??0)));
      const inside=Math.max(Math.abs(dx),Math.abs(dz))<=4;
      const s=size*(1-t)+(inside?.23:0)*t;
      if(s<.001)continue;
      // Flatten inside the incoming tile only. At the cut the same cell is
      // centred on its ground lots even away from the equator.
      pose.position.set(q.x+(dx*44/9-q.x)*t,q.y+.04,q.z+(dz*44/9-q.z)*t);
      pose.rotation.y=st.k*2.399963;
      pose.scale.set(s,s*(ruin?.22:1),s);pose.updateMatrix();
      batch.setMatrixAt(n,pose.matrix);batch.setColorAt(n++,paint.set(ruin?0x999790:0xf09c62));
      if(ruin)stats.ruins++;else stats.towns++;
    }
    batch.count=n;batch.visible=n>0;batch.material.opacity=fade;
    if(n){batch.instanceMatrix.needsUpdate=true;batch.instanceColor.needsUpdate=true;stats.draws=1;}
    stats.triangles=n*12;
    return stats;
  }
  return {id:'settlements',owner:'gpt(astra)',levels:['region'],budget:{region:{draws:1,tris:4000}},
    build:frame,frame,dispose,stats:()=>({...stats})};
}
