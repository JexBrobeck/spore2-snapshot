const EC=require(process.argv[2]);
const geo={W:4,H:4,R:2500000,latScale:1};
const own={key:'own',i:1,j:1,nw:2,nh:2,si:0,sj:0,holes:[{x0:.25,x1:.5,y0:.25,y1:.28125}]};
const north={key:'north-half',i:0,j:1,nw:2,nh:4,si:1,sj:0,holes:[]};
const south={key:'south-half',i:0,j:1,nw:2,nh:4,si:1,sj:1,holes:[]};
const field=(lon,lat)=>lat*1000;
const ext=EC.extentFor(own,geo),segX=8,segY=32;
const pointAt=(a,b)=>[ext.lon0+(ext.lon1-ext.lon0)*a/segX,ext.lat0+(ext.lat1-ext.lat0)*b/segY];
const heights=Array.from({length:segY+1},(_,b)=>Array.from({length:segX+1},(_,a)=>field(...pointAt(a,b))));
const midpoint = [[own,north,south],[own,south,north]].map(plan=>{
 const p=EC.linesForTile(own,plan,geo);
 const result=EC.constrainGrid({segX,segY,heights,pointAt,fieldAt:field,lines:p.lines});
 return {order:plan.map(t=>t.key),selected:p.sides.west?.key,reference:p.lines.find(l=>l.name==='west')?.ref,
   north:result.heights[0][0]-heights[0][0],south:result.heights[segY][0]-heights[segY][0]};
});
const corner=EC.constrainGrid({segX:1,segY:1,heights:[[0,0],[0,0]],pointAt:(a,b)=>[a,b],fieldAt:x=>2*x*x,
  lines:[{name:'north',idx:[[0,0]],ref:[[-1,0],[1,0]]},{name:'west',idx:[[0,0]],ref:[[0,-1],[0,1]]}]});
console.log(JSON.stringify({midpoint,corner:{proposedHeights:corner.adjust.map(r=>r.after),assigned:corner.heights[0][0],conflicts:corner.cornerConflicts}},null,2));

