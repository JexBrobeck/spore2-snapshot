/* A00 — executable altered implementations from real source.
 *
 * A plant compiles the actual module under test with a small number of anchored, exactly-once
 * edits. The replacement count is verified, the edited source is hashed, and the compiled module is
 * the one the unchanged predicate runs against. The no-op control loads the same file with no edits,
 * so it follows the same code path without a behaviour change. This technique is used only for
 * trusted local source; it never loads external code.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const Module = require('module');

function sha256(text) {
  return crypto.createHash('sha256').update(text, 'utf8').digest('hex');
}

function loadAltered(file, edits) {
  const abs = path.resolve(file);
  if (!fs.existsSync(abs)) throw new Error('COG-A00-PIN: missing source ' + abs);
  const original = fs.readFileSync(abs, 'utf8');
  let text = original;
  const applied = [];
  for (const edit of edits || []) {
    const before = edit && edit.before;
    const after = edit && edit.after;
    if (typeof before !== 'string' || before.length === 0) throw new Error('COG-A00-PLANT: empty anchor in ' + path.basename(abs));
    if (typeof after !== 'string') throw new Error('COG-A00-PLANT: empty replacement in ' + path.basename(abs));
    const parts = text.split(before);
    if (parts.length !== 2) {
      throw new Error('COG-A00-PLANT: anchor matched ' + (parts.length - 1) + ' times in ' + path.basename(abs) + ': ' + before.slice(0, 60));
    }
    text = parts.join(after);
    applied.push(sha256(before + '\u0000' + after));
  }
  const m = new Module(abs, module);
  m.filename = abs;
  m.paths = Module._nodeModulePaths(path.dirname(abs));
  m._compile(text, abs);
  return {
    exports: m.exports,
    file: abs,
    edits: applied.length,
    editSha256: applied,
    originalSha256: sha256(original),
    sourceSha256: sha256(text)
  };
}

module.exports = { loadAltered, sha256 };
