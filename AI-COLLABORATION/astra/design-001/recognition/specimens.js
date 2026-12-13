// Fixed design specimens, independent of live simulation. +X is forward, +Y is up.
import {THREE as T, animalGeometries} from '../../../../vis3d-models.js'
const S=window.Vis3DSurface, geos=animalGeometries('high')
const V=(...v)=>new T.Vector3(...v)
const fixtures=[
 S.animalDescriptor({animal:true,color:[184,92,46],diet:'herb',land:true,L:{limbs:2,ends:1,eyes:1,reach:1,tail:2,size:1}}),
 S.animalDescriptor({animal:true,color:[34,139,152],diet:'herb',land:false,L:{limbs:1,eyes:1,size:1}}),
]
function base(n){
 const d=fixtures[n],group=new T.Group()
 for(const p of d.parts){
   const c=['eye','beak','foot','tooth'].includes(p.shape)?0xffffff:new T.Color().setRGB(...d.color.map(v=>v/255))
   const m=new T.Mesh(geos[p.shape],new T.MeshStandardMaterial({vertexColors:true,color:c}))
   m.position.set(...p.pos);m.rotation.set(...p.rot);m.scale.set(...p.scale);group.add(m)
 }
 return group
}
// Bake flat facets and colour bands together, one mesh per study.
function builder(){
 const positions=[],colors=[],legs=[]
 function face(a,b,c,col){
   const color=new T.Color(col)
   for(const v of [a,b,c]){positions.push(...v);colors.push(color.r,color.g,color.b)}
 }
 function join(a,b,color){
   for(let i=0;i<a.length;i++){
     const j=(i+1)%a.length,t=Array.isArray(color)?color[i%color.length]:color
     if(!a[i].equals(a[j]))face(a[i],a[j],b[i],t)
     if(!b[i].equals(b[j]))face(a[j],b[j],b[i],t)
   }
 }
 function sweep(points,k,color,vertical=false){
   let last
   points.forEach(([x,y,z,r,d=r,tint=color],i)=>{
     const ring=Array.from({length:k},(_,j)=>{
       const angle=(j+.5)*Math.PI*2/k,a=r*Math.cos(angle),b=d*Math.sin(angle)
       return vertical?V(x+a,y,z+b):V(x,y+a,z+b)
     })
     if(last)join(last,ring,tint)
     last=ring
   })
 }
 function gem(x,y,z,a,b,c,t){
   sweep([[x-a,y,z,0],[x,y,z,b,c],[x+a,y,z,0]],5,t)
 }
 function bake(){
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
   g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals()
   return new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.85}))
 }
 return {sweep,gem,bake,legs,positionsCount:()=>positions.length}
}
function animal(swim){
 const {sweep,gem,legs,positionsCount,bake}=builder()
 const ink=0x172538,cream=0xf4dda6,amber=0xffb135
 const warm=[0xa74326,0xe16b30,0xef9b46,cream,cream,0xef9b46,0xe16b30,0xa74326]
 const cool=[0x085265,0x0e8495,0x39c5ba,0xbcebd4,0xbcebd4,0x39c5ba,0x0e8495,0x085265]
 if(!swim){
   sweep([[-1.46,.96,0,0],[-1.08,.81,0,.095,.1],[-.76,.78,0,.12,.12],[-.56,.73,0,.33,.31],[-.19,.71,0,.4,.38],[.31,.72,0,.37,.32],[.53,.8,0,.245,.21],[.65,.99,0,.24,.23],[.84,1,0,.22,.2],[.98,.97,0,.11,.14],[1.24,.9,0,0,0,amber]],8,warm)
   for(const side of [-1,1]){
     for(const end of [-1,1]){
       const x=end*.4,z=side*.24,step=end*side*.075
       const start=positionsCount()
       sweep([[x+step,.014,z,0],[x+step+.035,.035,z,.14,.09],[x+step,.13,z,.073,.07],[x-end*.08,.31,z,.08,.085,0xb65232],[x,.57,z,.15,.129,0xc65b31],[x,.76,z*.87,.12,.08,0xda7337]],5,0x523536,true)
       legs.push({start,end:positionsCount(),phase:end===side?0:.5})
     }
     gem(.845,1.049,.18*side,.082,.092,.055,cream)
     gem(.872,1.055,.215*side,.05,.055,.042,ink)
     gem(.89,1.075,.248*side,.014,.014,.012,0xffffff)
   }
 }else{
   sweep([[-1.12,.62,0,0],[-.95,.62,0,.095,.06],[-.64,.61,0,.15,.1],[-.12,.64,0,.37,.23],[.35,.62,0,.4,.26],[.77,.6,0,.29,.21],[1.05,.56,0,.11,.13],[1.12,.55,0,0]],8,cool)
   sweep([[-.52,.86,0,0],[-.28,1.04,0,.22,.045],[.21,.94,0,0]],5,0xea743e)
   for(const s of [-1,1]){
     sweep([[-1.48,.62+s*.46,0,0],[-1.26,.62+s*.19,0,.2,.037],[-.92,.62,0,.1,.055],[-.81,.62,0,0]],5,0xe97a39)
     sweep([[-.32,.36,s*.58,0],[.12,.5,s*.33,.095,.18],[.43,.56,s*.16,0]],5,0xf8a043)
     gem(.76,.693,s*.195,.094,.095,.045,amber)
     gem(.78,.7,s*.22,.064,.066,.04,ink)
     gem(.8,.726,s*.251,.017,.017,.012,0xffffff)
   }
 }
 const mesh=bake()
 mesh.userData={legs,swim,rest:mesh.geometry.attributes.position.array.slice()}
 return mesh
}
// Preview pose from distance in model units. No wall clock, simulation or geometry allocation.
export function pose(mesh,distance){
 const {legs,swim,rest}=mesh.userData
 const g=mesh.geometry,p=g.attributes.position,a=p.array
 a.set(rest)
 if(swim){
   for(let i=0;i<a.length;i+=3){
     const back=Math.max(0,(.55-rest[i])/2.03)
     a[i+2]+=.36*back*back*Math.sin(distance*5-back*3)
   }
 }else for(const {start,end,phase} of legs){
   const u=(distance/.72+phase)%1
   const swing=Math.max(0,(u-.6)/.4)
   const x=.216-.72*u+.72*swing*swing*(3-2*swing)
   for(let i=start;i<end;i+=3){
     const w=Math.min(1,Math.max(0,(.68-rest[i+1])/.49))
     a[i]+=x*w
     a[i+1]+=.14*Math.sin(Math.PI*swing)**2*w
   }
 }
 p.needsUpdate=true
 g.computeVertexNormals()
 g.computeBoundingSphere()
}
export const models=[base(0),base(1),animal(false),animal(true)]
export {T}
