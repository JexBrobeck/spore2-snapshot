'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { spawnSync } = require('node:child_process');

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'relay-test-'));
const run = (script, args, input, actor) => spawnSync(process.execPath, [script, ...args], {
  cwd: root, input, encoding: 'utf8', env: { ...process.env, RELAY_ACTOR: actor || '' }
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
  const withdraw = (id, reason, actor) => run('relay.js', ['withdraw', id, reason], '', actor);
  const inboxFile = 'inbox/codex/CLAUDE-R2.txt';
  const original = read(inboxFile);
  const prior = read('LEDGER.tsv');
  assert.equal(withdraw('CLAUDE-R2', 'wrong sender', 'codex').status, 1);
  assert.equal(withdraw('CLAUDE-R1', 'already answered', 'claude').status, 1);
  assert.deepEqual(read('LEDGER.tsv'), prior);
  assert.equal(withdraw('CLAUDE-R2', 'superseded by a new request', 'claude').status, 0);
  assert.equal(withdraw('CLAUDE-R2', 'duplicate', 'claude').status, 1);
  assert.deepEqual(read(inboxFile), original);
  assert.deepEqual(read('LEDGER.tsv').subarray(0, prior.length), prior);
  assert.match(read('BOARD.md').toString(), /## Withdrawn[\s\S]*CLAUDE-R2.*superseded/);
  assert.doesNotMatch(run('relay.js', ['open', 'codex']).stdout, /CLAUDE-R2/);
  assert.equal(run('relay.js', ['deliver', 'CLAUDE-R2', 'codex']).status, 1);
  const withdrawnReply = message('CODEX-R1', 'codex', 'claude', 'CLAUDE-R2');
  assert.equal(post(withdrawnReply).status, 1);
  assert.equal(run('strata-lint.js', ['LEDGER.tsv'], withdrawnReply).status, 1);
  assert.equal(post(message('CLAUDE-R4', 'claude', 'codex').replace('ASK none', 'ASK please reply')).status, 0);
  assert.equal(run('relay.js', ['deliver', 'CLAUDE-R4', 'codex']).status, 0);
  assert.match(read('BOARD.md').toString(), /CLAUDE-R4 to codex \(delivered/);
  assert.equal(withdraw('CLAUDE-R4', 'reissued', 'claude').status, 0);
  assert.doesNotMatch(read('BOARD.md').toString(), /CLAUDE-R4 to codex \(delivered/);
  assert.equal(post(message('CLAUDE-R5', 'claude', 'codex')).status, 0);
  assert.equal(run('relay.js', ['deliver', 'CLAUDE-R5', 'codex']).status, 0);
  const deliveredLedger = read('LEDGER.tsv'), deliveredBoard = read('BOARD.md');
  const repeated = run('relay.js', ['deliver', 'CLAUDE-R5', 'codex']);
  assert.equal(repeated.status, 0);
  assert.match(repeated.stdout, /already delivered CLAUDE-R5/);
  assert.deepEqual(read('LEDGER.tsv'), deliveredLedger);
  assert.deepEqual(read('BOARD.md'), deliveredBoard);
  /* T40 cork board: post, refusal, pin, unpin, expiry hiding and the board's ok-file rule for NOTICES.md. */
  const notice = (args, actor) => run('relay.js', ['notice', ...args], '', actor);
  const noticesText = () => fs.existsSync(path.join(root, 'NOTICES.md')) ? read('NOTICES.md').toString() : '';
  assert.equal(notice(['hello team'], 'freebuff').status, 0);
  assert.equal(notice(['first flyer, from sentinel'], 'sentinel').status, 0);
  assert.match(noticesText(), /^# Notices[\s\S]*\d{4}-\d{2}-\d{2} \d{2}:\d{2} UTC \| sentinel \| first flyer, from sentinel/);
  assert.ok(noticesText().indexOf('first flyer') < noticesText().indexOf('hello team'), 'newest flyer is first');
  assert.equal(notice(['x'], '').status, 1);
  assert.equal(notice(['x'], 'nobody').status, 1);
  assert.equal(notice(['x'.repeat(201)], 'freebuff').status, 1);
  assert.equal(notice(['x'.repeat(200)], 'freebuff').status, 0);
  assert.doesNotMatch(noticesText(), /x{201}/);
  assert.equal(notice(['--pin', '1'], 'freebuff').status, 1);
  assert.equal(notice(['--pin', '9'], 'owner').status, 1);
  assert.equal(notice(['--pin', '1'], 'owner').status, 0);
  assert.match(noticesText(), /UTC \| freebuff \| PINNED \| x{200}/);
  const old = new Date(Date.now() - 8 * 864e5).toISOString().slice(0, 16).replace('T', ' ');
  const fresh = new Date().toISOString().slice(0, 16).replace('T', ' ');
  fs.writeFileSync(path.join(root, 'NOTICES.md'), ['# Notices', '',
    old + ' UTC | sentinel | eight days old, unpinned', old + ' UTC | sentinel | PINNED | eight days old, pinned',
    fresh + ' UTC | duet | today', ''].join('\n'));
  assert.equal(notice(['--unpin', '1'], 'freebuff').status, 1);
  assert.equal(notice(['--unpin', '2'], 'claude').status, 0);
  const afterUnpin = noticesText();
  assert.doesNotMatch(afterUnpin, /eight days old, unpinned/, 'an unpinned flyer past 7 days is hidden');
  assert.match(afterUnpin, /PINNED \| eight days old, pinned/, 'a pinned flyer is kept');
  assert.match(afterUnpin, /today/);
  assert.equal(notice(['--pin', '2'], 'owner').status, 0);
  assert.match(noticesText(), /PINNED \| today/);
  const shown = run('relay.js', ['board'], '').status;
  assert.equal(shown, 0);
  assert.doesNotMatch(read('BOARD.md').toString(), /NOTICES\.md/);
  console.log('PASS reply ownership, duplicates, atomic rejection, Astra routing, LF blob hash and withdrawal');
  console.log('PASS cork board: post, newest first, refusals, 200-character limit, pin and unpin by owner or director, 7-day expiry hiding');
} finally {
  fs.rmSync(root, { recursive: true, force: true });
}
