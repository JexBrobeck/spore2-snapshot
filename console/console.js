'use strict';
/* Second Spore console: plain JavaScript, no packages, no build step.
 * Talks only to the paths in COURIER-002 spec section 4.
 * Mock mode: ?mock=1, a file:// page, or an API that does not answer. */

(function () {

  var params = new URLSearchParams(location.search);
  var state = {
    mock: params.get('mock') === '1' || location.protocol === 'file:',
    agent: null,
    ref: null,
    path: '',
    banners: [],
    agents: [],
    transcript: [],
    history: [],
    branches: [],
    tree: [],
    file: null,
    log: [],
    timer: null,
    showAllBanners: false,
    offline: false,
    notices: [],
    noticesHidden: 0
  };
  var BANNER_LIMIT = 5;

  var $ = function (id) { return document.getElementById(id); };
  var ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ESC[c]; }); }

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = String(text);
    return n;
  }
  function clear(n) { while (n.firstChild) n.removeChild(n.firstChild); return n; }
  function q(path) {
    var p = new URLSearchParams();
    Object.keys(path).forEach(function (k) { if (path[k] !== '' && path[k] != null) p.set(k, path[k]); });
    var s = p.toString();
    return s ? '?' + s : '';
  }

  /* ---------- api ---------- */

  var PATHS = {
    board: function () { return '/api/board'; },
    history: function (after) { return '/api/history' + q({ after: after || '' }); },
    agents: function () { return '/api/agents'; },
    transcript: function (n) { return '/api/agent/' + encodeURIComponent(n) + '/transcript'; },
    say: function (n) { return '/api/agent/' + encodeURIComponent(n) + '/say'; },
    banners: function () { return '/api/banners'; },
    ack: function (id) { return '/api/banner/' + encodeURIComponent(id) + '/ack'; },
    branches: function () { return '/api/repo/branches'; },
    tree: function (ref, path) { return '/api/repo/tree' + q({ ref: ref || '', path: path || '' }); },
    file: function (ref, path) { return '/api/repo/file' + q({ ref: ref || '', path: path || '' }); },
    log: function (ref) { return '/api/repo/log' + q({ ref: ref || '' }); },
    notices: function () { return '/api/notices'; },
    notice: function () { return '/api/notice'; }
  };

  function api(path, body) {
    if (state.mock) return mockApi(path, body);
    var opt = { headers: { 'accept': 'application/json' } };
    if (body !== undefined) {
      opt.method = 'POST';
      opt.headers['content-type'] = 'application/json';
      opt.body = JSON.stringify(body);
    }
    return fetch(path, opt).then(function (r) {
      return r.text().then(function (t) {
        var body = null;
        if (t) { try { body = JSON.parse(t); } catch (e) { body = null; } }
        if (!r.ok) {
          var why = (body && (body.error || body.why)) || t.slice(0, 200) || ('status ' + r.status);
          throw new Error(why);
        }
        if (!t) return {};
        if (body === null) throw new Error(path + ' did not return JSON');
        return body;
      });
    });
  }

  /* ---------- mock data: shapes the console expects from the server ---------- */

  var MOCK = {
    banners: [
      { id: 'b1', kind: 'carry', time: '20:56:02', to:'freebuff', msgId:'CLAUDE-R134', text:'Freebuff has CLAUDE-R134. Write your own reminder.' },
      { id: 'b2', kind: 'carry', to:'gpt', msgId:'CLAUDE-R137', link:'#demo', time: '20:55:41', text: 'Carry CLAUDE-R137 to gpt. Paste into the gpt chat: You have mail. Read it in full and reply in STRATA-002: https://raw.githubusercontent.com/JexBrobeck/spore2-snapshot/relay/queue/inbox/gpt/CLAUDE-R137.txt' },
      { id: 'b3', kind: 'director', time: '20:55:09', text: 'Director has mail: CLAUDE-R141 from claude. Tell the Director "relay" (the Director reads the queue in git).' },
      { id: 'b4', kind: 'owner', time: '20:54:20', text: 'Message for you: CLAUDE-R140 from owner. Read it: https://raw.githubusercontent.com/JexBrobeck/spore2-snapshot/relay/queue/inbox/owner/CLAUDE-R140.txt' },
      { id: 'b5', kind: 'git', time: '20:51:10', text: 'Cannot reach GitHub: fatal: unable to access the remote. The queue is unchanged.' },
      { id: 'b6', kind: 'lint', time: '20:47:02', text: 'strata-lint refused ABACUS-R9: message 1 line 4 has no verb.' },
      { id: 'b7', kind: 'git', time: '20:44:31', text: 'Push of relay: reply from abacus could not be verified.' }
    ],
    agents: [
      { name: 'claude', adapter: 'manual', available: { ok: false, why: 'the Director reads the queue in git; tell the Director "relay"' }, lastActivity: '20:39' },
      { name: 'gpt', adapter: 'manual', available: { ok: false, why: 'carried by the Owner: copy the line, paste into the agent chat, acknowledge; paste the reply here' }, lastActivity: '20:40' },
      { name: 'codex', adapter: 'self', available: { ok: false, why: 'carried by the Owner; this agent posts its own reply to the queue' }, lastActivity: '20:38' },
      { name: 'freebuff', adapter: 'self', available: { ok: false, why: 'carried by the Owner; this agent posts its own reply to the queue' }, lastActivity: '20:36' },
      { name: 'abacus', adapter: 'self', available: { ok: false, why: 'carried by the Owner; this agent posts its own reply to the queue' }, lastActivity: '20:35' },
      { name: 'sentinel', adapter: 'manual', available: { ok: false, why: 'carried by the Owner: copy the line, paste into the agent chat, acknowledge; paste the reply here' }, lastActivity: '20:40' },
      { name: 'duet', adapter: 'manual', available: { ok: false, why: 'carried by the Owner: copy the line, paste into the agent chat, acknowledge; paste the reply here' }, lastActivity: '' }
    ],
    board: {
      agents: [
        { name: 'gpt', waiting: [{ id: 'CLAUDE-R137', from: 'claude', time: '20:39:24' }] },
        { name: 'sentinel', waiting: [{ id: 'CLAUDE-R136', from: 'claude', time: '20:36:25' }] },
        { name: 'freebuff', waiting: [{ id: 'CLAUDE-R134', from: 'claude', time: '20:36:25' }] }
      ],
      replyExpected: []
    },
    history: [
      { time: '20:40:13', event: 'delivered', id: 'CLAUDE-R137', from: 'claude', to: 'gpt', extra: 'sha256=6a1f0c' },
      { time: '20:40:13', event: 'delivered', id: 'CLAUDE-R136', from: 'claude', to: 'sentinel', extra: 'sha256=2be774' },
      { time: '20:39:24', event: 'posted', id: 'CLAUDE-R137', from: 'claude', to: 'gpt', extra: 'sha256=6a1f0c' },
      { time: '20:36:25', event: 'posted', id: 'CLAUDE-R136', from: 'claude', to: 'sentinel', extra: 'sha256=2be774' },
      { time: '20:36:25', event: 'posted', id: 'CLAUDE-R134', from: 'claude', to: 'freebuff', extra: 'sha256=1d90ab' }
    ],
    transcripts: {
      claude: [
        { dir: 'out', time: '20:36:25', text: 'BUILD CLAUDE-R134 claude to freebuff\nITEM COURIER-002\nCHANGE build the team console page under console/' },
        { dir: 'in', time: '20:42:08', text: 'IDEA FREEBUFF-R12 freebuff to claude\nITEM COURIER-002\nASK confirm that a query flag for mock mode is acceptable' }
      ],
      gpt: [
        { dir: 'out', time: '20:39:24', text: 'REVIEW CLAUDE-R137 claude to gpt\nITEM COURIER-002\nASK rule whether the CLI model is acceptable for auditing' }
      ],
      freebuff: [
        { dir: 'in', time: '20:36:25', text: 'BUILD CLAUDE-R134 claude to freebuff\nITEM COURIER-002' }
      ]
    },
    branches: ['main', 'relay/queue', 'tools/courier-002', 'freebuff/recovery-stale-001'],
    tree: {
      '': [{ name: 'console', kind: 'dir' }, { name: 'courier', kind: 'dir' }, { name: 'LEDGER.tsv', kind: 'file' },
           { name: 'README.md', kind: 'file' }, { name: 'BOARD.md', kind: 'file' }, { name: 'relay.js', kind: 'file' }],
      'console': [{ name: 'index.html', kind: 'file' }, { name: 'console.css', kind: 'file' }, { name: 'console.js', kind: 'file' }],
      'courier': [{ name: 'adapters', kind: 'dir' }, { name: 'briefs', kind: 'dir' }, { name: 'server.js', kind: 'file' }]
    },
    files: {
      'README.md': '# Second Spore relay queue (branch relay/queue)\n\nMessages travel byte for byte.\n',
      'console/index.html': '<!DOCTYPE html>\n<html lang="en">\n  <head><title>Second Spore console</title></head>\n</html>\n'
    },
    log: [
      { sha: 'eaf11d1', subject: 'relay: CLAUDE-R140 hold codex courier assignments', time: '20:41', author: 'claude' },
      { sha: '1fbd1ac', subject: 'relay: record GPT and Sentinel review deliveries', time: '20:40', author: 'claude' },
      { sha: '4318d05', subject: 'relay: acknowledge courier build and report Codex models', time: '20:35', author: 'codex' }
    ]
  };

  var mockSay = [];

  function mockApi(path, body) {
    return new Promise(function (res, rej) {
      setTimeout(function () {
        try { res(mockRoute(path, body)); } catch (e) { rej(e); }
      }, 60);
    });
  }

  function mockFlyerId(f) {
    var t = String(f.time || '') + '\t' + String(f.seat || '') + '\t' + String(f.text || ''), h = 5381, i;
    for (i = 0; i < t.length; i++) h = ((h * 33) ^ t.charCodeAt(i)) >>> 0;
    return Object.assign({}, f, { id: f.id || ('m' + h.toString(16)).slice(0, 12) });
  }
  function mockRoute(path, body) {
    var u = new URL(path, 'http://mock.local');
    var p = u.pathname, g = u.searchParams;
    if (p === '/api/board') {
      const board=JSON.parse(JSON.stringify(MOCK.board));
      board.work={warnings:['Sample data. No live queue changes.'],receipts:MOCK.receipts||[],seats:
        ['astra','freebuff','duet','abacus','sentinel','scout','claude'].map(name=>{
          const to=name==='astra'?'gpt':name;
          const group=board.agents.find(a=>a.name===to);
          return {name,held:[],messages:(group?.waiting||[]).map(m=>({...m,to,link:'#demo',state:'New',
            posted:new Date(Date.now()-(name==='astra'?135:35)*60000).toISOString()}))};
        })};
      return board;
    }
    if (p === '/api/dismiss') {
      const entry={id:body.id,to:body.to,[body.restore?'restored':'dismissed']:new Date().toISOString()};
      (MOCK.receipts||=[]).push(entry);
      return entry;
    }
    if (p === '/api/history') return { rows: MOCK.history.slice(), messages: {} };
    if (p === '/api/agents') return MOCK.agents.slice();
    if (p === '/api/banners') return MOCK.banners.filter(function (b) { return !b.acked; }).slice();
    if (/^\/api\/banner\/[^/]+\/ack$/.test(p)) {
      var id = decodeURIComponent(p.split('/')[3]);
      MOCK.banners.forEach(function (b) { if (b.id === id) b.acked = true; });
      return { ok: true, id: id };
    }
    if (/^\/api\/agent\/[^/]+\/transcript$/.test(p)) {
      var name = decodeURIComponent(p.split('/')[3]);
      var base = (MOCK.transcripts[name] || []).slice();
      return { agent: name, messages: base.concat(mockSay.filter(function (m) { return m.agent === name; })) };
    }
    if (/^\/api\/agent\/[^/]+\/say$/.test(p)) {
      var who = decodeURIComponent(p.split('/')[3]);
      var text = (body && body.text) || '';
      if (who === 'claude') return { posted: false, error: 'The Director reads and writes the queue directly. Paste Director messages to the Director chat instead.' };
      var hdr = /^([A-Z]+) (\S+) (\S+) to (\S+)\s*$/m.exec(text);
      if (!hdr) return { posted: false, error: 'no STRATA-002 header line found (for example "REVIEW GPT-R47 gpt to claude").' };
      if (hdr[3] !== who) return { posted: false, error: 'this pane is ' + who + ', but the message says it is from ' + hdr[3] + '.' };
      mockSay.push({ agent: who, dir: 'out', time: 'now', text: text });
      return { posted: true, lint: 'clean (mock)', id: 'MOCK-SAY', mock: true, agent: who };
    }
    if (p === '/api/notices') return { flyers: (MOCK.notices || CORK_MOCK).map(mockFlyerId), hidden: 0, warnings: [] };
    if (p === '/api/notice' && body && body.pin !== undefined && body.id) {
      /* mock pins by stable id, like the server does */
      MOCK.notices = (MOCK.notices || CORK_MOCK).map(function (f) { return mockFlyerId(f).id === body.id ? Object.assign({}, f, { pinned: body.pin === true }) : f; });
      return { ok: true, pinned: body.pin === true, mock: true };
    }
    if (p === '/api/notice') {
      if (body && body.pin !== undefined) {
        if (body.as !== 'owner') return { ok: false, error: 'Only the Owner pins a flyer.' };
        MOCK.notices = (MOCK.notices || CORK_MOCK).map(function (f) { return f.time === body.time && f.text === body.text ? Object.assign({}, f, { pinned: body.pin === true }) : f; });
        return { ok: true, pinned: body.pin === true, mock: true };
      }
      var ft = String((body && body.text) || '').replace(/[\r\n\t]+/g, ' ').trim();
      if (!ft) return { ok: false, error: 'A flyer needs some words.' };
      if (ft.length > 200) return { ok: false, error: 'A flyer is at most 200 characters; that one is ' + ft.length + '.' };
      MOCK.notices = [{ time: new Date().toISOString().replace(/\.\d+Z$/, 'Z'), seat: (body && body.as) || 'owner', pinned: false, text: ft }].concat(MOCK.notices || CORK_MOCK);
      return { ok: true, mock: true };
    }
    if (p === '/api/repo/branches') return { branches: MOCK.branches.map(function (b) { return { name: b, current: b === 'main' }; }), head: 'main' };
    if (p === '/api/repo/tree') {
      var ref = g.get('ref') || '', dir = (g.get('path') || '').replace(/^\/+|\/+$/g, '');
      var entries = MOCK.tree[dir] || [];
      return { ref: ref || 'main', path: dir, entries: entries.map(function (e) { return { name: e.name, kind: e.kind, size: e.kind === 'file' ? 1234 : 0 }; }) };
    }
    if (p === '/api/repo/file') {
      var fp = (g.get('path') || '').replace(/^\/+/, '');
      var t = MOCK.files[fp];
      if (t == null) throw new Error('mock has no file ' + fp);
      return { ref: g.get('ref') || 'main', path: fp, text: t, size: t.length };
    }
    if (p === '/api/repo/log') return { ref: g.get('ref') || 'main', commits: MOCK.log.slice() };
    throw new Error('mock has no route ' + p);
  }

  /* ---------- banners ---------- */

  function bannerRank(b) {
    if (b.kind === 'carry') return 0;
    if (b.kind === 'director') return 1;
    return 2;
  }

  /* The carry text after "Paste into the <agent> chat:" is the part the Owner copies. */
  function carryText(text) {
    var t = String(text || '');
    var m = /Paste into the \S+ chat:\s*/.exec(t);
    return m ? t.slice(m.index + m[0].length) : t;
  }

  function legacyCopy(text) {
    var t = document.createElement('textarea');
    t.className = 'offscreen';
    t.value = text;
    t.setAttribute('readonly', '');
    document.body.appendChild(t);
    t.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    document.body.removeChild(t);
    return ok;
  }

  function copyText(text, btn) {
    var say = function (ok) {
      btn.textContent = ok ? 'Copied' : 'Copy failed';
      setTimeout(function () { btn.textContent = btn.dataset.label || 'Copy'; }, 1600);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { say(true); }, function () { say(legacyCopy(text)); });
    } else {
      say(legacyCopy(text));
    }
  }

  function renderBanners() {
    var box = $('banners');
    const signature = JSON.stringify([state.showAllBanners,state.banners.map(b=>[b.id,b.text])]);
    if(box.dataset.sig===signature)return;
    box.dataset.sig=signature;
    clear(box);
    var all = state.banners.slice().sort(function (a, b) { return bannerRank(a) - bannerRank(b); });
    var shown = state.showAllBanners ? all : all.slice(0, BANNER_LIMIT);
    shown.forEach(function (b) {
      var row = el('div', 'banner ' + (b.kind || 'note'));
      row.setAttribute('role', 'status');
      var what = el('div', 'what');
      what.appendChild(el('span', 'kind', (b.kind || 'note') + (b.time ? ' at ' + b.time : '')));
      var headline=b.kind==='carry'&&b.msgId&&b.to!=='freebuff' ? b.msgId+' → '+b.to : b.text;
      what.appendChild(el('span','text',headline||''));
      var acts = el('div', 'bannerActs');
      if (b.kind !== 'carry') {   // one click to copy a problem for the Director (owner request)
        var td = el('button', 'btn small', 'Copy for the Director'); td.type = 'button'; td.dataset.label = td.textContent;
        td.addEventListener('click', function () { copyText('Team console says (' + (b.kind || 'note') + (b.time ? ' at ' + b.time : '') + '): ' + b.text, td); });
        acts.appendChild(td);
      }
      if (b.kind === 'carry' && b.to !== 'freebuff') {
        if (b.message) {
          var full = el('button', 'btn small', 'Copy message');
          full.type = 'button'; full.dataset.label = 'Copy message';
          full.title = 'Copy the whole relay, word for word, to paste into the agent chat';
          full.addEventListener('click', function () { copyText(b.message, full); });
          acts.appendChild(full);
        }
        var cp = el('button', 'btn ghost small', 'Copy link');
        cp.type = 'button'; cp.dataset.label = 'Copy link';
        cp.title = 'Copy only the short line with a link to the message';
        cp.addEventListener('click', function () { copyText(carryText(b.text), cp); });
        acts.appendChild(cp);
      }
      var ack = el('button', 'btn ack', b.kind==='carry'?'Mark delivered':'Acknowledge');
      ack.type = 'button';
      ack.addEventListener('click', function () { ackBanner(b.id, ack); });
      acts.appendChild(ack);
      row.appendChild(what);
      row.appendChild(acts);
      box.appendChild(row);
    });
    if (all.length > BANNER_LIMIT) {
      var more = el('button', 'btn ghost small more', state.showAllBanners ? 'Show fewer' : 'Show ' + (all.length - BANNER_LIMIT) + ' more');
      more.type = 'button';
      more.addEventListener('click', function () { state.showAllBanners = !state.showAllBanners; renderBanners(); });
      box.appendChild(more);
    }
  }

  /* ---------- relay popup: one "You have mail" message per agent (owner request) ---------- */

  function relayGroups() {
    var g = {}, order = [];
    state.banners.forEach(function (b) {
      if (b.kind === 'director') { g.claude = [b]; if (order.indexOf('claude') < 0) order.unshift('claude'); return; }
      if (b.kind !== 'carry' || !b.to) return;
      var target = b.to === 'gpt(astra)' || b.to === 'codex(astra)' ? 'Astra' : b.to;
      if (!g[target]) { g[target] = []; order.push(target); }
      g[target].push(b);
    });
    return order.map(function (to) { return { to: to, items: g[to] }; });
  }

  function mailText(grp) {
    if (grp.to === 'claude') return 'relay';
    var n = grp.items.length, links = grp.items.map(function (b) { return b.link; }).join('\n');
    var t = n === 1 ? 'You have mail. Read it in full and reply in STRATA-002:\n' + links
                    : 'You have mail (' + n + ' messages). Read each in full and reply in STRATA-002, one TO block per reply:\n' + links;
    if (grp.items[0].self) t += '\nWhen your reply is ready, post it with relay.js post and push to relay/queue.';
    return t;
  }

  function renderRelay() {
    var groups = relayGroups(), count = groups.length;
    var sig = JSON.stringify(groups.map(function (g) { return [g.to, g.items.map(function (b) { return b.id; })]; }));
    if (sig === state.relaySig) return;   // nothing changed: keep the popup as it is
    state.relaySig = sig;
    var btn = $('relayBtn');
    btn.textContent = 'Relay (' + count + ')';
    btn.classList.toggle('has', count > 0);
    var box = clear($('relayList'));
    if (!count) box.appendChild(el('p', 'empty', 'Nothing to relay right now.'));
    groups.forEach(function (grp) {
      var row = el('div', 'relayRow');
      var n = grp.items.length, isDir = grp.to === 'claude';
      row.appendChild(el('div', 'who', isDir ? 'To the Director (Claude)' : 'To ' + grp.to + ' \u2014 ' + n + ' relay' + (n > 1 ? 's' : '')));
      row.appendChild(el('div', 'ids', isDir ? grp.items[0].text : grp.items.map(function (b) { return b.msgId; }).join(', ')));
      var manual = grp.to === 'freebuff';
      var text = manual ? 'Use your own words each time. Remind Freebuff by hand.' : mailText(grp);
      row.appendChild(el('pre', null, text));
      var acts = el('div', 'acts');
      var c1 = el('button', 'btn small', isDir ? 'Copy "relay"' : (n > 1 ? 'Copy all ' + n + ' as one "You have mail"' : 'Copy "You have mail"')); c1.type = 'button'; c1.dataset.label = c1.textContent;
      c1.addEventListener('click', function () { copyText(text, c1); });
      var c2 = el('button', 'btn ghost small', n > 1 ? 'Copy all ' + n + ' full messages' : 'Copy full message'); c2.type = 'button'; c2.dataset.label = c2.textContent;
      c2.addEventListener('click', function () { copyText(grp.items.map(function (b) { return b.message || ''; }).join('\n\n'), c2); });
      var done = el('button', 'btn ack small', 'Sent'); done.type = 'button';
      done.title = 'Marks every message for ' + grp.to + ' as delivered';
      done.addEventListener('click', function () {
        done.disabled = true;
        grp.items.reduce(function (p, b) { return p.then(function () { return api(PATHS.ack(b.id), {}); }); }, Promise.resolve())
          .then(function () { return loadBanners(); })
          .catch(function (e) { done.disabled = false; pushBanner('ack-failed', 'Marking sent failed: ' + e.message); });
      });
      if (isDir) done.textContent = 'Told the Director';
      if (!isDir && !manual) grp.items.forEach(function (b) {   // each relay on its own line with its own Copy (owner request)
        var one = el('div', 'oneRelay');
        one.appendChild(el('span', 'ids', b.msgId));
        var c = el('button', 'btn ghost small', 'Copy this relay'); c.type = 'button'; c.dataset.label = c.textContent;
        c.addEventListener('click', function () { copyText(b.message || '', c); });
        one.appendChild(c);
        row.appendChild(one);
      });
      if (!manual) { acts.appendChild(c1); if (!isDir) acts.appendChild(c2); } acts.appendChild(done);
      row.appendChild(acts);
      box.appendChild(row);
    });
    // The badge updates without interrupting an active click or paste.
    if (!count && !$('relayModal').hidden) closeRelay();
  }
  function openRelay() {
    $('relayModal').hidden=false;
    document.querySelectorAll('body > header,body > section,body > main').forEach(n=>n.inert=true);
    $('relayClose').focus();
  }
  function closeRelay() {
    $('relayModal').hidden=true;
    document.querySelectorAll('body > header,body > section,body > main').forEach(n=>n.inert=false);
    $('relayBtn').focus();
  }
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('relayModal').hidden)closeRelay();});

  function ackBanner(id, btn) {
    if (String(id).indexOf('local-') === 0) {   // a note made by this page: dismiss here, the server never knew it (owner bug report)
      state.banners = state.banners.filter(function (b) { return b.id !== id; });
      renderBanners(); return;
    }
    btn.disabled = true;
    api(PATHS.ack(id), {}).then(function () {
      state.banners = state.banners.filter(function (b) { return b.id !== id; });
      renderBanners();
      renderRelay();
    }).catch(function (e) {
      btn.disabled = false;
      pushBanner('ack-failed', 'Acknowledge failed: ' + e.message);
    });
  }

  function pushBanner(kind, text) {
    if (state.banners.some(b=>b.kind===kind&&b.text===text))return;
    state.banners.push({ id: 'local-' + Date.now() + '-' + Math.random().toString(16).slice(2), kind: kind, text: text, time: '' });
    renderBanners();
  }

  /* ---------- agents and the agent pane ---------- */

  function renderAgents() {
    var list = clear($('agentList'));
    if (!state.agents.length) { list.appendChild(el('li', 'empty', 'No agents.')); return; }
    state.agents.forEach(function (a) {
      var li = el('li');
      var b = el('button', 'agentBtn');
      b.type = 'button';
      b.setAttribute('aria-current', a.name === state.agent ? 'true' : 'false');
      b.appendChild(el('span', 'name', a.name));
      var sub = (a.adapter || '?') + ' · ' + (a.adapter === 'automatic' ? 'delivered by its routine, posts its own replies' : a.adapter === 'self' ? 'posts its own replies' : 'carried by the owner') +
        (a.lastActivity ? ' · ' + a.lastActivity : '');
      b.title=sub;
      b.appendChild(el('span', 'sub', (a.adapter||'?')+(a.lastActivity?' · '+a.lastActivity:'')));
      b.addEventListener('click', function () { openAgent(a.name); });
      li.appendChild(b);
      list.appendChild(li);
    });
  }

  const drafts = new Map();
  function openAgent(name) {
    if(state.sending)return;
    if(state.agent)drafts.set(state.agent,$('sayText').value);
    $('sayText').value=drafts.get(name)||'';
    state.agent = name;
    renderAgents();
    $('paneTitle').textContent = name;
    var a = state.agents.filter(function (x) { return x.name === name; })[0] || {};
    $('paneMeta').textContent = (a.adapter || '?') + (a.available && a.available.why ? ' · ' + a.available.why : '');
    applySayLabel(name, a.adapter);
    $('sayBtn').disabled = false;
    var box = clear($('transcript'));
    box.appendChild(el('p', 'empty', 'Loading transcript…'));
    api(PATHS.transcript(name)).then(function (t) {
      if (state.agent !== name) return;
      state.transcript = (t && t.messages) || [];
      renderTranscript();
    }).catch(function (e) {
      if (state.agent !== name) return;
      clear($('transcript')).appendChild(el('p', 'err', 'Transcript failed: ' + e.message));
    });
  }

  /* The type box tells the truth about who carries the reply: only a manual agent needs a paste. */
  function applySayLabel(name, adapter) {
    var form = $('sayForm'), hint = $('sayHint'), box = $('sayText');
    if (name === 'claude') {
      form.hidden = true;
      hint.textContent = 'The Director reads and writes the queue in git. Tell the Director "relay" to carry a message.';
      return;
    }
    form.hidden = false;
    if (adapter === 'self' || adapter === 'automatic') {
      $('sayLabel').textContent = adapter === 'automatic' ? 'Delivered automatically by its routine; it posts its own replies.' : 'This agent posts its own replies.';
      box.placeholder = 'Only if you must post for it: paste the full STRATA reply here.';
    } else {
      $('sayLabel').textContent = 'Paste ' + name + "'s reply here";
      box.placeholder = 'Paste the agent reply exactly. Only a STRATA message is posted.';
    }
    hint.textContent = '';
  }

  function renderTranscript() {
    var box = clear($('transcript'));
    if (!state.transcript.length) { box.appendChild(el('p', 'empty', 'No messages yet.')); return; }
    state.transcript.forEach(function (m) {
      var d = el('div', 'msg ' + (m.dir === 'out' ? 'out' : 'in'));
      var head = el('div', 'head', (m.dir === 'out' ? 'from ' : 'to ') + (state.agent || '?') + (m.id ? ' · ' + m.id : '') + (m.time ? ' · ' + m.time : '') + ' ');
      var mc = el('button', 'btn ghost small', 'Copy');
      mc.type = 'button'; mc.dataset.label = 'Copy';
      mc.addEventListener('click', function () { copyText(m.text || '', mc); });
      if (state.agent !== 'freebuff') head.appendChild(mc);
      d.appendChild(head);
      d.appendChild(el('pre', null, m.text || ''));
      box.appendChild(d);
    });
    box.scrollTop = box.scrollHeight;
  }

  function send() {
    var name = state.agent;
    if (!name || state.sending) return;
    var text = $('sayText').value.trim();
    if (!text) return;
    state.sending=true;
    $('sayText').readOnly=true;
    $('mockBtn').disabled=true;
    $('sayBtn').disabled = true;
    $('sayHint').textContent = 'Sending…';
    api(PATHS.say(name), { text: text }).then(function (r) {
      state.sending=false; $('sayText').readOnly=false; $('mockBtn').disabled=false;
      $('sayBtn').disabled = false;
      if (r && r.error) {
        $('sayHint').textContent = 'Not posted: ' + r.error;
        pushBanner('say', 'Your message to ' + name + ' was not posted: ' + r.error);
        return;
      }
      var clean = /^clean/.test(r && r.lint ? r.lint : '');
      if (clean) { $('sayText').value = ''; openAgent(name); }
      $('sayHint').textContent = (r && r.mock ? 'mock: nothing was sent. ' : '') +
        (clean ? 'Lint clean, queued as ' + (r.id || r.result || '?') + '.' : 'Lint refused: ' + ((r && r.lint) || 'no lint result') + '. The text is not in the queue.');
      if (!clean) pushBanner('lint', 'Your message to ' + name + ' was not posted: ' + ((r && r.lint) || 'lint failed'));
      loadBoard(); loadHistory();
    }).catch(function (e) {
      state.sending=false; $('sayText').readOnly=false; $('mockBtn').disabled=false;
      $('sayBtn').disabled = false;
      var hint = clear($('sayHint'));
      hint.appendChild(el('span', null, 'Not filed: ' + e.message + ' '));
      if (/strata-lint|STRATA|header line|this pane is/.test(e.message)) {   // one click to send the problem back to the agent (owner request)
        var ask = 'Your reply was not filed. The relay check said:\n' + e.message.replace(/^relay: /, '') +
          '\nResend the whole reply with only that fixed. Keep every other word, use only STRATA-002 verbs (NOTE, PASS, FAIL, FIND, FIX, CLOSE, AGREE and the rest on the page), and no markdown.';
        var rb = el('button', 'btn small', 'Copy "please resend" for ' + name); rb.type = 'button'; rb.dataset.label = rb.textContent;
        rb.addEventListener('click', function () { copyText(ask, rb); });
        if (name !== 'freebuff') hint.appendChild(rb);
      }
    });
  }

  /* ---------- board ---------- */

  function renderWork(work) {
    const box = $('workList'), stamp = $('syncStamp');
    if (!work) {
      stamp.textContent = 'No live sync';
      if (!box.children.length) box.appendChild(el('p','hint','Waiting for a queue snapshot.'));
      return;
    }
    const receipts = work.receipts || [];
    const dismissed = new Map();
    receipts.forEach(r=>{
      const key=r.id+'>'+r.to;
      if(r.restored) dismissed.delete(key); else dismissed.set(key,r);
    });
    const manual = ['astra','freebuff','duet'];
    const name = s=>s.name==='astra'?'Astra · GPT + Codex':s.name[0].toUpperCase()+s.name.slice(1);
    const since = m=>Math.max(0,Math.floor((Date.now()-Date.parse(m.posted))/60000));
    const duration = m=>since(m)<60?since(m)+' min':Math.floor(since(m)/60)+' h '+(since(m)%60)+' min';
    const overdue = [];
    for (const s of work.seats) {
      const limit = manual.includes(s.name)||s.name==='claude'?120:30;
      for (const m of s.messages) {
        if (since(m)>=limit && !dismissed.has(m.id+'>'+m.to)) overdue.push({s,m});
      }
    }
    overdue.sort((a,b)=>since(b.m)-since(a.m));
    stamp.textContent = state.mock ? 'Preview' : work.synced ? 'Synced '+new Date(work.synced).toLocaleTimeString() : 'Offline snapshot';
    const sig = JSON.stringify([work.warnings,work.seats,receipts,overdue.map(x=>since(x.m))]);
    if (box.dataset.sig===sig) return;
    const expanded = new Set(Array.from(box.querySelectorAll('details[open]'),d=>d.dataset.seat));
    const focused = box.contains(document.activeElement) && document.activeElement.dataset.focus;
    clear(box); box.dataset.sig=sig;
    work.warnings.forEach(w=>box.appendChild(el('p','err',w)));
    function button(text,action,key) {
      const b=el('button','btn',text);
      b.type='button'; b.dataset.label=text; b.dataset.focus=key;
      b.onclick=()=>action(b);
      return b;
    }
    if (overdue.length) {
      const alerts=el('section','overdue');
      alerts.appendChild(el('h3',null,'Needs attention · '+overdue.length));
      alerts.appendChild(el('p',null,'Manual and Director 2 hours · Automatic 30 minutes · Dismiss keeps the mail in place.'));
      for (const {s,m} of overdue) {
        const line=el('div','lateRow'), key=m.to+'-'+m.id;
        const title=el('div');
        title.appendChild(el('strong',null,m.id));
        title.appendChild(el('span',null,'  ·  '+m.to+'  ·  '+duration(m)));
        line.appendChild(title);
        // This copies a report addressed to the Director only, never a wake.
        line.appendChild(button('Copy for Director',b=>copyText('Director, '+m.id+' for '+m.to+' has been waiting '+duration(m)+'. Please check whether it needs attention.',b),'copy-'+key));
        const hide=button('Dismiss',async b=>{
          b.disabled=true;
          try {
            const receipt=await api('/api/dismiss',{id:m.id,to:m.to});
            if (!receipt?.dismissed) throw Error('No receipt returned');
            $('dismissStatus').textContent=m.id+' dismissed locally. Mail unchanged.';
            await loadBoard();
          } catch(e) {
            b.disabled=false;
            $('dismissStatus').textContent='Dismissal failed. '+e.message;
          }
        },'dismiss-'+key);
        hide.classList.add('ghost'); line.appendChild(hide); alerts.appendChild(line);
      }
      box.appendChild(alerts);
    }
    function section(title,items,description) {
      if(!items.length)return;
      items.sort((a,b)=>b.messages.length-a.messages.length||a.name.localeCompare(b.name));
      const group=el('section','seatGroup');
      group.dataset.group=title;
      const head=el('div','groupHead');
      head.appendChild(el('h3',null,title));
      head.appendChild(el('span',null,description));
      group.appendChild(head);
      for(const s of items) {
        const row=el('details','seatWork');
        row.dataset.seat=s.name; row.open=expanded.has(s.name);
        const summary=el('summary');
        summary.dataset.focus=s.name;
        const count=el('span','mailCount',String(s.messages.length));
        count.setAttribute('aria-label',s.messages.length+' messages');
        summary.appendChild(count);
        summary.appendChild(el('strong',null,name(s)));
        const tags=s.held.map(h=>'Resume '+h.id);
        if(title==='Automatic' && s.automatic===false)tags.push('Routine off');
        if(s.next)tags.push((s.backup?'Backup ':'Next ')+s.next.id);
        summary.appendChild(el('span','assignment',tags.join('  /  ')||'No task'));
        row.appendChild(summary);
        const body=el('div','seatBody');
        if(s.name==='freebuff')body.appendChild(el('p','manualNote','Manual only. Write a fresh reminder each time.'));
        for(const m of s.messages){
          const a=el('a',null,m.state+' · '+m.id+' from '+m.from);
          a.href=m.link; a.target='_blank'; a.rel='noopener noreferrer'; a.dataset.focus=m.to+'-'+m.id;
          body.appendChild(a);
        }
        for(const h of s.held){
          body.appendChild(el('p',null,'Resume '+h.id+' · '+h.task.title));
          body.appendChild(el('div','itemMeta',h.record+' · expires '+new Date(h.until).toLocaleString()));
        }
        if(s.next){
          body.appendChild(el('p',null,(s.backup?'Backup only · ':'Next eligible · ')+s.next.id+' · '+s.next.title));
          body.appendChild(el('div','itemMeta',[s.next.can,s.next.notes].filter(Boolean).join(' · ')));
        } else if(!work.warnings.length)body.appendChild(el('p','hint','No unclaimed task listed.'));
        const panes=s.name==='astra'?['gpt','codex']:[s.name];
        panes.forEach(n=>body.appendChild(button('Open '+n+' pane',()=>{
          openAgent(n); $('panePanel').scrollIntoView({block:'center'});
        },'pane-'+n)));
        row.appendChild(body); group.appendChild(row);
      }
      box.appendChild(group);
    }
    section('Manual',work.seats.filter(s=>manual.includes(s.name)),'2 h reminder');
    section('Automatic',work.seats.filter(s=>!manual.includes(s.name)&&s.name!=='claude'),'30 min reminder');
    section('Director',work.seats.filter(s=>s.name==='claude'),'2 h reminder');
    box.appendChild(el('p','hint','Read mail first. Confirm the winning claim in the remote ledger. Backup roles need a handoff.'));
    $('receiptPanel').hidden=!receipts.length;
    const history=clear($('receipts'));
    const entry = r=>r.id+' · '+r.to+' · '+(r.restored?'restored ':'dismissed ')+(r.restored||r.dismissed);
    $('copyHistory').onclick=function(){copyText(receipts.map(entry).join('\n'),this);};
    receipts.slice().reverse().forEach(r=>{
      const line=el('p',null,entry(r));
      if(dismissed.get(r.id+'>'+r.to)===r && work.seats.some(s=>s.messages.some(m=>m.id===r.id&&m.to===r.to))){
        line.appendChild(button('Restore', async b=>{
          b.disabled=true;
          try {
            await api('/api/dismiss',{id:r.id,to:r.to,restore:true});
            $('dismissStatus').textContent=r.id+' restored.';
            await loadBoard();
          } catch(e){b.disabled=false;$('dismissStatus').textContent=e.message;}
        },'restore-'+r.id+'-'+r.to));
      }
      history.appendChild(line);
    });
    if(focused)Array.from(box.querySelectorAll('[data-focus]')).find(n=>n.dataset.focus===focused)?.focus({preventScroll:true});
  }


  function renderBoard() {
    var box = clear($('board'));
    var b = state.board || {};
    renderWork(b.work);
    var groups = (b.agents || []).filter(function (g) { return g.waiting && g.waiting.length; });
    if (!groups.length) box.appendChild(el('p', 'empty', 'No open items.'));
    groups.forEach(function (g) {
      var wrap = el('div', 'boardGroup');
      wrap.appendChild(el('h3', null, g.name + ': ' + g.waiting.length + ' waiting'));
      var ul = el('ul', 'boardList');
      g.waiting.forEach(function (w) {
        var li = el('li');
        li.appendChild(el('div', 'itemId', w.id || '?'));
        li.appendChild(el('div', 'itemMeta', 'from ' + (w.from || '?') + (w.time ? ' · ' + w.time : '') + (w.held ? ' · information only: the agent reads it on its next relay, no need to carry' : '')));
        if (w.link && g.name !== 'freebuff') {
          var bc = el('button', 'btn ghost small', 'Copy "You have mail"'); bc.type = 'button'; bc.dataset.label = bc.textContent;
          bc.addEventListener('click', function () { copyText('You have mail. Read it in full and reply in STRATA-002:\n' + w.link, bc); });
          li.appendChild(bc);
        }
        ul.appendChild(li);
      });
      wrap.appendChild(ul);
      box.appendChild(wrap);
    });
    var exp = b.replyExpected || [];
    if (exp.length) {
      var w2 = el('div', 'boardGroup');
      w2.appendChild(el('h3', null, 'Delivered, reply expected'));
      var u2 = el('ul', 'boardList');
      exp.forEach(function (x) {
        var li = el('li');
        li.appendChild(el('div', 'itemId', x.id || '?'));
        li.appendChild(el('div', 'itemMeta', 'to ' + (x.to || '?') + (x.delivered ? ' · delivered ' + x.delivered : '')));
        u2.appendChild(li);
      });
      w2.appendChild(u2);
      box.appendChild(w2);
    }
  }

  /* ---------- history ---------- */

  function renderHistory() {
    var wrap = clear($('history'));
    var rows = (state.history || []).slice(0,80);
    $('historyMeta').textContent = rows.length ? rows.length + ' rows, newest first' : '';
    if (!rows.length) { wrap.appendChild(el('p', 'empty', 'No ledger rows.')); return; }
    var t = el('table');
    var thead = el('thead'), htr = el('tr');
    ['UTC', 'event', 'id', 'from', 'to', 'extra'].forEach(function (h) {
      var th = el('th', h === 'extra' ? 'extra' : null, h);
      htr.appendChild(th);
    });
    thead.appendChild(htr); t.appendChild(thead);
    var tb = el('tbody');
    rows.forEach(function (r) {
      var tr = el('tr');
      [[r.date,r.time].filter(Boolean).join(' '), r.event, r.id, r.from, r.to].forEach(function (v) { tr.appendChild(el('td', null, v || '')); });
      tr.appendChild(el('td', 'wrap extra', r.extra || ''));
      tb.appendChild(tr);
    });
    t.appendChild(tb); wrap.appendChild(t);
  }

  /* ---------- repo browser ---------- */

  function renderRepoBar() {
    var sel = clear($('branchSel'));
    if (!state.branches.length) { var o = el('option', null, 'no branches'); o.value = ''; sel.appendChild(o); return; }
    state.branches.forEach(function (b) {
      var o = el('option', null, b.name);
      o.value = b.name;
      sel.appendChild(o);
    });
    sel.value = state.ref || state.branches[0].name;
  }

  function crumb() {
    var p = $('repoPath');
    clear(p);
    var root = el('button', 'btn ghost small', '/');
    root.type = 'button';
    root.addEventListener('click', function () { loadTree(''); });
    p.appendChild(root);
    var parts = state.path ? state.path.split('/') : [];
    if (parts.length) p.appendChild(document.createTextNode(' / '));
    var acc = '';
    parts.forEach(function (seg, i) {
      acc = acc ? acc + '/' + seg : seg;
      var here = acc;
      var b = el('button', 'btn ghost small', seg);
      b.type = 'button';
      if (i === parts.length - 1) { b.disabled = true; } else { b.addEventListener('click', function () { loadTree(here); }); }
      p.appendChild(b);
      if (i < parts.length - 1) p.appendChild(document.createTextNode(' / '));
    });
  }

  function renderTree() {
    var box = clear($('tree'));
    if (state.path) {
      var up = el('button', 'treeRow dir');
      up.type = 'button';
      up.appendChild(el('span', 'nm', '..'));
      up.appendChild(el('span', 'kind', 'up'));
      up.addEventListener('click', function () {
        var parts = state.path.split('/');
        parts.pop();
        loadTree(parts.join('/'));
      });
      box.appendChild(up);
    }
    if (!state.tree.length) { box.appendChild(el('p', 'empty', 'Empty folder or no listing.')); return; }
    state.tree.forEach(function (e) {
      var isDir = e.kind === 'dir';
      var b = el('button', 'treeRow' + (isDir ? ' dir' : ''));
      b.type = 'button';
      b.appendChild(el('span', 'nm', e.name + (isDir ? '/' : '')));
      b.appendChild(el('span', 'kind', isDir ? 'dir' : (e.size != null ? e.size + ' b' : 'file')));
      b.addEventListener('click', function () {
        if (isDir) loadTree(state.path ? state.path + '/' + e.name : e.name);
        else openFile(state.path ? state.path + '/' + e.name : e.name);
      });
      box.appendChild(b);
    });
  }

  function renderFile() {
    var box = clear($('fileView'));
    if (!state.file) { box.appendChild(el('p', 'empty', 'Pick a file.')); return; }
    box.appendChild(el('div', 'fileHead', (state.file.ref || '') + ' : ' + (state.file.path || '')));
    box.appendChild(el('pre', null, state.file.text || ''));
  }

  function renderLog() {
    var box = clear($('log'));
    if (!state.log.length) { box.appendChild(el('p', 'empty', 'No commits.')); return; }
    state.log.forEach(function (c) {
      var row = el('div', 'logRow');
      row.appendChild(el('span', 'sha', (c.sha || '').slice(0, 8)));
      row.appendChild(el('span', 'subj', (c.subject || '') + (c.time ? ' · ' + c.time : '') + (c.author ? ' · ' + c.author : '')));
      box.appendChild(row);
    });
  }

  function loadTree(path) {
    state.path = path || '';
    var ref = state.ref;
    api(PATHS.tree(ref, state.path)).then(function (r) {
      state.tree = (r && r.entries) || [];
      crumb();
      renderTree();
    }).catch(function (e) {
      clear($('tree')).appendChild(el('p', 'err', 'Tree failed: ' + e.message));
    });
  }

  function openFile(path) {
    api(PATHS.file(state.ref, path)).then(function (r) {
      state.file = r || { path: path, text: '' };
      renderFile();
    }).catch(function (e) {
      state.file = { ref: state.ref, path: path, text: '(could not read this file)\n' + e.message };
      renderFile();
    });
  }

  function loadRepo() {
    api(PATHS.branches()).then(function (r) {
      var list = (r && r.branches) || [];
      state.branches = list.map(function (b) { return typeof b === 'string' ? { name: b } : b; });
      if (!state.ref) {
        var head = (r && r.head) || '';
        var pick = state.branches.filter(function (b) { return b.name === head; })[0] || state.branches[0];
        state.ref = pick ? pick.name : '';
      }
      renderRepoBar();
      loadTree(state.path);
      loadLog();
    }).catch(function (e) {
      state.branches = [];
      renderRepoBar();
      clear($('tree')).appendChild(el('p', 'err', 'Branches failed: ' + e.message));
    });
  }

  function loadLog() {
    api(PATHS.log(state.ref)).then(function (r) {
      state.log = (r && r.commits) || [];
      renderLog();
    }).catch(function (e) {
      clear($('log')).appendChild(el('p', 'err', 'Log failed: ' + e.message));
    });
  }

  /* ---------- the cork board (T40) ----------
     A flyer is one line: UTC date and time, the author's seat, PINNED when the Owner pinned it, then the text.
     The console only offers a one-line box and a Post button; pin and unpin appear for the Owner alone. */
  var CORK_MOCK = [
    { time: '2026-12-13T18:20:00Z', seat: 'owner', pinned: true, text: 'Sample: the audit is Thursday. Pinned flyers never expire.' },
    { time: '2026-12-13T17:05:00Z', seat: 'claude', pinned: false, text: 'Sample: T40 is on abacus/t40-corkboard.' }
  ];

  function flyerTime(t) {
    var d = new Date(t);
    if (isNaN(d.getTime())) return t;
    return d.toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  }

  function renderCork() {
    var box = clear($('corkList'));
    var stamp = $('corkStamp');
    var list = state.notices || [];
    stamp.textContent = state.mock ? 'Preview' : (state.noticesHidden ? state.noticesHidden + ' older hidden' : 'Freshest first');
    if (!list.length) {
      box.appendChild(el('li', 'empty', state.mock ? 'Sample data.' : 'No flyers on the board. Post the first one above.'));
      return;
    }
    list.forEach(function (f) {
      var li = el('li', 'corkItem');
      if (f.pinned) li.className += ' pinned';
      var head = el('div', 'corkMeta');
      head.appendChild(el('span', 'corkSeat', f.seat));
      head.appendChild(el('span', 'corkWhen', flyerTime(f.time)));
      if (f.pinned) head.appendChild(el('span', 'corkPin', 'Pinned'));
      li.appendChild(head);
      li.appendChild(el('p', 'corkText', f.text));
      var pin = el('button', 'btn ghost small', f.pinned ? 'Unpin' : 'Pin');
      pin.type = 'button';
      pin.dataset.label = pin.textContent;
      pin.setAttribute('data-pin', f.id || '');   /* T40 F2: the stable handle the server pins by */
      pin.addEventListener('click', function () { setPin(f, !f.pinned, pin); });
      li.appendChild(pin);
      box.appendChild(li);
    });
  }

  function loadNotices() {
    return api(PATHS.notices()).then(function (r) {
      state.notices = (r && r.flyers) || [];
      state.noticesHidden = (r && r.hidden) || 0;
      renderCork();
      if (r && r.warnings && r.warnings.length) $('corkHint').textContent = r.warnings[0];
    }).catch(function (e) {
      state.notices = [];
      renderCork();
      $('corkHint').textContent = 'Cork board failed: ' + e.message;
    });
  }

  var FLYER_MAX = 200;   /* T40 F3: the same limit relay.js and the server refuse at */
  function postFlyer() {
    var input = $('corkText'), text = input.value.trim(), btn = $('corkPost');
    if (!text) { $('corkHint').textContent = 'Write a few words first.'; return; }
    if (text.length > FLYER_MAX) { $('corkHint').textContent = 'Not posted: a flyer is at most ' + FLYER_MAX + ' characters; that one is ' + text.length + '.'; return; }
    if (/^PINNED(\s|\||$)/i.test(text)) { $('corkHint').textContent = 'Not posted: a flyer cannot begin with PINNED. Only the Owner or the Director pins a flyer.'; return; }   /* T40-F5 */
    btn.disabled = true;
    $('corkHint').textContent = 'Posting…';
    api(PATHS.notice(), { as: 'owner', text: text }).then(function () {
      input.value = '';
      $('corkHint').textContent = 'Posted.';
      return loadNotices();
    }).catch(function (e) {
      $('corkHint').textContent = 'Not posted: ' + e.message;
    }).then(function () { btn.disabled = false; });
  }

  function setPin(f, pin, btn) {
    btn.disabled = true;
    api(PATHS.notice(), { as: 'owner', id: f.id, time: f.time, text: f.text, pin: pin }).then(function () {
      $('corkHint').textContent = pin ? 'Pinned.' : 'Unpinned.';
      return loadNotices();
    }).catch(function (e) {
      btn.disabled = false;
      $('corkHint').textContent = (pin ? 'Pin' : 'Unpin') + ' failed: ' + e.message;
    });
  }

  /* ---------- loaders ---------- */

  function loadBanners() {
    return api(PATHS.banners()).then(function (r) {
      var list = Array.isArray(r) ? r : (r && r.banners) || [];
      var local = state.banners.filter(function (b) { return /^local-/.test(b.id); });
      state.banners = list.filter(function (b) { return !b.acked; }).concat(local);
      renderBanners();
      renderRelay();
    }).catch(function (e) {
      pushBanner('banners-failed', 'Banners failed: ' + e.message);
    });
  }

  function loadAgents() {
    return api(PATHS.agents()).then(function (r) {
      state.agents = Array.isArray(r) ? r : (r && r.agents) || [];
      renderAgents();
      if (!state.agent && state.agents.length) {
        var pick = state.agents.filter(function (x) { return x.name !== 'claude'; })[0] || state.agents[0];
        openAgent(pick.name);
      }
    }).catch(function (e) {
      clear($('agentList')).appendChild(el('li', 'err', 'Agents failed: ' + e.message));
    });
  }

  function loadBoard() {
    return api(PATHS.board()).then(function (r) {
      state.board = r || {};
      state.offline=false;setMode();
      renderBoard();
    }).catch(function (e) {
      state.offline=true;setMode();
      renderWork(null);
      clear($('board')).appendChild(el('p', 'err', 'Board failed: ' + e.message));
    });
  }

  function loadHistory() {
    return api(PATHS.history()+'?limit=80').then(function (r) {
      var rows = (r && r.rows) || [];
      state.history = rows.slice(0,80);
      renderHistory();
    }).catch(function (e) {
      clear($('history')).appendChild(el('p', 'err', 'History failed: ' + e.message));
      $('historyMeta').textContent = '';
    });
  }

  function setMode() {
    $('modeTag').textContent = state.mock ? 'mock data' : (state.offline ? 'no api' : state.board?.work && !state.board.work.synced ? 'cached' : 'live');
    var dot = $('modeDot');
    dot.className = 'dot ' + (state.mock ? 'mock' : (state.offline || (state.board?.work&&!state.board.work.synced) ? 'off' : 'live'));
    $('mockBtn').setAttribute('aria-pressed', state.mock ? 'true' : 'false');
    $('mockBtn').textContent = state.mock ? 'Use live API' : 'Mock data';
  }

  function loadAll() {
    setMode();
    loadBanners();
    loadAgents();
    loadBoard();
    loadNotices();
    loadHistory();
    loadRepo();
    var next = state.mock ? 0 : 10000;
    if (state.timer) clearInterval(state.timer);
    state.timer = null;
    if (next) {
      state.timer = setInterval(function () {
        loadBanners();
        if (document.hidden) return;
        loadBoard(); loadHistory(); loadNotices();
      }, next);
    }
  }

  function probe() {
    if (state.mock) return Promise.resolve(true);
    return fetch('/api/agents', { headers: { accept: 'application/json' } })
      .then(function (r) { if (!r.ok) throw new Error(String(r.status)); return true; })
      .catch(function () { return false; });
  }

  function boot() {
    renderFile();
    $('copyWake').onclick = function () { copyText($('wakeText').textContent,this); };
    $('refreshBtn').addEventListener('click', loadAll);
    $('relayBtn').addEventListener('click', openRelay);
    document.addEventListener('visibilitychange', function () { if (!document.hidden && !state.mock) loadBanners(); });
    $('relayClose').addEventListener('click', closeRelay);
    $('relayModal').addEventListener('click', function (e) { if (e.target === $('relayModal')) closeRelay(); });
    $('mockBtn').addEventListener('click', function () {
      if ($('sayText').value || Array.from(drafts.entries()).some(([key,v])=>key!==state.agent&&v)) { $('sayHint').textContent='Clear saved drafts before switching data sources.'; return; }
      drafts.clear();
      state.mock = !state.mock;
      state.history = [];
      state.agent = null;
      state.banners = [];
      setMode();
      loadAll();
    });
    $('sayForm').addEventListener('submit', function (e) { e.preventDefault(); send(); });
    $('corkForm').addEventListener('submit', function (e) { e.preventDefault(); postFlyer(); });
    $('sayText').addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); send(); }
    });
    $('branchSel').addEventListener('change', function (e) {
      state.ref = e.target.value;
      state.path = '';
      state.file = null;
      renderFile();
      loadTree('');
      loadLog();
    });

    probe().then(function (ok) {
      state.offline = !ok;
      if (!ok) {
        state.mock = false;
        pushBanner('api', 'The API did not answer. Start the courier with node courier/server.js, then press Refresh. No sample data is shown.');
      }
      loadAll();
    });
  }

  boot();
})();
