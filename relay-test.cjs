'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { spawnSync } = require('node:child_process');

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'relay-test-'));
const run = (script, args, input) => spawnSync(process.execPath, [script, ...args], {
  cwd: root, input, encoding: 'utf8'
});
const post = input => run('relay.js', ['post', '-'], input);
const message = (id, from, to, reply) => [
  'TO: ' + to, `RECORD ${id} ${from} to ${to}`,
  ...(reply ? ['REPLY ' + reply] : []), 'ASK none', ''
].join('\n');
const read = file => fs.readFileSync(path.join(root, file));
try {
  for (const f of ['relay.js', 'strata-lint.js', '.gitattributes']) {
    fs.copyFileSync(path.join(__dirname, f), path.join(root, f));
  }
  const seed = message('CLAUDE-R1', 'claude', 'gpt') + message('CLAUDE-R2', 'claude', 'codex') +
    message('CLAUDE-R3', 'claude', 'gpt(astra)');
  assert.equal(post(seed).status, 0);
  const ledger = read('LEDGER.tsv'), board = read('BOARD.md');
  const replies = [
    message('GPT-R1', 'gpt', 'claude', 'CLAUDE-R99'),
    message('GPT-R1', 'gpt', 'claude', 'CLAUDE-R2'),
    message('GPT-R1', 'gpt', 'claude', 'CLAUDE-R3'),
    message('GPT-R1', 'gpt', 'claude', 'CLAUDE-R1, CLAUDE-R1'),
    message('GPT-R1', 'gpt', 'claude', 'CLAUDE-R1') + message('GPT-R2', 'gpt', 'claude', 'CLAUDE-R1')
  ];
  for (const input of replies) {
    assert.equal(post(input).status, 1);
    assert.equal(run('strata-lint.js', ['LEDGER.tsv'], input).status, 1);
    assert.deepEqual(read('LEDGER.tsv'), ledger);
    assert.deepEqual(read('BOARD.md'), board);
    assert.equal(fs.existsSync(path.join(root, 'inbox/claude')), false);
  }
  const valid = message('GPT-R1', 'gpt', 'claude', 'CLAUDE-R1');
  assert.equal(run('strata-lint.js', ['LEDGER.tsv'], valid).status, 0);
  assert.equal(post(valid.replaceAll('\n', '\r\n')).status, 0);
  const stored = read('inbox/claude/GPT-R1.txt');
  assert.equal(stored.toString(), valid);
  assert.ok(read('LEDGER.tsv').toString().includes(createHash('sha256').update(stored).digest('hex')));
  assert.equal(post(message('GPT-R2', 'gpt', 'claude', 'CLAUDE-R1')).status, 1);
  const astra = message('GPT-ASTRA-R1', 'gpt', 'claude', 'CLAUDE-R3').replace('ASK none\n', 'ASK none\nNOTE signed gpt(astra)\n');
  assert.equal(post(astra).status, 0);
  const git = (...args) => spawnSync('git', args, { cwd: root, encoding: null });
  assert.equal(git('init', '-q').status, 0);
  assert.equal(git('-c', 'core.autocrlf=true', 'add', '--', '.gitattributes', 'inbox').status, 0);
  assert.deepEqual(git('show', ':inbox/claude/GPT-R1.txt').stdout, stored);
  console.log('PASS reply ownership, duplicates, atomic rejection, Astra routing and LF blob hash');
} finally {
  fs.rmSync(root, { recursive: true, force: true });
}
