// Fixed design specimens, independent of live simulation. +X is forward, +Y is up.
import {THREE as T, animalGeometries, buildDescriptor} from '../../../vis3d-models.js'
const S=window.Vis3DSurface, geos=animalGeometries('high')
const V=(...v)=>new T.Vector3(...v)
const fixtures=[
 S.animalDescriptor({animal:true,color:[184,92,46],diet:'herb',land:true,L:{limbs:2,ends:1,eyes:1,reach:1,tail:2,size:1}}),
 S.animalDescriptor({animal:true,color:[34,139,152],diet:'herb',land:false,L:{limbs:1,eyes:1,size:1}}),
 S.plantDescriptor({leafType:'broad',color:[65,142,75],g:{h:.52},L:{stem:3,branches:2,leaves:2,repro:1}}),
 S.fungusDescriptor({fungus:true,color:[191,74,38],L:{stalk:1,cap:3,roots:0,digest:1}})
]
function base(n){
 const d=fixtures[n],group=new T.Group()
 if(n<2)for(const p of d.parts){
   const c=['eye','beak','foot','tooth'].includes(p.shape)?0xffffff:new T.Color().setRGB(...d.color.map(v=>v/255))
   const m=new T.Mesh(geos[p.shape],new T.MeshStandardMaterial({vertexColors:true,color:c}))
   m.position.set(...p.pos);m.rotation.set(...p.rot);m.scale.set(...p.scale);group.add(m)
 }else group.add(new T.Mesh(buildDescriptor(d,1),new T.MeshStandardMaterial({vertexColors:true})))
 return group
}
// Bake flat facets and colour bands together, one mesh per study.
function builder(){
 const positions=[],colors=[]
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
 function stem(a,b,r,s,col,k=5){
   const path=V(...b).sub(V(...a)).normalize()
   const u=V(0,0,1).cross(path)
   if(u.lengthSq()<.01)u.copy(V(1,0,0).cross(path))
   u.normalize()
   const v=path.clone().cross(u)
   const ring=(p,w)=>Array.from({length:k},(_,i)=>V(...p).addScaledVector(u,w*Math.cos(2*Math.PI*i/k)).addScaledVector(v,w*Math.sin(2*Math.PI*i/k)))
   join(ring(a,r),ring(b,s),col)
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
 return {face,join,sweep,stem,gem,bake}
}
function animal(swim){
 const {sweep,gem,face,bake}=builder()
 const ink=0x172538,cream=0xf4dda6,amber=0xffb135
 const warm=[0xa74326,0xe16b30,0xef9b46,cream,cream,0xef9b46,0xe16b30,0xa74326]
 const cool=[0x085265,0x0e8495,0x39c5ba,0xbcebd4,0xbcebd4,0x39c5ba,0x0e8495,0x085265]
 if(!swim){
   sweep([[-1.46,.96,0,0],[-1.08,.81,0,.095,.1],[-.76,.78,0,.12,.12],[-.56,.73,0,.33,.31],[-.19,.71,0,.4,.38],[.31,.72,0,.37,.32],[.53,.8,0,.245,.21],[.65,.99,0,.24,.23],[.84,1,0,.22,.2],[.98,.97,0,.11,.14],[1.24,.9,0,0,0,amber]],8,warm)
   for(const side of [-1,1]){
     for(const end of [-1,1]){
       const x=end*.4,z=side*.24,step=end*side*.075
       sweep([[x+step,.014,z,0],[x+step+.035,.035,z,.14,.09],[x+step,.13,z,.073,.07],[x-end*.08,.31,z,.08,.085,0xb65232],[x,.57,z,.15,.129,0xc65b31],[x,.76,z*.87,.12,.08,0xda7337]],5,0x523536,true)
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
 return bake()
}
function tree(){
 const {face,stem,gem,bake}=builder()
 let last=[0,0,0]
 for(let i=0;i<6;i++){
   const a=i*2.4,h=.7+.21*i,x=.09*Math.sin(a),z=.08*Math.cos(a)
   stem(last,[x,h,z],.142-.016*i,.12-.016*i,0x80503b,6)
   last=[x,h,z]
   const r=.73-.071*i,b=[x+r*Math.cos(a),h+.34,z+r*Math.sin(a)]
   stem(last,b,.08-.009*i,.037,0x975b3b)
   for(let j=0;j<7;j++){
     const t=a+j*2.4,l=.58-.028*i,dy=.05+j*.04
     const point=(u,v,w)=>V(b[0]+l*u*Math.cos(t)-v*Math.sin(t),b[1]+w,b[2]+l*u*Math.sin(t)+v*Math.cos(t))
     const root=point(0,0,0),tip=point(1,0,dy),m=point(.46,0,dy*.7+.11)
     const color=[0x206c54,0x388957,0x75ad4c,0xb0c84b][(i+j)%4]
     for(const s of [-1,1]){
       const edge=point(.45,.176*s,dy*.6)
       face(root,m,edge,color);face(m,tip,edge,color)
     }
   }
   if(i%2===0)gem(b[0],b[1]-.085,b[2],.089,.116,.089,0xf49732)
 }
 return bake()
}
function mushroom(){
 const {sweep,face,bake}=builder()
 sweep([[0,0,0,.18],[.02,.1,0,.175],[-.055,.51,0,.085],[0,.78,0,.136]],8,0xf0d8a4,true)
 sweep([[0,.83,0,0],[0,.75,0,.32],[0,.69,0,.56],[0,.75,0,.61,.61,0xfaa04c],[-.03,.97,0,.43,.43,0xda512f],[-.05,1.055,0,.23,.23,0xbb3531],[-.06,1.09,0,0,0,0xa53630]],12,0xffdeb2,true)
 for(let i=0;i<18;i++){
   const a=i*Math.PI/9,p=(r,y)=>V(r*Math.sin(a),y,r*Math.cos(a))
   face(p(.12,.76),p(.56,.696),p(.255,.55),i%2?0xde965f:0xffcb7a)
 }
 return bake()
}
function coast(){
 const {face,sweep,stem,bake}=builder(),N=18
 const v=(i,j)=>{
   const x=i/N*5-2.5,z=j/N*4-2
   return V(x,Math.max(-.08,.19+.12*Math.sin(2*x+z)+.08*Math.cos(z*3)-.32*Math.max(0,x+z*.6-.32)),z)
 }
 for(let i=0;i<N;i++)for(let j=0;j<N;j++){
   const a=v(i,j),b=v(i+1,j),c=v(i,j+1),d=v(i+1,j+1)
   const col=(a.y+b.y+c.y)/3<.07?0xeec98c:[0x78a869,0x84af6c,0x8db069][Math.min(2,Math.floor(Math.max(0,a.y)*7))]
   face(a,b,c,col);face(c,b,d,col)
 }
 for(let i=0;i<N;i++)for(const line of [j=>v(j,0),j=>v(j,N),j=>v(0,j),j=>v(N,j)]){
   const a=line(i),b=line(i+1),wet=a.y+b.y<0
   a.y=Math.max(0,a.y);b.y=Math.max(0,b.y)
   const c=V(a.x,-.29,a.z),d=V(b.x,-.29,b.z)
   face(a,b,c,wet?0x125475:0x876044);face(b,c,d,wet?0x125475:0x876044)
 }
 face(V(-2.5,0,-2),V(2.5,0,-2),V(2.5,0,2),0x208caa)
 face(V(-2.5,0,-2),V(-2.5,0,2),V(2.5,0,2),0x208caa)
 for(const [i,j] of [[4,7],[8,6],[6,11],[10,10],[3,12]]){
   const {x,y,z}=v(i,j)
   sweep([[x,y-.14,z,.265],[x,y+.28,z,.265],[x,y+.28,z,.36,.36,0x67372b],[x,y+.51,z,.155,.155,0xc45130],[x,y+.54,z,0,0,0xec8442]],8,0xf7d69e,true)
   stem([x,y+.05,z+.252],[x,y+.24,z+.252],.074,.071,0x55382b)
 }
 for(const [i,j] of [[2,3],[5,3],[9,2],[2,9],[8,15],[4,16],[1,14]]){
   const {x,y,z}=v(i,j)
   stem([x,y,z],[x,y+.46,z],.05,.04,0x67462b)
   sweep([[x,y+.24,z,0],[x,y+.32,z,.27],[x,y+.78,z,0,0,0x21644d]],6,0x194837,true)
 }
 return bake()
}
export function specimen(n,study){
 return n===4?coast():!study?base(n):n<2?animal(n===1):n===2?tree():mushroom()
}
