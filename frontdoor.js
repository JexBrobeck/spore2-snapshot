/* frontdoor.js — FRONTDOOR-001 (F-A1): the first hour, made truthful and navigable.
 *
 * Presentation only. This file reads controls and state that already own their facts and adds:
 *   CL-002  a view switcher beside the zoom, with the five views named in words;
 *   CL-003  an unmistakable paused state for the close-up, with one Play action;
 *   CL-008  a recent-events tray on the map that reads the existing ledger, with Why? on every row;
 *   CL-014  display-time tidying of recorded event text (the recorded text itself is never rewritten);
 *   PH-01   the map centres on the largest landmass when the land is off-screen (first entry, after deep time);
 *   PH-03   a phone rail toggle, so the tool column can fold away during play.
 *
 * It never touches the simulation, the clock, the RNG, a saved field or a reference value. Every button here
 * clicks the control that already owns the action.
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

    /* ---------- CL-014: the words a player reads ----------
       Recorded event text is data (it is saved in the ledger and the year's events), so it is tidied as it is
       displayed, never rewritten at the source. That keeps the save bytes, the world fingerprint and every
       reference expectation exactly as they were. */
    const tidy = t => String(t == null ? '' : t)
      .replace(/\b([A-Z][\w'’-]{1,24}):\s*\1\b/g, '$1:')          /* "Galkora: Galkora:" → "Galkora:" */
      .replace(/\bin 1 years\b/gi, 'in 1 year')                    /* "in 1 years" → "in 1 year" */
      .replace(/\bBuilt a ([a-z]+(?:s|es))\b/g, 'Built $1')         /* "Built a storage pits" → "Built storage pits" */
      .replace(/\b([A-Z][\w'’-]+) an idea of their own took hold\b/g, "$1's own idea took hold");
    window.__tidy = tidy;
    const banner0 = window.__banner;
    if (typeof banner0 === 'function') window.__banner = (text, kind) => banner0(tidy(text), kind);

    /* ---------- CL-002: a visible view switcher beside the zoom ----------
       The real #views element moves here, so the buttons keep their handlers and their aria-pressed state. */
    const views = $('views');
    if (views) {
      const right = document.querySelector('.fr-right') || stage;
      const cam = right.querySelector('.camctl');
      views.classList.add('fr-views');
      views.setAttribute('aria-label', 'View: map, globe, solar system, close-up or cells');
      if (cam) right.insertBefore(views, cam.nextSibling); else right.appendChild(views);
    }

    /* ---------- CL-003: the close-up says it is paused, and offers Play ---------- */
    const cp = document.createElement('div');
    cp.className = 'fr-closeplay';
    cp.hidden = true;
    cp.innerHTML = '<b>Close-up is paused</b>' +
      '<span>These animals are alive, but their time is stopped, so the scene looks still. Press Play to watch them feed, hunt and talk. The planet clock stays paused while you watch.</span>' +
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

    /* ---------- CL-008: recent events on the map, with Why? ---------- */
    const recentBtn = document.createElement('button');
    recentBtn.type = 'button';
    recentBtn.className = 'fr-recent-btn';
    recentBtn.textContent = 'Recent';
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

    function fillRecent() {
      const p = P();
      const all = (window.Ledger && Ledger.entries && p) ? Ledger.entries(p) : [];
      const rows = all.slice(-6).reverse().map(e =>
        `<button type="button" class="fr-recent-row" data-why="${esc(e.text)}"><span class="fr-recent-y">${Number(e.y).toLocaleString()}</span><span>${esc(tidy(e.text))}</span></button>`);
      recentPanel.innerHTML = '<div class="fr-recent-head"><b>Recent events</b><button type="button" class="fr-recent-x" aria-label="Close recent events">\u00d7</button></div>' +
        (rows.length ? rows.join('') : '<p class="note">Nothing has been recorded yet. Events appear here as the world makes them.</p>') +
        '<p class="note">Every row keeps its Why? sheet.</p>';
    }
    const shutRecent = () => { recentPanel.hidden = true; recentBtn.setAttribute('aria-expanded', 'false'); };
    recentBtn.addEventListener('click', () => {
      const open = recentPanel.hidden;
      if (open) fillRecent();
      recentPanel.hidden = !open;
      recentBtn.setAttribute('aria-expanded', String(open));
    });
    recentPanel.addEventListener('click', ev => {
      if (ev.target.closest('.fr-recent-x')) return shutRecent();
      const row = ev.target.closest('[data-why]');
      if (row && window.Story && Story.whyForText) { Story.whyForText(row.dataset.why); shutRecent(); }
    });
    document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && !recentPanel.hidden) shutRecent(); });

    /* ---------- PH-01: frame the land ----------
       A summed-area table finds the densest land window; the camera goes there only when the land is not
       already under it, so it never yanks a player who is watching something. */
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
      if (!force && here >= 0 && p.elev[here] > 0) return false;   /* land is already in front of the player */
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
