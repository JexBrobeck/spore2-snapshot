'use strict';
const {chromium}=require('playwright');
const fs=require('node:fs');
const crypto=require('node:crypto');
const path=require('node:path');
const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');

// Use the full Chrome for Testing binary, distinct from the headless shell.
// Selection is scoped to this process and never changes OS or profile settings.
function browserConfig(label=process.env.T36_BROWSER||'cft'){
  const luid=process.env.T36_ADAPTER;
  if(luid&&!/^-?\d+,\d+$/.test(luid))throw Error('expected decimal HighPart,LowPart');
  const args=luid?['--use-adapter-luid='+luid]:[];
  const options={headless:true,args};
  if(label==='cft')options.executablePath=chromium.executablePath();
  else if(label==='edge'||label==='chrome')options.channel=label==='edge'?'msedge':'chrome';
  else throw Error('T36_BROWSER must be cft, chrome or edge');
  const descriptor={label,adapterOverride:!!luid,headless:true,platform:process.platform,
    node:process.version,playwright:require('playwright/package.json').version};
  if(options.executablePath){
    descriptor.sha256=crypto.createHash('sha256').update(fs.readFileSync(options.executablePath)).digest('hex');
    descriptor.matchesWindowsReference=descriptor.sha256==='9b5b0b9d91b08bc432f53ddf9946aaec7ab100b3f887819656c2ee63cde1757e';
  }
  return {options,descriptor};
}

function verifyGPU(name){
  if(process.env.T36_GPU)assert(name.includes(process.env.T36_GPU),'unexpected adapter '+name);
}

const root=path.resolve(__dirname,'../..');
function identity(){
  const git=(...a)=>execFileSync('git',a,{encoding:'utf8',cwd:root}).trim();
  const paths=['life','tests/life-slice-1','life-growth.js','vis3d-models.js','vendor/three'];
  return {revision:git('rev-parse','HEAD'),changes:git('status','--short','--',...paths).split('\n').filter(Boolean)};
}

async function offline(page,files){
  const allow=new Set(files);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.stack||e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  await page.route('**/*',r=>{
    const u=new URL(r.request().url()),name=u.pathname.slice(1);
    if(u.origin!=='http://localhost'||!allow.has(name))return r.abort();
    return r.fulfill({path:path.join(root,name),contentType:name.endsWith('.html')?'text/html':'text/javascript'});
  });
  return errors;
}
module.exports={browserConfig,verifyGPU,offline,identity};
