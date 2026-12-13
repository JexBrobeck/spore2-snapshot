'use strict';
const crypto = require('node:crypto');
const DAY = 86400000;
const seat = name => /^(gpt|codex)(\(astra\))?$/i.test(name) ? 'astra' : name;

function tasks(md) {
  const open = md.split(/^## Open tasks.*$/m)[1]?.split(/^## /m)[0];
  if (!open) throw Error('Missing open task section');
  // The Director may close an item before removing its old table row.
  const done = md.split(/^## Done.*$/m)[1]?.split(/^## /m)[0] || '';
  const closed = new Set(Array.from(done.matchAll(/^(?:[-*]|\|)\s*(T\d+)\b/gm), m=>m[1]));
  const list = [];
  for (const line of open.split('\n')) {
    if (!/^\|\s*T\d/.test(line)) continue;
    const [, id, title, can, notes] = line.split('|').map(x => x.trim());
    if (!/^T\d+$/.test(id) || !title || !can || notes === undefined || list.some(t => t.id === id))
      throw Error('Check the task table near ' + id);
    if (closed.has(id)) continue;
    if (/director only|owner only/i.test(can)) continue;
    // Only match names at the start of a role clause. Keep all qualifiers visible.
    const roles = can.split(/[;,]/);
    const seats = roles.map(c => seat(c.trim().toLowerCase()
      .replace(/^backup\s+/, '').match(/^[a-z]+(?:\(astra\))?/)?.[0]));
    list.push({ id, title, can, notes, seats, roles });
  }
  return list;
}

// Read the current ledger in order. A second claim inside a live lease cannot
// take over later merely because the first lease expired.
function work({md, rows, read, names, mail, now = Date.now()}) {
  const seats = [...new Set(names.map(seat))];
  const items = tasks(md);
  const claims = new Map(), warnings = [];
  const withdrawn = new Set(rows.filter(r => r.event === 'withdrawn' && r.to === 'claude').map(r => r.id));
  for (const r of rows) {
    if (r.event !== 'posted' || r.to !== 'claude' || withdrawn.has(r.id)) continue;
    const time = Date.parse(r.time);
    if (time <= now - 2 * DAY || !seats.includes(seat(r.from))) continue;
    try {
      if (!Number.isFinite(time) || time > now + 60000 || !/^[\w-]+$/.test(r.id)) throw Error();
      const body = read(r.id).replace(/\r\n/g, '\n');
      const digest = crypto.createHash('sha256').update(body).digest('hex');
      if (r.extra.split(' ')[0] !== 'sha256=' + digest) throw Error();
      const header = body.match(/^RECORD (\S+) (\S+) to claude\s*$/m);
      if (!header || header[1] !== r.id || header[2] !== r.from) continue;
      const owner = seat(r.from);
      const claimed = body.match(/^NOTE claimed by ([a-z]+(?:\(astra\))?)/im);
      const id = body.match(/^ITEM (T\d+)\s*$/m)?.[1];
      const task = items.find(t => t.id === id);
      if (!claimed || !task || !task.seats.includes(owner) || seat(claimed[1].toLowerCase()) !== owner) continue;
      if (claims.get(id)?.until > time) continue;
      claims.set(id,{id, owner, record:r.id, until:time + DAY});
    } catch {
      if (!(time <= now - DAY)) warnings.push('Cannot verify ' + r.id);
    }
  }
  const active = [...claims.values()].filter(c => c.until > now);
  return {warnings, seats:seats.map(name => {
    const messages = mail.filter(m => seat(m.to) === name);
    const held = active.filter(c => c.owner === name).map(c => ({...c, task:items.find(t => t.id === c.id)}));
    const next = warnings.length ? null : items.find(t => t.seats.includes(name) && !active.some(c => c.id === t.id));
    const backup = !!next && /^backup\s+/i.test(next.roles[next.seats.indexOf(name)].trim());
    return {name, messages, held, next:next || null, backup};
  })};
}
module.exports = {work, seat};
