'use strict';
// Nested workers can issue resource requests outside Playwright page.route.
// Serve a read-only, allowlisted snapshot on a random loopback port.
const http=require('node:http'),path=require('node:path'),fs=require('node:fs');
const {once}=require('node:events');
const root=path.resolve(__dirname,'../..');
async function fixture(files){
  const allowed=new Map(files.map(name=>{
    const file=path.resolve(root,name);
    if(!file.startsWith(root+path.sep))throw Error('outside fixture');
    return ['/'+name,fs.readFileSync(file)];
  }));
  const missing=[];
  const server=http.createServer((request,response)=>{
    const route=request.url.split('?')[0];
    if(route==='/favicon.ico'){response.writeHead(204);response.end();return;}
    if(request.method!=='GET'||!allowed.has(route)){
      missing.push(route);response.writeHead(404);response.end();return;
    }
    const mime=route.endsWith('.html')?'text/html':route.endsWith('.css')?'text/css':'text/javascript';
    response.writeHead(200,{'Content-Type':mime+'; charset=utf-8','Cache-Control':'no-store'});
    response.end(allowed.get(route));
  });
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  return {origin:'http://127.0.0.1:'+server.address().port,missing,
    close:()=>{server.close();server.closeAllConnections();}};
}
module.exports={fixture};
