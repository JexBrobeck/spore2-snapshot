// T60. Both sides use the same small silhouette centre in tile units.
// Offsets are visual only. Longitude wrapping belongs to cellToLocal.
export function anchor(line){
  const a=line*2*Math.PI/3;
  return {x:Math.sin(a)*.94,z:Math.cos(a)*.94};
}
export function ease(t){
  t=Math.max(0,Math.min(1,t));
  return t*t*(3-2*t);
}

// A cached frame must never contain the old family on top of the live
// one. Capture without families. During the fade only, submit the live
// family after the colour overlay, using the live scene's unchanged depth.
// All these materials are unlit. Borrow the current world matrices and
// leave parent links, camera, geometry, lights and scene ownership alone.
export function familyPass(T){
  const live=new T.Scene();
  live.matrixWorldAutoUpdate=false;
  return function draw(renderer,scene,camera,group,overlay){
    if(overlay===undefined){renderer.render(scene,camera);return;}
    const list=live.children;
    if(group.visible)for(const m of group.children)if(m.visible&&m.userData.familyPass){
      list.push(m);m.visible=false;
    }
    const clear=renderer.autoClear;
    try{
      renderer.render(scene,camera);
      if(!overlay)return; // snapshot
      overlay();
      if(!list.length)return;
      for(const m of list)m.visible=true;
      renderer.autoClear=false;
      renderer.render(live,camera);
    }finally{
      for(const m of list)m.visible=true;
      list.length=0;
      renderer.autoClear=clear;
    }
  };
}
