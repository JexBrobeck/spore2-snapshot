// T70. One directional depth map. Drop it on the first over-budget
// interval, then wait for two seconds of headroom before retrying.
export function sunShadows(sun){
  const shadow=sun.shadow,cam=shadow.camera;
  Object.assign(cam,{left:-26,right:26,bottom:-26,top:26,near:2,far:86});
  cam.updateProjectionMatrix();
  shadow.bias=-.00045;shadow.normalBias=.045;
  let size=0,recovery=0;
  function release(){
    if(shadow.map){shadow.dispose();shadow.map=null;shadow.mapPass=null;}
    size=0;sun.castShadow=false;
  }
  function frame(tier,phone,dt,groups,terrain){
    if(dt>.035)recovery=2;
    else if(dt>0&&dt<=.034)recovery=Math.max(0,recovery-dt);
    const next=phone||tier==='low'||sun.intensity<.05||recovery>0?0:tier==='high'?1024:512;
    if(size!==next)release();
    if(!next)return;
    if(!size){size=next;shadow.mapSize.set(size,size);sun.castShadow=true;}
    terrain.receiveShadow=true;
    for(const group of groups)for(const m of group.children){
      if(!m.isMesh||!m.visible||m===terrain||m.material.transparent)continue;
      if(m.material.isMeshStandardMaterial||m.name==='Living growth'){
        m.castShadow=true;m.receiveShadow=true;
      }
    }
  }
  function render(renderer,draw){
    if(!size||!renderer.shadowMap)return draw();
    const was=renderer.shadowMap.enabled;
    renderer.shadowMap.enabled=true;
    try{return draw();}finally{renderer.shadowMap.enabled=was;}
  }
  return {frame,render,release,info:()=>size};
}
