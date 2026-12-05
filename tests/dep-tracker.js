// TEST-CHANGED-001: records every repository file a model suite reads, for `run.js --deps-refresh`.
// Loaded with `node --require tests/dep-tracker.js` (through NODE_OPTIONS, so tracked children inherit it).
// DEPS_ROOT = repository root; DEPS_OUT = file to append this process's record to (one JSON line per process).
// Records files read (fs reads, copies, streams, opens, require), directories listed, and whether the process
// started a child or worker that this tracker cannot follow. The selector treats any untracked child as
// "always run" (fail closed, CHG-03).
'use strict';
const fs = require('fs'), path = require('path'), Module = require('module');
const ROOT = path.resolve(process.env.DEPS_ROOT || '.'), OUT = process.env.DEPS_OUT;
const files = new Set(), dirs = new Set();
let untracked = [];
const rel = p => {
  if (p === undefined || p === null || typeof p === 'number') return null;
  let s; try { s = p instanceof URL ? p.pathname : Buffer.isBuffer(p) ? p.toString() : String(p); } catch (e) { return null; }
  const abs = path.resolve(s), r = path.relative(ROOT, abs);
  if (!r || r.startsWith('..') || path.isAbsolute(r) || r.split(path.sep).includes('node_modules') || r.split(path.sep)[0] === '.git') return null;
  return r.split(path.sep).join('/');
};
const addFile = p => { const r = rel(p); if (r) files.add(r); };
const addDir = p => { const r = rel(p); if (r !== null) dirs.add(r); };
const wrap = (obj, name, fn) => { const orig = obj[name]; if (typeof orig !== 'function') return; obj[name] = function (...a) { try { fn(a); } catch (e) {} return orig.apply(this, a); }; };
for (const n of ['readFileSync', 'readFile', 'openSync', 'open', 'createReadStream']) wrap(fs, n, a => addFile(a[0]));
for (const n of ['copyFileSync', 'copyFile']) wrap(fs, n, a => addFile(a[0]));
for (const n of ['cpSync', 'cp']) wrap(fs, n, a => { const r = rel(a[0]); if (r !== null) { dirs.add(r); files.add(r + '/**'); } });
for (const n of ['readdirSync', 'readdir', 'opendirSync', 'opendir']) wrap(fs, n, a => addDir(a[0]));
if (fs.promises) { wrap(fs.promises, 'readFile', a => addFile(a[0])); wrap(fs.promises, 'readdir', a => addDir(a[0])); wrap(fs.promises, 'open', a => addFile(a[0])); }
for (const ext of Object.keys(Module._extensions)) wrap(Module._extensions, ext, a => addFile(a[1]));
// Children: followed only if they keep NODE_OPTIONS with this tracker; otherwise the suite is marked untracked.
const cp = require('child_process'), me = __filename;
const follows = env => { const e = env || process.env; return String(e.NODE_OPTIONS || '').includes(me) && e.DEPS_OUT === OUT; };
const optEnv = a => { for (const x of a) if (x && typeof x === 'object' && !Array.isArray(x)) return x.env; return undefined; };
for (const n of ['spawn', 'spawnSync', 'execFile', 'execFileSync', 'exec', 'execSync', 'fork']) wrap(cp, n, a => {
  const cmd = String(a[0]), isNode = n === 'fork' || cmd === process.execPath || /(^|[\\/])node(\.exe)?$/.test(cmd);
  if (!isNode || !follows(optEnv(a))) untracked.push(n + ' ' + path.basename(cmd));
});
try { const wt = require('worker_threads'); const W = wt.Worker; wt.Worker = class extends W { constructor(...a) { untracked.push('worker'); super(...a); } }; } catch (e) {}
process.on('exit', () => {
  if (!OUT) return;
  const rec = { pid: process.pid, argv: process.argv.slice(1).map(a => rel(a) || path.basename(a)), files: [...files].sort(), dirs: [...dirs].sort(), untracked: [...new Set(untracked)].sort() };
  try { fs.appendFileSync(OUT, JSON.stringify(rec) + '\n'); } catch (e) {}
});
