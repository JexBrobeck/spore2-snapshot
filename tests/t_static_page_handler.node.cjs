const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const { test } = require('node:test');
const { staticHandler } = require('./static-page-handler');

test('static handler confines reads to a disposable root', async t => {
  const scratch = await fs.mkdtemp(path.join(os.tmpdir(),'static-runner-'));
  t.after(() => fs.rm(scratch,{recursive:true,force:true}));
  const root = path.join(scratch,'root'), outside = path.join(scratch,'outside');
  await fs.mkdir(root);
  await fs.mkdir(outside);
  await fs.writeFile(path.join(root,'index.html'),'local fixture');
  await fs.writeFile(path.join(outside,'fixture.txt'),'outside fixture');
  let linked=true;
  try { await fs.symlink(outside,path.join(root,'linked'),process.platform==='win32'?'junction':'dir'); }
  catch(error) {
    if (!['EPERM','EACCES'].includes(error.code)) throw error;
    linked=false;
    t.diagnostic('Actual filesystem link check unavailable: '+error.code);
  }
  const server = http.createServer(await staticHandler(root));
  await new Promise(resolve => server.listen(0,'127.0.0.1',resolve));
  t.after(() => new Promise(resolve=>server.close(resolve)));
  const get = url => new Promise((resolve,reject) => {
    http.get({host:'127.0.0.1',port:server.address().port,path:url},response=>{
      let body='';
      response.setEncoding('utf8');
      response.on('data',data=>body+=data);
      response.on('end',()=>resolve([response.statusCode,body]));
    }).on('error',reject);
  });
  assert.deepEqual(await get('/?test=1'),[200,'local fixture']);
  if (linked) assert.deepEqual(await get('/linked/fixture.txt'),[404,'']);
  for (const invalid of ['/%','/%00','/%2e%2e/outside/fixture.txt','/linked%5cfixture.txt','/index.html%3aother']) {
    assert.deepEqual(await get(invalid),[400,'']);
  }
  assert.deepEqual(await get('/index.html'),[200,'local fixture']);
});
