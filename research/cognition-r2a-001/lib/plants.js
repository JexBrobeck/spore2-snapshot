/* R2a — executable altered environments.
 *
 * Each plant is the real `lib/env.js` compiled with one anchored, exactly-once edit. The
 * accepted A00 loader (`loadAltered`) checks the anchor count, hashes the edited source and
 * compiles the module the unchanged predicate runs against. The no-op loads the same file with
 * no edits: it follows the same path and must pass, and it earns no detection credit.
 *
 * The five edits correspond to the five audited side channels. None of them is a mock: each one
 * writes the truth into a value the task delivers.
 */
'use strict';
const path = require('path');
const { loadAltered, sha256 } = require('../../cognition-a00-001/tests/plant-source');

const ENV = path.join(__dirname, 'env.js');

const EDITS = Object.freeze({
  timing: [{ before: '    decisionStep: delay,', after: '    decisionStep: delay + truth,' }],
  stream: [{ before: '    const noise = noiseFor(key, step);', after: "    const noise = noiseFor(key + '|' + truth, step);" }],
  channel: [{ before: '    values[spec.IDX.energy] = 1;', after: '    values[spec.IDX.energy] = truth === 1 ? 1 : 0;' }],
  order: [{ before: "  const order = shuffle(indices, noiseKey(conditionId, delay, 'order', 'scored'));", after: '  const order = indices.slice().sort((a, b) => truths[a] - truths[b]);' }],
  identifiers: [{ before: '    const id = p;', after: '    const id = p * 2 + truths[index];' }]
});

const NAMES = Object.freeze(Object.keys(EDITS));
const CACHE = Object.create(null);

function load(name) {
  if (!Object.prototype.hasOwnProperty.call(EDITS, name)) throw new Error('COG-R2A-PLANT: unknown variant ' + String(name));
  if (!CACHE[name]) CACHE[name] = loadAltered(ENV, EDITS[name]);
  return CACHE[name];
}

const noop = loadAltered(ENV, []);

/** Declared mutation inventory: one anchored edit per plant, one zero-edit control. */
function identities() {
  const out = { noop: identityOf('noop', noop) };
  for (const name of NAMES) out[name] = identityOf(name, load(name));
  return out;
}

function identityOf(name, record) {
  return {
    variant: name,
    file: record.file,
    edits: record.edits,
    editSha256: record.editSha256.slice(),
    originalSha256: record.originalSha256,
    sourceSha256: record.sourceSha256,
    changed: record.sourceSha256 !== record.originalSha256
  };
}

function variantIdentity(name) {
  return name === 'noop' ? identityOf('noop', noop) : identityOf(name, load(name));
}

module.exports = { ENV, EDITS, NAMES, load, noop, identities, variantIdentity, sha256 };
