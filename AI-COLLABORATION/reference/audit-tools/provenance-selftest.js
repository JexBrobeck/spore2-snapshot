const assert = require('node:assert/strict');
const { parseIdentity, verifyIdentity } = require('./lib/provenance');

const tooling = 'a'.repeat(40), frozen = 'b'.repeat(40), hash = 'c'.repeat(64);
const text = [
  'tooling_sha: ' + tooling, 'workflow_sha: ' + tooling,
  'frozen_sha: ' + frozen, 'frozen_head: ' + frozen, 'descents: 3',
  'cpu_throttle: 4', hash + '  ./tool.js'
].join('\n');
const manifest = parseIdentity(text);
const actual = { toolingSha: tooling, workflowSha: tooling, eventSha: tooling, frozenSha: frozen,
  implementationSha: frozen, descents: 3, cpu: 4, source: new Map([['tool.js', hash]]),
  overlay: new Map([['tool.js', hash]]) };
assert.deepEqual(verifyIdentity(manifest, actual), {
  toolingCheckoutSha: tooling, workflowSha: tooling, frozenImplementationSha: frozen,
  transferredToolingSha256: { 'tool.js': hash }, resolvedConfiguration: { descents: 3, cpuThrottle: 4 }
});
assert.throws(() => parseIdentity(text + '\ncpu_throttle: 5'), /Duplicate/);
assert.throws(() => parseIdentity(text + '\n' + hash + '  ./tool.js'), /Duplicate/);
assert.throws(() => verifyIdentity(parseIdentity(text.replace('descents: 3', '')), actual), /descents/);
assert.throws(() => verifyIdentity(manifest, { ...actual, eventSha: frozen }), /checkout/);
assert.throws(() => verifyIdentity(manifest, { ...actual, workflowSha: frozen }), /workflow_sha/);
assert.throws(() => verifyIdentity(manifest, { ...actual, implementationSha: tooling }), /frozen_head/);
assert.throws(() => verifyIdentity(manifest, { ...actual, cpu: 2 }), /cpu_throttle/);
assert.throws(() => verifyIdentity(manifest, { ...actual, overlay: new Map([['tool.js', 'd'.repeat(64)]]) }), /checksum/);
assert.throws(() => verifyIdentity(manifest, { ...actual, source: new Map() }), /checksum/);
console.log('10 passed, 0 failed');
