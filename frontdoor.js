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
      .replace(/\b([A-Z][\w'’-]{1,24}):\s*\1\b/g, '$1:')                                  /* Galkora: Galkora: */
      .replace(/\bin 1 years\b/gi, 'in 1 year')                                            /* … in 1 years */
      .replace(/\bBuilt a ([a-z]+(?:s|es))\b/g, 'Built $1')                                 /* Built a storage pits */
      .replace(/^([A-Z][\w'’-]{1,24}) ([a-z][\w'’-]{1,24}) grew into a\b/,
        (m, people, town) => town[0].toUpperCase() + town.slice(1) + ' grew into a')        /* Gripper galkorholm grew … */
      .replace(/\b([A-Z][\w'’-]{1,24})(?: \([^)]*\))? an idea of their own took hold\b/g,
        'The $1 had an idea of their own');                                                 /* … an idea of their own took hold */
    window.__tidy = tidy;
    const banner0 = window.__banner;
    if (typeof banner0 === 'function') window.__banner = (text, kind) => banner0(tidy(text), kind);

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
    function paintRecent() {
      const all = ledger(), n = all.length;
      recentBtn.textContent = 'Recent events (' + n + ')';
      const rows = all.slice(-20).reverse().map(e =>
        `<button type="button" class="fr-recent-row" data-why="${esc(e.text)}"><span class="fr-recent-y">${Number(e.y).toLocaleString()}</span><span>${esc(tidy(e.text))}</span></button>`);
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
      const row = ev.target.closest('[data-why]');
      if (row && window.Story && Story.whyForText) { Story.whyForText(row.dataset.why); shutRecent(); }
    });
    document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && !recentPanel.hidden) shutRecent(); });
    /* the handle carries the count even while the tray is shut */
    setInterval(() => { if (!recentPanel.hidden) { paintRecent(); return; } const all = ledger(); recentBtn.textContent = 'Recent events (' + all.length + ')'; }, 2000);
    recentBtn.textContent = 'Recent events (' + ledger().length + ')';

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

    /* ---------- PH-01: frame the land, only when it is not already in front of the player ---------- */
    function landCentre(p) {
      const W = p.W, H = p.H;
      if (!W || !H) return -1;
      const iw = W + 1, sum = new Int32Array(iw * (H + 1));
      for (let j = 0; j < H; j++) {
        let row = 0;
        for (let i = 0; i < W; i++) {
          row += p.elev[j * W + i] > 0 ? 1 : 0;
          sum[(j + 1) * iw + i + 1] = sum[j * iw + i + 1] + row;
        }
      }
      const win = Math.max(12, Math.min(W, H) >> 3);
      let best = -1, bk = -1;
      for (let j = 0; j + win <= H; j += 2) {
        for (let i = 0; i + win <= W; i += 2) {
          const x = i + win, y = j + win;
          const area = sum[y * iw + x] - sum[j * iw + x] - sum[y * iw + i] + sum[j * iw + i];
          if (area > best) { best = area; bk = ((j + (win >> 1)) * W) + (i + (win >> 1)); }
        }
      }
      return best > 0 ? bk : -1;
    }
    function centreTile() {
      const p = P(), c = window.__cam;
      if (!p || !c || !isFinite(c.cx) || !isFinite(c.cy)) return -1;
      const i = ((Math.floor(c.cx) % p.W) + p.W) % p.W;
      const j = Math.min(p.H - 1, Math.max(0, Math.floor(c.cy)));
      return j * p.W + i;
    }
    function frameLand(force) {
      const p = P();
      if (!p || V() !== 'surface') return false;
      const here = centreTile();
      if (!force && here >= 0 && p.elev[here] > 0) return false;
      const k = landCentre(p);
      if (k < 0 || !window.__camFly) return false;
      window.__camFly(k, window.innerWidth <= 520 ? 1.8 : 1.3, true);
      return true;
    }
    window.__frameLand = frameLand;
    setTimeout(() => frameLand(false), 1600);
    const geoRow = $('geoRow');
    if (geoRow) {
      let t = 0;
      new MutationObserver(() => { clearTimeout(t); t = setTimeout(() => frameLand(false), 1400); })
        .observe(geoRow, { subtree: true, attributes: true, attributeFilter: ['aria-pressed'] });
    }

    /* ---------- PH-03: on a phone the tool column folds away ---------- */
    if (window.innerWidth <= 520) {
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
    }
  }
})();
