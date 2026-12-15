// A wildlife lens over the current game. No setView(), new patch, implicit
// pause, speed change, save, or feed-back action on entry or exit.
(function () {
  'use strict';
  const button = document.getElementById('watchLife');
  const lens = document.createElement('dialog');
  lens.id = 'wildlife';
  lens.setAttribute('aria-label', 'Wildlife');
  lens.innerHTML = '<div class="wl-loading"><p role="status">Opening wildlife…</p><button type="button">Return to world</button></div>';
  document.body.append(lens);
  let guide, opening, enabled = false, session = 0;
  // T38 (Freebuff). Start only the module import when the browser offers
  // idle time. Keep graphics contexts and workers tied to a real visit.
  if (window.requestIdleCallback && !navigator.connection?.saveData) {
    const preload = () => window.requestIdleCallback(() => {
      if (opening || document.hidden) return;
      const p = opening = import('./guide.mjs');
      p.catch(() => { if (opening === p) opening = null; });
    });
    if (document.readyState === 'complete') preload();
    else window.addEventListener('load', preload, { once: true });
  }
  function close() {
    if (!lens.open && !enabled) return;
    ++session;
    enabled = false;
    guide?.leave();
    lens.removeAttribute('data-unavailable');
    lens.close();
    if (window.__draw) window.__draw();
  }
  function coversMap() {
    return enabled && lens.open && typeof view === 'string' &&
      (view === 'surface' || view === 'globe' || view === 'system');
  }
  async function open() {
    if (lens.open || !window.__planet) return;
    const token = ++session;
    if (document.getElementById('stage')?.classList.contains('ls-phone')) window.__sheet?.(null);
    lens.showModal();
    try {
      opening ??= import('./guide.mjs');
      const module = await opening;
      if (session !== token || !lens.open) return;
      guide ??= module.guide(lens, close);
      guide.enter();
      enabled = true;
    } catch (e) {
      if (session !== token || !lens.open) return;
      guide?.leave();
      opening = null;
      console.warn('Wildlife could not open', e);
      lens.setAttribute('data-unavailable','');
      const message = lens.querySelector('[role="status"]');
      if (message) {
        message.hidden = false;
        message.textContent = 'Wildlife needs WebGL 2 and a web server. The world is still available.';
      }
    }
  }
  button.addEventListener('click', open);
  lens.querySelector('button').addEventListener('click', close);
  lens.addEventListener('cancel', e => { e.preventDefault(); close(); });
  lens.addEventListener('close', () => { if (!lens.open && enabled) close(); });
  window.__wildlife = Object.freeze({ open, close, coversMap, active: () => lens.open,
    info: () => guide?.info() ?? null });
})();
