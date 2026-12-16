// T65. T64 owns the ribbon endpoints and all geometry. Only the local
// ground copy gets a current. Read its six non-indexed corners in pairs.
import {createRiversLayer} from './vis3d-rivers-layer.js';
export function groundRivers(){
  const source=createRiversLayer(),clock={value:0};
  let step,year,win,mesh;
  function build(ctx){
    const p=ctx.P;
    step=p.step_;year=p.year;win=ctx.tile?.win;
    function clear(){mesh?.removeFromParent();source.dispose();mesh=null;}
    if(!p.flow){clear();return;}
    const stats=source.build(ctx);
    if(!stats?.draws){mesh?.removeFromParent();mesh=null;return stats;}
    const next=ctx.group.children.find(m=>m.userData.layer==='rivers');
    if(next&&next!==mesh){
      const mat=next.material;
      mat.customProgramCacheKey=()=> 't65-current';
      mat.onBeforeCompile=sh=>{
        sh.uniforms.riverTime=clock;
        sh.vertexShader='varying vec3 riverUV;\n'+sh.vertexShader.replace('#include <begin_vertex>',`
          #include <begin_vertex>
          int corner=gl_VertexID%6;
          float downstream=(corner==1||corner>=4)?1.:0.;
          float across=(corner==2||corner==3||corner==5)?1.:0.;
          riverUV=vec3(across,downstream,position.y);
        `);
        sh.fragmentShader='varying vec3 riverUV; uniform float riverTime;\n'+
          sh.fragmentShader.replace('#include <color_fragment>',`
            #include <color_fragment>
            float across=riverUV.x;
            float ripples=sin(31.416*riverUV.y-riverTime*1.75+1.7*sin(6.28*across));
            float shallows=smoothstep(.12,.55,diffuseColor.r);
            vec3 water=mix(vec3(.025,.14,.25),vec3(.11,.65,.58),shallows);
            float salt=1.-smoothstep(.0,.09,abs(riverUV.z-.032));
            float foam=salt*(.60+.25*ripples);
            diffuseColor.rgb=mix(water+.04*ripples,vec3(.9,1.,.93),foam);
          `);
      };
    }
    mesh=next;
    return stats;
  }
  return {...source,levels:['ground'],build,
    frame(ctx,snap,dt){
      if(ctx.P.step_!==step||ctx.P.year!==year||win!==ctx.tile?.win)build(ctx);
      clock.value+=Math.max(0,Math.min(.1,dt||0));
    },
    dispose(){source.dispose();mesh=win=null;clock.value=0;}};
}
