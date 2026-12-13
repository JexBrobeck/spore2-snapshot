'use strict';
const T=require('../../tests/lib');
const a=T.openFixture('mature.s2w.txt').cur.animals.find(x=>x.id===12);
const manifest={engine:'21abb50b13cd59fc2c147c20161c0e650763c529',fixture:'mature.s2w.txt',lineage:a.id,name:a.name,nativeHiddenWidth:a.nh,evaluatorMaximum:T.S.BRAIN.NH,referenceForcedWidth:8,weights:a.brain.length};
console.log(JSON.stringify(manifest,null,2));
if(!Number.isInteger(a.nh)||a.nh<1||a.nh>T.S.BRAIN.NH)process.exitCode=1;
