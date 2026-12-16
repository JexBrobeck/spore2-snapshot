/* frontdoor.js — FRONTDOOR-001 (F-A1): the first hour, made truthful and navigable.
 *
 * Presentation only. Every fact comes from a control or state that already owns it, and every action here
 * clicks the control that already performs it. Nothing touches the simulation, the clock, the RNG, a saved
 * field or a reference value.
 *
 * Copy follows AI-COLLABORATION/director/CLAUDE-001/FRONTDOOR-001-COPY-DECK.md; adjustments are listed in
 * FRONTDOOR-001-IMPLEMENTED.md.
 */
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  (function wait() {
    if (window.__sys && window.__planet && $('stage') && $('play')) init();
    else setTimeout(wait, 120);
  })();

  function init() {
    const stage = $('stage');
    if (!stage || stage.dataset.frontdoor) return;
    /* UX01-F5-F3: the shell owns "phone" for every test below, so a short wide stage is framed and folded like a portrait
       phone and a desktop keeps the wide behaviour, whatever the width alone would say. */
    const phoneShell = () => stage.classList.contains('ls-phone');
    stage.dataset.frontdoor = '1';
    const P = () => window.__planet;
    const V = () => window.__sys().view;
    const esc = t => (window.Saves && Saves.esc ? Saves.esc(t) : String(t == null ? '' : t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])));

    /* ---------- one confirmation surface: a real Cancel and one action ---------- */
    const modal = document.createElement('div');
    modal.className = 'fr-confirm';
    modal.hidden = true;
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    /* FD-A11Y-001 (DIR-D251 §1): the dialog carries its own name — the message it is asking about — so it is announced
       as a named dialog rather than as an unnamed one with a paragraph in it. No copy, behaviour or focus change. */
    modal.setAttribute('aria-labelledby', 'fr-confirm-q');
    stage.appendChild(modal);
    let confirmAction = null, confirmOpener = null;
    function closeConfirm(restore) { modal.hidden = true; confirmAction = null;
      const back = restore && confirmOpener; confirmOpener = null;
      if (back && back.isConnected) { try { back.focus({ preventScroll: true }); } catch (e) {} } }
    function ask(q, actionLabel, onAction, stayLabel) {
      confirmAction = onAction;
      /* S-09: the dialog names the control that opened it, so closing can return the keyboard there. */
      const a = document.activeElement;
      if (a && a.closest && a !== modal && !modal.contains(a) && a.closest('[data-danger],[data-confirm]')) {
        confirmOpener = a; try { a.dataset.lsOpener = '1'; } catch (e) {} }
      modal.innerHTML = '<div class="fr-confirm-card"><b></b><p id="fr-confirm-q">' + esc(q) + '</p>' +
        '<div class="fr-confirm-row"><button type="button" data-cf="no">' + esc(stayLabel || 'Cancel') + '</button>' +
        '<button type="button" data-cf="yes">' + esc(actionLabel) + '</button></div></div>';
      modal.hidden = false;
      const no = modal.querySelector('[data-cf="no"]');
      try { no.focus({ preventScroll: true }); } catch (e) {}
    }
    modal.addEventListener('click', ev => {
      const b = ev.target.closest('[data-cf]');
      if (!b) return;
      const go = b.dataset.cf === 'yes', act = confirmAction;
      /* DIR-D262 F10: Cancel returns the keyboard exactly where Escape does. The destructive action's own path is
         untouched: it still closes without restoring focus, because focus belongs on whatever the action opens. */
      closeConfirm(!go);
      if (go && act) act();
    });
    /* S-09: the modal owns Escape while it is open, and claims it in the capture phase so the tray or armed state
       behind it cannot close first and take the opener's focus with it. */
    document.addEventListener('keydown', ev => { if (ev.key !== 'Escape' || modal.hidden) return; ev.preventDefault(); ev.stopImmediatePropagation(); closeConfirm(true); }, true);
    /* S-09: Tab stays inside the dialog while it is open. */
    modal.addEventListener('keydown', ev => {
      if (ev.key !== 'Tab') return;
      const f = [...modal.querySelectorAll('button')].filter(b => !b.disabled);
      if (!f.length) return;
      const i = f.indexOf(document.activeElement), last = f.length - 1;
      const n = ev.shiftKey ? (i <= 0 ? last : i - 1) : (i < 0 || i === last ? 0 : i + 1);
      ev.preventDefault(); try { f[n].focus(); } catch (e) {} });

    /* ---------- CL-014: display-time grammar (recorded text is never rewritten) ---------- */
    const tidy = t => String(t == null ? '' : t)
      .replace(/\b([A-Z][\w'’-]{1,24}):\s*\1:?\s*/g, '$1: ')                                /* Galkora: Galkora: Imisa */
      .replace(/\bin 1 years\b/gi, 'in 1 year')                                            /* … in 1 years */
      .replace(/\b([Bb]uilt) a ([a-z]+ [a-z]+s)\b/g, '$1 $2')                              /* built/Built a storage pits; "built a harbour" stays */
      .replace(/^([A-Z][\w'’-]{1,24}) ([a-z][\w'’-]{1,24}) grew into a\b/,
        (m, people, town) => town[0].toUpperCase() + town.slice(1) + ' grew into a')        /* Gripper galkorholm grew … */
      .replace(/^([A-Z][\w'’-]{1,24})(?: \([^)]*\))? ([A-Z][\w'’-]{1,24}) grew into a\b/,
        (m, people, town) => town + ' grew into a')                                         /* Gripper (land omnivore) Drator grew … */
      .replace(/\b([A-Z][\w'’-]{1,24})(?: \([^)]*\))? an idea of their own took hold\b/g,
        'The $1 had an idea of their own');                                                 /* … an idea of their own took hold */
    window.__tidy = tidy;
    /* frame.js applies the same formatter itself, so its own banner calls are covered too (R8). */

    /* ---------- CL-002: the five views, in the deck's order, beside the zoom ----------
       The real #views buttons move; their handlers and aria-pressed state stay authoritative. */
    const views = $('views');
    const LABEL = { system: 'Solar system', globe: 'Globe', surface: 'Map', close: 'Close-up', cells: 'Cells' };
    if (views) {
      const order = ['system', 'globe', 'surface', 'close', 'cells'];
      const btn = v => views.querySelector(`[data-v="${v}"]`);
      for (const v of order) { const b = btn(v); if (b) { views.appendChild(b); if (LABEL[v]) b.textContent = LABEL[v]; } }
      const wildlife = $('watchLife'); if (wildlife) views.appendChild(wildlife);
      const cells = btn('cells');
      if (cells) { cells.title = 'cell stage'; cells.setAttribute('aria-label', 'Cells: cell stage'); }
      const right = document.querySelector('.fr-right') || stage;
      const cam = right.querySelector('.camctl');
      views.classList.add('fr-views');
      views.setAttribute('aria-label', 'Views and wildlife');
      if (cam) right.insertBefore(views, cam.nextSibling); else right.appendChild(views);
    }

    /* ---------- CL-003: a paused close-up says so, in the deck's words ---------- */
    const cp = document.createElement('div');
    cp.className = 'fr-closeplay';
    cp.hidden = true;
    cp.innerHTML = '<b>Paused</b><span>Press Play to watch them live. The planet clock stays paused while you watch.</span>' +
      '<button type="button">\u25B6 Play</button>';
    stage.appendChild(cp);
    cp.querySelector('button').addEventListener('click', () => {
      const p = $('play');
      if (p && p.getAttribute('aria-pressed') !== 'true') p.click();
    });
    const checkClose = () => {
      const paused = $('play').getAttribute('aria-pressed') !== 'true';
      cp.hidden = !(V() === 'close' && paused);
    };
    setInterval(() => { if (!document.hidden && !(window.__fingerBusy && window.__fingerBusy())) checkClose(); }, 500);
    checkClose();

    /* ---------- CL-008: recent events, twenty of them, each with Why? ---------- */
    const recentBtn = document.createElement('button');
    recentBtn.type = 'button';
    recentBtn.className = 'fr-recent-btn';
    recentBtn.textContent = 'Recent events';
    recentBtn.setAttribute('aria-expanded', 'false');
    recentBtn.setAttribute('aria-controls', 'frrecent');
    const recentPanel = document.createElement('div');
    recentPanel.id = 'frrecent';
    recentPanel.className = 'fr-recent';
    recentPanel.hidden = true;
    recentPanel.setAttribute('role', 'dialog');
    recentPanel.setAttribute('aria-label', 'Recent events');
    const timeBar = document.querySelector('.fr-time') || stage;
    timeBar.appendChild(recentBtn);
    stage.appendChild(recentPanel);

    /* 1a-5: a row belongs to the world that produced it, by object identity. No text matching, ever. */
    const worldIds = new WeakMap(); let nextWorldId = 1;
    const worldId = p => { if (!p) return 0; let id = worldIds.get(p); if (!id) { id = nextWorldId++; worldIds.set(p, id); } return id; };
    /* T28-JOURNAL-F1: the recent list holds twenty rows, and a year of routine census rows would fill all twenty.
       Population rows are counted out of the list and out of its label; the Journal keeps them out for the same reason. */
    const ledger = () => { const p = P(); return (window.Ledger && Ledger.entries && p) ? Ledger.entries(p).filter(e => e && e.k !== 'population') : []; };
    const paintRecentLabel = () => { recentBtn.textContent = 'Recent events (' + ledger().length + ')'; };
    function paintRecent() {
      const all = ledger(), n = all.length, wid = worldId(P());
      paintRecentLabel();
      const rows = all.slice(-20).reverse().map(e =>
        `<button type="button" class="fr-recent-row" data-world="${wid}" data-ledger="${Number(e.id) || ''}"><span class="fr-recent-y">${Number(e.y).toLocaleString()}</span><span>${esc(tidy(e.text))}</span></button>`);
      recentPanel.innerHTML = '<div class="fr-recent-head"><b>Recent events</b><button type="button" class="fr-recent-x" aria-label="Close recent events">\u00d7</button></div>' +
        (rows.length ? rows.join('') : '<p class="note">Nothing has been recorded yet. Events appear here as the world makes them.</p>') +
        '<p class="note">Every row keeps its Why? sheet.</p>';
    }
    const shutRecent = () => { recentPanel.hidden = true; recentBtn.setAttribute('aria-expanded', 'false'); };
    recentBtn.addEventListener('click', () => {
      const open = recentPanel.hidden;
      if (open) paintRecent();
      recentPanel.hidden = !open;
      recentBtn.setAttribute('aria-expanded', String(open));
    });
    recentPanel.addEventListener('click', ev => {
      if (ev.target.closest('.fr-recent-x')) return shutRecent();
      const row = ev.target.closest('[data-ledger]');
      if (!row) return;
      const id = Number(row.dataset.ledger), p0 = P();
      if (!p0 || Number(row.dataset.world) !== worldId(p0)) {       /* a row from another world: invalidate and refresh */
        paintRecent(); paintRecentLabel();
        return;
      }
      const entry = id && window.Ledger && Ledger.get ? Ledger.get(p0, id) : null;
      if (entry && window.Story) Story.show({ type: 'event', id: entry.id });
      else { paintRecent(); paintRecentLabel(); }                 /* the entry is gone: invalidate, never guess by text */
      shutRecent();
    });
    document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && !recentPanel.hidden) shutRecent(); });
    /* the handle carries the count even while the tray is shut */
    setInterval(() => { if (window.__fingerBusy && window.__fingerBusy()) return; if (!recentPanel.hidden) paintRecent(); else paintRecentLabel(); }, 2000);
    paintRecentLabel();
    /* 1a-5: world replacement is seen on the next frame, not one second later. */
    let lastWorldSeen = P();
    const watchWorld = () => {
      const p0 = P();
      if (p0 && p0 !== lastWorldSeen) {
        lastWorldSeen = p0; shutRecent(); paintRecentLabel();
        if (!recentPanel.hidden) paintRecent();
        frameLater(900);
      }
      requestAnimationFrame(watchWorld);
    };
    requestAnimationFrame(watchWorld);

    /* ---------- CL-004: 3D in a view that cannot show it asks, then switches ---------- */
    const b3 = $('btn3d');
    if (b3) {
      b3.addEventListener('click', ev => {
        if (V() !== 'surface') return;                       /* globe, system and close are the 3D layer's own views */
        ev.preventDefault();
        ev.stopImmediatePropagation();
        ask("3D isn't available on the map. Switch to Globe?", 'Switch', () => {
          if (typeof setView === 'function') setView('globe');
          if (window.__vis3d && window.__vis3d.enable) window.__vis3d.enable();
        }, 'Stay');
      }, true);
    }

    /* ---------- item 11: destruction asks once, with a real Cancel ---------- */
    document.addEventListener('click', ev => {
      const b = ev.target.closest('[data-danger]');
      if (!b || b.dataset.danger === 'asked') return;
      ev.preventDefault();
      ev.stopImmediatePropagation();
      const label = b.dataset.danger;
      /* GPT-R68: a replacement that ends the resume hold says so in the question, in plain words */
      ask("This can't be undone. " + label + '?' + (b.dataset.dangerNote ? ' ' + b.dataset.dangerNote : ''), label, () => {
        b.dataset.danger = 'asked';
        try { b.click(); } finally { b.dataset.danger = label; } /* EX-G01: the guard is restored at once, so the next tap asks again (it was deleted, leaving the control unguarded for the rest of the page) */
      });
    }, true);

    /* ---------- PH-01 (R4): frame the largest landmass, in the visible map area, on first entry, when deep time
       is first raised, and after the world is replaced. ---------- */
    function largestLand(p) {
      const W = p.W, H = p.H;
      if (!W || !H || !p.elev) return -1;
      const seen = new Uint8Array(W * H), q = new Int32Array(W * H);
      let best = -1, bestN = 0;
      for (let s0 = 0; s0 < W * H; s0++) {
        if (seen[s0] || !(p.elev[s0] > 0)) continue;
        let head = 0, tail = 0, sx = 0, sy = 0;
        q[tail++] = s0; seen[s0] = 1;
        while (head < tail) {
          const k = q[head++], i = k % W, j = (k / W) | 0;
          sx += i; sy += j;
          /* 1a-4: longitude wraps: the left and right edges are neighbours. */
          const il = (i + W - 1) % W, ir = (i + 1) % W, kl = j * W + il, kr = j * W + ir;
          if (!seen[kl] && p.elev[kl] > 0) { seen[kl] = 1; q[tail++] = kl; }
          if (!seen[kr] && p.elev[kr] > 0) { seen[kr] = 1; q[tail++] = kr; }
          if (j > 0 && !seen[k - W] && p.elev[k - W] > 0) { seen[k - W] = 1; q[tail++] = k - W; }
          if (j < H - 1 && !seen[k + W] && p.elev[k + W] > 0) { seen[k + W] = 1; q[tail++] = k + W; }
        }
        if (tail <= bestN) continue;
        /* seam-aware centre: the circular mean of the component's longitudes */
        let cs = 0, sn = 0;
        for (let t = 0; t < tail; t++) { const ang = (q[t] % W) / W * Math.PI * 2; cs += Math.cos(ang); sn += Math.sin(ang); }
        const cen = ((Math.atan2(sn, cs) / (Math.PI * 2) * W) % W + W) % W, cy0 = sy / tail;
        let ck = q[0], cd = Infinity;
        for (let t = 0; t < tail; t++) { const k = q[t], ii = k % W, raw = Math.abs(ii - cen), dx = Math.min(raw, W - raw), dy = ((k / W) | 0) - cy0, d = dx * dx + dy * dy; if (d < cd) { cd = d; ck = k; } }
        bestN = tail; best = ck;
      }
      return bestN > 0 ? best : -1;
    }
    /* R4: put the largest landmass at the centre of the visible map area, not the centre of the whole screen. */
    function centreInView(k, z) {
      const p = P(), cv = $('map'), c = window.__cam;
      window.__camFly(k, z, true);
      if (!p || !cv || !c) return;
      const W = p.W, H = p.H, MS = Math.max(cv.width / W, cv.height / H), s = MS * (c.z || z || 1);
      const rect = cv.getBoundingClientRect(), dpr = rect.width > 0 ? cv.width / rect.width : 1;   /* CSS ↔ backing buffer (DPR 2) */
      /* LAYOUT-SHELL-001: on a phone the permanent chrome is the top line and the dock (SPEC-PHONE-LAYOUT-003 A1),
         and the old bar, rail, card and column are inside trays — closed, they cover nothing. Read whichever of the
         two layouts is on screen, so the landmass is framed in the area the player can actually see. */
      const topEl = document.querySelector('.fr-top'), railEl = document.querySelector('.fr-tools');
      const cardEl = document.querySelector('.fr-bottom'), colEl = document.querySelector('.fr-right');
      const shown = el => !!(el && el.offsetParent !== null);
      const lineEl = document.querySelector('.ls-topl'), dockEl = document.querySelector('.ls-dock');
      const top = Math.max(shown(topEl) ? topEl.getBoundingClientRect().bottom : 0, shown(lineEl) ? lineEl.getBoundingClientRect().bottom : 0);
      const left = phoneShell() && shown(railEl) ? Math.max(0, railEl.getBoundingClientRect().right) : 0;
      const bottom = Math.max(shown(cardEl) ? Math.max(0, window.innerHeight - cardEl.getBoundingClientRect().top) : 0,
        shown(dockEl) ? Math.max(0, window.innerHeight - dockEl.getBoundingClientRect().top) : 0);
      const right = shown(colEl) ? Math.max(0, window.innerWidth - colEl.getBoundingClientRect().left) : 0;
      if (!(s > 0)) return;
      const vx = (left + (window.innerWidth - right)) / 2 * dpr, vy = (top + (window.innerHeight - bottom)) / 2 * dpr;
      const i = ((k % W) + W) % W, j = (k / W) | 0;
      c.cx = c.tcx = ((i + 0.5 - (vx - cv.width / 2) / s) % W + W) % W;   /* seam-aware */
      c.cy = c.tcy = j + 0.5 - (vy - cv.height / 2) / s;
      const hv = (cv.height / s) / 2;
      c.cy = c.tcy = Math.min(H - hv, Math.max(hv, c.cy));                 /* camera bounds */
      if (window.__draw) window.__draw();
    }
    function frameLand() {
      const p = P();
      if (!p || V() !== 'surface') return false;
      const k = largestLand(p);
      if (k < 0 || !window.__camFly) return false;
      centreInView(k, phoneShell() ? 1.8 : 1.3);
      return true;
    }
    /* 1a-9: a scheduled framing carries its world and a navigation generation. Every player move bumps the
       generation, so an older frame is dropped even when the new view happens to sit at the same coordinates. */
    let navGen = 0;
    const navBump = () => { navGen++; };
    document.addEventListener('pointerdown', ev => { const t = ev.target; if (t && t.closest && t.closest('#map,#minimap,#zin,#zout')) navBump(); }, true);
    document.addEventListener('wheel', ev => { const t = ev.target; if (t && t.closest && t.closest('#map')) navBump(); }, true);
    document.addEventListener('keydown', ev => { if (ev.key === '+' || ev.key === '=' || ev.key === '-' || ev.key === '_') navBump(); }, true);
    function frameLater(delay) {
      const world = P(), gen = navGen, c = window.__cam, snap = c ? { cx: c.cx, cy: c.cy, z: c.z } : null;
      setTimeout(() => {
        if (P() !== world) return;                     /* the world was replaced */
        if (navGen !== gen) return;                    /* the player has navigated since */
        const c2 = window.__cam;
        if (snap && c2 && (Math.abs(c2.cx - snap.cx) > 0.01 || Math.abs(c2.cy - snap.cy) > 0.01 || Math.abs(c2.z - snap.z) > 0.001)) return;
        frameLand();
      }, delay);
    }
    window.__centreInView = centreInView;
    window.__frameLand = frameLand;
    window.__largestLand = largestLand;   /* dev check only: the wrap rule is testable with a synthetic planet */
    window.__frameLater = frameLater;     /* dev check only: scheduling rules are testable without waiting for a world load */
    frameLater(1600);
    let deepFramed = false;
    const geoRow = $('geoRow');
    if (geoRow) geoRow.addEventListener('click', ev => {
      const b = ev.target.closest('[data-g]');
      if (!b || b.dataset.g === '0' || deepFramed) return;
      deepFramed = true;
      frameLater(900);
    }, true);

    /* ---------- PH-03: on a phone the tool column folds away ---------- */
    {
      /* created at every width, so a window resized to a phone still has it (R13); CSS decides whether it shows */
      const t = document.createElement('button');
      t.type = 'button';
      t.className = 'fr-railtoggle';
      t.textContent = 'Tools';
      t.setAttribute('aria-expanded', 'false');
      t.addEventListener('click', () => {
        const open = stage.classList.toggle('rail-open');
        t.setAttribute('aria-expanded', String(open));
        t.textContent = open ? 'Hide tools' : 'Tools';
      });
      stage.appendChild(t);
      /* R4: pressing Play folds the chrome away; the same toggle brings it back. */
      $('play').addEventListener('click', () => {
        if (!phoneShell() || $('play').getAttribute('aria-pressed') !== 'true') return;
        stage.classList.remove('rail-open');
        t.setAttribute('aria-expanded', 'false');
        t.textContent = 'Tools';
      });
    }

    /* R11: on a touch screen a long press names the tool, as hovering does with a mouse. */
    let lp = 0;
    stage.addEventListener('pointerdown', ev => {
      const b = ev.target.closest('.fr-tool');
      if (!b || ev.pointerType === 'mouse') return;
      clearTimeout(lp); lp = setTimeout(() => b.classList.add('lp'), 450);
    }, true);
    const lpOff = () => { clearTimeout(lp); for (const b of stage.querySelectorAll('.fr-tool.lp')) b.classList.remove('lp'); };
    stage.addEventListener('pointerup', lpOff, true);
    stage.addEventListener('pointercancel', lpOff, true);
    stage.addEventListener('pointermove', ev => { if (ev.buttons) lpOff(); }, true);
  }
})();
