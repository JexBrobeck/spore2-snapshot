/* Spore 2: the start screen (build 48), laid out as Planetary Life's New Game panel. Sandbox only (Brendan, 26 Nov 2026).
 * Player name, Normal or Unlimited, a random star or a custom star system built orbit by orbit (type, balanced or not, size, moons).
 * Shown on the very first launch and from "New game…" in the Game panel. */
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  (function wait() { if (window.__newGame && $('stage') && document.querySelector('[data-tabpanel="game"]')) init(); else setTimeout(wait, 100); })();
  function init() {
    const stage = $('stage'), ov = document.createElement('div'); ov.className = 'fr-start'; ov.hidden = true; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', 'New game');
    let mode = window.__sys && __sys().creative ? 'unlimited' : 'normal', star = 'find', goals = true;
    const slots = [{ type: 'rocky', balanced: false, size: 'medium', moons: 0 }, { type: 'water', balanced: true, size: 'medium', moons: 1 }, { type: 'rocky', balanced: false, size: 'small', moons: 0 }];
    let name = ''; try { name = localStorage.getItem('spore2.player') || ''; } catch (e) {}
    const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    let watch, recoveryShown = false;
    const scanned = () => window.Saves?.scanned?.() === true;
    const holding = () => !!window.Saves?.holding?.();
    function syncHold() {
      const held = scanned() && holding(), panel = ov.querySelector('.fr-resume');
      if (!panel) return;
      panel.hidden = !held;
      const start = ov.querySelector('[data-act=start]');
      if ((scanned() || !holding()) && start.textContent === 'Checking saves…') start.textContent = 'Start';
      if (held && !recoveryShown && !ov.hidden) {
        recoveryShown = true;
        panel.querySelector('[data-act=saves]').focus({preventScroll:true});
      }
      if (!held) {
        if (window.Saves?.holding && !holding()) clearInterval(watch);
        confirmNew(false);
      }
      const info = document.querySelector('#svslots [data-slot="auto"] .sv-info small');
      const canLoad = document.querySelector('#svslots [data-slot="auto"] [data-sv="load"]:enabled');
      const hint = held && info && canLoad ? info.textContent : '';
      const label = panel.querySelector('small');
      if (label.textContent !== hint) label.textContent = hint;
    }
    function confirmNew(on) {
      if (ov.classList.contains('confirm-new') === on) return;
      ov.classList.toggle('confirm-new', on);
      ov.setAttribute('aria-label', on ? 'Start a new game?' : 'New game');
      ov.querySelector('.fr-replace').hidden = !on;
      ov.querySelector('[data-act="' + (on ? 'cancel' : 'start') + '"]').focus();
    }
    function render() {
      ov.innerHTML = `<div class="fr-startcard"><section class="fr-resume" hidden>
        <h2>Autosave is paused</h2><small></small>
        <p>Check your saves before starting over. A new game can replace this device’s autosave.</p>
        <button type="button" data-act="saves">Review saves</button>
        <button type="button" data-act="setup">Set up a new game</button>
      </section>
      <section class="fr-replace" aria-labelledby="fr-replace-title" hidden><h2 id="fr-replace-title">Start a new game?</h2>
        <p>If you have an autosaved world, it stays saved until the new game’s first autosave replaces it. Starting a new game does not save it immediately.</p>
        <button type="button" data-act="cancel">Cancel</button>
        <button type="button" data-act="replace">Start and allow replacement</button>
      </section>
      <h2 class="fr-new-title">New game</h2><div>
        <h3>Player name</h3><input type="text" id="stname" maxlength="40" placeholder="Insert the name here..." value="${esc(name)}" autocomplete="off">
        <h3>Game mode</h3><div class="fr-big"><button type="button" data-mode="normal" aria-pressed="${mode === 'normal'}">Normal</button><button type="button" data-mode="unlimited" aria-pressed="${mode === 'unlimited'}">Unlimited</button></div>
        <p class="fr-explain">${mode === 'unlimited' ? 'For experienced players. Unlimited energy, all powers unlocked.<em>Shown as ∞ in the energy bar.</em>' : 'Energy builds up over time and pays for powers, claims and designs. Unlock powers as you go.'}</p>
        <h3>Goals</h3><div class="fr-big"><button type="button" data-goals="1" aria-pressed="${goals}">Show goals</button><button type="button" data-goals="0" aria-pressed="${!goals}">No goals</button></div>
        <p class="fr-explain">${goals ? 'Optional milestones in six paths (Create, Evolve, Civilise, Survive, Experiment, Chaos). They never change the world.' : 'A pure sandbox. Goals can be switched on later in the Game panel.'}</p>
        <h3>Star system</h3><div class="fr-big"><button type="button" data-star="find" aria-pressed="${star === 'find'}">Find a star</button><button type="button" data-star="custom" aria-pressed="${star === 'custom'}">Create custom star system</button></div>
        <p class="fr-explain">${star === 'find' ? 'A random star with four to six planets; one is ready for life.' : 'Set up each orbit on the right, nearest the star first. Your home world is the first balanced world with water.'}</p>
      </div>${star === 'custom' ? '<div class="fr-builder">' : '<div class="fr-builder" hidden>'}<h3 style="margin-top:0">Create custom star system</h3><svg class="fr-orbits" viewBox="0 0 300 54" aria-hidden="true">${orbitsSvg()}</svg>
        ${slots.map((q, i) => `<div class="fr-slot" data-slot="${i}"><b>Orbit ${i + 1}</b>
          <select data-k="type" aria-label="Orbit ${i + 1}: kind"><option value="rocky"${q.type === 'rocky' ? ' selected' : ''}>Rocky planet</option><option value="water"${q.type === 'water' ? ' selected' : ''}>Planet with water</option></select>
          <select data-k="balanced" aria-label="Orbit ${i + 1}: balance"><option value="1"${q.balanced ? ' selected' : ''}>Balanced</option><option value="0"${!q.balanced ? ' selected' : ''}>Unbalanced</option></select>
          <select data-k="size" aria-label="Orbit ${i + 1}: size"><option value="small"${q.size === 'small' ? ' selected' : ''}>Small</option><option value="medium"${q.size === 'medium' ? ' selected' : ''}>Medium</option><option value="big"${q.size === 'big' ? ' selected' : ''}>Big</option></select>
          <select data-k="moons" aria-label="Orbit ${i + 1}: moons"><option value="0"${q.moons == 0 ? ' selected' : ''}>No moon</option><option value="1"${q.moons == 1 ? ' selected' : ''}>1 moon</option><option value="2"${q.moons == 2 ? ' selected' : ''}>2 moons</option></select></div>`).join('')}
        <div class="fr-slotbtns"><button type="button" data-slots="-1"${slots.length <= 1 ? ' disabled' : ''}>− Orbit</button><button type="button" data-slots="1"${slots.length >= 6 ? ' disabled' : ''}>+ Orbit</button></div>
        ${slots.some(q => q.size === 'big') ? '<p class="fr-perf">Big planets are slower to simulate on a phone.</p>' : ''}
      </div><div class="fr-starfoot"><button type="button" data-act="back">Back</button><button type="button" data-act="loadworld">Load a world…</button><button type="button" data-act="start" class="go">Start</button></div></div>`;
      syncHold();
    }
    function orbitsSvg() { const n = slots.length; let s = '<circle cx="-30" cy="27" r="48" fill="#f5d02a"/>'; for (let i = 0; i < n; i++) { const x = 40 + i * (240 / Math.max(1, n - 1 || 1)); s += `<path d="M${x} 0 Q${x + 14} 27 ${x} 54" stroke="#c9b9a8" fill="none" stroke-width="1"/>`; const q = slots[i], r = q.size === 'small' ? 5 : q.size === 'big' ? 10 : 7.5; s += `<circle cx="${x + 6}" cy="27" r="${r}" fill="${q.type === 'water' ? '#4a8fd0' : '#b98a5a'}" stroke="${q.balanced ? '#7fe08a' : '#ff8a7a'}" stroke-width="1.6"/>`; for (let m = 0; m < q.moons; m++) s += `<circle cx="${x + 6 + r + 4}" cy="${27 - r - 2 + m * 8}" r="2" fill="#ddd"/>`; } return s; }
    ov.addEventListener('input', e => { if (e.target.id === 'stname') name = e.target.value; });
    ov.addEventListener('change', e => { const sl = e.target.closest('[data-slot]'); if (!sl) return; const q = slots[+sl.dataset.slot], k = e.target.dataset.k; q[k] = k === 'balanced' ? e.target.value === '1' : k === 'moons' ? +e.target.value : e.target.value; render(); });
    ov.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.mode) { mode = b.dataset.mode; render(); }
      else if (b.dataset.goals) { goals = b.dataset.goals === '1'; render(); }
      else if (b.dataset.star) { star = b.dataset.star; render(); }
      else if (b.dataset.slots) { if (+b.dataset.slots > 0 && slots.length < 6) slots.push({ type: 'rocky', balanced: false, size: 'medium', moons: 0 }); else if (+b.dataset.slots < 0 && slots.length > 1) slots.pop(); render(); }
      else if (b.dataset.act === 'saves') {
        close();
        if (window.__sheet) __sheet('game', true);
        else document.querySelector('#tabs [data-tab="game"]').click();
        const slots = $('svslots');
        if (slots) {
          slots.scrollIntoView({block:'start'});
          const load = slots.querySelector('[data-slot="auto"][data-sv="load"]:enabled, [data-sv="load"]:enabled');
          if (load) load.focus();
        }
      }
      else if (b.dataset.act === 'setup') { ov.querySelector('.fr-new-title').scrollIntoView(); $('stname').focus(); }
      else if (b.dataset.act === 'cancel') confirmNew(false);
      else if (b.dataset.act === 'back') close();
      else if (b.dataset.act === 'loadworld') { close(); const t = document.querySelector('#tabs [data-tab="game"]'); if (t && t.getAttribute('aria-selected') !== 'true') t.click(); const imp = $('svimport'); if (imp) { imp.click(); setTimeout(() => { const box = $('svimp'); if (box) box.scrollIntoView({ block: 'nearest' }); }, 60); } } /* build 53: a saved world or a world file, from the start screen */
      else if (b.dataset.act === 'start' || b.dataset.act === 'replace') {
        if (b.dataset.act === 'start' && holding() && window.Saves?.scanned && !scanned()) {
          b.textContent = 'Checking saves…';
          return;
        }
        if (b.dataset.act === 'start' && holding()) { confirmNew(true); return; }
        if (b.dataset.act === 'replace' && (!holding() || !ov.classList.contains('confirm-new'))) { confirmNew(false); return; }
        close(); try { localStorage.setItem('spore2.started', '1'); } catch (er) {} if (window.Goals) Goals.reset(goals); window.__newGame({ mode, name: name.trim(), custom: star === 'custom' ? slots.map(q => Object.assign({}, q)) : null }); }
    });
    function open() {
      clearInterval(watch);
      recoveryShown = false;
      ov.classList.remove('confirm-new');
      ov.setAttribute('aria-label','New game');
      mode = __sys().creative ? 'unlimited' : 'normal';
      render();
      ov.hidden = false;
      if (window.__sheet) __sheet(null);
      ov.scrollTop = 0;
      syncHold();
      if (!window.Saves?.holding || holding()) watch = setInterval(syncHold, 250);
      if (!recoveryShown) {
        const target = innerWidth > 700 && innerHeight > 520 ? $('stname') : ov.querySelector('[data-mode][aria-pressed=true]');
        target.focus({preventScroll:true});
      }
    }
    function close() { clearInterval(watch); ov.hidden = true; try { localStorage.setItem('spore2.started', '1'); } catch (e) {} }
    window.__startScreen = { open, close };
    stage.appendChild(ov);
    // a "New game…" button at the top of the Game panel
    const game = document.querySelector('[data-tabpanel="game"]'), box = document.createElement('div'); box.className = 'ctl';
    box.innerHTML = '<h2>New game</h2><p class="note">A new star system from the start screen: a random star or one you set up orbit by orbit.</p><div class="row"><button type="button" id="newgame">New game…</button></div>';
    game.insertBefore(box, game.firstChild); $('newgame').addEventListener('click', open);
    let seen = false; try { seen = !!localStorage.getItem('spore2.started'); } catch (e) { seen = true; }
    if (!seen && !/[?&]nostart\b/.test(location.search)) open();
  }
})();
