// Hash an evidence directory so externally retained images and metrics can be checked without committing them.
//   node tools/fauna-evidence/hash-evidence.mjs <dir> [outfile]
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const dir = path.resolve(process.argv[2] || '.');
const outFile = process.argv[3] ? path.resolve(process.argv[3]) : null;
const rows = [];
function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const f = path.join(d, e.name);
    if (e.isDirectory()) { walk(f); continue; }
    const buf = fs.readFileSync(f);
    rows.push({ path: path.relative(dir, f).split(path.sep).join('/'), bytes: buf.length,
      sha256: crypto.createHash('sha256').update(buf).digest('hex') });
  }
}
walk(dir);
rows.sort((a, b) => a.path.localeCompare(b.path));
const doc = { root: path.basename(dir), generated: new Date().toISOString(), files: rows.length, rows };
const text = JSON.stringify(doc, null, 1);
if (outFile) fs.writeFileSync(outFile, text);
else console.log(text);
