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
  console.log('PASS reply ownership, duplicates, atomic rejection, Astra routing, LF blob hash and withdrawal');

  /* ---- T40 cork board (CLAUDE-R473 F4 to F6) ---- */
  const NOTICES = () => fs.readFileSync(path.join(root, 'NOTICES.md'), 'utf8');
  const flyers = () => NOTICES().split('\n').map(l => l.trim()).filter(l => l && !l.startsWith('#'));
  const notice = (args, actor) => run('relay.js', ['notice', ...args], undefined, actor || 'owner');
  const FLYER = /^(\d{4}-\d{2}-\d{2}) (\d{2}:\d{2}) UTC \| ([a-z]+) \| (PINNED \| )?(.*)$/;

  assert.equal(notice(['the door sticks, lift it slightly']).status, 0);
  assert.match(flyers()[0], FLYER);
  assert.equal(flyers()[0], flyers()[0].trim());
  assert.equal(NOTICES().split('\n').filter(l => l.trim()).every(l => l.trim().startsWith('#') || FLYER.test(l.trim())), true);

  /* F6: every header line is a comment, so nothing in the header can ever parse as a flyer */
  assert.equal(NOTICES().split('\n').filter(l => l.trim() && !FLYER.test(l.trim())).every(l => l.trim().startsWith('#')), true);

  /* F5: flyer text may not begin with PINNED, in relay.js and in the server's checkFlyer */
  const before5 = NOTICES();
  assert.equal(notice(['PINNED | I pinned myself']).status, 1);
  assert.equal(notice(['PINNED by me']).status, 1);
  assert.equal(NOTICES(), before5);
  assert.equal(notice(['this mentions PINNED later']).status, 0);

  /* F4: the pin rule is one rule. 1 is the newest flyer on the whole board; an id works; text works; nothing else does. */
  assert.equal(notice(['second flyer']).status, 0);
  const newest = flyers()[0];
  assert.equal(notice(['--pin', '1']).status, 0);
  assert.match(flyers()[0], /PINNED \| second flyer$/);
  assert.equal(notice(['--unpin', '1']).status, 0);
  assert.match(flyers()[0], /\| second flyer$/);
  assert.equal(notice(['--pin', '3']).status, 0);   /* by number: 3 is the next newest, counting hidden and pinned alike */
  assert.match(flyers()[2], /PINNED \| the door sticks/);
  assert.equal(notice(['--unpin', 'the door sticks, lift it slightly']).status, 0);   /* by text */
  assert.match(flyers()[2], /\| the door sticks/);
  assert.equal(notice(['--pin', '--at', '2026-01-01T00:00']).status, 1);   /* --at is not a handle */
  assert.equal(notice(['--pin', 'deadbeef0000']).status, 1);              /* an unknown id */
  assert.equal(notice(['--pin', '99']).status, 1);                        /* a number past the end */
  assert.equal(notice(['--pin', '1'], 'abacus').status, 1);               /* only owner or director pins */
  assert.equal(notice(['--pin', '1'], 'claude').status, 0);
  assert.match(flyers()[0], /PINNED \| second flyer$/);

  console.log('PASS T40 cork board: one pin rule, PINNED refused as text, comment-only header');
  // T34. Local synthetic origin refs only. No remote or developer identity required.
  function checked(...args) {
    const p = git('-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.invalid', ...args);
    assert.equal(p.status, 0, String(p.stderr));
    return String(p.stdout).trim();
  }
  const tree = checked('write-tree');
  const parent = checked('commit-tree', tree, '-m', 'parent');
  const tip = checked('commit-tree', tree, '-p', parent, '-m', 'tip');
  const local = checked('commit-tree', tree, '-m', 'local only');
  checked('update-ref', 'refs/remotes/origin/demo/path', tip);
  checked('update-ref', 'refs/heads/demo/path', local);
  const pin = (n, value) => message('GPT-R' + n, 'gpt', 'claude').replace('RECORD ', 'RUN ').replace('ASK none', 'PIN ' + value + '\nASK none');
  const prefix = parent.slice(0, 12);
  const batch = pin(81, 'demo/path') + pin(82, prefix);
  const lint = run('strata-lint.js', [], batch);
  assert.equal(lint.status, 0, lint.stdout + lint.stderr);
  assert(lint.stdout.includes('PIN ' + tip) && lint.stdout.includes('PIN ' + parent));
  const result = post(batch);
  assert.equal(result.status, 0, result.stderr);
  for (const [n, hash] of [[81, tip], [82, parent]]) {
    const stored = read('inbox/claude/GPT-R' + n + '.txt');
    assert.equal(String(stored), pin(n, hash));
    assert(String(read('LEDGER.tsv')).includes(createHash('sha256').update(stored).digest('hex')));
  }
  checked('update-ref', 'refs/remotes/origin/' + prefix, tip);
  const pre = read('LEDGER.tsv'), preBoard = read('BOARD.md');
  for (const bad of ['absent', prefix, local.slice(0, 12), 'HEAD~1', '--all']) {
    const r = post(pin(83, 'demo/path') + pin(84, bad));
    assert.notEqual(r.status, 0);
    assert(r.stderr.includes(bad === prefix ? 'ambiguous' : 'missing'), r.stderr);
    assert.deepEqual(read('LEDGER.tsv'), pre);
    assert.deepEqual(read('BOARD.md'), preBoard);
    for (const n of [83,84]) assert(!fs.existsSync(path.join(root, 'inbox/claude/GPT-R' + n + '.txt')));
  }
  assert.equal(post(pin(85, '**demo/path**')).status, 0);
  assert.equal(String(read('inbox/claude/GPT-R85.txt')), pin(85, tip));
  console.log('PASS T34 branch, ancestor, lint, digest, ambiguity, missing, local exclusion, atomic batch and paste');

  // R476. A reused ID is forbidden across seats, after withdrawal and within a paste.
  const beforeIds = read('LEDGER.tsv'), beforeBoard = read('BOARD.md');
  const a = message('ABACUS-R92', 'abacus', 'claude');
  for (const [text, error] of [
    [a + message('ABACUS-R92', 'abacus', 'duet'), /never repeat/],
    [a + message('CLAUDE-R465', 'abacus', 'claude'), /prefix/],
    [message('CLAUDE-R2', 'claude', 'duet'), /never repeat/],
    [message('gpt-R1', 'gpt', 'abacus'), /never repeat/],
    [message('GPT-ASTRA-R9', 'codex', 'duet'), /prefix/],
    [message('ABACUS-ASTRA-R9', 'abacus', 'duet'), /prefix/]
  ]) {
    const rejected = post(text);
    assert.equal(rejected.status, 1);
    assert.match(rejected.stderr, error);
    assert.deepEqual(read('LEDGER.tsv'), beforeIds);
    assert.deepEqual(read('BOARD.md'), beforeBoard);
    assert(!fs.existsSync(path.join(root, 'inbox/claude/ABACUS-R92.txt')));
  }
  assert.equal(post(a).status, 0);
  assert.match(post(message('ABACUS-R92', 'abacus', 'duet')).stderr, /never repeat/);
  assert.equal(post(message('duet-R90', 'duet', 'claude') +
    message('CODEX-ASTRA-R3', 'codex', 'claude')).status, 0);
  const bypass = run('relay.js', ['post', '-', '--as-received', 'test'], message('CLAUDE-R465', 'abacus', 'claude'));
  assert.equal(bypass.status, 1);
  assert.match(bypass.stderr, /prefix/);
  console.log('PASS R476 global IDs, sender match, aliases, withdrawal, paste and exemption');

  const noticesPath = path.join(root, 'NOTICES.md');
  const comments = '  # custom  \n\n\n# second block\n\n';
  const intro = comments + '  prose before flyers  \n\n';
  const old = '2026-12-01 08:00 UTC | duet | older';
  const suffix = '\n# inline  \n\n unparsed  \n2026-12-02 09:00 UTC | gpt | last\n\n';
  for (const head of [comments, intro]) {
    fs.writeFileSync(noticesPath, head);
    assert.equal(notice(['opening']).status, 0);
    assert(NOTICES().startsWith(head));
    assert.equal(NOTICES().slice(head.length).split('\n').length, 2);
  }
  const existing = intro + old + suffix;
  fs.writeFileSync(noticesPath, existing);
  assert.equal(notice(['fresh']).status, 0);
  const inserted = NOTICES().slice(intro.length).split('\n')[0];
  assert.match(inserted, / UTC \| owner \| fresh$/);
  const expected = intro + inserted + '\n' + old + suffix;
  assert.equal(NOTICES(), expected);
  assert.equal(notice(['--pin', '2']).status, 0);
  assert.equal(NOTICES(), expected.replace('| older', '| PINNED | older'));
  assert.equal(notice(['--unpin', 'older']).status, 0);
  assert.equal(NOTICES(), expected);
  console.log('PASS R476 prose, blank lines, comment-only board, inline text and pin round trip');
} finally {
  fs.rmSync(root, { recursive: true, force: true });
}
