/* A00 — oracle adapter (SPEC §3, A00-01).
 * Each production evaluator is sliced out of its own file at run time and given that file's own
 * buffers. Nothing is rewritten to make the three agree; their three digests are recorded.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = path.join(__dirname, '..', '..', '..');
const NI = 14, NH = 8, NW = 138;

function slice(file, name) {
  const src = fs.readFileSync(path.join(ROOT, file), 'utf8');
  const start = src.indexOf('function ' + name + '(');
  if (start < 0) throw new Error('COG-A00-PIN: no function ' + name + ' in ' + file);
  let i = src.indexOf('{', start), depth = 0;
  for (; i < src.length; i++) {
    if (src[i] === '{') depth++;
    else if (src[i] === '}') { depth--; if (depth === 0) { i++; break; } }
  }
  const text = src.slice(start, i);
  return { file, name, text, sha256: sha256(text) };
}

function sha256(text) {
  return crypto.createHash('sha256').update(text, 'utf8').digest('hex');
}

function makeOracles() {
  const sBrain = slice('sim.js', 'brainRun');
  const sThink = slice('closeup.js', 'think');
  const sForward = slice('persons.js', 'forward');

  const BRAIN = { NI, NH, NO: 2, NW };
  const _bh = new Float64Array(NH), _bo = [0, 0];
  const brainRun = new Function('BRAIN', '_bh', '_bo', sBrain.text + '\nreturn brainRun;')(BRAIN, _bh, _bo);

  const _hThink = new Float64Array(NH), outThink = [0, 0];
  const think = new Function('_h', 'NI', 'NH', 'NW', sThink.text + '\nreturn think;')(_hThink, NI, NH, NW);
  const Sim = () => ({ BRAIN });
  const forward = new Function('_h', 'Sim', 'NI', 'NH', 'NW', sForward.text + '\nreturn forward;')(new Float64Array(NH), Sim, NI, NH, NW);

  return {
    digests: { brainRun: sBrain.sha256, think: sThink.sha256, forward: sForward.sha256 },
    files: { brainRun: 'sim.js', think: 'closeup.js', forward: 'persons.js' },
    /** nh is always passed explicitly: think()'s legacy fallback must not be exercised. */
    run(w, values, A) {
      brainRun(w, values, A);
      const a = [_bo[0], _bo[1]];
      think(w, values, outThink, A);
      const b = [outThink[0], outThink[1]];
      const c = forward(w, values, A);
      return { brainRun: a, think: b, forward: [c[0], c[1]] };
    }
  };
}

module.exports = { makeOracles, slice, sha256, ROOT };
