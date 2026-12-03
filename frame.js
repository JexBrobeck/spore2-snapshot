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
  let lastKey = '';
  function fit() {
    const v = __sys().view, r = rawRect.call(stage);
    let w, h;
    if (FILL[v]) { let d = Math.min(2, window.devicePixelRatio || 1); const px = r.width * r.height * d * d; if (px > 900000) d *= Math.sqrt(900000 / px); w = Math.max(200, Math.round(r.width * d)); h = Math.max(150, Math.round(r.height * d)); }
    else { w = 864; h = 432; } // close-up, cells, town and battle keep their own 2:1 picture, letterboxed
    const key = w + 'x' + h;
    if (key === lastKey) return; lastKey = key;
    cv.width = w; cv.height = h;
    if (window.__camGo) __camGo(); if (window.__draw) __draw();
  }
  window.__fit = fit;
  new ResizeObserver(() => fit()).observe(stage);
  window.__onView = v => { fit(); stage.dataset.view = v; legendMode(); if (window.__setActivity) window.__setActivity(v); };

  // ---------- top: status, time, banners ----------
  const top = el('div', 'fr-top'); stage.appendChild(top);
  const left = el('div', 'fr-status'); top.appendChild(left);
  left.appendChild($('hud'));
  const hdr = document.querySelector('main > header'); if (hdr) left.appendChild(hdr);
  const mid = el('div', 'fr-time'); top.appendChild(mid);
  mid.appendChild($('play')); mid.appendChild($('fast')); $('fast').hidden = true; // the old button stays for code that clicks it; the speed menu replaces it on screen
  // speed menu: x1 (12 s a year), x4, x16, x64 — one clock for every device (build 52)
  const spd = el('div', 'fr-speed'); spd.setAttribute('role', 'group'); spd.setAttribute('aria-label', 'Speed');
  spd.innerHTML = [1, 4, 16, 64].map(x => `<button type="button" data-x="${x}" aria-pressed="${x === 1}">×${x}</button>`).join('');
  spd.addEventListener('click', e => { const b = e.target.closest('[data-x]'); if (b && window.__setSpeed) __setSpeed(+b.dataset.x); });
  window.__onSpeed = x => { for (const b of spd.children) b.setAttribute('aria-pressed', String(+b.dataset.x === x)); };
  mid.appendChild(spd);
  // deep time: one button that steps through Off, 100, 10,000, 1 million (the old buttons stay, hidden, and do the work)
  const geoRow = $('geoRow'), dt = el('button', 'fr-dt'); dt.id = 'frdt'; dt.type = 'button';
  const geoBtns = () => [...geoRow.querySelectorAll('button[data-g]')];
  const dtLabel = () => { const b = geoBtns().find(x => x.getAttribute('aria-pressed') === 'true'); const t = b ? b.textContent.trim() : 'Off'; dt.innerHTML = '<small>Deep time</small>' + (t === 'Off' ? 'Off' : t + ' yr'); dt.setAttribute('aria-label', 'Deep time: ' + (t === 'Off' ? 'off' : t + ' years a step') + '. Tap for the next speed.'); };
  dt.addEventListener('click', () => { const bs = geoBtns(), i = bs.findIndex(x => x.getAttribute('aria-pressed') === 'true'); bs[(i + 1) % bs.length].click(); setTimeout(dtLabel, 0); });
  new MutationObserver(dtLabel).observe(geoRow, { subtree: true, attributes: true, attributeFilter: ['aria-pressed'] }); dtLabel();
  mid.appendChild(dt);
  // the speed actually reached, and a warning when the device can't keep up (never pretend)
  const rate = el('div', 'fr-rate'); rate.setAttribute('role', 'status'); rate.setAttribute('aria-live', 'off'); mid.appendChild(rate);
  const badge = el('div', 'fr-pausebadge'); badge.hidden = true; stage.appendChild(badge);
  setInterval(() => {
    const C = window.Clock, P = window.__planet; if (!C || !P) return; const v = __sys().view, playingNow = $('play').getAttribute('aria-pressed') === 'true';
    const waits = v === 'close' ? 'Planet paused while you watch' : v === 'cells' ? 'Planet paused: the cell stage runs on its own time' : v === 'battle' ? 'Planet paused for the battle' : '';
    badge.hidden = !waits; badge.textContent = waits;
    if (!playingNow || waits) { rate.textContent = playingNow ? '' : 'Paused'; rate.className = 'fr-rate'; return; }
    const r = C.reached(), ypm = C.yearsPerMinute(P.p.geo), yr = ypm >= 100 ? Math.round(ypm).toLocaleString() : ypm.toFixed(ypm < 10 ? 1 : 0);
    rate.textContent = `${yr} years a minute` + (r.behind ? ` · ×${C.speed} asked, ×${r.x.toFixed(r.x < 10 ? 1 : 0)} reached: this device is behind` : '');
    rate.className = 'fr-rate' + (r.behind ? ' behind' : '');
  }, 700);
  /* VISUAL-003 §4.7: an activity profile. Which job the player is doing decides which controls are offered; no capability
     is removed, only its permanent presence on screen (the element stays, its handler still works, the tab still lists it). */
  const actChip = el('div', 'fr-activity'); actChip.setAttribute('role', 'status'); actChip.setAttribute('aria-live', 'off');
  const ACT_NAMES = { system: 'System exploration', planet: 'Planetary shaping', surface: 'Surface observation' };
  window.__setActivity = v => {
    const a = window.Presentation ? window.Presentation.activityFor(v) : (v === 'system' ? 'system' : v === 'globe' ? 'planet' : 'surface');
    if (document.body.dataset.activity !== a) document.body.dataset.activity = a;
    if (actChip.textContent !== ACT_NAMES[a]) actChip.textContent = ACT_NAMES[a];
    const finder = document.querySelector('.finder'); if (finder) finder.hidden = a !== 'surface'; // finding a town is a surface job
    const tabs = $('tabs'); if (tabs) tabs.dataset.activity = a;
  };
  /* VISUAL-005 M4: the activity chip belongs inside the status card. As a direct child of the top grid it claimed an
     implicit row of its own, which made the top stack taller than the clock and pushed the breadcrumb down the world. */
  left.appendChild(actChip);
  window.__setActivity(__sys().view);
  const icons = el('div', 'fr-icons'); icons.setAttribute('role', 'tablist'); icons.setAttribute('aria-label', 'Panels'); top.appendChild(icons);
  const crumbs = $('crumbs'); stage.appendChild(crumbs); crumbs.classList.add('fr-crumbs');
  /* VISUAL-003 rev 3/rev 4: where the breadcrumb sits is measured, not guessed. A fixed offset put it inside the clock
     panel on a phone, where that panel wraps to three rows, and left it floating over the sky on a desktop.
     Rev 4 widens the measurement: the banner strip and the advice panel are laid out at fixed offsets of their own, and on
     a tall phone clock row both land on the crumb (the R3 capture had no advice visible, so it missed them). The crumb now
     sits below every visible member of the top stack, and only below the ones that are actually showing: banners fade in
     with class `in`, and the advice counts only with text in it, so the crumb does not hover under empty boxes. */
  const topStackBottom = () => {
    let bottom = Math.max(top.getBoundingClientRect().bottom, mid.getBoundingClientRect().bottom);
    for (const b of stage.querySelectorAll('.fr-banner.in')) {
      const r = b.getBoundingClientRect();
      if (r.height > 0) bottom = Math.max(bottom, r.bottom);
    }
    const a = stage.querySelector('.fr-advice');
    if (a && a.offsetParent !== null && (a.textContent || '').trim()) {
      const r = a.getBoundingClientRect();
      if (r.height > 0) bottom = Math.max(bottom, r.bottom);
    }
    return bottom;
  };
  const placeCrumbs = () => {
    const sr = stage.getBoundingClientRect(), bottom = topStackBottom();
    if (!bottom) return;
    const h = Math.round(bottom - sr.top + 6);
    if (stage.style.getPropertyValue('--ch') !== h + 'px') stage.style.setProperty('--ch', h + 'px');
  };
  /* Changes anywhere in the stage (a banner arriving, advice text rewritten, the clock row growing) are coalesced into
     one measurement per frame, so a busy HUD cannot turn into a layout loop. */
  let crumbRaf = 0;
  const scheduleCrumbs = () => { if (crumbRaf) return; crumbRaf = requestAnimationFrame(() => { crumbRaf = 0; placeCrumbs(); }); };
  placeCrumbs();
  if (window.ResizeObserver) { new ResizeObserver(placeCrumbs).observe(top); new ResizeObserver(placeCrumbs).observe(mid); }
  if (window.MutationObserver) new MutationObserver(scheduleCrumbs).observe(stage, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'style', 'class'] });
  window.addEventListener('resize', placeCrumbs);
  const banners = el('div', 'fr-banners'); banners.setAttribute('role', 'status'); banners.setAttribute('aria-live', 'polite'); stage.appendChild(banners);
  /* VISUAL-004 M3 R2: the observation chip for an organism picked on the 3D ground. It is deliberately not a banner:
     a game event cannot overwrite it, and it follows the selection by identity, so a moving animal keeps it while an
     organism that is gone clears it. Names and traits go in as text, never as markup. */
  const obsChip = el('div', 'fr-observe'); obsChip.hidden = true; obsChip.setAttribute('role', 'status'); obsChip.setAttribute('aria-live', 'polite'); stage.appendChild(obsChip);
  /* Codex's keyboard focus reproducer: while an organism is being observed the tool column is hidden by *visibility*, so
   * a keyboard user standing on a tool button had their focus dropped to the body with nothing said, and no key closed
   * the chip. The column is now inert while observing (so assistive tech agrees with the picture), Escape closes the
   * observation, and closing puts focus back on the 3D canvas that produced the pick. */
  let toolColRef = null;
  const canvas3 = () => document.getElementById('map3d');
  const setObserving = on => {
    stage.classList.toggle('observing', on);
    if (!toolColRef) return;
    if (on) { toolColRef.inert = true; toolColRef.setAttribute('aria-hidden', 'true'); }
    else { toolColRef.inert = false; toolColRef.removeAttribute('aria-hidden'); }
  };
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape' || obsChip.hidden) return;
    e.preventDefault();
    if (window.__vis3d && window.__vis3d.clearSelection) window.__vis3d.clearSelection();
  });
  let obsSig = '';
  window.__observe3d = rec => {
    /* M5.5: while an organism is being observed, the map's editing tools and the speed readout step aside. The player is
     * looking at one creature on one tile; the column of terrain tools and the rate warning are not part of that job. */
    const inside = document.activeElement && ((toolColRef && toolColRef.contains(document.activeElement)) || obsChip.contains(document.activeElement));
    setObserving(!!rec);
    if (!rec) {
      if (!obsChip.hidden) { obsChip.hidden = true; obsChip.textContent = ''; obsSig = ''; }
      /* Only take focus back if it was in the panel that just went away; never steal it from the rest of the page. */
      const c3 = canvas3(); if (inside && c3 && !c3.hidden && c3.focus) c3.focus();
      return;
    }
    const sig = [rec.kind, rec.id, rec.name, rec.behaviour, rec.form, (rec.traits || []).join('|')].join('~');
    if (sig === obsSig) return;
    obsSig = sig;
    obsChip.hidden = false;
    obsChip.textContent = '';
    const head = el('div', 'ob-head'), title = el('b', '', undefined);
    title.textContent = rec.name || rec.kingdom || 'Organism';
    head.appendChild(title);
    const king = el('span', 'ob-kingdom'); king.textContent = rec.kingdom || ''; head.appendChild(king);
    const shut = el('button', 'ob-close', '×'); shut.type = 'button'; shut.setAttribute('aria-label', 'Close the observation');
    shut.addEventListener('click', () => { if (window.__vis3d && window.__vis3d.clearSelection) window.__vis3d.clearSelection(); });
    head.appendChild(shut); obsChip.appendChild(head);
    const line = el('div', 'ob-line'); line.textContent = [rec.behaviour, rec.form].filter(Boolean).join(' · '); obsChip.appendChild(line);
    if (rec.traits && rec.traits.length) {
      const tr = el('div', 'ob-traits');
      for (const t of rec.traits.slice(0, 8)) { const s = el('span'); s.textContent = t; tr.appendChild(s); }
      obsChip.appendChild(tr);
    }
    if (rec.lineage) { const lin = el('div', 'ob-lin'); lin.textContent = 'Lineage ' + rec.lineage.id + ' · ' + (rec.lineage.kingdom || ''); obsChip.appendChild(lin); }
    /* If the keyboard was standing on a tool when the pick arrived, that tool has just gone inert; put focus somewhere
     * real (the chip's close button) instead of letting it fall to the body. */
    if (inside) { const b = obsChip.querySelector('.ob-close'); if (b) b.focus(); }
  };
  const adv = $('advice'); if (adv) { stage.appendChild(adv); adv.classList.add('fr-advice'); }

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
  setInterval(paintAtlas, 800); paintAtlas();
  /* A save hold shorter than the 800 ms beat could pass unannounced. Watch the flag itself at 200 ms so a brief hold
     still produces one honest reading. The scheduler is untouched; a hold shorter than this watch can still be missed,
     which is recorded as a presentation limitation rather than papered over. */
  let holdSeen = !!window.__saveHold;
  setInterval(() => { const h = !!window.__saveHold; if (h !== holdSeen) { holdSeen = h; paintAtlas(); } }, 200);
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
    if (a) { armText.textContent = a.text; arm.dataset.tool = a.tool;
      arm.querySelector('.fr-arm-x').setAttribute('aria-label', 'Cancel ' + a.label + (a.twoStage ? ': stops the remaining tap' : '') + ' (Escape)'); }
    stage.classList.toggle('armed', !!a);
    window.__atlasArm = a;
  }
  // Cancel presses the existing tool button, which is what disarms it; no new effect is invented here
  arm.querySelector('.fr-arm-x').addEventListener('click', () => { const b = armedBtn(); if (b) b.click(); paintArm(); });
  /* A document-wide attribute observer fires on every simulation-driven DOM change; instead the armed state is read
     after a real tool click and on the same 800 ms beat as the rail. Cheap, and it cannot saturate the page. */
  document.addEventListener('click', ev => { if (ev.target.closest && ev.target.closest('[data-tool]')) setTimeout(paintArm, 0); }, true);
  setInterval(paintArm, 800);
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
  setInterval(() => { if (!document.hidden) drawMini(); }, 600);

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
  toolColRef = toolCol;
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
    const t = b.dataset.tool, ic = el('button', 'fr-tool'); ic.type = 'button'; ic.dataset.ftool = t; ic.innerHTML = svg(ICON[t] || ICON.inspect); ic.setAttribute('aria-label', (TIP[t] || [b.textContent])[0]); ic.title = (TIP[t] || [b.textContent])[0];
    const sync = () => { ic.setAttribute('aria-pressed', b.getAttribute('aria-pressed') || 'false'); ic.hidden = b.hidden || b.disabled && b.dataset.need && !b.title; ic.classList.toggle('locked', !!b.disabled); };
    new MutationObserver(sync).observe(b, { attributes: true }); sync();
    ic.addEventListener('click', () => { b.click(); const tp = TIP[t]; if (tp) { toolCard.innerHTML = `<b>${tp[0]}</b> <span class="tag tag-${tp[1].toLowerCase()}">${tp[1]}</span><br>${tp[2]}` + (b.disabled ? '<br><em>Locked: unlock it in Powers.</em>' : ''); toolCard.hidden = false; clearTimeout(cardT); cardT = setTimeout(() => toolCard.hidden = true, 3200); } });
    toolCol.appendChild(ic);
  }

  // ---------- bottom: the tile card, the organism card, the ask box ----------
  const bottom = el('div', 'fr-bottom'); stage.appendChild(bottom);
  for (const id of ['probe', 'orgcard', 'askbox']) { const e = $(id); if (e) bottom.appendChild(e); }
  const leg = $('legend'); if (leg) { stage.appendChild(leg); leg.classList.add('fr-legend'); }
  const legBtn = el('button', 'fr-legbtn', 'Key'); legBtn.type = 'button'; legBtn.setAttribute('aria-expanded', 'false'); stage.appendChild(legBtn);
  legBtn.addEventListener('click', () => { stage.classList.toggle('legend-open'); legBtn.setAttribute('aria-expanded', String(stage.classList.contains('legend-open'))); });
  function legendMode() { const v = __sys().view; stage.classList.toggle('sysview', v === 'system'); }
  // a card that has nothing in it yet takes no room; a close button folds it away until the next tap on the map
  const probe = $('probe'), fold = el('button', 'fr-fold', '×'); fold.type = 'button'; fold.setAttribute('aria-label', 'Hide the card'); bottom.appendChild(fold);
  fold.addEventListener('click', () => { bottom.classList.add('folded'); });
  cv.addEventListener('pointerup', () => bottom.classList.remove('folded'));
  const probeEmpty = () => { const org = $('orgcard'), docked = org && org.parentElement !== bottom; bottom.classList.toggle('empty', (probe.hidden || !probe.querySelector('b')) && (docked || org.hidden) && ($('askbox') || { hidden: true }).hidden); }; // the organism card docks elsewhere (build 47)
  new MutationObserver(probeEmpty).observe(bottom, { subtree: true, childList: true, attributes: true, attributeFilter: ['hidden'] }); probeEmpty(); setInterval(probeEmpty, 800);

  // ---------- panels: the old tabs become a sheet ----------
  const tabs = $('tabs'), sheet = el('section', 'fr-sheet'); sheet.id = 'sheet'; sheet.hidden = true;
  /* VISUAL-005 r2: a nonmodal dialog named by the panel's own title, focusable so opening it can move focus into it. */
  sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-modal', 'false'); sheet.setAttribute('tabindex', '-1');
  sheet.setAttribute('aria-labelledby', 'sheet-title');
  let sheetOpener = null;
  stage.appendChild(sheet);
  const sheetHead = el('div', 'fr-sheethead'), sheetTitle = el('h2'); sheetTitle.id = 'sheet-title', close = el('button', 'fr-close', '×'); close.type = 'button'; close.setAttribute('aria-label', 'Close the panel');
  sheetHead.appendChild(sheetTitle); sheetHead.appendChild(close); sheet.appendChild(sheetHead);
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
  function sheetOpen(t, keep) {
    const wasOpen = !sheet.hidden, hadFocus = sheet.contains(document.activeElement);
    const want = t && (keep || sheet.dataset.tab !== t) ? t : null;
    if (want && !wasOpen) sheetOpener = document.activeElement; // where to put focus back when it closes
    for (const b of tabBtns) b.setAttribute('aria-selected', String(b.dataset.tab === want));
    for (const ic of icons.children) ic.setAttribute('aria-selected', String(ic.dataset.tab === want));
    for (const p of document.querySelectorAll('[data-tabpanel]')) p.hidden = p.dataset.tabpanel !== want;
    sheet.hidden = !want; sheet.dataset.tab = want || ''; stage.classList.toggle('sheet-open', !!want);
    if (want) {
      const b = tabBtns.find(x => x.dataset.tab === want);
      sheetTitle.textContent = b ? b.textContent : want;   // the accessible name is the panel's own title
      sheetBody.scrollTop = 0;
      if (want === 'peoples' && window.__peoples) __peoples(true);
      if (want === 'game' && window.__markSync) __markSync();
      /* Opening moves focus to the panel itself (its title is announced); switching panels while the reader is inside
         keeps their place instead of pulling focus on every change. */
      if (!wasOpen || !hadFocus) { try { sheet.focus({ preventScroll: true }); } catch (e) {} }
    } else {
      const back = sheetOpener && sheetOpener.isConnected && sheetOpener !== document.body ? sheetOpener
        : (icons.querySelector('[data-tab][aria-selected="true"]') || null);
      sheetOpener = null;
      if (back) { try { back.focus({ preventScroll: true }); } catch (e) {} }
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
  const queue = []; let showing = false, lastEv = null, lastStatT = null, lastStatYear = -1, lastSpecies = -1;
  let lastText = '', lastAt = 0;
  function banner(text, kind) { const now = performance.now(); if (text === lastText && now - lastAt < 20000) return; lastText = text; lastAt = now; if (queue.length > 2) queue.shift(); queue.push({ text, kind }); if (!showing) nextBanner(); }
  function nextBanner() { const b = queue.shift(); if (!b) { showing = false; return; } showing = true; const d = el('div', 'fr-banner ' + (b.kind || '')); d.textContent = window.__tidy ? window.__tidy(b.text) : b.text; /* 1a-3: display copy only; b.text stays raw for the Why? lookup */ let hold = false;
    if (window.Story && b.kind !== 'info' && b.kind !== '' && b.kind !== 'goal') { const w = el('button', 'fr-why'); w.type = 'button'; w.textContent = 'Why?'; w.setAttribute('aria-label', 'Why? ' + b.text); w.addEventListener('click', () => { hold = true; Story.whyForText(b.text); }); d.appendChild(w); d.classList.add('has-why'); } /* build 58: ask why */
    banners.appendChild(d); requestAnimationFrame(() => d.classList.add('in')); setTimeout(() => { d.classList.remove('in'); setTimeout(() => { d.remove(); nextBanner(); }, 260); }, d.classList.contains('has-why') ? 5200 : 3400); }
  window.__banner = banner;
  const KIND = [[/\b(comet|meteor|struck|impact)/i, 'impact'], [/\b(volcan|erupt)/i, 'volcano'], [/quake/i, 'quake'], [/\b(wars?|siege|besieged|sacked|battle|fleet)\b/i, 'war'], [/\b(first settlement|settled|founded|a city|became a city)\b/i, 'folk'], [/\b(died out|extinct|wiped out)\b/i, 'loss'], [/\bnew (plant|animal|fung|species)|\bwas designed\b/i, 'life']];
  function watch() {
    const P = window.__planet; if (!P) return;
    const e = P.events && P.events[0];
    if (e && e !== lastEv) { if (lastEv !== null) { const fresh = []; for (const x of P.events) { if (x === lastEv) break; fresh.push(x); } for (const x of fresh.reverse()) { const k = KIND.find(y => y[0].test(x.text)); if (k) banner(x.text, k[1]); } } lastEv = e; } // every event since the last look; only the big ones get a banner, the rest stay in the feed
    if (lastEv === null) lastEv = e || 0;
    // the global temperature: a banner when it has moved a whole degree since the last one
    const st = P.stats; if (st && isFinite(st.meanT)) { if (lastStatT === null) lastStatT = st.meanT; else if (Math.abs(st.meanT - lastStatT) >= 1) { banner(`The global temperature of the planet has ${st.meanT > lastStatT ? 'increased' : 'decreased'} to ${st.meanT.toFixed(1)} °C`, st.meanT > lastStatT ? 'warm' : 'cool'); lastStatT = st.meanT; } }
    const nsp = (P.species || []).length + (P.animals || []).length + (P.fungi || []).length; if (lastSpecies >= 0 && nsp > lastSpecies + 2) banner(`${nsp - lastSpecies} new species have appeared`, 'life'); if (P.year !== lastStatYear) { lastSpecies = nsp; lastStatYear = P.year; }
  }
  setInterval(() => { if (!document.hidden) watch(); }, 700);
  // a new planet (or a loaded save) starts the watch afresh
  let lastPlanet = window.__planet; setInterval(() => { if (window.__planet !== lastPlanet) { lastPlanet = window.__planet; lastEv = null; lastStatT = null; lastSpecies = -1; } }, 1000);

  // the welcome card floats over the map
  const wel = $('welcome'); if (wel) { stage.appendChild(wel); wel.classList.add('fr-welcome'); }
  stage.dataset.view = __sys().view; legendMode(); fit();
  }
})();
