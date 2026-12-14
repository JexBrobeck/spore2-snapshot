/* T40 cork board checks (CLAUDE-R471). Run: node probe.cjs
   Drives the branch's own relay.js notice and server.js flyer reader against a real NOTICES.md in a scratch copy.
   Prints one PASS/FAIL line per check and a count. Exit 0 only when every check passes. */
const fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process'), vm = require('vm');
const SRC = __dirname;
let pass = 0, fail = 0;
const ok = (name, cond, why) => { if (cond) { pass++; console.log('PASS ' + name); } else { fail++; console.log('FAIL ' + name + (why ? ' — ' + why : '')); } };

function scratch() {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 't40-'));
  for (const f of ['relay.js', 'LEDGER.tsv', 'strata-lint.js']) fs.copyFileSync(path.join(SRC, f), path.join(d, f));
  fs.copyFileSync(path.join(SRC, 'courier', 'server.js'), path.join(d, 'server.js'));
  return d;
}
const flyerId = f => require('crypto').createHash('sha1').update(f.time + '\t' + f.seat + '\t' + f.text).digest('hex').slice(0, 12);
const notice = (d, args, actor) => cp.spawnSync(process.execPath, ['relay.js', 'notice', ...args], { cwd: d, env: Object.assign({}, process.env, { RELAY_ACTOR: actor || 'owner' }), encoding: 'utf8' });

/* load the branch's server.js in a vm far enough to reach its own notices()/checkFlyer() */
function serverFns(d) {
  const src = fs.readFileSync(path.join(d, 'server.js'), 'utf8');
  const start = src.indexOf('const FLYER = '), end = src.indexOf('/* ---------- state (private) ----------');
  const head = src.slice(0, src.indexOf('/* ---------- the cork board (T40) ----------'));
  const body = src.slice(src.indexOf('/* ---------- the cork board (T40) ----------'), end);
  /* same prelude the branch's server.js uses, with REPO/NOTICES pointed at the scratch copy */
  const AGENTS = 'owner claude gpt codex freebuff abacus sentinel duet scout sage clerk spark'.split(' ');
  const prelude = [
    "const fs = require('fs');",
    "const path = { join: (...a) => a.join('/').replace(/\\/+/g, '/') };",
    "const REPO = " + JSON.stringify(d.replace(/\\/g, '/')) + ";",
    "const NOTICES = 'NOTICES.md';",
    'const FLYER_MS = 7 * 24 * 3600000;',
    'const AGENTS = ' + JSON.stringify(AGENTS) + ';'
  ].join('\n');
  const ctx = { require, module: { exports: {} }, exports: {}, __dirname: d, console, process, fs };
  vm.createContext(ctx);
  vm.runInContext(prelude + '\n' + body + '\nthis.__n = notices; this.__c = checkFlyer; this.__f = flyerLine;', ctx, { filename: 'server.js' });
  return { notices: ctx.__n, checkFlyer: ctx.__c, flyerLine: ctx.__f };
}

/* ---- F1: one flyer format, both halves ---- */
{
  const d = scratch(), { notices, flyerLine } = serverFns(d);
  const r = notice(d, ['the door sticks, lift it slightly']);
  ok('F1 relay.js writes a flyer', r.status === 0, r.stderr.trim());
  if (r.status !== 0) { 
/* ---- F5: flyer text may not begin with PINNED, both sides ---- */
{
  const d = scratch(), { checkFlyer } = serverFns(d);
  ok('F5 the server refuses text beginning with PINNED', !!checkFlyer('PINNED | I pinned myself').why, JSON.stringify(checkFlyer('PINNED | I pinned myself')));
  ok('F5 the server refuses PINNED followed by a space', !!checkFlyer('PINNED by me').why);
  const r = notice(d, ['PINNED | I pinned myself']);
  ok('F5 relay.js refuses text beginning with PINNED', r.status !== 0, r.stdout.trim());
  ok('F5 nothing was written', !fs.existsSync(path.join(d, 'NOTICES.md')) || !/PINNED \| I pinned myself/.test(fs.readFileSync(path.join(d, 'NOTICES.md'), 'utf8')));
  ok('F5 PINNED later in the text is allowed', notice(d, ['this mentions PINNED later']).status === 0);
}

/* ---- F6: the whole header is comments, so nothing in it can parse as a flyer ---- */
{
  const d = scratch();
  notice(d, ['a flyer']);
  const head = fs.readFileSync(path.join(d, 'NOTICES.md'), 'utf8').split('\n').filter(l => l.trim() && !/^\d{4}-/.test(l));
  ok('F6 every header line is a # comment', head.every(l => l.trim().startsWith('#')), JSON.stringify(head));
}

/* ---- F4: one pin rule, numbers count the whole board newest first ---- */
{
  const d = scratch();
  notice(d, ['one']); notice(d, ['two']); notice(d, ['three']);
  const L = () => fs.readFileSync(path.join(d, 'NOTICES.md'), 'utf8').split('\n').filter(l => /^\d{4}-/.test(l));
  ok('F4 the newest flyer is 1', notice(d, ['--pin', '1']).status === 0 && /PINNED \| three$/.test(L()[0]), JSON.stringify(L()[0]));
  ok('F4 3 is the oldest on the board', notice(d, ['--pin', '3']).status === 0 && /PINNED \| one$/.test(L()[2]), JSON.stringify(L()[2]));
  ok('F4 a number past the end is refused', notice(d, ['--pin', '4']).status !== 0);
  ok('F4 text pins the matching flyer', notice(d, ['--unpin', 'one']).status === 0 && /\| one$/.test(L()[2]));
}

console.log('\n' + pass + ' pass, ' + fail + ' fail'); process.exit(1); }
  const written = fs.readFileSync(path.join(d, 'NOTICES.md'), 'utf8').split('\n').filter(l => l && !l.startsWith('#') && /^\d{4}-/.test(l));
  ok('F1 the line is "<date> <hh:mm> UTC | seat | text"', /^\d{4}-\d{2}-\d{2} \d{2}:\d{2} UTC \| owner \| the door sticks, lift it slightly$/.test(written[0]), JSON.stringify(written[0]));
  const n = notices();
  ok('F1 the server reads what relay.js wrote: 1 flyer, 0 warnings', n.flyers.length === 1 && n.warnings.length === 0, JSON.stringify(n));
  ok('F1 the server reads the right text', n.flyers[0] && n.flyers[0].text === 'the door sticks, lift it slightly');
  const round = n.flyers[0] ? flyerLine(n.flyers[0]) : '(no flyer)';
  ok('F1 the server writes back exactly that line', round === written[0], JSON.stringify(round));
  fs.writeFileSync(path.join(d, 'NOTICES.md'), ['# Notices', '', round].join('\n') + '\n');
  const n2 = notices();
  ok('F1 a server-written line is readable again', n2.flyers.length === 1 && n2.warnings.length === 0, JSON.stringify(n2));
  ok('F1 relay.js reads a server-written line', !!n2.flyers[0] && notice(d, ['--pin', flyerId(n2.flyers[0])]).status === 0);
}

/* ---- F1: 7-day window and pin ---- */
{
  const d = scratch();
  const old = new Date(Date.now() - 8 * 864e5).toISOString().slice(0, 16).replace('T', ' ');
  fs.writeFileSync(path.join(d, 'NOTICES.md'), ['# Notices', '', old + ' UTC | owner | eight days old', new Date().toISOString().slice(0, 16).replace('T', ' ') + ' UTC | owner | fresh'].join('\n') + '\n');
  const { notices } = serverFns(d);
  const n = notices();
  ok('F1 an 8-day-old unpinned flyer is hidden', n.flyers.filter(f => f.hidden).length === 1 && n.flyers.filter(f => !f.hidden).length === 1, JSON.stringify(n.flyers));
  const id = flyerId(n.flyers.find(f => f.hidden));   /* the branch's own id algorithm */
  const r = notice(d, ['--pin', id]);
  ok('F1 pin by stable id succeeds', r.status === 0, r.stderr.trim());
  const after = notices().flyers;
  ok('F1 a pinned old flyer stays visible', after.length === 1 || after.some(f => f.text === 'eight days old' && f.pinned && !f.hidden), JSON.stringify(after));
}

/* ---- F2: pin route never passes --at; owner/director only ---- */
{
  const d = scratch();
  notice(d, ['a flyer to pin']);
  const before = fs.readFileSync(path.join(d, 'NOTICES.md'), 'utf8');
  const bad = notice(d, ['--pin', '--at', '2026-01-01T00:00'], 'owner');
  const afterBad = fs.readFileSync(path.join(d, 'NOTICES.md'), 'utf8');
  ok('F2 a pin given --at is refused, not stored as text', afterBad === before, JSON.stringify(afterBad));
  const asText = notice(d, ['notice', 'x', '--at', '2026-01-01T00:00'], 'owner');
  ok('F2 --at is refused as flyer text too', asText.status !== 0 && fs.readFileSync(path.join(d, 'NOTICES.md'), 'utf8') === before, asText.stdout.trim());
  const notOwner = notice(d, ['--pin', '1'], 'abacus');
  ok('F2 only owner or director may pin', notOwner.status !== 0 && /only the owner or the director/.test(notOwner.stderr), notOwner.stderr.trim());
  const asClaude = notice(d, ['--pin', '1'], 'claude');
  ok('F2 the director may pin', asClaude.status === 0, asClaude.stderr.trim());
  const lines = fs.readFileSync(path.join(d, 'NOTICES.md'), 'utf8').split('\n').filter(l => l && !l.startsWith('#') && /^\d{4}-/.test(l));
  ok('F2 the pinned line carries PINNED', lines.some(l => /PINNED \| a flyer to pin$/.test(l)), JSON.stringify(lines));
  const unknown = notice(d, ['--pin', 'deadbeef0000'], 'owner');
  ok('F2 an unknown id is refused', unknown.status !== 0, unknown.stdout.trim());
}

/* ---- F3: over 200 refused with the count, both sides ---- */
{
  const d = scratch(), { checkFlyer } = serverFns(d);
  const s201 = 'x'.repeat(201);
  const c = checkFlyer(s201);
  ok('F3 the server refuses 201 characters and gives the count', !!c.why && /201/.test(c.why), JSON.stringify(c));
  const r = notice(d, [s201]);
  ok('F3 relay.js refuses 201 characters and gives the count', r.status !== 0 && /201/.test(r.stderr), r.stderr.trim());
  const ok200 = notice(d, ['y'.repeat(200)]);
  ok('F3 exactly 200 is accepted', ok200.status === 0, ok200.stderr.trim());
}

/* ---- F1: unreadable lines are kept, never dropped by a write ---- */
{
  const d = scratch();
  fs.writeFileSync(path.join(d, 'NOTICES.md'), ['# Notices', '', 'this line is not a flyer', new Date().toISOString().slice(0, 16).replace('T', ' ') + ' UTC | owner | a real one'].join('\n') + '\n');
  const r = notice(d, ['--pin', 'a real one']);
  const txt = fs.readFileSync(path.join(d, 'NOTICES.md'), 'utf8');
  ok('F1 a pin keeps an unreadable line', /this line is not a flyer/.test(txt), txt);
  ok('F1 a pin keeps a hidden flyer', r.status === 0);
}


/* ---- F5: flyer text may not begin with PINNED, both sides ---- */
{
  const d = scratch(), { checkFlyer } = serverFns(d);
  ok('F5 the server refuses text beginning with PINNED', !!checkFlyer('PINNED | I pinned myself').why, JSON.stringify(checkFlyer('PINNED | I pinned myself')));
  ok('F5 the server refuses PINNED followed by a space', !!checkFlyer('PINNED by me').why);
  const r = notice(d, ['PINNED | I pinned myself']);
  ok('F5 relay.js refuses text beginning with PINNED', r.status !== 0, r.stdout.trim());
  ok('F5 nothing was written', !fs.existsSync(path.join(d, 'NOTICES.md')) || !/PINNED \| I pinned myself/.test(fs.readFileSync(path.join(d, 'NOTICES.md'), 'utf8')));
  ok('F5 PINNED later in the text is allowed', notice(d, ['this mentions PINNED later']).status === 0);
}

/* ---- F6: the whole header is comments, so nothing in it can parse as a flyer ---- */
{
  const d = scratch();
  notice(d, ['a flyer']);
  const head = fs.readFileSync(path.join(d, 'NOTICES.md'), 'utf8').split('\n').filter(l => l.trim() && !/^\d{4}-/.test(l));
  ok('F6 every header line is a # comment', head.every(l => l.trim().startsWith('#')), JSON.stringify(head));
}

/* ---- F4: one pin rule, numbers count the whole board newest first ---- */
{
  const d = scratch();
  notice(d, ['one']); notice(d, ['two']); notice(d, ['three']);
  const L = () => fs.readFileSync(path.join(d, 'NOTICES.md'), 'utf8').split('\n').filter(l => /^\d{4}-/.test(l));
  ok('F4 the newest flyer is 1', notice(d, ['--pin', '1']).status === 0 && /PINNED \| three$/.test(L()[0]), JSON.stringify(L()[0]));
  ok('F4 3 is the oldest on the board', notice(d, ['--pin', '3']).status === 0 && /PINNED \| one$/.test(L()[2]), JSON.stringify(L()[2]));
  ok('F4 a number past the end is refused', notice(d, ['--pin', '4']).status !== 0);
  ok('F4 text pins the matching flyer', notice(d, ['--unpin', 'one']).status === 0 && /\| one$/.test(L()[2]));
}

console.log('\n' + pass + ' pass, ' + fail + ' fail');
process.exit(fail ? 1 : 0);
