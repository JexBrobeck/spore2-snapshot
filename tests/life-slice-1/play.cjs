'use strict';
// Run from a checkout with just Node. --bundle writes a new directory only.
// The portable copy omits two optional font links and uses local fallbacks.
const fs=require('node:fs'),path=require('node:path');
const {spawn}=require('node:child_process');
const {gameFiles,revision}=require('./game-fixture.cjs');
const {fixture}=require('./local-fixture.cjs');
const repo=path.resolve(__dirname,'../..'),flag=process.argv[2];
function bundle(){
  if(!process.argv[3])throw Error('give a new folder for --bundle');
  const dest=path.resolve(process.argv[3]);
  const id=revision();
  if(id.changes.length)throw Error('bundle from a clean checkout');
  if(dest===repo||dest.startsWith(repo+path.sep))throw Error('choose a directory outside the checkout');
  fs.mkdirSync(dest);
  for(const name of [...gameFiles(),'vendor/three/LICENSE',
    ...['game-fixture','local-fixture','play'].map(n=>'tests/life-slice-1/'+n+'.cjs')]){
    const src=path.join(repo,name),out=path.join(dest,'game',name);
    fs.mkdirSync(path.dirname(out),{recursive:true});
    if(name==='index.html'){
      const html=fs.readFileSync(src,'utf8').replace(/<link [^>]*href="https:\/\/fonts\.googleapis\.com[^>]*>/g,'');
      fs.writeFileSync(out,html,{flag:'wx'});
    }else fs.copyFileSync(src,out,fs.constants.COPYFILE_EXCL);
  }
  fs.writeFileSync(path.join(dest,'Follow life.cmd'),[
    '@echo off','cd /d "%~dp0"','node "game\\tests\\life-slice-1\\play.cjs" --open','if errorlevel 1 pause',''
  ].join('\r\n'),{flag:'wx'});
  fs.writeFileSync(path.join(dest,'Read me.txt'),[
    'THE LIVING SHORE  /  T44 development preview',id.revision,'',
    'On Windows, double-click Follow life.cmd. Keep the terminal open while you play.',
    'You can also run node game/tests/life-slice-1/play.cjs from this folder and open the printed address.',
    'This copy uses the system fonts and bundled game files. Node and a WebGL 2 browser are required.','',
    'Choose Start watching. The camera will follow the shoreline on the home planet.',
    'Select a body or use the arrows to change resident. Tap a branch. Open Family to compare parent and child.',
    'Keep Deep time off. At 1x, the next generation takes about twelve seconds. Try 4x to see several.',
    'Use the northeast arrow to return to orbit. Choose Follow life to find the shore again.',
    'The Guide still contains the three separate growth examples.',
    'The shoreline study runs only in this session. Loading a saved world starts a new family.','',
    'Each launch picks an available local port. Treat this as a disposable world.',
    'Export any world you want to keep before closing. No connection to the released game is required.',
    'Close the preview tab and the terminal when finished.',''
  ].join('\r\n'),{flag:'wx'});
  console.log('Bundled '+id.revision);
}
async function play(){
  const server=await fixture(gameFiles());
  const address=server.origin+'/index.html?nostart&lineage';
  console.log('Open '+address);
  console.log('Choose Start watching. Follow life takes you back to the shore. Close this window to stop the preview.');
  if(flag==='--open'&&process.platform==='win32'){
    const chrome=[process.env.ProgramFiles,process.env['ProgramFiles(x86)'],process.env.LOCALAPPDATA]
      .filter(Boolean).map(d=>path.join(d,'Google','Chrome','Application','chrome.exe')).find(f=>fs.existsSync(f));
    if(chrome){
      const app=spawn(chrome,[address],{detached:true,stdio:'ignore',windowsHide:true});
      app.on('error',()=>console.log('Open the address above in your browser.'));
      app.unref();
    }
  }
  for(const name of ['SIGINT','SIGTERM'])process.once(name,server.close);
}
if(flag==='--bundle')bundle();
else if(!flag||flag==='--open')play().catch(e=>{console.error(e.message);process.exitCode=1;});
else throw Error('expected --bundle <new directory> or --open');
