import assert from 'node:assert/strict';
import path from 'node:path';
import {pathToFileURL} from 'node:url';

const target=path.resolve(process.argv[2]);
const load=name=>import(pathToFileURL(path.join(target,'spike2','procedural',name+'.js')).href);
const [camera,materials,hud]=await Promise.all(['camera','materials','hud'].map(load));
const result={};
function observe(id,measure){
  const row=measure();
  assert.ok(Object.keys(row).length,id);
  result[id]=row;
}

observe('CAM-01',()=>{
  const rig=camera.createRig({walkSpeed:12,accel:100,radius:0.01});
  camera.stepWalk(rig,{forward:1},0.1,{heightAt:()=>0,occupied:(x,z,r)=>Math.abs(z+0.5)<0.03+r});
  return {finishZ:rig.world.z, crossedObstacle:rig.world.z<-.54};
});
observe('CAM-02',()=>{
  const run=heightAt=>{const r=camera.createRig({y:11.7});camera.stepWalk(r,{forward:1},0.1,{heightAt});return r.world;};
  return {nonfinite:run(()=>NaN), zero:run(()=>0), validGround:run(()=>10)};
});
observe('CAM-03',()=>{
  const rig=camera.createRig({y:2049,rebaseDistance:32});
  camera.stepWalk(rig,{},0.1,{heightAt:()=>2048});
  return {local:camera.localOf(rig),rebases:rig.rebases,distance:rig.config.rebaseDistance};
});
observe('CAM-04',()=>{
  const rig=camera.createRig({near:0.2,far:10});
  return {near:camera.projectPoint(rig,{x:0,y:0,z:-0.1},1),
    far:camera.projectPoint(rig,{x:0,y:0,z:-30},1),
    offscreen:camera.projectPoint(rig,{x:10,y:0,z:-2},1)};
});
observe('CAM-05',()=>{
  const stepper=camera.makeStepper(0.01);
  return {supplied:0.2,steps:stepper.advance(0.2),remainder:stepper.remainder,reportedFields:Object.keys(stepper)};
});
observe('CAM-06',()=>{
  return {rows:[0,Math.PI/2,Math.PI,3*Math.PI/2].map(yaw=>({yaw,forward:camera.basis(camera.createRig({yaw})).forward,
    direct: hud.cardinalOf(yaw), usingEastAndNorth:hud.cardinalOf(Math.atan2(-Math.sin(yaw),Math.cos(yaw)))}))};
});
observe('MAT-01',()=>{
  const w=materials.terrainAlbedo({slope:0.8,altitude:4220}).weights;
  return {weights:w,landTotal:w.ground+w.rock+w.snow};
});
observe('MAT-02',()=>{
  const input={slope:0.4,altitude:1300,latitudeDeg:60};
  return {cold:materials.terrainAlbedo({...input,temperature:-30}).weights.snow,
    hot:materials.terrainAlbedo({...input,temperature:60}).weights.snow};
});
observe('MAT-03',()=>{
  const density=0.02,distance=25;
  return {material:materials.lightTransmission(distance,density), fogExp2:Math.exp(-((distance*density)**2))};
});
observe('MAT-04',()=>{
  const r=materials.terrainAlbedo({moisture:NaN});
  return {finite:r.albedo.map(Number.isFinite)};
});
function event(model,event){
  try{return {value:hud.update(model,event)};}catch(error){return {error:error.message};}
}
observe('HUD-01',()=>event(hud.createHud(),{type:'focus',target:{kind:'fungus',id:'record1'}}));
observe('HUD-02',()=>({notice:hud.createHud({tick:500,notices:[{id:'notice',text:'test'}]}).notices[0]}));
observe('HUD-03',()=>{
  let m=hud.createHud();
  for(let i=0;i<1000;i++)m=hud.update(m,{type:'notice',notice:{id:'notice-'+i,text:'test'}});
  return {input:1000,retained:m.notices.length};
});
observe('HUD-04',()=>{
  const m=hud.createHud({tick:500});
  return {backwards:event(m,{type:'tick',tick:30}),reset:event(m,{type:'reset',tick:30})};
});
observe('HUD-05',()=>({prompts:hud.createHud({prompts:[{id:'same',label:'One'},{id:'same',label:'Two'}]}).prompts}));
observe('HUD-06',()=>{
  const focus=worldId=>({kind:'animal',id:'animal-1',worldId,representationId:'rep'});
  const a=hud.update(hud.createHud(),{type:'focus',target:focus('world-A')});
  const b=hud.update(a,{type:'focus',target:focus('world-B')});
  return {first:a.focus,second:b.focus,reused:a.focus===b.focus};
});
console.log(JSON.stringify(result,null,2));
