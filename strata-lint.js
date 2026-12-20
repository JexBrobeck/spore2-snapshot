#!/usr/bin/env node
'use strict';
/* strata-lint: checks a STRATA-002 relay before sending (SENTINEL-R8-F1). Usage: node strata-lint.js < message.txt
   Exit 0 = clean; exit 1 = problems, listed one per line. Checks shape only, never meaning. Several messages may be
   pasted together; each begins at a "TO:" line. */
const STAGES = 'IDEA SPEC BUILD PIN REVIEW ADMIT RUN ACCEPT LAND RECORD INVESTIGATE CHECK WATCH HOLD BLOCK FAIL'.split(' ');
const VERBS = 'OWNER REPLY ITEM PIN BASE CHANGE PASS FAIL FIND FIX CLOSE CORRECT AT HASH PROOF ASK OPEN NOT AGREE DISAGREE NOTE'.split(' ');
const AGENTS = 'owner claude gpt codex freebuff abacus sentinel duet scout sage clerk spark team'.split(' ');
const fs = require('fs');
const replyIds = line => line ? line.slice(6).replace(/ and \d+ more$/, '').split(',').map(id => id.trim()) : [];
function replyErrors(text, ledger) {
  const posted = new Map(), answered = new Set(), withdrawn = new Set();
  for (const row of ledger.split(/\r?\n/)) {
    const [, event, id, from, to, extra] = row.split('\t');
    if (event === 'posted') posted.set(id + '|' + to, /(?:^| )seat=astra(?: |$)/.test(extra || ''));
    if (event === 'withdrawn') withdrawn.add(id + '|' + to);
    if (event === 'answered') answered.add(id + '|' + from);
  }
  const errors = [];
  for (const [i, block] of text.replace(/\r\n/g, '\n').split(/\n(?=TO:)/).entries()) {
    const lines = block.trim().split('\n').filter(l => l.trim());
    const from = lines[1]?.trim().split(/\s+/)[2];
    const astra = ['gpt', 'codex'].includes(from) && lines.includes('NOTE signed ' + from + '(astra)');
    for (const line of lines.slice(2).filter(l => l.startsWith('REPLY '))) {
      for (const id of replyIds(line)) {
        const key = id + '|' + from;
        if (!posted.has(key)) errors.push(`message ${i + 1}: REPLY ${id} was not posted to ${from}`);
        else if (posted.get(key) && !astra) errors.push(`message ${i + 1}: REPLY ${id} was posted to ${from}(astra)`);
        else if (withdrawn.has(key)) errors.push(`message ${i + 1}: REPLY ${id} was withdrawn`);
        else if (answered.has(key)) errors.push(`message ${i + 1}: REPLY ${id} was already answered by ${from}`);
        else answered.add(key);
      }
    }
  }
  return errors;
}
// DIR-D407. The caller fetches origin. Use one snapshot of its tracking refs
// for the batch, never a local branch, tag, working HEAD or user-supplied revspec.
function fillPins(text, report = () => {}) {
  let branches, commits;
  function git(args, input) {
    const p = require('child_process').spawnSync('git', ['--no-replace-objects', ...args], {
      cwd: __dirname, input, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024,
      env: { ...process.env, GIT_NO_LAZY_FETCH: '1' }
    });
    if (p.status !== 0) throw Error('PIN lookup failed. Fetch origin or supply a full SHA.');
    return p.stdout.trim().split(/\r?\n/).filter(Boolean);
  }
  // Only the new one-token form. Historical annotated PIN lines retain their meaning.
  return text.replace(/^PIN[ \t]+(\S+)[ \t]*(?=\r?$)/gm, (line, token) => {
    if (/^[0-9a-f]{40}$/i.test(token)) return 'PIN ' + token.toLowerCase();
    // INSTRUCTION-AUDIT-001 F2: a SecondSeed commit names its repository; it is never looked up in this one.
    const ss = /^secondseed@([0-9a-f]{40})$/i.exec(token);
    if (ss) return 'PIN secondseed@' + ss[1].toLowerCase();
    if (/^secondseed@/i.test(token)) throw Error('PIN secondseed@ needs a full 40-character SecondSeed SHA.');
    if (!branches) {
      branches = new Map();
      for (const row of git(['for-each-ref', '--format=%(refname:strip=3) %(objectname) %(symref)', 'refs/remotes/origin/'])) {
        const [name, sha, symbolic] = row.split(' ');
        if (name && !symbolic && name !== 'HEAD' && /^[0-9a-f]{40}$/.test(sha)) branches.set(name, sha);
      }
    }
    const hits = new Set();
    if (branches.has(token)) hits.add(branches.get(token));
    if (/^[a-f0-9]{7,39}$/i.test(token) && branches.size) {
      if (!commits) {
        if (git(['rev-parse', '--is-shallow-repository'])[0] !== 'false')
          throw Error('PIN prefix requires complete fetched history. Supply a full SHA.');
        commits = git(['rev-list', '--stdin'], [...new Set(branches.values())].join('\n') + '\n');
      }
      for (const sha of commits) if (sha.startsWith(token.toLowerCase())) hits.add(sha);
    }
    if (hits.size !== 1) throw Error('PIN ' + token + (hits.size ? ' ambiguous' : ' missing') +
      ' in fetched origin. Supply a full SHA.');
    const [sha] = hits;
    report('PIN ' + sha + ' (' + token + ')');
    return 'PIN ' + sha;
  });
}
module.exports = { replyIds, replyErrors, fillPins };
if (require.main === module) {
let text = fs.readFileSync(0, 'utf8').replace(/\r\n/g, '\n');
try { text = fillPins(text, line => console.log(line)); }
catch (err) { console.log(err.message); process.exit(1); }
const msgs = text.split(/\n(?=TO:)/).map(m => m.trim()).filter(Boolean);
const ledgerPath = process.argv[2];
const out = ledgerPath ? replyErrors(text, fs.readFileSync(ledgerPath, 'utf8')) : [];
msgs.forEach((m, i) => {
  const L = m.split('\n').filter(l => l.trim() !== ''), tag = `message ${i + 1}: `;
  const bad = (n, why) => out.push(`${tag}line ${n}: ${why}`);
  L.forEach((l, n) => { if (/\*\*|^#{1,6}\s|^\s*\||^\s*[-*]\s|`/.test(l)) bad(n + 1, 'markdown (bold, heading, table, bullet or backtick)'); });
  const to = /^TO: (\S+)$/.exec(L[0] || '');
  if (!to) return bad(1, 'line 1 must be exactly "TO: <recipient>"');
  if (!AGENTS.includes(to[1]) && !['gpt(astra)', 'codex(astra)'].includes(to[1])) bad(1, `unknown recipient "${to[1]}"`);
  const h = /^(\S+) (\S+) (\S+) to (\S+)$/.exec(L[1] || '');
  if (!h) return bad(2, 'line 2 must be "<STAGE> <ID> <sender> to <recipient>"');
  if (!STAGES.includes(h[1])) bad(2, `unknown stage "${h[1]}"`);
  if (!AGENTS.includes(h[3])) bad(2, `unknown sender "${h[3]}"`);
  if (h[4] !== to[1]) bad(2, `recipient "${h[4]}" does not match line 1 "${to[1]}"`);
  if (/^[A-Z]+-\d+$/.test(h[2]) === false && !/-R\d+$|^(DIR|AUD|AD)-D\d+/i.test(h[2])) bad(2, `ID "${h[2]}" is neither a record ID nor <sender>-R<n>`);
  const body = L.slice(2), verbs = body.map(l => l.split(' ')[0]);
  body.forEach((l, n) => { if (!VERBS.includes(verbs[n])) bad(n + 3, `line must start with a verb, got "${verbs[n]}"`); });
  const order = ['OWNER', 'REPLY', 'ITEM'], seen = verbs.filter(v => order.includes(v));
  for (let k = 1; k < seen.length; k++) if (order.indexOf(seen[k]) < order.indexOf(seen[k - 1])) { bad(0, 'body order must be OWNER, REPLY, ITEM, then the rest'); break; }
  const lead = verbs.findIndex(v => !order.includes(v)); if (lead >= 0 && verbs.slice(lead).some(v => order.includes(v))) bad(0, 'OWNER, REPLY and ITEM must come before other lines');
  if (verbs.includes('OWNER') && to[1] !== 'owner') bad(0, 'OWNER lines only go in messages to the owner');
  if (to[1] === 'owner' && verbs[0] !== 'OWNER') bad(3, 'a message to the owner starts its body with OWNER');
  if (verbs.filter(v => v === 'ASK').length > 1) bad(0, 'one ASK per message');
  const rep = body.find(l => l.startsWith('REPLY ')); if (rep && rep.slice(6).split(',').length > 3 && !/ and \d+ more/.test(rep)) bad(0, 'REPLY takes at most three IDs, then "and N more"');
  body.forEach((l, n) => { if (/^(FIND|CLOSE|FIX) /.test(l) && !/^\S+ \S+-F\d+|^\S+ \S+-\S+/.test(l)) bad(n + 3, 'findings need an ID of the form <item>-F<n>'); });
  body.forEach((l, n) => { if (/^CLOSE /.test(l) && !/^CLOSE \S+ [0-9a-f]{7,40}\b.*\S+\s+\S+/.test(l)) bad(n + 3, 'CLOSE needs <finding-id> <pin> <proof> (ABACUS-F2)'); });
  body.forEach((l, n) => { if (/^FIND /.test(l) && !/^FIND \S+ (P[0-3]|unassigned)\b/.test(l)) bad(n + 3, 'FIND needs a severity P0-P3 or "unassigned" after the ID'); });
  if (['ADMIT', 'RUN', 'ACCEPT', 'LAND'].includes(h[1]) && !body.some(l => /^PIN (secondseed@)?[0-9a-f]{40}\b/.test(l))) bad(0, `${h[1]} messages need a full 40-character PIN`);
});
if (out.length) { console.log(out.join('\n')); process.exit(1); } else console.log(`clean: ${msgs.length} message(s)`);
}
