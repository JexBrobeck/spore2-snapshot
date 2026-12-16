/* Spore 2: the screen frame (build 45).
 * The map fills the screen, as in Planetary Life, and the controls sit over its edges:
 *   top    — energy, year, time controls, deep time, where you are, event banners
 *   right  — zoom, layers (two wide), the minimap in the corner
 *   left   — the map tools as an icon column
 *   bottom — the tile / organism card; panels open as a sheet (half the screen on a phone, a side panel on a wide screen)
 * Every control keeps its id and its old handler: this file only moves elements and adds a few small helpers.
 * Switch off with ?frame=0 (the old scrolling layout). */
(function () {
  'use strict';
  if (/[?&]frame=0\b/.test(location.search)) return;
  const $ = id => document.getElementById(id), el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h !== undefined) e.innerHTML = h; return e; };
  const cv = $('map'); if (!cv) return;
  document.body.classList.add('framed'); // the layout changes at once (no jump after the climate settles); the controls move in once the game has booted
  /* PHONE-FIT-001 / PF-05: a touch that travelled 10 px or more is a pan, not a tap, even on the browsers that send no
     pointermove while the gesture is being handled (the Owner's iPhone). The lift is stopped before the map's own tap
     handler sees it; the moves themselves still pan, and a still tap (<10 px) is untouched.
     A10 correction: the travel is the greatest distance reached at any point, not only where the finger ended. A pan that
     comes back to its starting point would otherwise be read as a still tap and would select, and would unfold the card. */
  let panStart = null;
  document.addEventListener('pointerdown', ev => { if (ev.pointerType === 'mouse' || !ev.target.closest) return; if (ev.target.closest('#map')) panStart = { x: ev.clientX, y: ev.clientY, id: ev.pointerId, travel: 0 }; }, true);
  document.addEventListener('pointermove', ev => { if (!panStart || ev.pointerId !== panStart.id) return; panStart.travel = Math.max(panStart.travel || 0, Math.hypot(ev.clientX - panStart.x, ev.clientY - panStart.y)); }, true);
  document.addEventListener('pointerup', ev => { if (!panStart || ev.pointerId !== panStart.id) return; const moved = Math.hypot(ev.clientX - panStart.x, ev.clientY - panStart.y) >= 10 || (panStart.travel || 0) >= 10; panStart = null; if (moved) { /* let the map drop the finger first, then keep the lift from becoming a tap */ try { ev.target.dispatchEvent(new PointerEvent('pointercancel', { pointerId: ev.pointerId, bubbles: true, cancelable: true, clientX: ev.clientX, clientY: ev.clientY })); } catch (e) {} ev.stopPropagation(); ev.preventDefault(); } }, true);
  document.addEventListener('pointercancel', () => { panStart = null; }, true);
  (function wait() { if (window.__sys && window.__planet && document.getElementById('splash').hidden) build(); else setTimeout(wait, 50); })();
  function build() {

  // ---------- the stage: the map fills the screen ----------
  const stage = el('div'); stage.id = 'stage';
  const mapwrap = cv.parentElement; mapwrap.parentElement.insertBefore(stage, mapwrap); stage.appendChild(mapwrap);

  /* With object-fit: contain the picture may sit inside a larger box; every pointer handler asks the canvas for its rectangle,
     so the canvas answers with the picture's own rectangle and all the old code keeps working unchanged. */
  const rawRect = Element.prototype.getBoundingClientRect;
  cv.getBoundingClientRect = function () {
    const r = rawRect.call(this), ar = this.width / this.height, br = r.width / Math.max(1, r.height);
    if (Math.abs(ar - br) < 0.01) return r;
    let w = r.width, h = r.height; if (br > ar) w = h * ar; else h = w / ar;
    const left = r.left + (r.width - w) / 2, top = r.top + (r.height - h) / 2;
    return { left, top, width: w, height: h, right: left + w, bottom: top + h, x: left, y: top, toJSON() { return this; } };
  };
  const FILL = { surface: 1, globe: 1, system: 1, ground: 1 };
  /* UX01-F3-F13: the viewport owns "phone" (the director's rule), so one media query decides the shell and the fill alike:
     a short stage, a sheet-open phone and a portrait phone all agree, and a desktop at any height does not. */
  const PHONE_MQ = window.matchMedia('(max-width: 520px), (max-height: 520px)');
  let lastKey = '';
  function fit() {
    const v = __sys().view, r = rawRect.call(stage);
    let w, h;
    /* UX01-F3: on a phone the close-up and the cell stage fill the stage instead of a 2:1 band. The field keeps its own
       scale and is centred (closeview.js), so nothing is stretched or cropped, and a wide screen keeps the 2:1 picture. */
    const phoneFill = (v === 'close' || v === 'cells') && PHONE_MQ.matches;
    if (FILL[v] || phoneFill) { let d = Math.min(2, window.devicePixelRatio || 1); const px = r.width * r.height * d * d; if (px > 900000) d *= Math.sqrt(900000 / px); w = Math.max(200, Math.round(r.width * d)); h = Math.max(150, Math.round(r.height * d)); }
    else { w = 864; h = 432; } // town and battle, and a wide screen's close-up and cells, keep their own 2:1 picture, letterboxed
    const key = w + 'x' + h;
    if (key === lastKey) return; lastKey = key;
    cv.width = w; cv.height = h;
    if (window.__camGo) __camGo(); if (window.__draw) __draw();
  }
  window.__fit = fit;
  new ResizeObserver(() => fit()).observe(stage);
  window.__onView = v => { fit(); stage.dataset.view = v; legendMode(); if (window.__sideViewHook) window.__sideViewHook(v); };

  // ---------- top: status, time, banners ----------
  const top = el('div', 'fr-top'); stage.appendChild(top);
  const left = el('div', 'fr-status'); top.appendChild(left);
  left.appendChild($('hud'));
  const hdr = document.querySelector('main > header'); if (hdr) {
    left.appendChild(hdr);
    const title = hdr.querySelector('h1');
    if (title?.firstChild?.nodeType === 3) {
      const wide = matchMedia('(min-width: 900px) and (min-height: 521px)');
      const label = title.firstChild, original = label.textContent;
      const refresh = () => { label.textContent = wide.matches ? 'World status ' : original; };
      wide.addEventListener('change',refresh);
      refresh();
    }
  }
  const mid = el('div', 'fr-time'); top.appendChild(mid);
  mid.appendChild($('play')); mid.appendChild($('fast')); $('fast').hidden = true; // the old button stays for code that clicks it; the speed menu replaces it on screen
  // speed menu: x1 (12 s a year), x4, x16, x64 — one clock for every device (build 52)
  const spd = el('div', 'fr-speed'); spd.setAttribute('role', 'group'); spd.setAttribute('aria-label', 'Speed');
  spd.innerHTML = [1, 4, 16, 64].map(x => `<button type="button" data-x="${x}" aria-pressed="${x === 1}" aria-label="Speed ×${x}">×${x}</button>`).join('');
  spd.addEventListener('click', e => { const b = e.target.closest('[data-x]'); if (b && window.__setSpeed) __setSpeed(+b.dataset.x); });
  window.__onSpeed = x => { for (const b of spd.children) b.setAttribute('aria-pressed', String(+b.dataset.x === x)); };
  mid.appendChild(spd);
  // deep time: one button that steps through Off, 100, 10,000, 1 million (the old buttons stay, hidden, and do the work)
  const geoRow = $('geoRow'), dt = el('button', 'fr-dt'); dt.id = 'frdt'; dt.type = 'button';
  const geoBtns = () => [...geoRow.querySelectorAll('button[data-g]')];
  const dtLabel = () => { const b = geoBtns().find(x => x.getAttribute('aria-pressed') === 'true'); const t = b ? b.textContent.trim() : 'Off'; dt.innerHTML = '<small>Deep time</small>' + (t === 'Off' ? 'Off' : t + ' yr per step'); dt.setAttribute('aria-label', 'Deep time: ' + (t === 'Off' ? 'off' : t + ' years per step') + '. Tap for the next speed.'); };
  dt.addEventListener('click', () => { const bs = geoBtns(), i = bs.findIndex(x => x.getAttribute('aria-pressed') === 'true'); const nb = bs[(i + 1) % bs.length]; setTimeout(() => { nb.click(); dtLabel(); }, 0); /* deferred: the tap's own repeat click is dropped first, so a nested click would be swallowed */ });
  new MutationObserver(dtLabel).observe(geoRow, { subtree: true, attributes: true, attributeFilter: ['aria-pressed'] }); dtLabel();
  mid.appendChild(dt);
  // the speed actually reached, and a warning when the device can't keep up (never pretend)
  const rate = el('div', 'fr-rate'); rate.setAttribute('role', 'status'); rate.setAttribute('aria-live', 'off');   mid.appendChild(rate);
  /* PHONE-FIT-001: on a phone the clock folds to one row. Play/Pause, the current speed and the Deep-time state stay
     readable and tappable; the full speed menu and the readout expand from the same row. The choice survives a reload. */
  const xcyc = el('button', 'fr-xcyc'); xcyc.type = 'button';
  const speedNow = () => { const b = spd.querySelector('[data-x][aria-pressed="true"]'); return b ? b.dataset.x : '1'; };
  const labelX = () => { xcyc.textContent = '×' + speedNow(); xcyc.setAttribute('aria-label', 'Speed ×' + speedNow() + '. Tap to change.'); };
  xcyc.addEventListener('click', () => { const xs = [1, 4, 16, 64], i = xs.indexOf(+speedNow()); const nb = spd.querySelector(`[data-x="${xs[(i + 1) % xs.length]}"]`); if (nb) setTimeout(() => { nb.click(); labelX(); }, 0); });
  new MutationObserver(labelX).observe(spd, { subtree: true, attributes: true, attributeFilter: ['aria-pressed'] });
  mid.insertBefore(xcyc, spd); labelX();
  const tc = el('button', 'fr-tc'); tc.type = 'button';
  const setCollapsed = c => { stage.classList.toggle('time-collapsed', c); tc.textContent = c ? '⌄' : '⌃'; tc.setAttribute('aria-label', c ? 'Show all clock controls' : 'Fold the clock controls'); tc.setAttribute('aria-expanded', String(!c)); try { localStorage.setItem('spore2time', c ? '1' : '0'); } catch (e) {} };
  /* UX01-F5: the clock's default follows the same rule as the shell, so a short stage folds it too unless the player set it */
  const smallStage = () => window.innerWidth <= 520 || window.innerHeight <= 520;
  let timeCollapsed = false; try { const v = localStorage.getItem('spore2time'); timeCollapsed = v === null ? smallStage() : v === '1'; } catch (e) { timeCollapsed = smallStage(); }
  setCollapsed(timeCollapsed);
  tc.addEventListener('click', () => setCollapsed(!stage.classList.contains('time-collapsed')));
  mid.appendChild(tc);
  const totals = el('div', 'ls-clock-totals');
  const badge = el('div', 'fr-pausebadge'); badge.hidden = true; stage.appendChild(badge);
  const fingerBusy = () => !!(window.__fingerBusy && window.__fingerBusy());
  setInterval(() => {
    if (fingerBusy()) return;
    const C = window.Clock, P = window.__planet; if (!C || !P) return; const v = __sys().view, playingNow = $('play').getAttribute('aria-pressed') === 'true';
    const cells = v === 'cells' && playingNow && typeof cellStage !== 'undefined' && cellStage;
    const cellLabel = cells ? 'Planet paused · Cells running' : 'Planet paused · Cells paused';
    const clockText = 'World year ' + Math.round(P.year).toLocaleString() +
      '\nGeological time elapsed ' + Math.round(P.geoYears || 0).toLocaleString() + ' years' +
      (v === 'cells' ? '\n' + cellLabel : '');
    if (totals.textContent !== clockText) totals.textContent = clockText;
    const waits = v === 'close' ? 'Planet paused while you watch' : v === 'cells' ? cellLabel : v === 'battle' ? 'Planet paused for the battle' : '';
    badge.hidden = !waits; badge.textContent = waits;
    if (!playingNow || waits) { rate.textContent = playingNow ? '' : 'Paused'; rate.className = 'fr-rate'; return; }
    const r = C.reached(), ypm = C.yearsPerMinute(P.p.geo), yr = ypm >= 100 ? Math.round(ypm).toLocaleString() : ypm.toFixed(ypm < 10 ? 1 : 0);
    rate.textContent = `${yr} years a minute` + (r.behind ? ` · ×${C.speed} asked, ×${r.x.toFixed(r.x < 10 ? 1 : 0)} reached: this device is behind` : '');
    rate.className = 'fr-rate' + (r.behind ? ' behind' : '');
  }, 700);
  const icons = el('div', 'fr-icons'); icons.setAttribute('role', 'tablist'); icons.setAttribute('aria-label', 'Panels'); top.appendChild(icons);
  const crumbs = $('crumbs'); stage.appendChild(crumbs); crumbs.classList.add('fr-crumbs');
  const banners = el('div', 'fr-banners'); banners.setAttribute('role', 'status'); banners.setAttribute('aria-live', 'polite'); stage.appendChild(banners);
  const adv = $('advice'); if (adv) { stage.appendChild(adv); adv.classList.add('fr-advice');
    /* PHONE-FIT-001 / PF-A1-A2: the Next card carries its own Why?, answering for the advice's subject, not the
       last event. Display only: the same Story sheet every other Why? opens. */
    const wa = el('button', 'fr-why fr-advice-why'); wa.type = 'button'; wa.textContent = 'Why?';
    wa.setAttribute('aria-label', 'Why this advice?');
    wa.addEventListener('click', ev => { ev.stopPropagation(); const t = ($('advicetext') || {}).textContent || ''; if (window.Story && t) Story.whyForText(t); });
    adv.appendChild(wa);
    /* T31 sweep NB2-SWEEP-1: the Next card carries its whole text (frontdoor.css CL-016 lifts the height clamp), so
       its height is not the 44 px the stylesheet assumes. The measured height is published as --advH and the tool rail
       starts where the card ends, so no line of the card is ever drawn under a tool. Hidden or empty, the card reads 0
       and the rail keeps the offset it always had. */
    const advH = () => { const h = Math.round(adv.getBoundingClientRect().height); stage.dataset.advH = String(h); stage.style.setProperty('--advH', Math.max(56, h) + 'px'); };
    try { new ResizeObserver(advH).observe(adv); } catch (e) {}
    advH(); }

  // ---------- VISUAL-005: the atlas rail — who controls time, and why ----------
  /* Read-only. Every fact comes from the controls that already own it: the play button, the deep-time row, the view and
     the clock's own reach, plus the save hold the loop sets. Nothing here changes the simulation, the scheduler or the
     clock, and no status is ever produced by simulating something that is not happening. */
  const rail = el('div', 'fr-atlas'); rail.setAttribute('role', 'status'); rail.setAttribute('aria-live', 'polite'); rail.setAttribute('aria-atomic', 'true');
  rail.innerHTML = '<b class="fr-atlas-state"></b><span class="fr-atlas-mm"></span>';
  left.appendChild(rail);
  const railState = rail.querySelector('.fr-atlas-state'), railMeta = rail.querySelector('.fr-atlas-mm');
  /* The real suspension conditions, in the loop's own terms (loop.js: battle, cells, close, pause, save hold). */
  const VIEW_PAUSE = { close: 'while you watch a close-up', cells: 'while the cell stage keeps its own time', battle: 'for the battle' };
  let railKey = '';
  function atlasState() {
    const play = $('play'), C = window.Clock;
    if (!play || !window.__planet) return null;
    const v = __sys().view, requested = play.getAttribute('aria-pressed') === 'true';
    const geo = [...$('geoRow').querySelectorAll('button[data-g]')].find(b => b.getAttribute('aria-pressed') === 'true');
    const deepTime = geo ? (+geo.dataset.g || 0) : 0;
    const reasons = [];                       // every reason the world is waiting, not just the first
    if (!requested) reasons.push('by you');
    if (VIEW_PAUSE[v]) reasons.push(VIEW_PAUSE[v]);
    if (window.__saveHold) reasons.push('while a save is written');
    const paused = reasons.length > 0;
    let behind = null;
    if (!paused && C && C.reached) { const r = C.reached(); if (r.behind) behind = { asked: C.speed, reached: r.x }; }
    return { state: paused ? 'World paused' : 'World running', paused: paused, reasons: reasons, deepTime: deepTime,
      behind: behind, requested: requested, view: v, saveHold: !!window.__saveHold, viewSuspend: !!VIEW_PAUSE[v] };
  }
  function paintAtlas() {
    const st = atlasState(); if (!st) return;
    const meta = [];
    if (st.deepTime) meta.push('deep time ' + (st.deepTime >= 1e6 ? '1 million' : st.deepTime.toLocaleString()) + ' yr a step');
    if (st.behind) meta.push('asked ×' + st.behind.asked + ', reaching ×' + Math.round(st.behind.reached) + ': this device is behind');
    const head = st.state + (st.reasons.length ? ' — ' + st.reasons.join(', ') : '');
    const full = head + (meta.length ? ' · ' + meta.join(' · ') : '');
    if (full === railKey) return; railKey = full;
    railState.textContent = head; railMeta.textContent = meta.join(' · ');
    rail.title = full; rail.dataset.paused = String(pausedOf(st));
    window.__atlasState = st;
  }
  const pausedOf = st => st.paused ? 1 : 0;
  setInterval(() => { if (!fingerBusy()) paintAtlas(); }, 800); paintAtlas();
  /* A save hold shorter than the 800 ms beat could pass unannounced. Watch the flag itself at 200 ms so a brief hold
     still produces one honest reading. The scheduler is untouched; a hold shorter than this watch can still be missed,
     which is recorded as a presentation limitation rather than papered over. */
  let holdSeen = !!window.__saveHold;
  setInterval(() => { if (fingerBusy()) return; const h = !!window.__saveHold; if (h !== holdSeen) { holdSeen = h; paintAtlas(); } }, 200);
  // the rail may make the top bar taller than the fixed offsets the floating cards assume: tell them how much
  function syncTop() { const base = innerWidth >= 900 ? 56 : 168; const extra = Math.max(0, Math.round(rawRect.call(top).height + 10 - base)); if (stage.style.getPropertyValue('--st') !== extra + 'px') stage.style.setProperty('--st', extra + 'px'); }
  new ResizeObserver(syncTop).observe(top); syncTop();

  // ---------- VISUAL-005: an armed tool is a world-changing state, so it says so and can be put down ----------
  /* Every supported tool carries data-tool, including the designer's "set it down" button outside #tools, so the
     authoritative armed state is read from the document rather than from one container. */
  const ARM_TEXT = {
    raise: 'tap the land to lift it', lower: 'tap the land to sink it',
    moveland: 'pick a tile, then tap where it goes', quake: 'tap the map to shake it',
    comet: 'tap the map to strike it', dust: 'tap the map to clear the air',
    sow: 'tap the land to sow', moveplants: 'pick a plant, then tap where it goes',
    kill: 'tap the land to wipe a species out', omen: 'tap a settlement to send an omen',
    dream: 'tap a settlement to send a dream', artifact: 'tap the land to set it down',
    remove: 'tap near the artifact to remove it', design: 'tap the land to set the new species down'
  };
  const arm = el('div', 'fr-arm'); arm.hidden = true; arm.setAttribute('role', 'status'); arm.setAttribute('aria-live', 'polite');
  arm.innerHTML = '<span class="fr-arm-dot" aria-hidden="true"></span><span class="fr-arm-t"></span><button type="button" class="fr-arm-x">Cancel</button>';
  mid.appendChild(arm); // beside the clock: intervention state belongs with time authority, and it covers neither map nor card
  const armText = arm.querySelector('.fr-arm-t');
  function armedBtn() {
    /* Armed is a state of the world-changing selection, not of layout: a tool stays armed even while its panel is closed,
       so the notice must not depend on the button being on screen. */
    const all = [...document.querySelectorAll('[data-tool][aria-pressed="true"]')];
    return all.find(b => b.dataset.tool !== 'inspect' && !b.hidden) || null;
  }
  /* Tools whose effect is completed by a second tap. Cancelling after the first tap prevents the remaining action but
     cannot undo what the first tap already committed, and the notice says so rather than implying a rollback. */
  const TWO_STAGE = { moveland: 'land move', moveplants: 'plant move' };
  function armInfo() {
    const b = armedBtn(); if (!b) return null;
    const t = b.dataset.tool, label = (b.getAttribute('aria-label') || b.textContent || t).replace(/:.*$/, '').replace(/ then tap land/i, '').trim();
    const stage = TWO_STAGE[t] || null;
    const note = stage ? ' Cancelling now stops the remaining tap; it cannot undo a ' + stage + ' already made.' : '';
    return { tool: t, label: label, target: ARM_TEXT[t] || 'tap the map', twoStage: !!stage,
      text: label + ' is armed: the next tap changes the world.' + note };
  }
  function paintArm() {
    const a = armInfo(); arm.hidden = !a;
    /* A-3: the notice names the tool but is NOT a tool control. It used to carry data-tool, so a tap on Cancel — or
       anywhere on the notice — bubbled to powers.js's document handler and re-armed the very tool it was disarming. */
    if (a) { armText.textContent = a.text; arm.dataset.armed = a.tool; delete arm.dataset.tool;
      arm.querySelector('.fr-arm-x').setAttribute('aria-label', 'Cancel ' + a.label + (a.twoStage ? ': stops the remaining tap' : '') + ' (Escape)'); }
    stage.classList.toggle('armed', !!a);
    window.__atlasArm = a;
  }
  // Cancel presses the existing tool button, which is what disarms it; no new effect is invented here
  arm.querySelector('.fr-arm-x').addEventListener('click', ev => { ev.stopPropagation(); ev.preventDefault(); const b = armedBtn(); if (b) b.click(); paintArm(); });
  /* A document-wide attribute observer fires on every simulation-driven DOM change; instead the armed state is read
     after a real tool click and on the same 800 ms beat as the rail. Cheap, and it cannot saturate the page. */
  document.addEventListener('click', ev => { if (ev.target.closest && ev.target.closest('[data-tool]')) setTimeout(paintArm, 0); }, true);
  setInterval(() => { if (!fingerBusy()) paintArm(); }, 800);
  paintArm();

  // ---------- right: zoom, layers, minimap ----------
  const right = el('div', 'fr-right'); stage.appendChild(right);
  right.appendChild($('camctl'));
  const layBtn = el('button', 'fr-laybtn'); layBtn.type = 'button'; layBtn.setAttribute('aria-expanded', 'false'); right.appendChild(layBtn);
  const layBox = el('div', 'fr-layers'); layBox.hidden = true; right.appendChild(layBox);
  layBox.appendChild($('layergroups')); layBox.appendChild($('layers'));
  const layName = () => { const b = document.querySelector('#layers button[aria-pressed="true"]'); layBtn.innerHTML = '<small>Layer</small>' + (b ? b.textContent : 'Biomes'); };
  layBtn.addEventListener('click', () => { layBox.hidden = !layBox.hidden; layBtn.setAttribute('aria-expanded', String(!layBox.hidden)); });
  new MutationObserver(layName).observe($('layers'), { subtree: true, childList: true, attributes: true, attributeFilter: ['aria-pressed'] }); layName();
  $('layers').addEventListener('click', e => { if (e.target.closest('button') && innerWidth < 700) { layBox.hidden = true; layBtn.setAttribute('aria-expanded', 'false'); } });
  const mini = el('canvas', 'fr-mini'); mini.width = 144; mini.height = 72; mini.id = 'minimap'; mini.setAttribute('aria-label', 'Minimap: the whole planet in the current layer. Tap to fly there.'); stage.appendChild(mini);
  const mctx = mini.getContext('2d');
  function drawMini() {
    const s = __sys(); mini.hidden = !(s.view === 'surface' || s.view === 'globe'); if (mini.hidden) return;
    const off = window.__off && __off(); if (!off) return; mctx.imageSmoothingEnabled = false; mctx.drawImage(off, 0, 0, mini.width, mini.height);
    const P = window.__planet, c = window.__cam; if (!P || !c) return;
    if (s.view === 'surface') { const sc = Math.max(cv.width / P.W, cv.height / P.H) * c.z, vw = cv.width / sc, vh = cv.height / sc, k = mini.width / P.W;
      mctx.strokeStyle = '#fff'; mctx.lineWidth = 1.5; for (const o of [-P.W, 0, P.W]) mctx.strokeRect((c.cx - vw / 2 + o) * k, (c.cy - vh / 2) * k, vw * k, vh * k); }
    else { const lon = (((s.glon / Math.PI + 1) / 2) % 1 + 1) % 1, lat = s.glat || 0; mctx.strokeStyle = '#fff'; mctx.lineWidth = 1.5; mctx.beginPath(); mctx.arc(lon * mini.width, (0.5 - lat / Math.PI) * mini.height, 9, 0, 6.3); mctx.stroke(); }
  }
  mini.addEventListener('pointerdown', ev => { const r = mini.getBoundingClientRect(), P = window.__planet; if (!P || !window.__camFly) return; const i = Math.floor((ev.clientX - r.left) / r.width * P.W), j = Math.floor((ev.clientY - r.top) / r.height * P.H); const k = Math.max(0, Math.min(P.H - 1, j)) * P.W + ((i % P.W) + P.W) % P.W; if (__sys().view === 'surface') __camFly(k, window.__cam.tz); else if (window.__flyTo) __flyTo(k); });
  setInterval(() => { if (!fingerBusy() && !document.hidden) drawMini(); }, 600);

  // ---------- left: the map tools as an icon column ----------
  const ICON = {
    inspect: '<circle cx="10" cy="10" r="6"/><path d="M14.5 14.5 20 20"/>', raise: '<path d="M3 19 10 6l4 7 2-3 5 9z"/><path d="M12 3v4M10 5l2-2 2 2"/>', lower: '<path d="M3 9h18M5 13h14M8 17h8"/><path d="M12 2v5M10 5l2 2 2-2"/>',
    moveland: '<path d="M4 18 9 10l3 5 2-3 4 6z"/><path d="M14 5h7M18 2l3 3-3 3"/>', quake: '<path d="M2 12h4l2-6 3 12 3-9 2 5h6"/>', comet: '<circle cx="16" cy="8" r="3.5"/><path d="M13 11 4 20M11 9 5 15M15 13 9 19"/>',
    dust: '<path d="M3 8h11a3 3 0 1 0-3-3M3 13h15a3 3 0 1 1-3 3M3 18h7"/>', sow: '<path d="M12 21v-9"/><path d="M12 12c0-4 3-6 7-6 0 4-3 6-7 6zM12 14c0-3-2-5-6-5 0 3 2 5 6 5z"/>', moveplants: '<path d="M8 20v-7M8 13c0-3 2-5 5-5 0 3-2 5-5 5z"/><path d="M14 17h7M18 14l3 3-3 3"/>',
    kill: '<path d="M6 6l12 12M18 6 6 18"/>', omen: '<path d="M12 3l2.6 5.6 6 .7-4.5 4 1.3 6L12 16.4 6.6 19.3l1.3-6-4.5-4 6-.7z"/>', dream: '<path d="M15 3a8 8 0 1 0 6 13A7 7 0 0 1 15 3z"/>',
    artifact: '<path d="M12 2 20 9l-8 13L4 9z"/><path d="M4 9h16M12 2 9 9l3 13 3-13z"/>', remove: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>', design: '<path d="M12 21v-8M12 13c0-5 4-8 8-8 0 5-4 8-8 8z"/>'
  };
  const svg = p => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
  const toolCol = el('div', 'fr-tools'); toolCol.setAttribute('role', 'group'); toolCol.setAttribute('aria-label', 'Map tools'); stage.appendChild(toolCol);
  const toolCard = el('div', 'fr-toolcard'); toolCard.hidden = true; stage.appendChild(toolCard);
  const TIP = {
    inspect: ['Inspect', 'Tool', 'Tap to read a place'], raise: ['Raise land', 'Tool', 'Tap to lift the ground'], lower: ['Lower land', 'Tool', 'Tap to sink the ground'],
    moveland: ['Move land', 'Tool', 'Drag land to a new place'], quake: ['Earthquake', 'Tool', 'Shake the ground where you tap'], comet: ['Impact', 'Tool', 'Drop a meteor or comet'],
    dust: ['Remove dust', 'Tool', 'Clear dust from the air'], sow: ['Sow seeds', 'Tool', 'Plant a lineage where you tap'], moveplants: ['Move plants', 'Tool', 'Carry plants to a new place'],
    kill: ['Kill species', 'Tool', 'Remove one lineage (cannot be undone)'], omen: ['Send an omen', 'Power', 'Give a people a sign'], dream: ['Send a dream', 'Power', 'Give one person a dream'],
    artifact: ['Place artifact', 'Artifact', 'Set down an artifact'], remove: ['Remove artifact', 'Artifact', 'Take an artifact away']
  };
  let cardT = 0;
  for (const b of [...document.querySelectorAll('#tools button[data-tool]')]) {
    const t = b.dataset.tool, ic = el('button', 'fr-tool'); ic.type = 'button'; ic.dataset.ftool = t; ic.dataset.tool = t; /* the same control, wherever it is shown (LAYOUT-SHELL-001: its home in A is the Experiment tray) */ ic.innerHTML = svg(ICON[t] || ICON.inspect); ic.setAttribute('aria-label', (TIP[t] || [b.textContent])[0]); ic.title = (TIP[t] || [b.textContent])[0];
    const sync = () => { ic.setAttribute('aria-pressed', b.getAttribute('aria-pressed') || 'false'); ic.hidden = b.hidden || b.disabled && b.dataset.need && !b.title; ic.classList.toggle('locked', !!b.disabled); };
    new MutationObserver(sync).observe(b, { attributes: true }); sync();
    ic.addEventListener('click', ev => { ev.stopPropagation(); b.click(); const tp = TIP[t]; if (tp) { toolCard.innerHTML = `<b>${tp[0]}</b> <span class="tag tag-${tp[1].toLowerCase()}">${tp[1]}</span><br>${tp[2]}` + (b.disabled ? '<br><em>Locked: unlock it in Powers.</em>' : ''); toolCard.hidden = false; clearTimeout(cardT); const hideCard = () => { if (fingerBusy()) { cardT = setTimeout(hideCard, 300); return; } toolCard.hidden = true; }; cardT = setTimeout(hideCard, 3200); } });
    toolCol.appendChild(ic);
  }

  // ---------- bottom: the tile card, the organism card, the ask box ----------
  const bottom = el('div', 'fr-bottom'); stage.appendChild(bottom);
  for (const id of ['probe', 'orgcard', 'askbox']) { const e = $(id); if (e) bottom.appendChild(e); }
  const leg = $('legend'); if (leg) { stage.appendChild(leg); leg.classList.add('fr-legend'); }
  const legBtn = el('button', 'fr-legbtn', 'Key'); legBtn.type = 'button'; legBtn.setAttribute('aria-expanded', 'false'); stage.appendChild(legBtn);
  legBtn.addEventListener('click', () => { stage.classList.toggle('legend-open'); legBtn.setAttribute('aria-expanded', String(stage.classList.contains('legend-open'))); });
  function legendMode() { const v = __sys().view; stage.classList.toggle('sysview', v === 'system'); }
  /* PHONE-FIT-001: the view can change without __onView (a camera fly, a restored save), leaving the system-view
     class on a surface screen — which hides the tools and leaves a legend over the map. Keep the chrome in step. */
  setInterval(() => { if (fingerBusy()) return; try { const v = __sys().view; if (stage.dataset.view !== v) { stage.dataset.view = v; legendMode(); } } catch (e) {} }, 400);
  // a card that has nothing in it yet takes no room; a close button folds it away until the next tap on the map
  const probe = $('probe'), fold = el('button', 'fr-fold', '×'); fold.type = 'button'; fold.setAttribute('aria-label', 'Hide the card'); bottom.appendChild(fold);
  fold.addEventListener('click', () => { bottom.classList.add('folded'); });
  cv.addEventListener('pointerup', () => bottom.classList.remove('folded'));
  const probeEmpty = () => { const org = $('orgcard'), docked = org && org.parentElement !== bottom; bottom.classList.toggle('empty', (probe.hidden || !probe.querySelector('b')) && (docked || org.hidden) && ($('askbox') || { hidden: true }).hidden); }; // the organism card docks elsewhere (build 47)
  new MutationObserver(probeEmpty).observe(bottom, { subtree: true, childList: true, attributes: true, attributeFilter: ['hidden'] }); probeEmpty(); setInterval(() => { if (!fingerBusy()) probeEmpty(); }, 800);

  // ---------- panels: the old tabs become a sheet ----------
  const tabs = $('tabs'), sheet = el('section', 'fr-sheet'); sheet.id = 'sheet'; sheet.hidden = true;
  /* VISUAL-005 r2: a nonmodal dialog named by the panel's own title, focusable so opening it can move focus into it. */
  sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-modal', 'false'); sheet.setAttribute('tabindex', '-1');
  sheet.setAttribute('aria-labelledby', 'sheet-title');
  let sheetOpener = null;
  stage.appendChild(sheet);
  const sheetHead = el('div', 'fr-sheethead'), sheetTitle = el('h2'); sheetTitle.id = 'sheet-title', close = el('button', 'fr-close', '×'); close.type = 'button'; close.setAttribute('aria-label', 'Close the panel');
  sheetHead.appendChild(sheetTitle); sheetHead.appendChild(close); sheet.appendChild(sheetHead);
  const tabRow = el('div', 'ls-tabrow'); tabRow.setAttribute('role', 'tablist'); tabRow.setAttribute('aria-label', 'Panels'); sheet.appendChild(tabRow); /* the shell's panel strip; on a wide screen the icons stay in the top bar */
  const sheetBody = el('div', 'fr-sheetbody'); sheet.appendChild(sheetBody);
  for (const p of [...document.querySelectorAll('[data-tabpanel]')]) sheetBody.appendChild(p);
  // the view buttons and the finder have a home in the panels: views at the top of Game, the finder at the top of Peoples
  const game = document.querySelector('[data-tabpanel="game"]'), views = $('views'); if (game && views) { const box = el('div', 'ctl'); box.innerHTML = '<h2>Jump to</h2><p class="note">Zooming with the wheel or a pinch moves through these on its own; Cells is only here.</p>'; box.appendChild(views); game.insertBefore(box, game.firstChild); const g2 = el('div', 'ctl'); g2.hidden = true; g2.appendChild(geoRow); game.insertBefore(g2, box.nextSibling); /* build 80c: deep time is set from the button on the clock card only; its row stays here, hidden, and does the work */
    /* build 80b: temperatures in Celsius or Fahrenheit (units.js) */
    const g3 = el('div', 'ctl'); g3.innerHTML = '<h2>Temperature</h2><div class="row" role="group" aria-label="Temperature unit"><button type="button" data-unit="C">°C Celsius</button><button type="button" data-unit="F">°F Fahrenheit</button></div>';
    const cur = typeof Units !== 'undefined' ? Units.get() : 'C'; g3.querySelectorAll('[data-unit]').forEach(b => { b.setAttribute('aria-pressed', String(b.dataset.unit === cur)); b.addEventListener('click', () => { if (typeof Units !== 'undefined') Units.set(b.dataset.unit); }); });
    game.insertBefore(g3, g2.nextSibling);
    /* build 85: how strongly the peoples change the planet (mark.js) */
    const g4 = el('div', 'ctl'); g4.innerHTML = '<h2>Peoples\' mark on the planet</h2><div class="row" role="group" aria-label="How strongly peoples change the planet"><button type="button" data-mark="gentle">Gentle</button><button type="button" data-mark="strong">Strong</button></div><p class="note">Cleared forest, smoke and the rising sea. Strong makes each four times greater.</p>';
    const markSync = () => { const P = window.__planet; g4.querySelectorAll('[data-mark]').forEach(b => b.setAttribute('aria-pressed', String((b.dataset.mark === 'strong') === !!(P && P.markStrong)))); };
    g4.querySelectorAll('[data-mark]').forEach(b => b.addEventListener('click', () => { const P = window.__planet; if (!P) return; if (b.dataset.mark === 'strong') P.markStrong = true; else delete P.markStrong; markSync(); }));
    markSync(); window.__markSync = markSync; game.insertBefore(g4, g3.nextSibling);
    /* build 96: a voice of your own: an address that answers { dossier, question, prompt } with { answer } (kept in this browser only; no keys here) */
    const g5 = el('div', 'ctl'); g5.innerHTML = '<h2>Your AI voice</h2><p class="note">Optional. An address of your own that takes {dossier, question, prompt} and returns {answer}. Questions you type in the close-up also go there. Leave empty to use the built-in voice. Or use “Copy for my AI” and paste into any chat AI.</p><div class="row"><input id="voiceurl" type="url" placeholder="https://…" style="flex:1;min-width:0;padding:8px;border-radius:8px;border:1px solid var(--line);font:inherit"><button type="button" id="voicesave">Save</button></div>';
    game.insertBefore(g5, g4.nextSibling); const vi = g5.querySelector('#voiceurl'); try { vi.value = localStorage.getItem('spore2.voiceUrl') || ''; } catch (e) {}
    g5.querySelector('#voicesave').addEventListener('click', () => { try { const v = vi.value.trim(); if (v) localStorage.setItem('spore2.voiceUrl', v); else localStorage.removeItem('spore2.voiceUrl'); g5.querySelector('#voicesave').textContent = 'Saved'; setTimeout(() => (g5.querySelector('#voicesave').textContent = 'Save'), 1200); } catch (e) {} }); }
  const peo = document.querySelector('[data-tabpanel="peoples"]'), finder = document.querySelector('.finder'); if (peo && finder) peo.insertBefore(finder, peo.firstChild);
  const TAB_ICON = { tools: ICON.artifact, life: ICON.sow, planet: '<circle cx="12" cy="12" r="8"/><path d="M4 12h16M12 4c3 3 3 13 0 16M12 4c-3 3-3 13 0 16"/>', peoples: '<circle cx="8" cy="8" r="3"/><circle cx="16" cy="8" r="3"/><path d="M2 20c0-4 3-6 6-6s6 2 6 6M10 20c0-4 3-6 6-6s6 2 6 6"/>', powers: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>', game: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2"/>' };
  const tabBtns = [...tabs.querySelectorAll('[data-tab]')];
  // Reading a report ends editing. Closing Experiment alone still permits a map stroke.
  const restNotice = el('div', 'fr-rest-notice');
  restNotice.setAttribute('role', 'status');
  restNotice.style.cssText = 'position:fixed;top:calc(10px + env(safe-area-inset-top,0px));left:50%;transform:translateX(-50%);z-index:100000;pointer-events:none;background:#14282e;color:white;border-radius:14px;font:14px system-ui';
  document.body.appendChild(restNotice);
  let restTimer;
  function restInspect() {
    const a = armInfo();
    if (!a) return;
    arm.querySelector('.fr-arm-x').click();
    toolCard.hidden = true;
    restNotice.textContent = a.label + ' put away';
    restNotice.style.padding = '6px 12px';
    clearTimeout(restTimer);
    restTimer = setTimeout(() => { restNotice.textContent = ''; restNotice.style.padding = ''; }, 1800);
  }
  window.__restInspect = restInspect;
  let dismissField;
  function sheetOpen(t, keep) {
    const wasOpen = !sheet.hidden, hadFocus = sheet.contains(document.activeElement);
    /* LS-L09-A01: which panel is open has to be read before the lines below rewrite the strip and the sheet's own tab —
       after them no icon says "selected" and sheet.dataset.tab is "", so the panel could not be named any more. */
    const openTab = sheet.dataset.tab || '';
    const want = t && (keep || sheet.dataset.tab !== t) ? t : null;
    if (want) restInspect();
    if (want && dismissField) dismissField();
    if (want && !wasOpen) sheetOpener = document.activeElement; // where to put focus back when it closes
    for (const b of tabBtns) b.setAttribute('aria-selected', String(b.dataset.tab === want));
    for (const ic of icons.children) ic.setAttribute('aria-selected', String(ic.dataset.tab === want));
    for (const p of document.querySelectorAll('[data-tabpanel]')) p.hidden = p.dataset.tabpanel !== want;
    sheet.hidden = !want; sheet.dataset.tab = want || ''; stage.classList.toggle('sheet-open', !!want);
    if (window.__lsx) window.__lsx(want ? 'world' : null); /* one tray at a time (A2) */
    if (want) {
      const b = tabBtns.find(x => x.dataset.tab === want);
      sheetTitle.textContent = b ? b.textContent : want;   // the accessible name is the panel's own title
      if (sheet.classList.contains('ls-world')) sheet.setAttribute('aria-label', 'World: ' + sheetTitle.textContent); /* the tray's name, and the panel's */
      sheetBody.scrollTop = 0;
      if (want === 'peoples' && window.__peoples) __peoples(true);
      if (want === 'game' && window.__markSync) __markSync();
      /* Opening moves focus to the panel itself (its title is announced); switching panels while the reader is inside
         keeps their place instead of pulling focus on every change. */
      if (!wasOpen || !hadFocus) { try { sheet.focus({ preventScroll: true }); } catch (e) {} }
    } else {
      /* L-09: the control that opened the panel can sit inside the panel, and everything inside it is hidden the moment
         it closes. Focusing a hidden element leaves the reader on the body with nothing to tab from, so focus goes to a
         control that is still on screen. DIR-D215: the panel's own icon is named from the identity saved above (A01),
         every candidate is checked for real visibility and focusability (A02), and focus is proved by
         document.activeElement (A03) — a candidate that only swallows focus() is passed over, not trusted. */
      const canFocus = e => !!e && e.isConnected && e !== document.body && !e.disabled && e.tabIndex >= 0 &&
        !(e.closest && e.closest('[inert]')) && e.getClientRects().length > 0;
      const strip = icons ? [...icons.children] : [];
      const candidates = [
        sheetOpener,                                                       /* where the reader came from, if it survived */
        openTab ? strip.find(ic => ic.dataset.tab === openTab) : null,     /* the panel that just closed, by its saved name */
        ...strip,                                                          /* every icon in the strip, in order: it exists at every width */
        document.querySelector('.fr-railtoggle'),                         /* the phone rail's opener, when one is really shown */
        document.querySelector('[data-topline]')                          /* the step-2 shell: the World opener in the top line */
      ];
      sheetOpener = null;
      if (wasOpen) {
        for (const cand of candidates) {
          if (!canFocus(cand) || sheet.contains(cand)) continue;
          try { cand.focus({ preventScroll: true }); } catch (err) { /* the next candidate is tried below */ }
          if (document.activeElement === cand) break;                      /* A03: focus happened, not merely was asked for */
        }
      }
    }
  }
  window.__sheet = sheetOpen;
  for (const b of tabBtns) {
    const ic = el('button', 'fr-icon'); ic.type = 'button'; ic.dataset.tab = b.dataset.tab; ic.setAttribute('role', 'tab'); ic.setAttribute('aria-selected', 'false'); ic.setAttribute('aria-label', b.textContent); ic.title = b.textContent;
    ic.innerHTML = svg(TAB_ICON[b.dataset.tab] || ICON.inspect) + `<span>${b.textContent}</span>`;
    ic.addEventListener('click', () => { const wasOpen = !sheet.hidden; sheetOpen(ic.dataset.tab); if (!wasOpen && (!sheetOpener || sheetOpener === document.body)) sheetOpener = ic; }); icons.appendChild(ic);
    // the old tab buttons still work (other code clicks them): they open the sheet instead of a panel under the map
    b.addEventListener('click', ev => { ev.stopImmediatePropagation(); sheetOpen(b.dataset.tab); }, true);
  }
  close.addEventListener('click', () => sheetOpen(null));
  /* Escape always puts an armed operation down first — that is the world-changing state — and only then closes a panel.
     Both actions use the control that already owns them; nothing is invented here. */
  document.addEventListener('keydown', ev => {
    if (ev.key !== 'Escape') return;
    const b = armedBtn();
    if (b) { ev.preventDefault(); b.click(); paintArm(); return; }
    if (!sheet.hidden) { ev.preventDefault(); sheetOpen(null); }
  });
  tabs.hidden = true;
  // code that opens a panel by hand (the old openTab, the test hook) lands in the sheet
  const oldFor = window.__openTabFor; window.__openTabFor = sel => { const e = document.querySelector(sel), p = e && e.closest('[data-tabpanel]'); if (p && p.hidden) sheetOpen(p.dataset.tabpanel); else if (oldFor && !p) oldFor(sel); };
  const hud = $('hud'); if (hud) hud.addEventListener('click', ev => { ev.stopImmediatePropagation(); sheetOpen('powers'); }, true);
  for (const p of document.querySelectorAll('[data-tabpanel]')) p.hidden = true;
  // the game's own code shows a panel by un-hiding it (Evolve opens the designer, a town card opens Peoples): the sheet follows
  let syncing = false;
  new MutationObserver(() => { if (syncing) return; const shown = [...document.querySelectorAll('[data-tabpanel]')].find(p => !p.hidden); const t = shown ? shown.dataset.tabpanel : null; if (t && t !== sheet.dataset.tab) { syncing = true; sheetOpen(t, true); syncing = false; } else if (!t && sheet.dataset.tab) { syncing = true; sheetOpen(null); syncing = false; } })
    .observe(sheetBody, { subtree: true, attributes: true, attributeFilter: ['hidden'] });

  // ---------- event banners ----------
  let jPush = null; /* the phone shell's Journal takes a copy of each banner; set when the shell is built */
  /* DIR-D266 D: the subject is what the producer knows this banner is about — never a reading of its words. A world
     token travels with it, so a ledger id from one world is never resolved against another world's ledger. */
  const wOf = () => (window.Story && Story.worldOf ? Story.worldOf(window.__planet) : undefined);
  const queue = []; let showing = false, lastEv = null, lastStatT = null, lastStatYear = -1, lastSpecies = -1;
  let lastText = '', lastAt = 0;
  function banner(text, kind, sub, worldEvent = false) {
    /* the subject is taken once, when the banner is raised, and carried with it; it is the caller's, or none */
    const bsub = sub || null;
    const now = performance.now(); if (text === lastText && now - lastAt < 20000) return; lastText = text; lastAt = now; if (jPush) jPush(text, kind, bsub); /* A-6: the Journal is a projection of what was shown, kept in this page only */
    // Only passive world updates go straight to the desktop Journal.
    if (worldEvent && !PHONE_MQ.matches && innerWidth >= 900) return;
    if (queue.length > 2) queue.shift();
    queue.push({ text, kind, sub: bsub, lid: bsub && bsub.type === 'event' ? bsub.id : null }); if (!showing) { const kick = () => { if (fingerBusy()) { setTimeout(kick, 300); return; } if (!showing) nextBanner(); }; kick(); } }
  function nextBanner() { if (fingerBusy()) { setTimeout(nextBanner, 300); return; } const b = queue.shift(); if (!b) { showing = false; return; } showing = true; const d = el('div', 'fr-banner ' + (b.kind || '')); d.textContent = window.__tidy ? window.__tidy(b.text) : b.text; /* 1a-3: display copy only; b.text stays raw for the Why? lookup */ let hold = false;
    if (window.Story && b.kind !== 'info' && b.kind !== '' && b.kind !== 'goal') { const w = el('button', 'fr-why'); w.type = 'button'; w.textContent = 'Why?'; w.setAttribute('aria-label', 'Why? ' + b.text);
      w.addEventListener('click', () => { hold = true; if (b.sub) return Story.show(b.sub, b.text); if (b.lid !== undefined && b.lid !== null && Story.whyById) return Story.whyById(b.lid, b.text); return Story.showUnrecorded(b.text); });
      d.appendChild(w); d.classList.add('has-why'); } /* build 58: ask why */
    banners.appendChild(d); requestAnimationFrame(() => d.classList.add('in'));
    /* PHONE-FIT-001 / PF-F03: the fade is not the end. A finger that arrives during the 260 ms removal window must not
       lose the banner or have it replaced: the final removal and the next banner wait for the lift too. */
    const drop = () => { if (fingerBusy()) { setTimeout(drop, 200); return; } d.remove(); nextBanner(); };
    const dismiss = () => { if (fingerBusy()) { setTimeout(dismiss, 400); return; } d.classList.remove('in'); setTimeout(drop, 260); };
    setTimeout(dismiss, d.classList.contains('has-why') ? 5200 : 3400); }
  window.__banner = banner;
  /* PHONE-FIT-001: the bands below the clock are placed from its measured foot, not from a guessed constant, and the
     Next card steps down by the height of whatever toast is showing. */
  const topBar = document.querySelector('.fr-top');
  /* PF-F03: an observer write is a layout move like any other, so it waits for the lift (and runs once after it). */
  const whenFree = fn => { if (!fingerBusy()) return fn(); setTimeout(() => whenFree(fn), 300); };
  const placeBands = () => { if (topBar) whenFree(() => stage.style.setProperty('--bandTop', Math.round(topBar.getBoundingClientRect().bottom + 6) + 'px')); };
  if (topBar) { try { new ResizeObserver(placeBands).observe(topBar); } catch (e) {} placeBands(); }
  /* the toast's own height is a pure read of what is already drawn; writing it immediately keeps the Next card from
     sitting under a toast for a frame, which is a state the Owner sees. The band's own *position* still waits for the lift. */
  try { new ResizeObserver(() => stage.style.setProperty('--bannerH', banners.offsetHeight + 'px')).observe(banners); } catch (e) {}
  /* PF-A13 (DIR-D128): the crumb row's height is measured, not the constant it used to be placed by. At 430 the row
     is 32 px in Chromium but taller in WebKit, so a fixed 34 px put the toast 3 px over the row. This is a pure read of
     what is already drawn; the write is a band move, so it waits for the lift like the other band writes do. */
  const crumbBar = $('crumbs');
  const placeCrumb = () => { if (!crumbBar) return; const h = crumbBar.getClientRects().length ? crumbBar.getBoundingClientRect().height : 0; stage.style.setProperty('--crumbH', Math.round(h) + 'px'); };
  if (crumbBar) { try { new ResizeObserver(() => whenFree(placeCrumb)).observe(crumbBar); } catch (e) {} whenFree(placeCrumb); }
  /* P3: only when the Next card really is longer than its box does it advertise More (the card itself opens it). */
  const markAdvice = () => { if (adv) adv.classList.toggle('more', adv.scrollHeight > adv.clientHeight + 1); };
  if (adv) { try { new ResizeObserver(markAdvice).observe(adv); } catch (e) {} try { new MutationObserver(markAdvice).observe(adv, { subtree: true, childList: true, characterData: true }); } catch (e) {} markAdvice(); }
  const KIND = [[/\b(comet|meteor|struck|impact)/i, 'impact'], [/\b(volcan|erupt)/i, 'volcano'], [/quake/i, 'quake'], [/\b(wars?|siege|besieged|sacked|battle|fleet)\b/i, 'war'], [/\b(first settlement|settled|founded|a city|became a city)\b/i, 'folk'], [/\b(died out|extinct|wiped out)\b/i, 'loss'], [/\bnew (plant|animal|fung|species)|\bwas designed\b/i, 'life']];
  function watch() {
    const P = window.__planet; if (!P) return;
    const e = P.events && P.events[0];
    if (e && e !== lastEv) { if (lastEv !== null) { const fresh = []; for (const x of P.events) { if (x === lastEv) break; fresh.push(x); } for (const x of fresh.reverse()) { const k = KIND.find(y => y[0].test(x.text)); if (k) banner(x.text, k[1], null, true); } /* DIR-D266 D: a feed event carries no ledger id, so its banner says the cause was not recorded */ } lastEv = e; } // every event since the last look; only the big ones get a banner, the rest stay in the feed
    if (lastEv === null) lastEv = e || 0;
    // the global temperature: a banner when it has moved a whole degree since the last one
    const st = P.stats; if (st && isFinite(st.meanT)) { if (lastStatT === null) lastStatT = st.meanT; else if (Math.abs(st.meanT - lastStatT) >= 1) { banner(`The global temperature of the planet has ${st.meanT > lastStatT ? 'increased' : 'decreased'} to ${st.meanT.toFixed(1)} °C`, st.meanT > lastStatT ? 'warm' : 'cool', { type: 'climate', what: 'T', w: wOf() }, true); lastStatT = st.meanT; } }
    const nsp = (P.species || []).length + (P.animals || []).length + (P.fungi || []).length; if (lastSpecies >= 0 && nsp > lastSpecies + 2) banner(`${nsp - lastSpecies} new species have appeared`, 'life', null, true); if (P.year !== lastStatYear) { lastSpecies = nsp; lastStatYear = P.year; }
  }
  setInterval(() => { if (!fingerBusy() && !document.hidden) watch(); }, 700);
  // a new planet (or a loaded save) starts the watch afresh
  let lastPlanet = window.__planet; setInterval(() => { if (window.__planet !== lastPlanet) { lastPlanet = window.__planet; lastEv = null; lastStatT = null; lastSpecies = -1;
    /* DIR-D266 D: a replacement world starts with a clean Journal and an empty banner queue. Nothing shown or queued for
       the old world keeps an id that could resolve against the new world's ledger, where that number names another event. */
    jLog.length = 0; jSeeded = false; jSeen.clear(); jWorld = null; queue.length = 0; lastText = ''; if (dockBtns.journal) dockBtns.journal.dataset.dot = '0';
    if (openName() === 'journal' || historyPanel.contains(jList)) paintJournal(); } }, 1000);

  // ---------- LAYOUT-SHELL-001 step 2: the permanent screen, the dock and the trays ----------
  /* SPEC-PHONE-LAYOUT-003 A1–A2 on a phone (≤520 px): the planet, one top line, one dock, and one tray at a
     time. Everything else is transient. The hosts are the frame's own elements — each is moved into its tray on
     entering phone mode and put back exactly where it was on leaving it, so the wide layout is unchanged. */
  const LS_ICON = {
    time: '<circle cx="12" cy="12" r="8"/><path d="M12 7v5l3 2"/>',
    journal: '<path d="M5 4h9a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M8 8h6M8 12h6"/>',
    atlas: '<circle cx="12" cy="12" r="8"/><path d="M4 12h16M12 4c3 3 3 13 0 16M12 4c-3 3-3 13 0 16"/>',
    experiment: '<path d="M9 3h6M10 3v6l-4 8a2 2 0 0 0 2 3h8a2 2 0 0 0 2-3l-4-8V3"/><path d="M7.5 15h9"/>'
  };
  const traysEl = el('div', 'ls-trays'); stage.appendChild(traysEl);
  // R363. Keep repeated steering and selection taps clear of the Place tray.
  // The existing legend owns all actions. Only its phone container changes.
  const fieldView = v => v === 'close' || v === 'cells';
  const fieldButton = el('button', 'ls-field-button', 'Details');
  fieldButton.type = 'button';
  fieldButton.setAttribute('aria-controls','ls-field-panel');
  const fieldPanel = el('section','ls-field-panel');
  fieldPanel.id = 'ls-field-panel';
  fieldPanel.setAttribute('aria-label','Field details');
  fieldPanel.tabIndex = -1;
  stage.append(fieldButton,fieldPanel);
  function fieldOpen(open) {
    fieldPanel.hidden = !open;
    fieldButton.setAttribute('aria-expanded',String(open));
    if (open) { fieldPanel.scrollTop = 0; fieldPanel.focus({preventScroll:true}); }
  }
  fieldOpen(false);
  dismissField = () => fieldOpen(false);
  fieldButton.addEventListener('click', () => {
    if (!fieldPanel.hidden) { fieldOpen(false); return; }
    setTray(null);
    placeLegend();
    fieldOpen(true);
  });
  document.addEventListener('keydown', ev => {
    if (fieldPanel.hidden) return;
    if (ev.key === 'Escape') { fieldOpen(false); fieldButton.focus({preventScroll:true}); }
  });
  const TRAY = {};
  function mkTray(name, label) {
    const s = el('section', 'ls-tray'); s.dataset.tray = name; s.setAttribute('role', 'region'); s.tabIndex = -1; s.hidden = true;
    const head = el('div', 'ls-trayhead'), h = el('h2', '', label); h.id = 'ls-h-' + name;
    /* the tray's own name is the tray's name, not the text of everything inside it */
    s.setAttribute('aria-label', label);
    const grow = el('button', 'ls-grow', '⤢'); grow.type = 'button'; grow.setAttribute('aria-expanded', 'false'); grow.setAttribute('aria-label', 'Expand the ' + label.toLowerCase() + ' tray');
    const x = el('button', 'ls-x', '×'); x.type = 'button'; x.setAttribute('aria-label', 'Close the ' + label.toLowerCase() + ' tray');
    head.appendChild(h); head.appendChild(grow); head.appendChild(x);
    const body = el('div', 'ls-traybody'); body.id = 'ls-b-' + name;
    s.appendChild(head); s.appendChild(body); traysEl.appendChild(s);
    grow.addEventListener('click', () => { const on = s.classList.toggle('expanded'); grow.setAttribute('aria-expanded', String(on)); grow.setAttribute('aria-label', (on ? 'Shrink' : 'Expand') + ' the ' + label.toLowerCase() + ' tray'); });
    x.addEventListener('click', () => setTray(null));
    TRAY[name] = { el: s, body, grow, x, label }; return TRAY[name];
  }
  ['time', 'journal', 'atlas', 'experiment', 'place'].forEach(n => mkTray(n, n === 'place' ? 'Place' : n[0].toUpperCase() + n.slice(1)));
  // the top line: planet, year (and season when the planet has one). The whole line is one button: it opens World.
  const topBtn = el('button', 'ls-topl'); topBtn.type = 'button'; topBtn.id = 'lstopl';
  /* A1: the whole line is one button and it opens World. Its title names the destination; its visible text —
     planet, year, season — stays the content, so a reader hears the year and speech input can say "World". */
  topBtn.setAttribute('data-topline', ''); topBtn.title = 'World';
  topBtn.innerHTML = '<span class="ls-topl-t"></span><span class="ls-held"></span>'; stage.appendChild(topBtn);
  const topName = topBtn.querySelector('.ls-topl-t'), topHeld = topBtn.querySelector('.ls-held');
  // the dock: Time · Journal · Atlas · Experiment (each icon plus label), and the armed notice when a tool is armed
  const dock = el('footer', 'ls-dock'); dock.setAttribute('role', 'toolbar'); dock.setAttribute('aria-label', 'Dock'); stage.appendChild(dock);
  const dockRow = el('div', 'ls-dockrow'); dock.appendChild(dockRow);
  const dockBtns = {};
  for (const [n, label] of [['time', 'Time'], ['journal', 'Journal'], ['atlas', 'Atlas'], ['experiment', 'Experiment']]) {
    const b = el('button', 'ls-dockbtn'); b.type = 'button'; b.dataset.dock = n; b.setAttribute('aria-expanded', 'false');
    /* the Experiment target is the legacy tools' home in A, and its name says both: found as "Experiment" on the
       dock, and as the Tools control it now is */
    b.setAttribute('aria-label', n === 'experiment' ? 'Experiment Tools' : label);
    /* the Experiment target is the legacy tools' home in A: its name says both, so it is found as "Experiment"
       on the dock and as the Tools control it now is */
    b.innerHTML = svg(LS_ICON[n]) + `<small>${label}</small>` + (n === 'experiment' ? '<span class="ls-sr"> Tools</span>' : '') + '<i class="ls-dot" aria-hidden="true"></i>';
    if (n === 'experiment') b.dataset.tab = 'tools';
    b.addEventListener('click', () => { if (b.dataset.lp === '1') { delete b.dataset.lp; return; } setTray(n, b); });
    /* A2: a long press on Time toggles play where it is; the tray does not open, and nothing toggles twice */
    let lp = 0;
    b.addEventListener('pointerdown', () => { if (n !== 'time') return; clearTimeout(lp); lp = setTimeout(() => { b.dataset.lp = '1'; const p = $('play'); if (p) p.click(); }, 600); });
    for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(ev, () => clearTimeout(lp));
    dockRow.appendChild(b); dockBtns[n] = b;
  }
  /* The World tray is the frame's own sheet: same panels, same close. It is renamed a tray only while the phone
     shell is on (below), so a wide screen keeps the panel's own name. */
  const sheetGrow = el('button', 'ls-grow', '⤢'); sheetGrow.type = 'button'; sheetGrow.setAttribute('aria-expanded', 'false'); sheetGrow.setAttribute('aria-label', 'Expand the world tray');
  sheetHead.insertBefore(sheetGrow, close);
  sheetGrow.addEventListener('click', () => { const on = sheet.classList.toggle('expanded'); sheetGrow.setAttribute('aria-expanded', String(on)); sheetGrow.setAttribute('aria-label', (on ? 'Shrink' : 'Expand') + ' the world tray'); });
  const hudEl = $('hud');
  // the Journal's list: the Next advice above (the advice element itself), then what was shown, newest first
  const jList = el('ol', 'ls-jlist'); jList.id = 'ls-journal-list'; TRAY.journal.body.appendChild(jList);
  // One Journal list and one set of world-qualified Why handlers across breakpoints.
  const notes = el('button', 'desk-notes', 'Journal');
  notes.type = 'button';
  const historyPanel = el('section','desk-history');
  historyPanel.id = 'desk-history';
  historyPanel.setAttribute('aria-label','Journal');
  historyPanel.setAttribute('popover','auto');
  notes.setAttribute('popovertarget',historyPanel.id);
  notes.addEventListener('click',e=>e.stopPropagation());
  adv.appendChild(notes);
  stage.appendChild(historyPanel);
  const done = el('button','','Close Journal');
  done.type = 'button';
  historyPanel.appendChild(done);
  done.onclick = () => historyPanel.hidePopover();
  historyPanel.addEventListener('beforetoggle',e=>{
    if (e.newState === 'open') {
      paintJournal();
      historyPanel.appendChild(jList);
    } else TRAY.journal.body.appendChild(jList);
  });
  jList.addEventListener('click',e=>{
    if (historyPanel.contains(jList) && e.target.closest('li[data-j]')) historyPanel.hidePopover();
  });
  PHONE_MQ.addEventListener('change',()=>{ if (historyPanel.matches(':popover-open')) historyPanel.hidePopover(); });
  let jSeq = 0; const jLog = [];
  /* DIR-D269 R05: after the first seed the Journal keeps reading the cause ledger. The cursor is presentation-local — the
     world-qualified ids it has already shown — so a record appears exactly once whether the tray is open or closed, and a
     replaced world starts from an empty cursor (its numbers are its own). Read-only: nothing here writes to the ledger. */
  const jSeen = new Set(); let jWorld = null;
  const jKey = id => jWorld + ':' + id;
  /* DIR-D262 D/F01: every entry keeps its subject as structure, taken when the entry is recorded. A banner whose subject
     can be inferred keeps the inferred subject (its type and id); an entry that resolves to a ledger event keeps that
     event's stable ledger id. Nothing downstream re-reads the words to work out what an entry was about. */
  /* DIR-D266 D: an entry keeps the subject its producer gave it. Nothing re-reads the words to work out what an entry
     was about: a recorded event arrives with its ledger id, a typed inference with its own subject, and everything else
     is recorded as having no subject at all. */
  jPush = (text, kind, sub) => {
    if (!text) return;
    const s = sub || null;
    jLog.unshift({ id: 'b' + (++jSeq), text: text, kind: kind || '', at: Date.now(), sub: s, lid: s && s.type === 'event' ? s.id : null });
    if (jLog.length > 40) jLog.length = 40; /* bounded, in this page only, never in the save */
    if (openName() !== 'journal') dockBtns.journal.dataset.dot = '1';
  };
  const esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  let jSeeded = false;
  function paintJournal() {
    const P = window.__planet;
    /* DIR-D266 D: the recorded events come from the cause ledger, carrying the ids they were written with. The feed's own
       items hold no id, so they are not used here: an entry seeded from one could only be matched back by its words. */
    if (!jSeeded) { jSeeded = true; jWorld = wOf();
      const ev = (window.Ledger && Ledger.entries) ? Ledger.entries(P) : [];
      /* T28-JOURNAL-F1: the yearly census writes one routine population row per town, so a plain last-twelve seed
         would show census rows and no story. The seed takes the last twelve story entries; every entry is still
         marked seen, so the read that follows adds only what is written later. */
      const story = ev.filter(e => e && e.k !== 'population');
      /* every entry the ledger already holds is marked seen, so the read that follows adds only what is written later */
      for (const e of ev) if (e && e.id !== undefined && e.id !== null) jSeen.add(jKey(e.id));
      for (const e of story.slice(-12).reverse()) jLog.push({ id: 'e' + (++jSeq), text: e.text, kind: '', at: 0, year: e.y,
        lid: e.id, sub: { type: 'event', id: e.id, w: jWorld } }); }
    /* the rows are built as nodes: the entry's own words go in as text and as an attribute value, never parsed as markup */
    jList.textContent = '';
    if (!jLog.length) { const li = el('li', 'ls-jnone', 'Nothing has happened yet. Events appear here as they do.'); jList.appendChild(li); return; }
    for (const e of jLog) {
      const li = el('li'); li.dataset.j = e.id;
      if (e.lid !== undefined && e.lid !== null) li.dataset.jlid = String(e.lid);
      const t = el('span', 'ls-jt'); t.textContent = String(e.text); li.appendChild(t);
      if (e.year) { const sm = el('small'); sm.textContent = 'Year ' + Math.round(e.year).toLocaleString(); li.appendChild(sm); }
      const w = el('button', 'ls-why', 'Why?'); w.type = 'button'; w.dataset.j = e.id;
      w.setAttribute('aria-label', 'Why? ' + String(e.text) + ' (opens the story)');
      li.appendChild(w); jList.appendChild(li);
    }
  }
  /* DIR-D269 R05: the read that keeps the Journal current after its first seed. The ledger appends, so the scan walks back
     from the newest entry and stops at the first id the cursor already holds; only those entries are taken, newest first.
     A record is added exactly once, and if the tray is closed the dock's dot says something arrived. */
  function jIngest() {
    if (!jSeeded) return 0;                       /* the first paint seeds the history */
    const P = window.__planet; if (!P || !window.Ledger || !Ledger.entries) return 0;
    const w = wOf();
    if (w !== jWorld) return 0;   /* the world watcher owns the reset: nothing is ingested for a world that has no seed yet */
    const ev = Ledger.entries(P), fresh = [];
    for (let i = ev.length - 1; i >= 0; i--) { const e = ev[i];
      if (!e || e.id === undefined || e.id === null) continue;
      if (jSeen.has(jKey(e.id))) break;
      fresh.push(e); }
    if (!fresh.length) return 0;
    fresh.reverse();                              /* ascending, so the newest ends up at the top */
    /* T28-JOURNAL-F1: census rows are routine, not story. The cursor still takes them, so the backward scan never
       stalls on one, but only story entries are shown and only they set the dot. */
    let shown = 0;
    for (const e of fresh) {
      jSeen.add(jKey(e.id));
      if (e.k === 'population') continue;
      shown++;
      jLog.unshift({ id: 'e' + (++jSeq), text: e.text, kind: '', at: Date.now(), year: e.y, lid: e.id,
        sub: { type: 'event', id: e.id, w: jWorld } });
    }
    if (!shown) return 0;
    if (jLog.length > 40) jLog.length = 40;
    if (openName() !== 'journal') dockBtns.journal.dataset.dot = '1';
    else paintJournal();
    return shown;
  }
  setInterval(() => { if (!fingerBusy() && !document.hidden) jIngest(); }, 900);
  /* a handle for automated tests (as elsewhere in the build): the entries as recorded, with the subject each one kept.
     DIR-D266 D: there is no reset handle — a world replacement clears the history through the product's own watcher. */
  window.__journal = () => ({ seeded: jSeeded, entries: jLog.map(e => ({ id: e.id, lid: e.lid === undefined ? null : e.lid, text: e.text, sub: e.sub || null })) });
  /* the whole row asks Why? of its own subject, whichever part of it is tapped */
  /* DIR-D262 D/F01: the row asks Why? of its own subject. A recorded event opens by its ledger id, never by its words;
     an entry with no subject says the cause was not recorded instead of guessing from the text. */
  jList.addEventListener('click', ev => {
    const row = ev.target.closest('li[data-j]'); if (!row || !window.Story) return;
    const e = jLog.find(x => x.id === row.dataset.j); if (!e) return;
    if (e.sub) return Story.show(e.sub, e.text);
    if (e.lid !== undefined && e.lid !== null && Story.whyById) return Story.whyById(e.lid, e.text, e.sub && e.sub.w);
    return Story.showUnrecorded(e.text); });
  // A Journal jump follows only a current, world-qualified ledger identity.
  window.__journalFromWhy = sub => {
    if (!stage.classList.contains('ls-phone')) return;
    if (openName() !== 'journal') setTray('journal');
    jIngest();
    const same = sub && sub.type === 'event' && sub.w != null && sub.w === wOf() && sub.w === jWorld;
    const entry = same && jLog.find(e => e.sub && e.sub.w === sub.w && e.lid === sub.id);
    const row = entry && [...jList.children].find(li => li.dataset.j === entry.id);
    if (row) {
      row.scrollIntoView({block:'nearest'});
      row.querySelector('.ls-why').focus({preventScroll:true});
    } else {
      TRAY.journal.body.scrollTop = 0;
      TRAY.journal.el.focus({preventScroll:true});
    }
  };
  // one tray at a time, and the opener gets focus back when it closes
  let openerEl = null;
  const openName = () => (!sheet.hidden ? 'world' : (Object.keys(TRAY).find(k => !TRAY[k].el.hidden) || null));
  let toolAnchor = null;
  const returnDetails = el('button', 'ls-return-details', 'Back to details');
  returnDetails.type = 'button';
  returnDetails.hidden = true;
  returnDetails.setAttribute('aria-controls','ls-field-panel');
  returnDetails.addEventListener('click', () => fieldButton.click());
  TRAY.place.body.prepend(returnDetails);
  function setTray(name, from) {
    if (!fieldPanel.hidden) fieldOpen(false);
    const cur = openName(), next = name && name === cur ? null : name;
    returnDetails.hidden = next !== 'place' || !fieldView(__sys().view);
    if (['journal', 'time', 'atlas', 'world'].includes(next)) restInspect();
    if (next !== 'world' && !sheet.hidden) sheetOpen(null);
    for (const k of Object.keys(TRAY)) if (k !== next) TRAY[k].el.hidden = true;
    for (const k of Object.keys(dockBtns)) dockBtns[k].setAttribute('aria-expanded', String(k === next));
    toolAnchor = null;
    if (next && next !== 'world') { openerEl = from || document.activeElement; const t = TRAY[next]; t.el.hidden = false; t.el.classList.remove('expanded'); t.grow.setAttribute('aria-expanded', 'false');
      if (next === 'journal') { paintJournal(); dockBtns.journal.dataset.dot = '0'; }
      t.el.scrollTop = 0; t.body.scrollTop = 0;
      try { t.el.focus({ preventScroll: true }); } catch (e) {}
    } else if (next === 'world') {
      openerEl = from || document.activeElement;
      sheet.classList.remove('expanded'); sheetGrow.setAttribute('aria-expanded', 'false');
      if (sheet.hidden) sheetOpen(sheet.dataset.tab || 'game');
    } else {
      const back = openerEl && openerEl.isConnected ? openerEl : null; openerEl = null;
      if (back && !fingerBusy()) { try { back.focus({ preventScroll: true }); } catch (e) {} }
    }
    window.__lsTray = next;
    return next;
  }
  window.__lsx = n => { for (const k of Object.keys(TRAY)) if (k !== n) TRAY[k].el.hidden = true;
    /* NB2-DOCK-ARIA: a tray closed here must also say so on its dock button, or the button keeps aria-expanded="true" over a
       hidden tray (seen after a phone view change closes the sheet, input.js setView). setTray already keeps the two in step. */
    for (const k of Object.keys(dockBtns)) if (TRAY[k]) dockBtns[k].setAttribute('aria-expanded', String(!TRAY[k].el.hidden));
    window.__lsTray = openName(); /* ABACUS-R69: the shell's own record of the open tray follows too */ }; /* called by the sheet */
  window.__lsShell = { setTray, openName, TRAY };
  topBtn.addEventListener('click', () => setTray('world', topBtn));
  // Escape closes the tray too (armed tools are put down first, above)
  document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && openName()) { ev.preventDefault(); setTray(null); } });
  /* A tap on the map or globe opens the place tray. The probe element is the product's own "a place is selected"
     signal, so this reads the existing selection rather than making a second one; the open is deferred out of the
     gesture (A3: no DOM rewrite under a finger). */
  /* A tap on the map or globe opens the place tray (A2). The seam counts a tap only when the product itself
     treated the gesture as one, so a pinch, a drag or a cancelled pointer opens nothing; the open is deferred
     out of the gesture (A3: no DOM rewrite under a finger). */
  /* An organism card is a place too (A2: "or by an organism"): when the product opens one, its tray comes up. */
  const orgEl = $('orgcard');
  /* A tap is followed by the 350 ms guard, so a tray raised in the same tick as the lift would be raised while the page
     must stay still: the first deferred open always found `fingerBusy()` true and the tray never came up for a real
     finger (a mouse tap, which has no guard, did). The open waits the guard out instead of being dropped. */
  /* UX01B-F1: the side view (standing here) is the field the player taps, and its plants stand low on the screen. On a
     phone the Place tray would rise over the very plants a finger aims at, so the organism card docks at the top. Close-up and Cells keep their
     own interactive details in the top dock and never open Place from a field tap. */
  const sideNow = () => { const s = window.__sys && __sys(); return !!s && s.view === 'ground' && stage.classList.contains('ls-phone'); };
  const showPlace = (from, stillWanted) => { const go = () => { if (sideNow() || fieldView(__sys().view)) return; if (fingerBusy()) { setTimeout(go, 120); return; } if (stillWanted && !stillWanted()) return; if (openName() !== 'place') setTray('place', from); }; setTimeout(go, 0); };
  const dockOrg = () => { if (orgEl.parentElement !== stage) { stage.appendChild(orgEl); } orgEl.classList.add('fr-orgdock'); };
  if (orgEl) new MutationObserver(() => {
    if (!stage.classList.contains('ls-phone') || orgEl.hidden) return;
    if (sideNow()) { dockOrg(); return; }   /* the side view keeps its field clear: the card docks, no tray rises */
    showPlace(orgEl, () => !orgEl.hidden);
  }).observe(orgEl, { attributes: true, attributeFilter: ['hidden'] });
  /* the view change itself: in the side view the card docks and no tray may sit over the field; any other view puts the
     card back in the Place tray, exactly where the phone shell already keeps it. */
  window.__sideViewHook = v => {
    if (!stage.classList.contains('ls-phone')) return;
    const org = $('orgcard');
    if (org) { if (v === 'ground') dockOrg(); else if (org.parentElement === stage) into(org, TRAY.place.body); }
    fieldOpen(false);
    if (v === 'ground' || fieldView(v)) { setTray(null); if (!sheet.hidden) sheetOpen(null); }
    returnDetails.hidden = true;
    placeLegend(v);
  };
  /* A2/A3: a tap opens the place tray only when it is not part of a multi-finger gesture. The canvas counts the pointers
     that started on it, so a second finger that lands on a button or in a tray never reaches that count: the shell counts
     the whole gesture itself, or a two-finger press could open a place from the finger that stayed on the map. */
  let gLive = 0, gMax = 0;
  const gEnd = () => { gLive = Math.max(0, gLive - 1); if (!gLive) setTimeout(() => { gMax = 0; }, 0); };
  document.addEventListener('pointerdown', ev => { if (!gLive) gMax = 0; gLive++; gMax = Math.max(gMax, gLive); }, true);
  document.addEventListener('pointerup', gEnd, true);
  document.addEventListener('pointercancel', gEnd, true);
  let actSeen = window.__activations ? window.__activations.count : 0;
  cv.addEventListener('pointerup', () => {
    if (!stage.classList.contains('ls-phone') || !window.__activations) return;
    const n = window.__activations.count; if (n === actSeen) return; actSeen = n;
    if (gMax > 1) return;                          /* two fingers are not a tap, wherever the second one landed */
    /* a tap on the planet is a place: its tray comes up, and whatever was open closes (A2) */
    showPlace(cv);
  });
  /* The top line: planet, year, season. Painted on the frame beat, never on a gesture (A3). */
  let topKey = '';
  function paintTop() {
    const P = window.__planet; if (!P || !P.year) return;
    const y = Math.round(P.year), nm = (P.name || 'Your planet');
    const ph = +P.phase; const season = isFinite(ph) ? ['Spring', 'Summer', 'Autumn', 'Winter'][((Math.round(ph * 4) % 4) + 4) % 4] : '';
    /* UX01-F6: at deep-time speeds the year count stands still while millions of years pass; the top line says so */
    const geo = +P.geoYears || 0, deep = geo >= 1e9 ? (geo / 1e9).toFixed(2) + ' billion years' : geo >= 1e6 ? (geo / 1e6).toFixed(geo < 1e7 ? 2 : 1) + ' million years' : geo > 0 ? Math.round(geo).toLocaleString() + ' years' : ''; /* the deep-time total is added at the end of a step, so for a fraction of one step it can trail the year; the next paint catches up */
    const shown = __sys().view === "cells" ? "Tap to steer · Eat for energy" : nm + (deep ? ' · ' + deep : '') + ' · Year ' + y.toLocaleString() + (season && !deep ? ' · ' + season : '');
    if (shown !== topKey) { topKey = shown; topName.textContent = shown; }
  }
  /* Moving the hosts. Each remembers where it came from at build time, so leaving phone mode restores the wide
     layout exactly, with no rule of its own. The legend is live and multipurpose (A-5): it is the same element,
     moved, never a copy — to Atlas for keys and the solar system, to Place for a town, battle or close-up. */
  const HOME = new Map();
  const remember = n => { if (n && !HOME.has(n)) HOME.set(n, { p: n.parentElement, next: n.nextSibling }); return n; };
  const into = (n, t) => { if (!n || !t) return; remember(n); if (n.parentElement !== t) t.appendChild(n); };
  const back = n => { const h = HOME.get(n); if (!h || !h.p || !h.p.isConnected) return; if (n.parentElement === h.p && n.nextSibling === h.next) return; h.p.insertBefore(n, h.next && h.next.parentElement === h.p ? h.next : null); };
  const viewsEl = () => $('views');
  const legacyTools = $('tools'), dangerBox = document.querySelector('.fr-danger');
  const HOSTS = [mid, arm, rail, adv, viewsEl(), layBtn, layBox, mini, $('camctl'), toolCol, toolCard, bottom, leg, crumbs, hudEl, icons, $('orgcard'), legacyTools, dangerBox].filter(Boolean);
  HOSTS.forEach(remember);
  const segments = typeof Intl.Segmenter === 'function' && new Intl.Segmenter();
  function shortName(name) {
    const chars = segments ? Array.from(segments.segment(name), x => x.segment) : Array.from(name);
    return chars.length > 8 ? chars.slice(0,7).join('') + '…' : name;
  }
  function placeLegend(v = __sys().view) {
    if (!leg || !lsPhone) return;
    const t = fieldView(v) ? fieldPanel : v === 'battle' ? TRAY.place.body : TRAY.atlas.body;
    if (fieldView(v)) {
      const a = v === 'close' && __sys().patch?.selected;
      const name = a?.sp?.name;
      const full = name || (v === 'cells' ? 'Cell details' : 'Patch details');
      if (fieldButton.title !== full || fieldButton.dataset.view !== v) {
        fieldButton.dataset.view = v;
        fieldButton.title = full;
        fieldButton.textContent = name ? shortName(name) : full;
        fieldButton.setAttribute('aria-label','Details for ' + (name || (v === 'cells' ? 'Cells' : 'Close-up')));
      }
    }
    if (leg.parentElement !== t) t.appendChild(leg);
  }
  function placeAll() {
    TRAY.time.body.prepend(totals); into(mid, TRAY.time.body); into(rail, TRAY.time.body);
    into(adv, TRAY.journal.body); TRAY.journal.body.appendChild(jList);
    into(viewsEl(), TRAY.atlas.body); into(layBtn, TRAY.atlas.body); into(layBox, TRAY.atlas.body);
    into(mini, TRAY.atlas.body); into($('camctl'), TRAY.atlas.body); placeLegend();
    into(icons, tabRow); /* the six panels are reachable from the World tray they open into (A2) */
    into(toolCol, TRAY.experiment.body); into(toolCard, TRAY.experiment.body);
    into(crumbs, TRAY.place.body); into(bottom, TRAY.place.body); const org = $('orgcard'); if (org) into(org, TRAY.place.body);
    /* DIR-D239: both destructive actions are on a path a keyboard can walk on the phone — the real legacy tool row
       rides the Experiment tray and the Danger block rides the World sheet's Planet section. Placing them arms no
       tool, applies nothing and changes no copy, and a wide screen puts both back where they were. */
    into(legacyTools, TRAY.experiment.body);
    const planetPanel = document.querySelector('[data-tabpanel="planet"]'); if (planetPanel) into(dangerBox, planetPanel);
    if (hudEl) into(hudEl, sheetHead);
    // the armed notice (A-3) is the one control that must stay visible while a tool is armed: it rides on the dock
    remember(arm); dock.insertBefore(arm, dock.firstChild);
    // the sheet is the World tray while the shell is on: still named by its own title, and named as the tray that holds it
    sheet.classList.add('ls-world'); sheet.dataset.tray = 'world'; sheet.setAttribute('aria-label', 'World: ' + (sheetTitle.textContent || 'Game'));
  }
  function placeBack() {
    setTray(null); const chip = document.querySelector('.gl-chip'); if (chip) back(chip);
    for (const n of HOSTS) back(n);
    if (hudEl) back(hudEl);
    sheet.classList.remove('ls-world'); delete sheet.dataset.tray; sheet.removeAttribute('aria-label'); sheet.setAttribute('aria-labelledby', 'sheet-title');
  }
  /* UX01-F5: the phone shell belongs to a small viewport, and a short one is a phone held sideways: 520 CSS px high or
     less gets it too, with the narrow rule unchanged and a taller screen untouched. The same query as PHONE_MQ, so the
     shell and the close-up's fill can never disagree (UX01-F3-F13). */
  const lsMQ = PHONE_MQ;
  let lsPhone = null;
  function applyMode() {
    const phone = lsMQ.matches; if (phone === lsPhone) { if (phone) { paintTop(); placeLegend(); } return; }
    lsPhone = phone; stage.classList.toggle('ls-phone', phone);
    if (phone) placeAll(); else placeBack();
    paintTop();
  }
  applyMode();
  try { lsMQ.addEventListener('change', applyMode); } catch (e) { lsMQ.addListener(applyMode); }
  /* UX01-F5-F4: a rotation or a resize re-evaluates the shell and the picture, not only the moment the media query crosses a
     band: a phone turned from 430 by 932 to 932 by 430 keeps the shell and must lay its trays out again. */
  // Preserve the first visible Experiment tool, including a partially visible row.
  // Ignore the browser's own scroll when a resize briefly clamps the tray to zero.
  const toolBody = TRAY.experiment.body;
  let relayout = 0, lastWidth = innerWidth, lastHeight = innerHeight;
  function captureToolAnchor() {
    if (relayout || innerWidth !== lastWidth || innerHeight !== lastHeight || openName() !== 'experiment') return;
    const top = toolBody.getBoundingClientRect().top;
    const item = [...toolBody.querySelectorAll('[data-ftool], #tools button')].find(b => {
      const r = b.getBoundingClientRect();
      return r.height && r.bottom > top;
    });
    toolAnchor = item ? { item, offset: item.getBoundingClientRect().top - top } : null;
  }
  toolBody.addEventListener('scroll', captureToolAnchor, {passive:true});
  const onResize = () => {
    clearTimeout(relayout);
    relayout = setTimeout(() => {
      applyMode(); if (window.__fit) window.__fit(); paintTop(); placeLegend();
      lastWidth = innerWidth; lastHeight = innerHeight;
      if (toolAnchor && openName() === 'experiment' && toolAnchor.item.offsetHeight) {
        const delta = toolAnchor.item.getBoundingClientRect().top - toolBody.getBoundingClientRect().top;
        toolBody.scrollTop += delta - toolAnchor.offset;
      }
      relayout = 0;
    }, 80);
  };
  window.addEventListener('resize', onResize);
  window.addEventListener('orientationchange', () => {
    // The last scroll may still be queued. Read the old viewport synchronously
    // before resize clamps the tray. A late event must not replace the saved row.
    captureToolAnchor();
    onResize();
  }, {capture:true});
  /* A-4/A-7/A-8 (AUD-D237): the Place tray offers the legacy tools in the place's own context. Opening them changes
     which tray is showing and nothing else — no tool is armed, nothing is applied, no energy is spent, and the
     selected place stays the selection. It is appended after the tray's own content so a browse never lands on it first. */
  let expHere = null;
  const offerExperiment = () => {
    if (!expHere) { expHere = el('button', 'ls-exphere'); expHere.type = 'button'; expHere.textContent = 'Experiment here';
      expHere.setAttribute('aria-label', 'Experiment here: open the tools for this place');
      expHere.addEventListener('click', () => setTray('experiment', expHere)); }
    if (expHere.parentElement !== TRAY.place.body) TRAY.place.body.appendChild(expHere);
  };
  setInterval(() => { if (fingerBusy()) return; if (!lsPhone) return; paintTop(); placeLegend(); offerExperiment(); const vw = viewsEl(); if (vw && vw.parentElement !== TRAY.atlas.body) into(vw, TRAY.atlas.body); const chip = document.querySelector('.gl-chip'); if (chip) into(chip, mid); const org = $('orgcard'); if (org && !sideNow() && org.parentElement !== TRAY.place.body) into(org, TRAY.place.body); /* UX01B-F1: the side view keeps its card docked */
    /* the Add-life strip is a full-screen overlay (mapui.js): a tray open under it would cover its cards, so the
       tray steps aside and the player is looking at the strip alone */
    const strip = document.querySelector('.fr-addstrip'); if (strip && !strip.hidden && openName()) setTray(null); }, 400);

  // the welcome card floats over the map
  const wel = $('welcome'); if (wel) { stage.appendChild(wel); wel.classList.add('fr-welcome'); }
  stage.dataset.view = __sys().view; legendMode(); fit();
  window.__shellReady = true; /* mapui waits for the chrome, not for the green rail (A-5) */
  }
})();
