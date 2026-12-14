#!/usr/bin/env node
'use strict';
/* relay.js: the Second Spore relay queue (branch relay/queue). Plain Node, no packages.
 *
 *   node relay.js post  <file|->   lint, split on "TO:" blocks, file each block in inbox/<to>/<ID>.txt, ledger it
 *   node relay.js post  <file> --as-received "<reason>"   Director only: file a lint-failing message verbatim;
 *                                  the ledger row says lint-exempt and the reason (audit trail). The console never uses it.
 *   node relay.js open  [agent]    list messages not yet marked delivered (all agents, or one)
 *   node relay.js deliver <ID> [<to>]   mark a message delivered (the recipient has it)
 *   RELAY_ACTOR=<sender> node relay.js withdraw <ID> <reason>  withdraw an unanswered message
 *   node relay.js board            rewrite BOARD.md (run automatically by post and deliver)
 *
 * Every message is stored with normalized LF line endings (one TO block per file). A message whose REPLY line names
 * earlier IDs (at most three) marks those IDs "answered" in the ledger. Nothing is ever deleted or rewritten; the ledger is
 * append-only (LEDGER.tsv: time, event, id, from, to, extra). Status is derived from the ledger.
 * post is the only way into the queue. Commit and push are done by the caller (see README.md): stage only the paths
 * post printed plus LEDGER.tsv and BOARD.md, never git add -A. The tool never touches the network.
 */
const fs = require('fs'), path = require('path'), cp = require('child_process');
const { replyIds, replyErrors, fillPins } = require('./strata-lint');
const ROOT = __dirname, LEDGER = path.join(ROOT, 'LEDGER.tsv');
const AGENTS = 'owner claude gpt codex freebuff abacus sentinel duet scout sage clerk spark'.split(' ');
// A seat is a recipient qualifier. The physical inbox and ledger key stay unchanged.
function recipient(r) {
  return (r.to === 'gpt' || r.to === 'codex') && /^sha256=[a-f0-9]{64} seat=astra(?:\s|$)/.test(r.extra)
    ? r.to + '(astra)' : r.to;
}
const now = () => new Date().toISOString().replace(/\.\d+Z$/, 'Z');
const die = m => { console.error('relay: ' + m); process.exit(1); };

function ledger() {
  if (!fs.existsSync(LEDGER)) return [];
  return fs.readFileSync(LEDGER, 'utf8').split('\n').filter(Boolean).slice(1).map(l => {
    const [time, event, id, from, to, extra] = l.split('\t'); return { time, event, id, from, to, extra: extra || '' };
  });
}
function append(rows) {
  if (!fs.existsSync(LEDGER)) fs.writeFileSync(LEDGER, 'time\tevent\tid\tfrom\tto\textra\n');
  fs.appendFileSync(LEDGER, rows.map(r => [r.time, r.event, r.id, r.from, r.to, r.extra || ''].join('\t')).join('\n') + '\n');
}
function state() {
  const m = new Map(); // key id|to
  for (const r of ledger()) {
    const k = r.id + '|' + r.to;
    if (r.event === 'posted') m.set(k, { ...r, delivered: null, withdrawn: null, answered: [] });
    else if (r.event === 'withdrawn' && m.has(k) && m.get(k).from === r.from && !m.get(k).answered.length) m.get(k).withdrawn = r;
    else if (r.event === 'delivered' && m.has(k)) m.get(k).delivered = r.time;
    else if (r.event === 'answered') for (const [kk, v] of m) if (v.id === r.id && (v.to === r.from || !r.from)) v.answered.push(r.extra);   /* ABACUS-F27: only the recipient who answered */
  }
  return [...m.values()];
}
/* A reply is expected unless the LAST ASK line is exactly "ASK none" (ABACUS-F28, SENTINEL-R50-F1); a message with no ASK line expects one. */
function asks(t) { const a = t.split('\n').map(l => l.trim()).filter(l => /^ASK\b/.test(l)); return !a.length || !/^ASK\s+none\s*$/i.test(a[a.length - 1]); }
function split(text) {
  return text.replace(/\r\n/g, '\n').split(/\n(?=TO:)/).map(s => s.replace(/^\n+|\n+$/g, '')).filter(Boolean);
}
function post(src) {
  const raw = fs.readFileSync(src === '-' || !src ? 0 : src, 'utf8');
  const lintOf = t => cp.spawnSync(process.execPath, [path.join(ROOT, 'strata-lint.js')], { input: t, encoding: 'utf8' });
  let text = raw, normalized = false;
  const exempt = process.argv[4] === '--as-received' ? (process.argv[5] || '').trim() : '';
  if (process.argv[4] === '--as-received' && !exempt) die('--as-received needs a reason (Director only)');
  function resolve(t) {
    if (exempt) return t;
    try { return fillPins(t); }
    catch (err) { die(err.message + ' Nothing was filed.'); }
  }
  const pastedPin = /^PIN[ \t]+(?:\*\*|`)/m.test(raw);
  text = pastedPin ? raw : resolve(raw);
  let lint = pastedPin ? {status: 1} : lintOf(text);
  if (lint.status !== 0) {
    /* Chat apps add bold markers and a closing tag around pasted relays. Strip only those wrappers, never words. */
    const t = raw.replace(/\r\n/g, '\n').split('\n').map(l => l.replace(/\*\*/g, '').replace(/`/g, '').replace(/<\/?content>\s*$/, '').replace(/\s+$/, '')).filter((l, i, a) => !(l === '' && (i === 0 || a[i - 1] === ''))).join('\n');
    const resolved = resolve(t);
    const l2 = lintOf(resolved);
    if (l2.status !== 0 && !exempt) die('strata-lint rejected the message(s); nothing was filed\n' + l2.stdout);
    text = resolved; normalized = true; lint = l2;
  }
  const errors = replyErrors(text, fs.existsSync(LEDGER) ? fs.readFileSync(LEDGER, 'utf8') : '');
  if (errors.length) die('invalid REPLY; nothing was filed\n' + errors.join('\n'));
  const current = state(), known = new Set(current.map(s => s.id + '|' + s.to));
  const rows = [], filed = [], writes = [];
  for (const block of split(text)) {
    const L = block.split('\n').filter(l => l.trim() !== ''), address = L[0].slice(4).trim(), h = (L[1] || '').split(' '), id = h[1], from = h[2];   /* SENTINEL-R33-F1: blank lines never shift the header */
    if (!/^TO: /.test(L[0]) || !/^[A-Z]+ \S+ \S+ to \S+$/.test(L[1] || '')) die('block does not start with "TO: <agent>" then "<STAGE> <ID> <from> to <to>"');
    const astra = address === 'gpt(astra)' || address === 'codex(astra)';
    const to = astra ? address.split('(')[0] : address;
    if (!AGENTS.includes(to)) die('unknown recipient ' + to);
    if (known.has(id + '|' + to)) die(`${id} to ${to} is already in the queue; IDs never repeat`);
    if (fs.existsSync(path.join(ROOT, 'inbox', to, id + '.txt'))) die(`inbox/${to}/${id}.txt already exists outside the ledger; a message file is never overwritten`);
    const file = path.join(ROOT, 'inbox', to, id + '.txt');
    known.add(id + '|' + to);
    writes.push({ file, block });
    const sha = require('crypto').createHash('sha256').update(block + '\n').digest('hex');
    rows.push({ time: now(), event: 'posted', id, from, to, extra: 'sha256=' + sha + (astra ? ' seat=astra' : '') + (normalized ? ' normalized-from-paste' : '') + (exempt && lintOf(block).status !== 0 ? ' lint-exempt: ' + exempt.replace(/\s+/g, ' ') : '') });
    const rep = L.find(l => l.startsWith('REPLY '));
    for (const r of replyIds(rep))
      { rows.push({ time: now(), event: 'answered', id: r, from, to: '-', extra: id });
        /* A reply proves the message reached its answerer: record the delivery if no one pressed Sent (the owner typed "relay" instead). */
        const st = current.find(x => x.id === r && x.to === from);
        if (st && !st.delivered) rows.push({ time: now(), event: 'delivered', id: r, from: st.from, to: from, extra: 'implied by reply ' + id }); }
    filed.push(`${id} -> inbox/${to}/${id}.txt`);
  }
  for (const { file, block } of writes) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, block + '\n');
    if (normalized) fs.writeFileSync(file.replace(/\.txt$/, '.as-pasted.txt'), raw);
  }
  append(rows); board(); console.log(filed.join('\n'));
}
function deliver(id, to) {
  const hits = state().filter(s => s.id === id && (!to || s.to === to || recipient(s) === to));
  if (!hits.length) die('no such message ' + id + (to ? ' to ' + to : ''));
  if (hits.some(h => h.withdrawn)) die('cannot deliver withdrawn message ' + id);
  const pending = hits.filter(h => !h.delivered);
  if (!pending.length) { console.log('already delivered ' + id); return; }
  append(pending.map(h => ({ time: now(), event: 'delivered', id, from: h.from, to: h.to })));
  board(); console.log('delivered ' + id);
}
function withdraw(id, reason) {
  const actor = process.env.RELAY_ACTOR;
  if (!AGENTS.includes(actor)) die('set RELAY_ACTOR to the original sender');
  if (!reason || !reason.trim()) die('withdraw requires a reason');
  const hits = state().filter(r => r.id === id && r.from === actor);
  if (hits.length !== 1) die('withdraw requires one message with that ID posted by ' + actor);
  const [r] = hits;
  if (r.withdrawn || r.answered.length) die(id + ' is already withdrawn or answered');
  append([{ time: now(), event: 'withdrawn', id, from: actor, to: r.to, extra: reason.trim().replace(/\s+/g, ' ') }]);
  board();
  console.log('withdrew ' + id);
}
function board() {
  const s = state(), base = 'https://raw.githubusercontent.com/JexBrobeck/spore2-snapshot/relay/queue/';
  let md = '# Relay board\n\nGenerated by relay.js from LEDGER.tsv. Do not edit by hand.\n\n';
  for (const a of AGENTS.concat('gpt(astra)', 'codex(astra)')) {
    const open = s.filter(x => recipient(x) === a && !x.delivered && !x.withdrawn);
    if (!open.length) continue;
    md += `## Waiting for ${a} to read: ${open.length}\n\n`;   /* SENTINEL-R42-F1: say whose mail it is */
    for (const x of open) md += `- ${x.id} from ${x.from} (${x.time}): ${base}inbox/${x.to}/${x.id}.txt\n`;
    md += '\n';
  }
  const waiting = s.filter(x => !x.withdrawn && x.delivered && asks(fs.readFileSync(path.join(ROOT, 'inbox', x.to, x.id + '.txt'), 'utf8')) && !x.answered.length);
  { /* SENTINEL-R44-F2: the board says when the tree holds something post did not write */
    const ok = f => /^(\.gitattributes|README\.md|ROSTER\.md|TASKS\.md|relay-test\.cjs|relay\.js|strata-lint\.js|LEDGER\.tsv|BOARD\.md|inbox\/[a-z]+\/\.keep|inbox\/[a-z]+\/[A-Za-z]+(-[A-Za-z0-9]+)+(\.as-pasted)?\.txt)$/.test(f);
    const walk = d => fs.readdirSync(path.join(ROOT, d), { withFileTypes: true }).flatMap(e => e.name === '.git' || e.name === 'node_modules' ? [] : e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name).split(path.sep).join('/')]);
    const posted = new Set(s.map(x => 'inbox/' + x.to + '/' + x.id + '.txt'));
    const files = walk('.').map(f => f.replace(/^\.\//, ''));
    const bad = files.filter(f => !ok(f)).concat(files.filter(f => ok(f) && /^inbox\/[^/]+\/[^/]+\.txt$/.test(f) && !f.endsWith('.as-pasted.txt') && !posted.has(f)));
    if (bad.length) md += '## Files that relay.js did not write (tell the Director)\n\n' + bad.map(f => '- ' + f).join('\n') + '\n\n';
  }
  if (waiting.length) { md += '## Delivered, reply expected\n\n'; for (const x of waiting) md += `- ${x.id} to ${recipient(x)} (delivered ${x.delivered})\n`; md += '\n'; }
  const withdrawn = s.filter(x => x.withdrawn);
  if (withdrawn.length) {
    md += '## Withdrawn\n\n';
    for (const x of withdrawn) md += `- ${x.id} from ${x.from} to ${recipient(x)} (${x.withdrawn.time}): ${x.withdrawn.extra}\n`;
    md += '\n';
  }
  fs.writeFileSync(path.join(ROOT, 'BOARD.md'), md);
}
function open(agent) {
  for (const x of state().filter(x => !x.delivered && !x.withdrawn && (!agent || recipient(x) === agent))) console.log(`${recipient(x)}\t${x.id}\tfrom ${x.from}\t${x.time}`);
}
const [cmd, a1, a2] = process.argv.slice(2);
const cmds = { post: () => post(a1), open: () => open(a1), deliver: () => deliver(a1, a2), withdraw: () => withdraw(a1, a2), board };
if (!cmds[cmd || 'open']) die('unknown command ' + cmd);
cmds[cmd || 'open']();
