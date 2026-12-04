'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

function source(root) {
  const git = (...args) => execFileSync('git', ['-C', root, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  const commit = git('rev-parse', '--verify', 'HEAD');
  return { commit, dirty: git('status', '--porcelain=v1', '--untracked-files=normal') !== '' };
}

const gateType = pages => pages ? 'model+page' : 'model';
function suite({ kind, name, file, variant }, tier) {
  return { kind, name, file: file || name.split(' (')[0],
    variant: variant || (kind === 'model' ? { tier } : null) };
}
const identity = row => JSON.stringify([row.kind, row.file,
  row.variant && Object.fromEntries(Object.entries(row.variant).sort(([a], [b]) => a.localeCompare(b))),
  row.variant ? null : row.name]);

function compareResults(dir, build, tier, gate, rows) {
  const files = fs.readdirSync(dir)
    .filter(file => /^\d+(?:-[\w-]+)?\.json$/.test(file) && parseInt(file, 10) < build)
    .sort((a, b) => parseInt(b, 10) - parseInt(a, 10) || a.localeCompare(b));
  for (const file of files) {
    const previous = JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8'));
    if (previous.tier !== tier || (previous.gate || gateType(previous.pages)) !== gate) continue;
    const currentBySuite = new Map(rows.filter(row => row.kind !== 'plant').map(row => [identity(suite(row, tier)), row]));
    const priorBySuite = new Map((previous.tests || []).filter(row => row.kind !== 'plant')
      .map(row => [identity(suite(row, tier)), row]));
    const coverage = [], moved = [];
    for (const key of new Set([...currentBySuite.keys(), ...priorBySuite.keys()])) {
      const row = currentBySuite.get(key), other = priorBySuite.get(key);
      const info = suite(row || other, tier);
      const current = row?.numbers || {}, prior = other?.numbers || {};
      const keys = Object.keys(current).filter(key => Object.hasOwn(prior, key));
      coverage.push({ ...info, currentSuiteFound: !!row, previousSuiteFound: !!other, comparedKeys: keys,
        missingPreviousKeys: Object.keys(current).filter(key => !Object.hasOwn(prior, key)),
        missingCurrentKeys: Object.keys(prior).filter(key => !Object.hasOwn(current, key)) });
      for (const key of keys) {
        const a = prior[key], b = current[key];
        if (typeof a === 'number' && typeof b === 'number') {
          if (Math.abs(b - a) > 0.1 * Math.max(1, Math.abs(a))) moved.push(`${row.name} ${key}: ${a} → ${b}`);
        } else if (JSON.stringify(a) !== JSON.stringify(b)) moved.push(`${row.name} ${key}: changed`);
      }
    }
    const compared = coverage.reduce((count, row) => count + row.comparedKeys.length, 0);
    return { status: compared ? 'compared' : 'no-overlap', file, commit: previous.commit ?? null, compared, coverage, moved };
  }
  return { status: 'no-matching-record', file: null, commit: null, compared: 0, coverage: [], moved: [] };
}
module.exports = { source, gateType, suite, compareResults };
