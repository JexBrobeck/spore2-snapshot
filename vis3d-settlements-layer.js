// T66. A home is a recorded house, not a household count. Its lot, heading
// and dimensions within that cell are reconstructed from seed, k and index.
// Nothing here assigns owners, advances decay or creates a building record.
const walls={hide:0xd5ba86,wattle:0xdaa974,turf:0x899259,mud:0xbf8559,timber:0xad7143,
  brick:0xb26343,stone:0xc3beb0,ventmud:0x7e837f,coral:0xdf997a};
const roofs={brush:0x936139,thatch:0xe1ae53,flat:0xbf906e,shingle:0x885745,
  tile:0xc54e32,slate:0x4a5968,shellvault:0xe1c7aa,coralroof:0x9e5a62};
const unit=44/9;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function townCells(ctx){
  const {P,focus}=ctx,out=[];
  for(const st of P.settlements||[]){
    if(!st?.homes?.length||!(st.k>=0&&st.k<P.W*P.H))continue;
    const dx=Math.abs(st.k%P.W-focus%P.W),dz=Math.abs(Math.floor(st.k/P.W)-Math.floor(focus/P.W));
    if(Math.min(dx,P.W-dx)<=4&&dz<=4)out.push(st);
  }
  return out.sort((a,b)=>a.k-b.k);
}
export function lot(seed,k,index,n){
  const turn=((Math.imul(k+1,0x45d9f3b)^(seed|0))>>>0)*1.462918079e-9;
  const angle=turn+index*2.39996323;
  const r=.41*unit*Math.sqrt(index/Math.max(n,10));
  return {x:r*Math.sin(angle),z:r*Math.cos(angle),size:Math.min(.38,1.15/Math.sqrt(n)),
    yaw:turn+Math.round(index*.618)*Math.PI/2};
}
function house(T,buffer,h,style,q,slot,detail){
  const {pos,col,occupied}=buffer;
  const C=Math.cos(slot.yaw)*slot.size,S=Math.sin(slot.yaw)*slot.size;
  const age=clamp(h.d||0,0,3),ruin=h.s>=2,empty=h.s===1;
  const storeys=style.storeys==='s3'?3:style.storeys==='s2'?2:1;
  const height=ruin?(h.s===3?.09:Math.max(.1,.54-.16*age)):storeys*.83*(empty?1-.29*age:1);
  const x=q.x+slot.x,z=q.z+slot.z;
  const point=(i,j,y)=>[x+C*i+S*j,q.y+slot.size*y,z-S*i+C*j];
  const tint=new T.Color(0x807d73);
  const paint=hex=>new T.Color(hex).lerp(tint,ruin?.92:empty?.35+.35*age:0);
  const wall=paint(walls[style.wall]??0xb59876),roof=paint(roofs[style.roof]??0x835b43);
  const triangle=(a,b,c,color)=>{
    pos.push(...a,...b,...c);
    for(let v=0;v<3;v++)col.push(color.r,color.g,color.b);
  };
  const quad=(a,b,c,d,color)=>{triangle(a,b,c,color);triangle(a,c,d,color);};
  const ring=(y,w,d)=>[point(-w,-d,y),point(-w,d,y),point(w,d,y),point(w,-d,y)];
  const base=ring(-.18,.46,.39),top=ring(height,.46,.39);
  if(detail)for(let i=0;i<4;i++){
    const j=(i+1)%4;
    quad(base[i],base[j],top[j],top[i],wall);
  }
  if(ruin||style.roof==='flat'||!detail){
    quad(...top,ruin?wall:roof);
  }else{
    const eaves=ring(height,.55,.47);
    const peak=height+(style.roof==='thatch'?.68:style.roof==='slate'?.32:.49)*(empty?1-age*.85:1);
    const a=point(-.43,0,peak),b=point(.43,0,peak);
    triangle(eaves[0],eaves[1],a,roof);triangle(eaves[2],eaves[3],b,roof);
    quad(eaves[1],eaves[2],b,a,roof);quad(eaves[3],eaves[0],a,b,roof);
  }
  if(!detail||ruin)return;
  const pane=(a,b,y0,y1,c)=>quad(point(a,.4,y0),point(b,.4,y0),point(b,.4,y1),point(a,.4,y1),c);
  pane(-.34,-.1,0,.5,paint(0x462f26));
  if(style.window&&style.window!=='none'){
    for(let j=0;j<storeys;j++){
      const y=(j+.51)*height/storeys;
      if(h.s===0)occupied.push(pos.length/3);
      pane(.04,.32,y-.12,y+.12,paint(style.window==='glass'?0x73959c:0x513830));
    }
  }
}
export function createSettlementsLayer(region){
  // T43 uses separate instances for its two levels. A supplied region
  // implementation owns only its batches and never touches ground meshes.
  if(region)return {...region,id:'settlements',owner:'gpt(astra)',levels:['region']};
  let mesh,cache,stats={};
  function dispose(){
    if(mesh){mesh.removeFromParent();mesh.geometry.dispose();mesh.material.dispose();}
    mesh=cache=null;stats={draws:0,triangles:0,houses:0,detailed:0,footprints:0,omitted:0};
  }
  function build(ctx){
    const {P,THREE:T}=ctx;
    const small=ctx.phone||ctx.tier==='low';
    const cap=Math.max(0,Math.min(small?16000:40000,ctx.triBudget??Infinity,ctx.budget?.tris??Infinity));
    const key=[P,P.settlements,ctx.group,ctx.focus,P.step_,P.year,ctx.revision,ctx.tile?.win,cap,ctx.budget?.draws];
    if(cache&&key.every((x,i)=>x===cache[i]))return stats;
    dispose();cache=key;
    if(ctx.level!=='ground'||ctx.budget?.draws===0)return stats;
    const towns=townCells(ctx),total=towns.reduce((n,st)=>n+st.homes.length,0);
    // Admit one lot in each town before its neighbours receive a second
    // lot. If even footprints cannot fit, report the omitted records.
    const admitted=new Uint16Array(towns.length);
    let room=Math.min(total,Math.floor(cap/2));
    while(room>0)for(let i=0;i<towns.length&&room>0;i++){
      if(admitted[i]<towns[i].homes.length){admitted[i]++;room--;}
    }
    const buffer={pos:[],col:[],occupied:[]};
    let left=admitted.reduce((n,count)=>n+count,0);
    const api=globalThis.Buildings??globalThis.window?.Buildings;
    for(const [index,st] of towns.entries()){
      if(!admitted[index])continue;
      const sp=P.animals?.find(a=>a.id===st.sp);
      const centre=ctx.cellToLocal(st.k%P.W,Math.floor(st.k/P.W));
      for(let i=0;i<admitted[index];i++){
        const h=st.homes[i];
        const space=cap-buffer.pos.length/9;
        const style=sp?.arch?.styles?.length&&api?api.styleOf(sp,h.v):{};
        const slot=lot(P.seed??P.p?.seed,st.k,i,st.homes.length);
        const y=ctx.groundY(centre.x+slot.x,centre.z+slot.z);
        const detail=space>=22+2*(left-1);
        house(T,buffer,h,style||{},{x:centre.x,z:centre.z,y},slot,detail);
        if(detail)stats.detailed++;else stats.footprints++;
        stats.houses++;left--;
      }
    }
    stats.omitted=total-stats.houses;stats.triangles=buffer.pos.length/9;
    if(!stats.triangles)return stats;
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(buffer.pos,3));
    g.setAttribute('color',new T.Float32BufferAttribute(buffer.col,3));g.computeVertexNormals();
    // Identify the six vertices of each lived-in pane without guessing from paint.
    const mask=new Uint8Array(buffer.pos.length/3);
    for(const start of buffer.occupied)mask.fill(1,start,start+6);
    g.setAttribute('occupiedPane',new T.BufferAttribute(mask,1));
    mesh=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,flatShading:true,side:T.DoubleSide}));
    mesh.userData.layer='settlements';mesh.name='Ground homes';ctx.group.add(mesh);stats.draws=1;
    return stats;
  }
  return {id:'settlements',owner:'gpt(astra)',levels:['ground'],
    budget:{ground:{draws:8,tris:40000},region:{draws:1,tris:4000}},
    build,frame:build,dispose,stats:()=>({...stats})};
}
