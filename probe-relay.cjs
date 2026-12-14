/* T40 relay.js-only checks (CLAUDE-R471). Run: node probe-relay.cjs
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
}
{
  const d = scratch();
  fs.writeFileSync(path.join(d, 'NOTICES.md'), ['# Notices', '', '2026-01-01 00:00 UTC | owner | old one', '2026-12-14 06:00 UTC | owner | fresh one'].join('\n') + '\n');
  const pin = notice(d, ['--pin', 'old one']);
  ok('pins by flyer text', pin.status === 0, pin.stderr.trim());
  const L = lines(d);
  ok('the pinned line carries PINNED', L.some(l => /PINNED \| old one$/.test(l)), JSON.stringify(L));
  const byId = notice(d, ['--unpin', 'deadbeef0000']);
  ok('an unknown id is refused', byId.status !== 0, byId.stdout.trim());
  const at = notice(d, ['--pin', '--at', '2026-01-01T00:00']);
  ok('a pin given --at is refused', at.status !== 0, at.stdout.trim());
  const notOwner = notice(d, ['--pin', '1'], 'abacus');
  ok('only owner or director may pin', notOwner.status !== 0 && /only the owner or the director/.test(notOwner.stderr), notOwner.stderr.trim());
  const asClaude = notice(d, ['--pin', '1'], 'claude');
  ok('the director may pin', asClaude.status === 0, asClaude.stderr.trim());
}
{
  const d = scratch();
  const s201 = 'x'.repeat(201), r = notice(d, [s201]);
  ok('refuses 201 characters with the count', r.status !== 0 && /201/.test(r.stderr), r.stderr.trim());
  ok('accepts exactly 200', notice(d, ['y'.repeat(200)]).status === 0);
  const atText = notice(d, ['x', '--at', '2026-01-01T00:00']);
  ok('--at is refused as flyer text', atText.status !== 0, atText.stdout.trim());
}
{
  const d = scratch();
  fs.writeFileSync(path.join(d, 'NOTICES.md'), ['# Notices', '', 'this line is not a flyer', '2026-12-14 06:00 UTC | owner | a real one'].join('\n') + '\n');
  notice(d, ['--pin', 'a real one']);
  ok('a pin keeps an unreadable line', /this line is not a flyer/.test(fs.readFileSync(path.join(d, 'NOTICES.md'), 'utf8')));
}
console.log('\n' + pass + ' pass, ' + fail + ' fail');
process.exit(fail ? 1 : 0);
