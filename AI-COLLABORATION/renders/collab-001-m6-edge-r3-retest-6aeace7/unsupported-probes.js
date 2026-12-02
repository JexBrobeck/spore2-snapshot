const EC=require(process.argv[2]);
const assert=require('node:assert/strict');
const geo={W:8,H:8,R:2500000,latScale:1};
const make=(key,si,denom)=>({key,i:2,j:2,nw:4,nh:2,si,sj:0,
  holes:denom?[{x0:.25,x1:.5,y0:.25,y1:.25+1/denom}]:[]});
const a=make('fine',0,32),b=make('middle',1,16),c=make('coarse',2,0);
const plan=[a,b,c];
const intervals=tile=>EC.intervalsFor(tile,plan,geo)
  .filter(x=>x.constrain).map(x=>({side:x.side,neighbor:x.key,spacing:x.spacing}));
const fine=EC.linesForTile(a,plan,geo);
const pairing={fineIntervals:intervals(a),middleIntervals:intervals(b),unsupported:fine.unsupported};
assert.ok(pairing.fineIntervals.some(i=>i.side==='east'&&i.neighbor==='middle'));
assert.ok(pairing.middleIntervals.some(i=>i.side==='east'&&i.neighbor==='coarse'));
const corner=EC.constrainGrid({segX:1,segY:1,heights:[[0,0],[0,0]],pointAt:(x,y)=>[x,y],fieldAt:x=>2*x*x,
 lines:[{name:'north',idx:[[0,0]],ref:[[-1,0],[1,0]],spacing:2,key:'long'},
        {name:'west',idx:[[0,0]],ref:[[0,-1],[0,1]],spacing:1,key:'short'}]});
console.log(JSON.stringify({nonCollinearChain:pairing,corner:{assigned:corner.heights[0][0],unsupported:corner.unsupportedCorners}},null,2));
