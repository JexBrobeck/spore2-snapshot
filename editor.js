/* Spore 2: the organism editor (build 50), laid out as Planetary Life's.
 *   left   — kingdom, what to start from, the parts as a grid; pick one for its card: what it is now, what it gives,
 *            its cost, Evolve and Devolve, and the Evolution list of every level of that part (one step at a time)
 *   middle — the organism drawn from its parts, moving; "Energy limit surpassed!" in red when it costs more than it earns
 *   right  — energy used of energy earned, its numbers and what its parts let it do
 *   bottom — Undo last change, Reset, Export, Import, Close, and Set it down (then tap the map)
 * It drives the same designer as the Life panel (window.__designer), so every rule and cost is the game's own. */
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  (function wait() { if (window.__designer && window.Art && $('stage') && $('dking')) init(); else setTimeout(wait, 100); })();
  const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function init() {
    const D = window.__designer, stage = $('stage');
    const ov = document.createElement('div'); ov.className = 'ed'; ov.hidden = true; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', 'Organism editor');
    ov.innerHTML = `<div class="ed-left"><div class="ed-king" role="tablist"><button data-k="plant">Plant</button><button data-k="fungus">Fungus</button><button data-k="animal">Animal</button></div>
        <label class="ed-from">Start from <select id="edfrom"></select></label><h3>Components</h3><div class="ed-grid" id="edgrid"></div><div class="ed-card" id="edcard"></div><div class="ed-type" id="edtype"></div></div>
      <div class="ed-mid"><canvas id="edcv" width="640" height="480" aria-label="The organism you are designing"></canvas><div class="ed-over" id="edover" hidden>Energy limit surpassed!</div><div class="ed-name" id="edname"></div><button type="button" class="ed-side" id="edside" aria-pressed="false">Side view</button></div>
      <div class="ed-right"><h3>Energy</h3><div class="ed-bar"><i id="edbar"></i></div><div class="ed-num" id="ednum"></div><div class="ed-stats" id="edstats"></div></div>
      <div class="ed-foot"><button data-act="undo">Undo last change</button><button data-act="reset">Reset</button><button data-act="export">Export</button><button data-act="import">Import</button><button data-act="library">Library</button><button data-act="close">Close</button><button data-act="go" class="go">Set it down</button></div>
      <div class="ed-io" id="edio" hidden><p class="ed-msg" id="edmsg" role="status"></p><textarea id="edtext" rows="3" aria-label="Design as text"></textarea><div><button data-act="ioapply">Use this design</button><button data-act="iohide">Done</button></div></div>
      <div class="ed-lib" id="edlib" hidden><div class="ed-libhead"><h3>Design library</h3><div class="ed-libf" role="tablist"><button data-lf="all" aria-pressed="true">All</button><button data-lf="plant">Plants</button><button data-lf="fungus">Fungi</button><button data-lf="animal">Animals</button></div><button data-act="libsave">Save this design</button><button data-act="libclose">Close</button></div><p class="ed-msg" id="edlibmsg" role="status"></p><div id="edlist" class="ed-list"></div></div>`;
    stage.appendChild(ov);
    const cv = $('edcv'), g = cv.getContext('2d');
    let sel = null, undo = [], start = null, raf = 0, side = false;
    const snap = () => { const s = D.state(); return { L: s.L, type: s.type }; };
    const push = () => { undo.push(snap()); if (undo.length > 60) undo.shift(); };
    /* build 53: a design from outside is checked in full first (kingdom, every part and level, the type, the energy), then applied in one go; a bad one changes nothing */
    function checkDesign(text) {
      let o; try { o = typeof text === 'string' ? JSON.parse(text) : text; } catch (e) { return { why: 'That is not a design: paste the text from Export.' }; }
      if (!o || typeof o !== 'object' || Array.isArray(o)) return { why: 'That is not a design: paste the text from Export.' };
      if (o.spore2 !== 1) return { why: 'That text is not a Spore 2 design.' };
      const K = D.kings ? D.kings(o.king) : null; if (!K) return { why: `"${String(o.king).slice(0, 20)}" is not a kingdom (plant, fungus or animal).` };
      if (!o.L || typeof o.L !== 'object' || Array.isArray(o.L)) return { why: 'The design has no parts.' };
      const L = {};
      for (const k of Object.keys(o.L)) if (!K.lines.some(l => l.id === k)) return { why: `"${String(k).slice(0, 20)}" is not a part a ${o.king} has.` };
      for (const ln of K.lines) { const v = o.L[ln.id]; if (v === undefined) return { why: `The design is missing its ${ln.name.toLowerCase()}.` };
        if (!Number.isInteger(v) || v < 0 || v >= ln.levels.length) return { why: `${ln.name} level ${String(v).slice(0, 10)} does not exist (0 to ${ln.levels.length - 1}).` }; L[ln.id] = v; }
      const type = o.type === undefined ? K.type0 : o.type;
      if (!Object.prototype.hasOwnProperty.call(K.types, type)) return { why: `"${String(type).slice(0, 20)}" is not a type a ${o.king} can be.` };
      if (type !== K.type0 && K.typeOpen && !K.typeOpen(L)) return { why: `Its parts do not allow the type "${K.types[type].name}".` };
      let why = ''; try { why = K.check(L, type) || ''; } catch (e) { why = 'The design could not be checked.'; }
      if (why) return { why: 'Not used: ' + why };
      return { ok: true, king: o.king, L, type };
    }
    function applyDesign(c) { const s = D.state(); push(); if (c.king !== s.king) { $('dking').value = c.king; $('dking').dispatchEvent(new Event('change')); start = snap(); undo = []; sel = null; } D.set(c.L, c.type); render(); }
    // the library: kept on this device
    const LIBKEY = 'spore2.designs', KN = { plant: 'Plant', fungus: 'Fungus', animal: 'Animal' };
    function libRead() { let a = []; try { a = JSON.parse(localStorage.getItem(LIBKEY) || '[]'); } catch (e) { a = []; } if (!Array.isArray(a)) a = [];
      return a.filter(x => x && typeof x.d === 'string').map((x, i) => { if (!x.id) x.id = 'd' + (x.at || 0).toString(36) + i; if (!x.name) { let k = ''; try { k = JSON.parse(x.d).king; } catch (e) {} x.name = (KN[k] || 'Design') + ' from ' + new Date(x.at || Date.now()).toLocaleDateString(); } return x; }); }
    function libWrite(a) { try { localStorage.setItem(LIBKEY, JSON.stringify(a.slice(0, 60))); return true; } catch (e) { return false; } }
    let libFilter = 'all';
    function libRender() {
      const a = libRead(), rows = a.map(x => { let c = null; try { c = checkDesign(x.d); } catch (e) {} let king = ''; try { king = JSON.parse(x.d).king; } catch (e) {} return { x, c, king }; }).filter(r => libFilter === 'all' || r.king === libFilter);
      for (const b of $('edlib').querySelectorAll('[data-lf]')) b.setAttribute('aria-pressed', String(b.dataset.lf === libFilter));
      $('edlist').innerHTML = rows.length ? rows.map(({ x, c, king }) => { let cost = ''; try { const K = D.kings(king), o = JSON.parse(x.d); cost = K ? '⚡ ' + K.energy(o.L, o.type).cost : ''; } catch (e) {}
        return `<div class="ed-li" data-id="${esc(x.id)}"><div><b>${esc(x.name)}</b><small>${esc(KN[king] || '?')} · ${cost} · ${new Date(x.at || 0).toLocaleDateString()}${c && c.ok ? '' : ' · can\'t be used here'}</small><input hidden maxlength="40" aria-label="Name"></div>
          <div class="ed-lib-b"><button data-lib="load"${c && c.ok ? '' : ' disabled'}>Load</button><button data-lib="rename">Rename</button><button data-lib="dup">Duplicate</button><button data-lib="del" data-confirm="Tap again: delete">Delete</button></div></div>`; }).join('') : `<p class="note">${a.length ? 'No designs of this kingdom yet.' : 'No designs saved yet. Save this design, or Export one.'}</p>`;
    }
    function libAdd(text, name) { const a = libRead(), it = { id: 'd' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), at: Date.now(), d: text, name }; a.unshift(it); return libWrite(a) ? it : null; }
    const designText = () => { const s = D.state(); return JSON.stringify({ spore2: 1, king: s.king, L: s.L, type: s.type }); };
    const designName = () => { const s = D.state(), parent = $('dparent').selectedOptions[0]; return (KN[s.king] || 'Design') + (parent && s.parent !== '0' ? ' from ' + parent.textContent.replace(/ \(.*\)$/, '') : '') + ', ' + new Date().toLocaleDateString(); };
    function render() {
      const s = D.state(), K = D.K(), e = D.energy(), why = D.why();
      for (const b of ov.querySelectorAll('[data-k]')) b.setAttribute('aria-selected', String(b.dataset.k === s.king));
      // start from: mirror the designer's list
      const src = $('dparent'), from = $('edfrom'); if (from.dataset.sig !== src.innerHTML.length + ':' + s.king) { from.innerHTML = src.innerHTML; from.dataset.sig = src.innerHTML.length + ':' + s.king; } from.value = src.value;
      if (!sel || !K.lines.some(l => l.id === sel)) sel = K.lines[0].id;
      $('edgrid').innerHTML = K.lines.map(ln => { const lv = s.L[ln.id] || 0; return `<button data-line="${ln.id}" aria-pressed="${ln.id === sel}" title="${esc(ln.name)}"><b>${esc(ln.name)}</b><span>${esc(ln.levels[lv].name)}</span><i>${ln.levels.map((_, n) => `<em class="${n <= lv ? 'on' : ''}"></em>`).join('')}</i></button>`; }).join('');
      const ln = K.lines.find(l => l.id === sel), lv = s.L[ln.id] || 0, cur = ln.levels[lv], nx = ln.levels[lv + 1], pv = ln.levels[lv - 1];
      $('edcard').innerHTML = `<div class="ed-ch"><b>${esc(cur.name)}</b><span class="chip e">⚡ ${cur.cost || 0}</span></div><p>${esc(cur.gives || '')}</p>
        <div class="ed-btns"><button data-act="evolve"${nx ? '' : ' disabled'}>Evolve${nx ? ' → ' + esc(nx.name) + ` (⚡${nx.cost || 0})` : ''}</button><button data-act="devolve"${pv ? '' : ' disabled'}>Devolve${pv ? ' ← ' + esc(pv.name) : ''}</button></div>
        <h4>Evolution: ${esc(ln.name)}</h4><ol class="ed-evo">${ln.levels.map((q, n) => `<li class="${n === lv ? 'now' : n === lv + 1 ? 'next' : n < lv ? 'had' : 'far'}" data-lvl="${n}"><b>${esc(q.name)}</b> <span class="chip e">⚡ ${q.cost || 0}</span><br><small>${esc(q.gives || '')}</small></li>`).join('')}</ol>`;
      // the type (leaf type, mouth, feeding)
      const open = D.typeOpen(); $('edtype').innerHTML = `<h4>${esc($('dtypel').textContent)}</h4><div>${Object.keys(K.types).map(t => `<button data-type="${t}" aria-pressed="${t === s.type}"${open ? '' : ' disabled'} title="${esc(K.types[t].gives || '')}">${esc(K.types[t].name)}</button>`).join('')}</div>${open ? '' : '<small>Opens once the parts allow it.</small>'}`;
      // energy and numbers
      const over = e.cost > e.cap; $('edbar').style.width = Math.min(100, (100 * e.cost) / Math.max(1, e.cap)) + '%'; $('edbar').className = over ? 'over' : '';
      $('ednum').innerHTML = `<b>${e.cost}</b> used of <b>${e.cap}</b> earned` + (over ? ' <em>over budget</em>' : '');
      $('edover').hidden = !why; $('edover').textContent = over ? 'Energy limit surpassed!' + (why ? ' ' + why.replace(/^Energy limit surpassed\.?\s*/i, '') : '') : why || '';
      const rows = [], tr = D.traits();
      if (tr) { rows.push(['Lives', tr.land ? 'on land' : 'in water'], ['Diet', (K.types[s.type] || {}).name || s.type], ['Grip', Math.round(tr.grasp * 100) + '% (' + tr.gripBy + ')'], ['Wits', Math.round(tr.wits * 100) + '%'], ['Speed', Object.entries(tr.speed || {}).map(([k, v]) => k + ' ' + (+v).toFixed(1)).join(', ') || 'drifts']);
        if (window.Culture && Culture.outlook) { const o = Culture.outlook(tr), can = o.filter(x => x.ok); rows.push(['Could learn', `${can.length} of ${o.length} skills`]); } }
      $('edstats').innerHTML = rows.map(r => `<div class="sc-r"><span>${esc(r[0])}</span><b>${esc(r[1])}</b></div>`).join('') + `<h4>What its parts give</h4><ul>${K.lines.map(l => `<li><b>${esc(l.levels[s.L[l.id] || 0].name)}</b>: ${esc(l.levels[s.L[l.id] || 0].gives || '')}</li>`).join('')}</ul>`;
      const parent = $('dparent').selectedOptions[0]; $('edname').textContent = parent ? (s.parent === '0' ? 'New from ' : 'Evolving ') + parent.textContent.replace(/ \(.*\)$/, '') : '';
      $('edside').hidden = s.king !== 'animal';
      ov.querySelector('[data-act="undo"]').disabled = !undo.length; ov.querySelector('[data-act="go"]').disabled = !!why;
    }
    function paint() {
      if (ov.hidden) { raf = 0; return; }
      const w = cv.clientWidth, h = cv.clientHeight, d = Math.min(2, devicePixelRatio || 1); if (w && (cv.width !== Math.round(w * d) || cv.height !== Math.round(h * d))) { cv.width = Math.round(w * d); cv.height = Math.round(h * d); }
      const W = cv.width, H = cv.height, grd = g.createLinearGradient(0, 0, 0, H); grd.addColorStop(0, '#f4f6f8'); grd.addColorStop(0.8, '#e9eef2'); grd.addColorStop(0.8, '#d9d4cc'); grd.addColorStop(1, '#cfc8bd'); g.fillStyle = grd; g.fillRect(0, 0, W, H);
      g.fillStyle = 'rgba(0,0,0,.12)'; g.beginPath(); g.ellipse(W / 2, H * 0.8, W * 0.18, H * 0.03, 0, 0, 7); g.fill();
      try { const s = D.state(); if (side && s.king === 'animal' && window.Ground) { g.save(); g.translate(W / 2, H * 0.8); const tr = D.traits(); Ground.sideCreature(g, s.L, [150, 120, 90], Math.min(W, H) * 0.16 * (1 + 0.12 * (s.L.size || 0)), performance.now() / 1000, { sea: tr && !tr.land, carn: s.type === 'carn', moving: 0.6, vary: s.parent && s.parent !== '0' ? +s.parent : undefined } /* evolving a lineage: drawn with its own proportions (build 58) */); g.restore(); } else D.draw(g, W, H, performance.now() / 1000); } catch (e) { /* a half-built part draws nothing */ }
      raf = requestAnimationFrame(paint);
    }
    function open() { start = snap(); undo = []; sel = null; render(); ov.hidden = false; if (window.__sheet) __sheet(null); if (!raf) raf = requestAnimationFrame(paint); }
    function close() { ov.hidden = true; }
    window.__editor = { open, close, render, checkDesign, libRead };
    ov.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return; const s = D.state(), K = D.K();
      if (b.dataset.k) { if (b.dataset.k !== s.king) { $('dking').value = b.dataset.k; $('dking').dispatchEvent(new Event('change')); start = snap(); undo = []; sel = null; } render(); return; }
      if (b.dataset.line) { sel = b.dataset.line; render(); return; }
      if (b.dataset.type) { push(); D.set(s.L, b.dataset.type); render(); return; }
      const step = d => { const ln = K.lines.find(l => l.id === sel), nv = (s.L[sel] || 0) + d; if (nv < 0 || nv >= ln.levels.length) return; push(); const L = Object.assign({}, s.L); L[sel] = nv; D.set(L, s.type); render(); };
      switch (b.dataset.act) {
        case 'evolve': step(1); break;
        case 'devolve': step(-1); break;
        case 'undo': { const u = undo.pop(); if (u) { D.set(u.L, u.type); render(); } break; }
        case 'reset': if (start) { push(); D.set(start.L, start.type); render(); } break;
        case 'export': { /* each outcome reported as it happened: the copy and the save on this device are separate */
          const t = designText(); $('edtext').value = t; $('edio').hidden = false; $('edlib').hidden = true; $('edmsg').textContent = 'Copying…';
          const saved = !!libAdd(t, designName());
          const report = copied => { const msg = (copied ? 'Copied.' : 'The clipboard is not allowed here: copy the text from the box.') + ' ' + (saved ? 'Saved on this device (Library).' : 'Could not save on this device.'); $('edmsg').textContent = msg; window.__edExport = { copied, saved, msg }; if (window.__banner) __banner(msg, 'life'); };
          let p = null; try { p = navigator.clipboard && navigator.clipboard.writeText(t); } catch (er) { p = null; }
          if (p && p.then) p.then(() => report(true), () => report(false)); else report(false);
          break; }
        case 'import': $('edtext').value = ''; $('edmsg').textContent = 'Paste a design from Export, then tap Use this design. It is checked before anything changes.'; $('edio').hidden = false; $('edlib').hidden = true; $('edtext').focus(); break;
        case 'ioapply': { const c = checkDesign($('edtext').value); if (!c.ok) { $('edmsg').textContent = c.why + ' Nothing was changed.'; window.__edImport = { ok: false, why: c.why }; break; } applyDesign(c); $('edio').hidden = true; window.__edImport = { ok: true }; break; }
        case 'iohide': $('edio').hidden = true; break;
        case 'library': $('edlib').hidden = false; $('edio').hidden = true; $('edlibmsg').textContent = ''; libRender(); break;
        case 'libclose': $('edlib').hidden = true; break;
        case 'libsave': { const it = libAdd(designText(), designName()); $('edlibmsg').textContent = it ? `Saved as "${it.name}".` : 'Could not save on this device.'; libRender(); break; }
        case 'close': close(); break;
        case 'go': { close(); const go = $('dgo'); if (go && go.getAttribute('aria-pressed') !== 'true') go.click(); if (window.__banner) __banner(`Tap ${s.king === 'plant' ? 'a wet shore or land' : s.king === 'animal' ? 'the sea or land' : 'land'} to set it down`, 'life'); break; }
      }
    });
    ov.addEventListener('click', e => { const li = e.target.closest('.ed-evo li.next'); if (li) { const s = D.state(), K = D.K(), L = Object.assign({}, s.L); push(); L[sel] = +li.dataset.lvl; D.set(L, s.type); render(); } });
    $('edlib').addEventListener('click', e => {
      const f = e.target.closest('[data-lf]'); if (f) { libFilter = f.dataset.lf; libRender(); return; }
      const b = e.target.closest('button[data-lib]'); if (!b) return; const row = b.closest('.ed-li'), id = row.dataset.id, a = libRead(), i = a.findIndex(x => x.id === id); if (i < 0) return; const x = a[i];
      if (b.dataset.lib === 'load') { const c = checkDesign(x.d); if (!c.ok) { $('edlibmsg').textContent = c.why; return; } applyDesign(c); $('edlib').hidden = true; if (window.__banner) __banner(`Loaded "${x.name}"`, 'life'); }
      else if (b.dataset.lib === 'rename') { const inp = row.querySelector('input'); inp.hidden = false; inp.value = x.name; inp.focus(); inp.select(); }
      else if (b.dataset.lib === 'dup') { a.splice(i + 1, 0, Object.assign({}, x, { id: 'd' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), at: Date.now(), name: (x.name + ' (copy)').slice(0, 40) })); $('edlibmsg').textContent = libWrite(a) ? 'Duplicated.' : 'Could not save on this device.'; libRender(); }
      else if (b.dataset.lib === 'del') { a.splice(i, 1); $('edlibmsg').textContent = libWrite(a) ? `Deleted "${x.name}".` : 'Could not save on this device.'; libRender(); }
    });
    $('edlib').addEventListener('change', e => { const inp = e.target.closest('.ed-li input'); if (!inp) return; const id = inp.closest('.ed-li').dataset.id, a = libRead(), x = a.find(q => q.id === id); if (x && inp.value.trim()) { x.name = inp.value.trim().slice(0, 40); $('edlibmsg').textContent = libWrite(a) ? 'Renamed.' : 'Could not save on this device.'; } libRender(); });
    $('edlib').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.closest('.ed-li input')) e.target.blur(); });
    $('edside').addEventListener('click', () => { side = !side; $('edside').setAttribute('aria-pressed', String(side)); $('edside').textContent = side ? 'From above' : 'Side view'; });
    $('edfrom').addEventListener('change', () => { const src = $('dparent'); src.value = $('edfrom').value; src.dispatchEvent(new Event('change')); start = snap(); undo = []; render(); });
    // ways in: a button in the Life panel, the organism card's Evolve, and the add-life cards for a basic organism
    const des = $('designer'); if (des) { const row = document.createElement('div'); row.className = 'row'; row.innerHTML = '<button type="button" id="edopen" class="primary">Open the editor</button>'; (des.querySelector('[data-slot="editor-open"]') || des).appendChild(row); /* build 60: a named slot, not a position */ $('edopen').addEventListener('click', open); }
    document.addEventListener('click', e => { if (e.target.closest('#orgcard [data-oc="evolve"]')) setTimeout(() => { if (D.state()) open(); }, 80); });
    document.addEventListener('keydown', e => { if (!ov.hidden && e.key === 'Escape') close(); });
  }
})();
