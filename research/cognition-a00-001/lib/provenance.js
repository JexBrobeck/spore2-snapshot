/* A00 — source provenance.
 *
 * Three identities per file, kept apart on purpose:
 *  - raw bytes        : what the working tree holds (CRLF on a Windows checkout)
 *  - canonical text   : the same text with CRLF folded to LF, for comparison across checkouts
 *  - pinned object id : the blob id in the declared commit, not the id of an edited worktree file
 * An executed wrapper is a fourth identity: the exact text handed to the evaluator, when a source
 * is extracted rather than required.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');
const { execFileSync } = require('child_process');
const { fail } = require('./registry');

function sha256(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

function git(root, args) {
  try {
    return execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch (e) {
    return null;
  }
}

function pinnedObjectId(root, rel) {
  return git(root, ['rev-parse', 'HEAD:' + rel]);
}

function worktreeObjectId(root, rel) {
  return git(root, ['hash-object', rel]);
}

function sourceIdentity(root, rel) {
  const abs = path.join(root, rel);
  if (!fs.existsSync(abs)) fail('COG-A00-PIN', 'missing source: ' + rel);
  const buf = fs.readFileSync(abs);
  const text = buf.toString('utf8');
  return {
    path: rel,
    bytes: buf.length,
    rawSha256: sha256(buf),
    canonicalTextSha256: sha256(Buffer.from(text.replace(/\r\n/g, '\n'), 'utf8')),
    crlf: /\r\n/.test(text),
    pinnedObjectId: pinnedObjectId(root, rel),
    worktreeObjectId: worktreeObjectId(root, rel)
  };
}

/** The exact text of a function, as the evaluator receives it. */
function wrapperIdentity(fn) {
  if (typeof fn !== 'function') fail('COG-A00-PIN', 'a wrapper identity needs a function');
  return { textSha256: sha256(Buffer.from(String(fn), 'utf8')), bytes: Buffer.byteLength(String(fn), 'utf8') };
}

function capture(root, files) {
  const out = {};
  for (const rel of files) out[rel] = sourceIdentity(root, rel);
  return out;
}

/** Re-read after execution: a source that changed mid-run cannot be the source that ran. */
function verify(root, before) {
  const changed = [];
  for (const rel of Object.keys(before)) {
    const now = sourceIdentity(root, rel);
    if (now.rawSha256 !== before[rel].rawSha256 || now.canonicalTextSha256 !== before[rel].canonicalTextSha256) changed.push(rel);
  }
  return changed;
}

/**
 * A disposable execution copy: the same bytes, no .git. Used to show that execution does not need
 * the repository, while commit identity comes from the verified checkout it was copied from.
 */
function disposableCopy(root, files) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'a00-exec-'));
  for (const rel of files) {
    const dst = path.join(dir, rel);
    fs.mkdirSync(path.dirname(dst), { recursive: true });
    fs.copyFileSync(path.join(root, rel), dst);
  }
  return dir;
}

module.exports = { sha256, sourceIdentity, wrapperIdentity, capture, verify, disposableCopy, pinnedObjectId, worktreeObjectId };
