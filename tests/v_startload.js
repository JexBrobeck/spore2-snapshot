const { artifactPath } = require('./browser-artifacts');
module.exports=async(page,log)=>{const s=ms=>new Promise(r=>setTimeout(r,ms));let pass=0,fail=0;const check=(n,ok,x)=>{ok?pass++:fail++;log((ok?'PASS ':'FAIL ')+n+(x!==undefined?' — '+x:''));};
 await s(6000); await page.evaluate(()=>{const w=document.getElementById('welcomeok'); if(w&&!document.getElementById('welcome').hidden) w.click(); __startScreen.open();}); await s(300);
 await page.evaluate(()=>document.querySelector('.fr-startcard [data-act="loadworld"]').click()); await s(500);
 const r=await page.evaluate(()=>({imp:!document.getElementById('svimp').hidden,file:!!document.getElementById('svfile'),vis:(()=>{const b=document.getElementById('svimp').getBoundingClientRect();return b.height>0&&b.top<innerHeight;})()}));
 check('Load a world… on the start screen opens the import box',r.imp&&r.file&&r.vis,JSON.stringify(r));
 await page.screenshot({path:artifactPath('b53_import.png')});
 log(pass+' passed, '+fail+' failed');};
