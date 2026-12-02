'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { execFileSync } = require('node:child_process');
const relativeTools = 'AI-COLLABORATION/reference/audit-tools';
const identityKeys = ['tooling_sha', 'workflow_sha', 'frozen_sha', 'frozen_head', 'descents', 'cpu_throttle'];
let verified = null;

function parseIdentity(text) {
  const fields = {}, checksums = new Map();
  for (const line of text.split(/\r?\n/)) {
    const field = /^([a-z_]+): (.+)$/.exec(line);
    if (field && identityKeys.includes(field[1])) {
      if (Object.hasOwn(fields, field[1])) throw Error('Duplicate provenance field: ' + field[1]);
      fields[field[1]] = field[2];
    }
    const hash = /^([a-f0-9]{64})  \.\/([\w./-]+\.js)$/.exec(line);
    if (hash) {
      if (checksums.has(hash[2])) throw Error('Duplicate tooling checksum: ' + hash[2]);
      checksums.set(hash[2], hash[1]);
    }
  }
  return { fields, checksums };
}

function checksums(root, prefix = '') {
  const map = new Map();
  for (const entry of fs.readdirSync(path.join(root, prefix), { withFileTypes: true })) {
    const name = prefix + entry.name;
    if (entry.isDirectory()) {
      for (const row of checksums(root, name + '/')) map.set(...row);
    } else if (entry.isFile() && name.endsWith('.js')) {
      map.set(name, createHash('sha256').update(fs.readFileSync(path.join(root, name))).digest('hex'));
    }
  }
  return map;
}

function verifyIdentity(manifest, actual) {
  const expected = {
    tooling_sha: actual.toolingSha, workflow_sha: actual.workflowSha,
    frozen_sha: actual.frozenSha, frozen_head: actual.implementationSha,
    descents: String(actual.descents), cpu_throttle: String(actual.cpu)
  };
  for (const key of identityKeys) {
    if (manifest.fields[key] !== expected[key]) throw Error('Missing or contradictory provenance: ' + key);
  }
  if (![actual.toolingSha, actual.workflowSha, actual.frozenSha, actual.implementationSha].every(sha => /^[a-f0-9]{40}$/.test(sha)) ||
      actual.implementationSha !== actual.frozenSha || actual.toolingSha !== actual.workflowSha ||
      actual.eventSha !== actual.toolingSha) throw Error('Contradictory checkout or workflow SHA');
  if (!Number.isInteger(actual.descents) || actual.descents < 1 || actual.descents > 5 ||
      !Number.isInteger(actual.cpu) || actual.cpu < 1 || actual.cpu > 20) throw Error('Invalid resolved experiment configuration');
  for (const map of [actual.source, actual.overlay]) {
    if (!manifest.checksums.size || map.size !== manifest.checksums.size ||
        [...manifest.checksums].some(([file, digest]) => map.get(file) !== digest)) {
      throw Error('Transferred tooling checksum set does not match');
    }
  }
  return {
    toolingCheckoutSha: actual.toolingSha, workflowSha: actual.workflowSha,
    frozenImplementationSha: actual.implementationSha,
    transferredToolingSha256: Object.fromEntries(manifest.checksums),
    resolvedConfiguration: { descents: actual.descents, cpuThrottle: actual.cpu }
  };
}

function verifyHostedProvenance(env = process.env) {
  if (env.GITHUB_ACTIONS !== 'true') return null;
  const git = (cwd, args) => execFileSync('git', args, { cwd, encoding: 'utf8' }).trim();
  const tooling = path.join(env.GITHUB_WORKSPACE, 'tooling');
  const overlay = path.resolve(__dirname, '..');
  if (git(tooling, ['status', '--porcelain', '--untracked-files=all', '--', relativeTools])) {
    throw Error('Hosted tooling source differs from its checkout');
  }
  const manifest = parseIdentity(fs.readFileSync(path.join(env.GITHUB_WORKSPACE, 'identity.txt'), 'utf8'));
  verified = verifyIdentity(manifest, {
    toolingSha: git(tooling, ['rev-parse', 'HEAD']), workflowSha: env.GITHUB_WORKFLOW_SHA,
    eventSha: env.GITHUB_SHA, implementationSha: git(overlay, ['rev-parse', 'HEAD']), frozenSha: env.FROZEN_SHA,
    descents: Number(env.AUDIT_DESCENTS), cpu: Number(env.AUDIT_CPU),
    source: checksums(path.join(tooling, relativeTools)), overlay: checksums(overlay)
  });
  return verified;
}

module.exports = { parseIdentity, verifyIdentity, verifyHostedProvenance, current: () => verified };
