import {terrain} from '../prototypes/planner.mjs';
export function makeTerrain(width=40,height=32,kind='river'){
 const elevation=[],water=[];for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const river=Math.floor(width*.76+2*Math.sin(y*.22));
  const wet=kind==='river'&&Math.abs(x-river)<=1;
  const hill=kind==='river'?Math.max(0,Math.floor(width*.21)-x)*1.4:0;
  elevation.push(wet?-1:4+hill+0.05*Math.sin(x*.3)*Math.cos(y*.4));water.push(wet);
 }return terrain({width,height,step:4,waterLevel:0,elevation,water,revision:kind+'-v1'});
}
