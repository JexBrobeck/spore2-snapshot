'use strict';

const fs = require('node:fs/promises');
const path = require('node:path');

async function staticHandler(directory) {
  const root = await fs.realpath(directory);
  const inside = file => {
    const relative = path.relative(root, file);
    return relative !== '..' && !relative.startsWith('..' + path.sep) && !path.isAbsolute(relative);
  };
  return async (request, response) => {
    const end = status => { response.writeHead(status); response.end(); };
    let name;
    try { name = decodeURIComponent(request.url.split('?')[0]); }
    catch { return end(400); }
    if (!name.startsWith('/') || /[\\:\x00-\x1f\x7f]/.test(name) ||
        name.split('/').some(part => part === '..' || part === '.')) return end(400);
    const candidate = path.resolve(root, '.' + (name === '/' ? '/index.html' : name));
    if (!inside(candidate)) return end(404);
    try {
      const file = await fs.realpath(candidate);
      if (!inside(file) || !(await fs.stat(file)).isFile()) return end(404);
      const data = await fs.readFile(file);
      const type = {'.html':'text/html','.js':'text/javascript','.css':'text/css'}[path.extname(file)];
      response.writeHead(200, {'Content-Type':type || 'application/octet-stream'});
      response.end(data);
    } catch { end(404); }
  };
}

module.exports = { staticHandler };
