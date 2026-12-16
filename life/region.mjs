// Region uses a stylised cluster, never a pickable or promoted resident.
import {anchor,ease} from './handoff.mjs';
import {blendPigment} from './appearance.mjs';
import * as math from '../vis3d-creature-region.js';
const {populations,plan}=math.default??globalThis.Vis3DCreatureRegion;
const unit=44/9;
const {sin,cos,PI,min,max,sqrt}=Math;

// A keel with swept fins, a wide fork and an upright fan. Each closed
// taper is eight triangles, with a mineral highlight on its upper facets.
function silhouette(T,row,tris){
  const vertices=[],colours=[];
  const [r,g,b]=row.colour;
  const tint=new T.Color().setRGB(r/255,g/255,b/255,T.SRGBColorSpace);
  function taper(x,z,dx,dz,width,height){
    const l=Math.hypot(dx,dz),u=-dz/l*width,v=dx/l*width;
    const base=[x,0,z],tip=[x+dx,0,z+dz],cx=x+.43*dx,cz=z+.43*dz;
    const ring=[[cx+u,0,cz+v],[cx,height,cz],[cx-u,0,cz-v],[cx,-height,cz]];
    function face(a,b,c,light,glint){
      vertices.push(...a,...b,...c);
      const colour=tint.clone().multiplyScalar(light).lerp(new T.Color(0xffdf98),glint);
      for(let i=0;i<3;i++)colours.push(colour.r,colour.g,colour.b);
    }
    for(let i=0;i<4;i++){
      const a=ring[i],b=ring[(i+1)%4];
      face(base,a,b,[1.1,.66,.35,.45][i],0);
      face(tip,b,a,[1.38,1,.48,.65][i],i===0?.28*(1-(row.look?.soft??0)):0);
    }
  }
  const shape=row.shape;
  if(row.look){
    const {soft,girth,taper:tip,span,bands,phase}=row.look;
    taper(0,.83,0,-1.35-.65*tip,.24+.3*girth+.15*soft,.25+.21*soft);
    if(tris>8)for(const sign of [-1,1]){
      taper(0,.55-phase,sign*(.34+1.34*span),1.6*bands-1.18,.15+.18*soft,.19+.09*girth);
    }
  }else if(row.line==null&&tris>8){
    // Three swept shapes per group, sharing the old 24-triangle allowance.
    // Wings form a broad V, swimmers a narrow school, walkers a loose wedge.
    const [spread,trail,width]=[[.64,.52,.27],[.46,.4,.16],[.81,.74,.32]][shape];
    taper(0,.18,0,-1.15,width,.23);
    for(const sign of [-1,1])taper(sign*spread,.18+trail,-sign*.16,-.97,width*.9,.19);
  }else{
    taper(0,shape===0?.94:.7,0,shape===1?-1.45:-1.72,[.4,.24,.55][shape],.34);
  }
  if(!row.look&&row.line!=null&&tris>8)for(const sign of [-1,1]){
    const [start,dx,dz,w]=[[.22,.82,-.66,.23],[-.23,1.12,.96,.32],[.32,.69,-1.12,.27]][shape];
    taper(0,start,sign*dx,dz,w,.23);
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(colours,3));
  return geometry;
}
function batch(T,group,row,count,tris){
  const geometry=silhouette(T,row,tris);
  const material=new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false});
  const mesh=new T.InstancedMesh(geometry,material,count);
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  mesh.name='Region '+row.key;
  mesh.userData.layer='creatures';
  mesh.userData.lineage=row.key;
  mesh.userData.familyPass=row.line!=null;
  mesh.frustumCulled=false;
  group.add(mesh);
  const bytes=mesh.instanceMatrix.array.byteLength+Object.values(geometry.attributes)
    .reduce((n,a)=>n+a.array.byteLength,0);
  return {mesh,bytes,dispose(){mesh.removeFromParent();mesh.dispose();geometry.dispose();material.dispose();}};
}

export function regional(T,group,host){
  const placed=new Map(),pose=new T.Object3D();
  let previous=null,rows=[],batches=[],layout='',time=0;
  function dispose(){
    for(const b of placed.values())b.dispose();
    placed.clear();previous=null;rows=[];batches=[];layout='';
  }
  function render(ctx,p,dt=0){
    if(Number.isFinite(dt))time+=min(.1,max(0,dt));
    const focus=ctx.focus??host?.location(p),radius=ctx.radius??12;
    const home=host?.location(p)??-1;
    // Only recompute cover on a new simulation revision or window. Always
    // reproject: the view can bend the terrain without moving the focus.
    const revision=host?.revision?.(p);
    const key=[p,p.step_,p.p?.seed,p.animals,home,revision,focus,radius,ctx.revision];
    const fresh=!previous||key.some((v,i)=>v!==previous[i])||
      (p.step_==null&&ctx.revision==null&&p.animals?.length)||
      (home>=0&&revision==null);
    if(fresh){
      rows=populations(p,focus,radius,home,home<0?null:host.counts?.(p));
      const means=home<0?null:host.looks?.(p);
      for(const row of rows)if(row.line!=null&&means?.[row.line]){
        row.look=means[row.line];
        row.colour=blendPigment([44,160,144],[105,100,174],[208,91,63],row.look);
      }
      previous=key;
    }
    const b=ctx.budget??{};
    const stamp=[ctx.tier,ctx.phone,ctx.triBudget,b.tris,b.draws,b.instances,b.gpuMiB].join('/');
    if(fresh||stamp!==layout){
      batches=plan(rows,ctx);layout=stamp;
      for(const [id,item] of placed)if(!batches.some(v=>v.row.key===id)){
        item.dispose();placed.delete(id);
      }
      for(const entry of batches){
        const {row,count,tris}=entry;
        const sig=[count,tris,row.shape,...row.colour,...Object.values(row.look??{})].join('/');
        let item=placed.get(row.key);
        if(item?.sig!==sig){
          item?.dispose();
          item=batch(T,group,row,count,tris);
          item.sig=sig;placed.set(row.key,item);
        }
        entry.item=item;
      }
    }
    const cost={draws:0,tris:0,instances:0,bytes:0,rig:0,ids:[],tiers:[],
      abundance:0,projected:0,available:rows.length,lineages:[]};
    const high=min(1,max(0,((ctx.h??.6)-.27)/.73));
    for(const {row,count,tris,item} of batches){
      const {mesh}=item;
      const family=row.line!=null;
      if(!family&&(ctx.h<.27||ctx.h>.92)){mesh.visible=false;cost.bytes+=item.bytes;continue;}
      const angle=family?row.line*2*PI/3:(row.id*.381966%1)*2*PI;
      let n=0;
      for(let i=0;i<count;i++){
        const {k,n:weight}=row.cells[i];
        const q=ctx.cellToLocal(k%p.W,Math.floor(k/p.W));
        if(!q||!Number.isFinite(q.x+q.y+q.z))continue;
        // Offsets separate overlapping symbols within the source cell.
        // Neither the offset nor a projected count is a recorded position.
        let s=(.52+.22*sqrt(min(9,weight)))*(1+.21*high);
        const offset=(family?.255:.19)*unit;
        let x=sin(angle)*offset,z=cos(angle)*offset;
        if(family&&ctx.handoff>0){
          const t=ease(ctx.handoff),target=anchor(row.line);
          s+=(.30-s)*t;
          x+=(target.x-x)*t;z+=(target.z-z)*t;
        }
        let lift=0,bank=0,yaw=angle;
        if(!family){
          // T113. An animated symbol, always inside the source cell. The
          // shared phase keeps neighbouring marks of one species together.
          const flying=row.shape===2,swimming=row.shape===1;
          const phase=time*(flying?1.48:swimming?1.1:.87)+angle;
          const stride=sin(phase)*(flying?.68:.47);
          x+=stride*cos(angle);z-=stride*sin(angle);
          yaw+=.38*cos(phase);
          if(flying){lift=.94+.26*sin(phase*2);bank=.32*cos(phase*2);}
          else if(swimming)bank=.18*sin(phase*3);
          else lift=.105*Math.abs(sin(phase*5));
          s=(.44+.19*sqrt(min(22,weight)))*(1+.21*high);
        }
        pose.position.set(q.x+x,q.y+.4*s+.04+lift,q.z+z);
        pose.rotation.set(0,yaw,bank,'YXZ');
        pose.scale.setScalar(s);pose.updateMatrix();
        mesh.setMatrixAt(n++,pose.matrix);
      }
      const visibility=family?1:1-min(1,max(0,ctx.handoff??0));
      mesh.count=n;mesh.visible=n>0&&visibility>0;
      mesh.material.opacity=min(1,max(0,ctx.fade??1))*visibility;
      cost.bytes+=item.bytes;
      if(!mesh.visible)continue;
      mesh.instanceMatrix.needsUpdate=true;
      cost.draws++;cost.instances+=n;cost.tris+=tris*n;
      if(family)cost.abundance+=row.total;else cost.projected+=row.total;
      cost.lineages.push({key:row.key,count:row.total,cells:row.cells.length,shown:n});
    }
    return cost;
  }
  // A zero blend is reversible. Keep the allocation until level exit
  // and include it in the reported bytes even when there are no draws.
  function hide(){
    let bytes=0;
    for(const {mesh,bytes:size} of placed.values()){
      mesh.visible=false;bytes+=size;
    }
    return bytes;
  }
  return {render,hide,dispose};
}
