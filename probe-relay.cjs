/* T40 relay.js-only checks. Run: node probe-relay.cjs
   Drives this branch's own relay.js notice against a real NOTICES.md in a scratch copy.
   Prints one PASS/FAIL line per check and a count. Exit 0 only when every check passes. */
const fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process');
const SRC = __dirname;
let pass = 0, fail = 0;
const ok = (name, cond, why) => { if (cond) { pass++; console.log('PASS ' + name); } else { fail++; console.log('FAIL ' + name + (why ? ' — ' + why : '')); } };
const FLYER = /^(\d{4}-\d{2}-\d{2}) (\d{2}:\d{2}) UTC \| ([a-z]+) \| (PINNED \| )?(.*)$/;
function scratch() {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 't40r-'));
  for (const f of ['relay.js', 'LEDGER.tsv', 'strata-lint.js']) fs.copyFileSync(path.join(SRC, f), path.join(d, f));
  return d;
}
const notice = (d, args, actor) => cp.spawnSync(process.execPath, ['relay.js', 'notice', ...args], { cwd: d, env: Object.assign({}, process.env, { RELAY_ACTOR: actor || 'owner' }), encoding: 'utf8' });
const lines = d => fs.readFileSync(path.join(d, 'NOTICES.md'), 'utf8').split('\n').filter(l => l && !l.startsWith('#') && FLYER.test(l.trim()));
{
  const d = scratch(), r = notice(d, ['the door sticks, lift it slightly']);
  ok('writes a flyer', r.status === 0, r.stderr.trim());
  const L = lines(d);
  ok('the line is "<date> <hh:mm> UTC | seat | text"', /^\d{4}-\d{2}-\d{2} \d{2}:\d{2} UTC \| owner \| the door sticks, lift it slightly$/.test(L[0]), JSON.stringify(L[0]));
  ok('every line parses with the shared FLYER', L.every(l => FLYER.test(l.trim())));
  const head = fs.readFileSync(path.join(d, 'NOTICES.md'), 'utf8').split('\n').filter(l => l.trim() && !/^\d{4}-/.test(l));
  ok('F6 every header line is a # comment', head.every(l => l.trim().startsWith('#')), JSON.stringify(head));
}
{
  const d = scratch();
  const r = notice(d, ['PINNED | I pinned myself']);
  ok('F5 refuses text beginning with PINNED', r.status !== 0, r.stdout.trim());
  ok('F5 nothing was written', !fs.existsSync(path.join(d, 'NOTICES.md')) || !/PINNED \| I pinned myself/.test(fs.readFileSync(path.join(d, 'NOTICES.md'), 'utf8')));
  ok('F5 PINNED later in the text is allowed', notice(d, ['this mentions PINNED later']).status === 0);
}
{
  const d = scratch();
  notice(d, ['one']); notice(d, ['two']); notice(d, ['three']);
  const L = () => lines(d);
  ok('F4 the newest flyer is 1', notice(d, ['--pin', '1']).status === 0 && /PINNED \| three$/.test(L()[0]), JSON.stringify(L()[0]));
  ok('F4 3 is the oldest on the board', notice(d, ['--pin', '3']).status === 0 && /PINNED \| one$/.test(L()[2]), JSON.stringify(L()[2]));
  ok('F4 a number past the end is refused', notice(d, ['--pin', '4']).status !== 0);
  ok('F4 text pins the matching flyer', notice(d, ['--unpin', 'one']).status === 0 && /\| one$/.test(L()[2]));
  ok('F4 --at is not a pin handle', notice(d, ['--pin', '--at', '2026-01-01T00:00']).status !== 0);
  ok('F4 an unknown id is refused', notice(d, ['--pin', 'deadbeef0000']).status !== 0);
  ok('F4 only owner or director may pin', notice(d, ['--pin', '1'], 'abacus').status !== 0);
  ok('F4 the director may pin', notice(d, ['--pin', '1'], 'claude').status === 0);
}
{
  const d = scratch();
  const s201 = 'x'.repeat(201), r = notice(d, [s201]);
  ok('refuses 201 characters with the count', r.status !== 0 && /201/.test(r.stderr), r.stderr.trim());
  ok('accepts exactly 200', notice(d, ['y'.repeat(200)]).status === 0);
  ok('--at is refused as flyer text', notice(d, ['x', '--at', '2026-01-01T00:00']).status !== 0);
}
{
  const d = scratch();
  fs.writeFileSync(path.join(d, 'NOTICES.md'), ['# Notices', '#', '# the board', '', 'this line is not a flyer', '2026-12-14 06:00 UTC | owner | a real one'].join('\n') + '\n');
  notice(d, ['--pin', 'a real one']);
  ok('a pin keeps an unreadable line', /this line is not a flyer/.test(fs.readFileSync(path.join(d, 'NOTICES.md'), 'utf8')));
}
console.log('\n' + pass + ' pass, ' + fail + ' fail');
process.exit(fail ? 1 : 0);
