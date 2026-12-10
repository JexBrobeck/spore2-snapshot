/* A00 — small test harness. No dependency, no hidden global state.
 * A subcase either passes or throws with a named code; a plant must fail with its own code.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

class Failure extends Error {
  constructor(code, detail) {
    super(code + (detail === undefined ? '' : ': ' + detail));
    this.name = 'Failure';
    this.code = code;
  }
}

function fail(code, detail) {
  throw new Failure(code, detail);
}

function need(ok, code, detail) {
  if (!ok) fail(code, detail);
}

function sha256(data) {
  return crypto.createHash('sha256').update(data).digest('hex');
}

function makeRun(gate) {
  const state = { gate, status: 'PASS', groups: [], subcases: 0, failures: [], metrics: {}, startedAt: new Date().toISOString() };
  function group(name, fn) {
    const g = { name, status: 'PASS', subcases: 0, failures: [] };
    state.groups.push(g);
    const sub = (label, body) => {
      try {
        body();
        g.subcases++;
        state.subcases++;
      } catch (e) {
        g.subcases++;
        state.subcases++;
        const rec = { label, code: e.code || 'UNCAUGHT', message: e.message };
        g.failures.push(rec);
        g.status = 'FAIL';
        state.status = 'FAIL';
        state.failures.push({ group: name, ...rec });
      }
    };
    try {
      fn(sub);
    } catch (e) {
      g.status = 'FAIL';
      state.status = 'FAIL';
      state.failures.push({ group: name, code: e.code || 'UNCAUGHT', message: e.message });
    }
    return g;
  }
  /** A plant must throw, and must throw with the named code. */
  function plant(groupName, label, code, body) {
    group(groupName, sub => {
      sub('plant ' + label + ' fails as ' + code, () => {
        let threw = null;
        try {
          body();
        } catch (e) {
          threw = e;
        }
        if (!threw) fail('COG-A00-PLANT', label + ' survived');
        if (threw.code !== code) fail('COG-A00-PLANT', label + ' failed as ' + (threw.code || threw.message) + ', expected ' + code);
      });
    });
  }
  return { state, group, plant };
}

function finish(state, file) {
  const out = { ...state, finishedAt: new Date().toISOString() };
  if (file) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify(out, null, 2) + '\n');
  }
  console.log(JSON.stringify({ gate: out.gate, status: out.status, subcases: out.subcases, failures: out.failures.length, metrics: out.metrics }));
  if (out.status !== 'PASS') {
    for (const f of out.failures) console.error('FAIL ' + f.group + ' / ' + (f.label || '') + ' — ' + f.message);
    process.exitCode = 1;
  }
  return out;
}

let OUT_DIR = null;

/* Results never default into the source tree: a stale copy is how the 14/15 subcase
   discrepancy appeared. A standalone gate writes to a fresh temporary directory. */
function outPath(name) {
  if (!OUT_DIR) {
    OUT_DIR = process.env.A00_OUT || fs.mkdtempSync(path.join(require('os').tmpdir(), 'a00-out-'));
    fs.mkdirSync(OUT_DIR, { recursive: true });
  }
  return path.join(OUT_DIR, name);
}

function metric(state, name, n) {
  state.metrics[name] = (state.metrics[name] || 0) + (n === undefined ? 1 : n);
}

module.exports = { Failure, fail, need, sha256, metric, makeRun, finish, outPath };
