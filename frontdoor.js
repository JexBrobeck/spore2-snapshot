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
    stage.appendChild(modal);
    let confirmAction = null;
    function closeConfirm() { modal.hidden = true; confirmAction = null; }
    function ask(q, actionLabel, onAction, stayLabel) {
      confirmAction = onAction;
      modal.innerHTML = '<div class="fr-confirm-card"><b></b><p>' + esc(q) + '</p>' +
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
      closeConfirm();
      if (go && act) act();
    });
    document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && !modal.hidden) { ev.preventDefault(); closeConfirm(); } });

    /* ---------- CL-014: display-time grammar (recorded text is never rewritten) ---------- */
    const tidy = t => String(t == null ? '' : t)
      .replace(/\b([A-Z][\w'’-]{1,24}):\s*\1:?\s*/g, '$1: ')                                /* Galkora: Galkora: Imisa */
      .replace(/\bin 1 years\b/gi, 'in 1 year')                                            /* … in 1 years */
      .replace(/\bBuilt a\b/g, 'Built')                                                     /* Built a storage pits */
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
      const cells = btn('cells');
      if (cells) { cells.title = 'cell stage'; cells.setAttribute('aria-label', 'Cells: cell stage'); }
      const right = document.querySelector('.fr-right') || stage;
      const cam = right.querySelector('.camctl');
      views.classList.add('fr-views');
      views.setAttribute('aria-label', 'View: solar system, globe, map, close-up or cells');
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
    setInterval(() => { if (!document.hidden) checkClose(); }, 500);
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

    const ledger = () => { const p = P(); return (window.Ledger && Ledger.entries && p) ? Ledger.entries(p) : []; };
    const paintRecentLabel = () => { recentBtn.textContent = 'Recent events (' + ledger().length + ')'; };
    function paintRecent() {
      const all = ledger(), n = all.length;
      paintRecentLabel();
      /* R6: each row carries its ledger entry's own id, so Why? opens that entry and no text is ever matched. */
      const rows = all.slice(-20).reverse().map(e =>
        `<button type="button" class="fr-recent-row" data-ledger="${Number(e.id) || ''}" data-text="${esc(e.text)}"><span class="fr-recent-y">${Number(e.y).toLocaleString()}</span><span>${esc(tidy(e.text))}</span></button>`);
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
      const entry = id && window.Ledger && Ledger.get ? Ledger.get(p0, id) : null;
      if (window.Story) {
        if (entry) Story.show({ type: 'event', id: entry.id });      /* the recorded entry itself */
        else if (Story.whyForText) Story.whyForText(row.dataset.text);
      }
      shutRecent();
    });
    document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && !recentPanel.hidden) shutRecent(); });
    /* the handle carries the count even while the tray is shut */
    setInterval(() => { if (!recentPanel.hidden) paintRecent(); else paintRecentLabel(); }, 2000);
    paintRecentLabel();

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
      ask("This can't be undone. " + label + '?', label, () => {
        b.dataset.danger = 'asked';
        try { b.click(); } finally { setTimeout(() => { delete b.dataset.danger; }, 0); }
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
          if (i > 0 && !seen[k - 1] && p.elev[k - 1] > 0) { seen[k - 1] = 1; q[tail++] = k - 1; }
          if (i < W - 1 && !seen[k + 1] && p.elev[k + 1] > 0) { seen[k + 1] = 1; q[tail++] = k + 1; }
          if (j > 0 && !seen[k - W] && p.elev[k - W] > 0) { seen[k - W] = 1; q[tail++] = k - W; }
          if (j < H - 1 && !seen[k + W] && p.elev[k + W] > 0) { seen[k + W] = 1; q[tail++] = k + W; }
        }
        if (tail <= bestN) continue;
        const cx0 = sx / tail, cy0 = sy / tail;
        let ck = q[0], cd = Infinity;
        for (let t = 0; t < tail; t++) { const k = q[t], dx = (k % W) - cx0, dy = ((k / W) | 0) - cy0, d = dx * dx + dy * dy; if (d < cd) { cd = d; ck = k; } }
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
      const topEl = document.querySelector('.fr-top'), railEl = document.querySelector('.fr-tools');
      const cardEl = document.querySelector('.fr-bottom'), colEl = document.querySelector('.fr-right');
      const top = topEl ? Math.max(0, topEl.getBoundingClientRect().bottom) : 0;
      const left = window.innerWidth <= 520 && railEl && railEl.offsetParent !== null ? Math.max(0, railEl.getBoundingClientRect().right) : 0;
      const bottom = cardEl && cardEl.offsetParent !== null ? Math.max(0, window.innerHeight - cardEl.getBoundingClientRect().top) : 0;
      const right = colEl && colEl.offsetParent !== null ? Math.max(0, window.innerWidth - colEl.getBoundingClientRect().left) : 0;
      if (!(s > 0)) return;
      const vx = (left + (window.innerWidth - right)) / 2, vy = (top + (window.innerHeight - bottom)) / 2;
      const i = k % W, j = (k / W) | 0;
      c.cx = c.tcx = i + 0.5 - (vx - cv.width / 2) / s;
      c.cy = c.tcy = j + 0.5 - (vy - cv.height / 2) / s;
      if (window.__draw) window.__draw();
    }
    function frameLand() {
      const p = P();
      if (!p || V() !== 'surface') return false;
      const k = largestLand(p);
      if (k < 0 || !window.__camFly) return false;
      centreInView(k, window.innerWidth <= 520 ? 1.8 : 1.3);
      return true;
    }
    window.__centreInView = centreInView;
    window.__frameLand = frameLand;
    setTimeout(() => frameLand(), 1600);
    let deepFramed = false;
    const geoRow = $('geoRow');
    if (geoRow) geoRow.addEventListener('click', ev => {
      const b = ev.target.closest('[data-g]');
      if (!b || b.dataset.g === '0' || deepFramed) return;
      deepFramed = true;
      setTimeout(() => frameLand(), 900);
    }, true);
    /* a replaced world is framed again, and its tray starts empty */
    let lastWorld = P();
    setInterval(() => {
      const p0 = P();
      if (!p0 || p0 === lastWorld) return;
      lastWorld = p0;
      shutRecent(); paintRecentLabel();
      setTimeout(() => frameLand(), 900);
    }, 1000);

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
        if (window.innerWidth > 520 || $('play').getAttribute('aria-pressed') !== 'true') return;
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
