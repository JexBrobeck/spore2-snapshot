const path=require('path'),fs=require('fs');const [root,inp]=process.argv.slice(2);
const T=require(path.resolve(root,'tests/lib.js')),{Saves}=T;const w=JSON.parse(fs.readFileSync(inp,'utf8'));
const raw=Saves.fromTree(JSON.parse(w.text),[]),{g}=Saves.migrate(raw);Saves.checkGame(g);
const ps=Saves.scratch(g),p=ps[g.cur];const s1=p.snapshot();
for(let i=0;i<3;i++)p.step();
const s2=p.snapshot();
console.log(JSON.stringify({reader:root,liveOrigin:!!(p.animals[0]&&p.animals[0].origin),snapOrigin:!!(s1.animals&&s1.animals[0]&&s1.animals[0].origin),afterStepsOrigin:!!(s2.animals&&s2.animals.find(a=>a.origin)),gameStage:!!g.stage}));
