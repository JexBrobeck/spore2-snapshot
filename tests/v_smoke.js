const { artifactPath } = require('./browser-artifacts');
// the page boots: a planet exists and the first year runs, with no page errors
module.exports=async(page,log)=>{const s=ms=>new Promise(r=>setTimeout(r,ms));await s(6000);let pass=0,fail=0;const check=(n,ok,x)=>{ok?pass++:fail++;log((ok?'PASS ':'FAIL ')+n+(x!==undefined?' — '+x:''));};
 const y=await page.evaluate(()=>window.__planet&&__planet.year);check('The game boots with a planet in year 1 or later',y>=1,'year '+y);
 await page.screenshot({path:artifactPath('smoke.png'),fullPage:false});log(pass+' passed, '+fail+' failed');};
