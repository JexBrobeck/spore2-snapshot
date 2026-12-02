/* Browser-side audit. Each action and all following pages are collected synchronously. */
async function audit(spec) {
  const T = await import('/vendor/three/three.module.min.js');
  const api = window.__live;
  const canvas = document.querySelector('canvas');
  const scene = api.tiles.values().next().value.group.parent;
  const home = {...api.origin()};
  const R = 2500000, scale = Math.cos(home.lat);
  const events = [];
  const dispatch = T.EventDispatcher.prototype.dispatchEvent;
  T.EventDispatcher.prototype.dispatchEvent = function(event) {
    if (event.type === 'dispose') events.push({uuid:this.uuid ?? null,
      category:this.isInstancedMesh?'instanceMesh':this.isBufferGeometry?'geometry':this.isMaterial?'material':'other'});
    return Reflect.apply(dispatch,this,[event]);
  };
  const live = () => {
    const meshes=[];
    scene.traverse(o=>{
      if(o.isMesh) meshes.push({uuid:o.uuid,geometry:o.geometry.uuid,material:o.material.uuid,
        count:o.isInstancedMesh?o.count:null,attached:o.parent?.uuid});
    });
    return {meshes,instances:meshes.reduce((n,m)=>n+(m.count??0),0),instanced:meshes.filter(m=>m.count!==null).length};
  };
  function snapshot(label, firstEvent) {
    const tiles=[], pages=[], keys=[];
    let after=null;
    do {
      const page=api.listTileKeys({after,limit:7}); pages.push(page);
      keys.push(...page.keys); after=page.nextAfter;
      if(pages.length>200||keys.length!==new Set(keys).size)throw Error('Repeated or unbounded key page');
    } while(after!==null);
    const directKeys=[...api.tiles.keys()];
    if(directKeys.join('|')!==keys.join('|')||pages.some(p=>p.total!==keys.length))throw Error('Missing resident keys');
    for(let i=0;i<keys.length;i+=8){
      const batch=api.exportRegion(keys.slice(i,i+8));
      if(batch.missing.length||batch.truncatedTiles||batch.tiles.length!==batch.requested.length)throw Error('Incomplete export batch');
      for(const tile of batch.tiles){
        const rec=api.tiles.get(tile.key), g=rec.group;
        const terrain=g.children.find(o=>o.userData.owned===true);
        const direct={group:g.uuid,geometry:terrain.geometry.uuid,material:terrain.material.uuid,
          world:Array.from(terrain.matrixWorld.elements),
          pos:Array.from(terrain.geometry.attributes.position.array),index:Array.from(terrain.geometry.index.array),
          models:g.children.filter(o=>o.isInstancedMesh).map(o=>({kind:o.userData.kind,uuid:o.uuid,geometry:o.geometry.uuid,
            material:o.material.uuid,count:o.count,world:Array.from(o.matrixWorld.elements),matrices:Array.from(o.instanceMatrix.array)}))};
        tiles.push({tile,direct});
      }
    }
    const origin={...api.origin()}, pos=api.pos();
    return {label,origin,pos,geo:{lon:origin.lon+pos.x/(R*scale),lat:origin.lat-pos.z/R},
      keys,pages,tiles,edgeReport:api.edgeReport(),live:live(),disposals:events.slice(firstEvent),reported:api.disposalEvents(),guard:api.ownershipGuard()};
  }
  function turn(dx) {
    canvas.dispatchEvent(new PointerEvent('pointerdown',{clientX:0}));
    window.dispatchEvent(new PointerEvent('pointermove',{clientX:dx}));
    window.dispatchEvent(new PointerEvent('pointerup'));
  }
  function navigate(action) {
    if(action[0]==='turn') turn(action[1]);
    else api[action[0]](action[1]);
  }
  const stages=[];
  try {
    stages.push(snapshot('initial',0));
    for(const [i,action] of spec.moves.entries()){
      const start=events.length;
      navigate(action);
      stages.push(snapshot(i+1+':'+action.join(' '),start));
    }
    const rebaseLog=api.rebaseLog();
    const first=events.length;
    const beforeShutdown=live(), listenerBefore=window.__auditListeners();
    const shutdown=api.disposeRenderer(), after=live(), listenerAfter=window.__auditListeners();
    const eventsAfterFirst=events.length;
    const second=api.disposeRenderer();
    const afterMove=api.advance(200), afterBack=api.walkBack(200);
    const fieldPeriodicity=[-80,-40,0,12,40,80].map(deg=>{
      const lat=deg*Math.PI/180,sample=lon=>api.sampleTerrain(lon,lat);
      return {latitudeDeg:deg,west:sample(-Math.PI),east:sample(Math.PI),
        shiftedOffsets:[-1e-4,-1e-6,1e-6,1e-4].map(offset=>({offset,west:sample(-Math.PI+offset),east:sample(Math.PI+offset)}))};
    });
    return {home,R,scale,W:api.P.W,H:api.P.H,fieldPeriodicity,seed:api.P.p.seed,years:api.P.year,stages,rebaseLog,shutdown:
      {before:beforeShutdown,after,shutdown,second,afterMove,afterBack,listenerBefore,listenerAfter,
       events:events.slice(first),eventsOnSecondOrMove:events.length-eventsAfterFirst}};
  } finally { T.EventDispatcher.prototype.dispatchEvent=dispatch; }
}
module.exports=audit;

