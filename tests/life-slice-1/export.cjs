'use strict';
// Export a single offline player preview without the profiling harness.
// Each execution context links the same acyclic sources in dependency order.
// Local file pages can have opaque origins. Build worker imports inside the
// worker so they don't depend on sharing the page's blob URL registry.
const fs=require('node:fs');
const path=require('node:path');
const atlas=process.argv[2]==='--atlas';
if(process.argv.length!==(atlas?4:3))throw Error('Usage: node tests/life-slice-1/export.cjs [--atlas] OUTPUT.html');
const app=atlas?'atlas':'field';
const root=path.resolve(__dirname,'../..');
const read=file=>fs.readFileSync(path.join(root,file),'utf8').replace(/\r\n/g,'\n');
const base='tests/life-slice-1/';
const entry=base+app+'-ui.mjs',workerPath=base+app+'-worker.mjs',sources=new Map();
function collect(name){
  if(sources.has(name))return;
  let source=read(name);
  if(name===entry){
    if(!atlas){
      const start=source.indexOf('  if(new URLSearchParams(location.search)');
      const end=source.indexOf('  let phone,base,rows',start);
      if(start<0||end<0)throw Error('unknown profiler entry');
      source=source.slice(0,start)+source.slice(end);
    }
    // Chrome can load a classic worker from a local blob. It then imports
    // the worker module dynamically after constructing its own URLs.
    const url="new URL('./"+app+"-worker.mjs',import.meta.url)";
    const worker="new Worker("+url+",{type:'module'})";
    if(!source.includes(worker))throw Error('unknown worker entry');
    source=source.replace(worker,"new Worker("+url+")");
  }
  const deps={};
  for(const m of source.matchAll(/(?:\bfrom\s*|new URL\(|import\(|\bimport\s+)(['"])(\.\.?\/[^'"]+\.m?js)\1/g)){
    const dep=path.posix.normalize(path.posix.join(path.posix.dirname(name),m[2]));
    if(dep.startsWith('../'))throw Error('outside project');
    collect(dep);deps[m[2]]=dep;
  }
  sources.set(name,[source,deps]);
}
collect(entry);
if(!sources.has('vendor/three/three.module.min.js')||!sources.has(workerPath))throw Error('incomplete export');
// Store the UTF-8 module sources directly, escaping HTML script delimiters.
// Avoid decoding and copying every byte twice in JavaScript at startup.
const boot=`<script type="module">
const modules=${JSON.stringify([...sources]).replaceAll('<','\\u003c')};
function link(modules,entry,worker){
  const urls=new Map();
  for(const [id,[source,refs]] of modules){
    let code=source;
    if(id===worker){
      const deps=modules.slice(0,modules.findIndex(([name])=>name===worker)+1);
      code='('+link.toString()+')('+JSON.stringify(deps)+','+JSON.stringify(worker)+').catch(e=>{setTimeout(()=>{throw e})});';
    }else{
      for(const [key,file] of Object.entries(refs)){
        const url=urls.get(file);
        if(!url)throw Error('Missing '+file);
        for(const q of ["'",'"'])code=code.replaceAll(q+key+q,q+url+q);
      }
    }
    urls.set(id,URL.createObjectURL(new Blob([code],{type:'text/javascript'})));
  }
  return import(urls.get(entry));
}
link(modules,'${entry}','${workerPath}').catch(e=>{
  const out=document.getElementById('message');
  out.hidden=false;out.textContent='Could not load the study. '+e.message;
});
</script>`;
const data=read(base+app+'.html')
  .replace('<script src="../../life-growth.js"></script>',()=>'<script>\n'+read('life-growth.js')+'\n</script>')
  .replace('<script type="module" src="./'+app+'-ui.mjs"></script>',()=>boot)
  .replace('</html>','<!--\n'+read('vendor/three/LICENSE')+'\n-->\n</html>');
if(!data.includes(boot)||data.includes('src="..')||data.includes('src="./'))throw Error('unexpected dependency');
fs.writeFileSync(process.argv.at(-1),data,{flag:'wx'});
console.log('Bundled',sources.size,'modules and growth interpreter',Buffer.byteLength(data),'bytes');
