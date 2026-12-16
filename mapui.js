/* Spore 2: things on the map you can touch (build 47).
 *  - An artifact is drawn as a ring as wide as its reach. Tap one (with Inspect) or set one down and it is selected: three round buttons
 *    under it raise, lower or remove it (raise and lower swap it for its partner: heater and cooler, booster and damper, peace stone and war drum),
 *    as in Planetary Life.
 *  - "Add life": a strip of four cards across the screen — new life from cells, or the most basic animal, plant or fungus to set down.
 *  - The organism card docks at the top right, over the map, as Planetary Life's inspector does. */
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  /* A-5: the chrome, not the green tool rail, is what this file needs. The rail now lives inside the
     Experiment tray, so waiting for `.fr-tools` would be a prerequisite that no longer means "the frame is up".
     frame.js sets __shellReady once the top line, the dock and the trays exist; either signal will do. */
  (function wait() { if (window.__planet && window.__pos && document.getElementById('stage') && (window.__shellReady || document.querySelector('.fr-tools'))) init(); else setTimeout(wait, 80); })();

  function init() {
    const stage = $('stage'), cv = $('map');
    const PAIR = { heat: ['heat', 'cool'], cool: ['heat', 'cool'], co2up: ['co2up', 'co2dn'], co2dn: ['co2up', 'co2dn'], o2up: ['o2up', 'o2dn'], o2dn: ['o2up', 'o2dn'], mutup: ['mutup', 'mutdn'], mutdn: ['mutup', 'mutdn'], repup: ['repup', 'repdn'], repdn: ['repup', 'repdn'], peace: ['peace', 'war'], war: ['peace', 'war'] };
    const NAME = window.PlanetSim && PlanetSim.ARTIFACTS ? PlanetSim.ARTIFACTS : {};
    // ---------- the selected artifact's buttons ----------
    const box = document.createElement('div'); box.className = 'fr-artbox'; box.hidden = true; box.setAttribute('role', 'group');
    box.innerHTML = '<button type="button" data-a="up" aria-label="Raise">▲</button><button type="button" data-a="dn" aria-label="Lower">▼</button><button type="button" data-a="rm" aria-label="Remove">🗑</button>';
    box.querySelector('[data-a="rm"]').innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>';
    stage.appendChild(box);
    const P = () => window.__planet;
    function select(a) { window.__artSel = a || null; place(); if (window.__draw) __draw(); }
    function place() {
      const a = window.__artSel, p = P(); if (!a || !p || !p.artifacts.includes(a)) { box.hidden = true; window.__artSel = null; return; }
      const v = __sys().view; if (v !== 'surface' && v !== 'globe') { box.hidden = true; return; }
      /* T101 (T98-F5): while the 3D layer covers the map (body.using3d) the flat canvas is hidden and __pos is its projection, so the box would sit at a flat-map spot under the 3D canvas; it waits for the Map, which shows it again */
      if (document.body.classList.contains('using3d')) { box.hidden = true; return; }
      const q = __pos(a.k % p.W, (a.k / p.W) | 0); if (!q.vis) { box.hidden = true; return; }
      const r = cv.getBoundingClientRect(), sr = stage.getBoundingClientRect(), x = r.left - sr.left + (q.x / cv.width) * r.width, y = r.top - sr.top + (q.y / cv.height) * r.height;
      const pr = PAIR[a.type]; box.querySelector('[data-a="up"]').hidden = box.querySelector('[data-a="dn"]').hidden = !pr;
      if (pr) { box.querySelector('[data-a="up"]').disabled = a.type === pr[0]; box.querySelector('[data-a="dn"]').disabled = a.type === pr[1]; box.querySelector('[data-a="up"]').title = (NAME[pr[0]] || {}).name || 'Raise'; box.querySelector('[data-a="dn"]').title = (NAME[pr[1]] || {}).name || 'Lower'; }
      box.style.left = x + 'px'; box.style.top = y + 'px'; box.hidden = false;
    }
    box.addEventListener('click', e => {
      const b = e.target.closest('button'), a = window.__artSel, p = P(); if (!b || !a || !p) return;
      if (b.dataset.a === 'rm') { const i = p.artifacts.indexOf(a); if (i >= 0) { p.artifacts.splice(i, 1); p.rebuildArtifacts(); } select(null); if (window.__banner) __banner(`${(NAME[a.type] || {}).name || 'Artifact'} removed`, ''); return; }
      const pr = PAIR[a.type]; if (!pr) return; const t = b.dataset.a === 'up' ? pr[0] : pr[1]; if (t === a.type) return;
      a.type = t; p.rebuildArtifacts(); select(a);
    });
    // tap near an artifact with Inspect, or set one down: it is selected; tap elsewhere: let go
    const tool = () => { const b = document.querySelector('#tools [aria-pressed="true"]'); return b ? b.dataset.tool : 'inspect'; };
    let nBefore = 0, toolAtDown = 'inspect';
    cv.addEventListener('pointerdown', () => { const p = P(); nBefore = p ? p.artifacts.length : 0; toolAtDown = tool(); }, true);
    cv.addEventListener('pointerup', ev => {
      const p = P(); if (!p) return;
      setTimeout(() => {
        if (toolAtDown === 'artifact' && p.artifacts.length > nBefore) return select(p.artifacts[p.artifacts.length - 1]);
        if (toolAtDown !== 'inspect') return;
        const k = window.__cellAt ? __cellAt(ev) : -1; if (k < 0) return select(null);
        let best = null, bd = 3.2; for (const a of p.artifacts) { let di = Math.abs((a.k % p.W) - (k % p.W)); di = Math.min(di, p.W - di); const dj = ((a.k / p.W) | 0) - ((k / p.W) | 0), d = Math.hypot(di, dj); if (d < bd) { bd = d; best = a; } }
        select(best);
      }, 30);
    });
    setInterval(() => { if (!document.hidden && !(window.__fingerBusy && window.__fingerBusy())) place(); }, 120); // follow the camera (not while the tab is hidden: build 57)

    // ---------- add life ----------
    const col = document.querySelector('.fr-tools');
    const add = document.createElement('button'); add.type = 'button'; add.className = 'fr-tool fr-add'; add.setAttribute('aria-label', 'Add life'); add.title = 'Add life';
    add.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';
    col.insertBefore(add, col.firstChild);
    const strip = document.createElement('div'); strip.className = 'fr-addstrip'; strip.hidden = true; strip.setAttribute('role', 'dialog'); strip.setAttribute('aria-label', 'Add life');
    const ART = window.Art;
    const CARDS = [
      ['cells', 'Create new life from cells', 'Play the cell stage: one cell in a drop of sea, growing toward ten cells.'],
      ['animal', 'Basic animal', 'Create the most basic animal, then tap the sea or land to set it down.'],
      ['plant', 'Basic plant', 'Create the most basic plant, then tap a wet shore to set it down.'],
      ['fungus', 'Basic fungus', 'Create the most basic fungus, then tap land to set it down.']];
    const ICON = { cells: '<circle cx="12" cy="12" r="8"/><circle cx="9.5" cy="10" r="2"/><circle cx="14.5" cy="14" r="1.4"/>', animal: '<ellipse cx="12" cy="13" rx="6" ry="5"/><circle cx="10" cy="11.5" r="1"/><circle cx="14" cy="11.5" r="1"/><path d="M8 17l-1 3M16 17l1 3M12 8V5"/>', plant: '<path d="M12 21V9"/><path d="M12 13c0-4 3-6 7-6 0 4-3 6-7 6zM12 11c0-3-2-5-6-5 0 3 2 5 6 5z"/>', fungus: '<path d="M4 12c0-4 4-7 8-7s8 3 8 7z"/><path d="M10 12v7h4v-7"/>' };
    strip.innerHTML = '<div class="fr-addcards">' + CARDS.map(c => `<button type="button" data-life="${c[0]}" class="${c[0] === 'cells' ? 'first' : ''}"><svg viewBox="0 0 24 24" width="44" height="44" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[c[0]]}</svg><span>${c[1]}</span></button>`).join('') + '</div><p class="fr-addcap" aria-live="polite">' + CARDS[0][2] + '</p>';
    stage.appendChild(strip);
    const cap = strip.querySelector('.fr-addcap');
    strip.addEventListener('pointerover', e => { const b = e.target.closest('[data-life]'); if (b) cap.textContent = CARDS.find(c => c[0] === b.dataset.life)[2]; });
    add.addEventListener('click', () => { strip.hidden = !strip.hidden; add.setAttribute('aria-pressed', String(!strip.hidden)); });
    strip.addEventListener('click', e => {
      const b = e.target.closest('[data-life]'); if (!b) { if (e.target === strip) { strip.hidden = true; add.setAttribute('aria-pressed', 'false'); } return; }
      const k = b.dataset.life; strip.hidden = true; add.setAttribute('aria-pressed', 'false');
      if (k === 'cells') { const v = document.querySelector('#views [data-v="cells"]'); if (v) v.click(); return; }
      const dk = $('dking'), dp = $('dparent'), go = $('dgo'); if (!dk || !go) return;
      dk.value = k; dk.dispatchEvent(new Event('change', { bubbles: true })); dp.value = '0'; dp.dispatchEvent(new Event('change', { bubbles: true }));
      if (window.__editor) { __editor.open(); return; } // as in Planetary Life: the basic organism opens in the editor; Set it down there arms the map
      if (go.getAttribute('aria-pressed') !== 'true') go.click();
      if (window.__banner) __banner(`Tap ${k === 'plant' ? 'a wet shore' : k === 'animal' ? 'the sea or land' : 'land'} to set down the most basic ${k}`, 'life');
    });
    // the design tool shows in the column while it is on (set down: then tap land)
    const dgo = $('dgo'); if (dgo) { const mark = () => add.classList.toggle('armed', dgo.getAttribute('aria-pressed') === 'true'); new MutationObserver(mark).observe(dgo, { attributes: true, attributeFilter: ['aria-pressed'] }); mark(); }

    // ---------- the organism card docks at the top right ----------
    const org = $('orgcard');
    if (org) { stage.appendChild(org); org.classList.add('fr-orgdock'); }
    // stat icons and an energy bar on the card, as Planetary Life's inspector has (the rows stay the game's own)
    const KINDS = [[/energy/i, 'en'], [/complexity/i, 'cx'], [/^life|population|share/i, 'lf'], [/temperature/i, 'tp'], [/attack|hunt/i, 'at'], [/defen/i, 'df'], [/speed|move/i, 'sp'], [/sight|eye/i, 'si'], [/rain|water|moist/i, 'wa'], [/growth|reproduc|nutri/i, 'gr'], [/brain|wits|grip/i, 'br']];
    function decorate() {
      if (!org || org.hidden) return;
      for (const tr of org.querySelectorAll('table tr')) { const td = tr.cells[0]; if (!td || td.dataset.ic) continue; const t = td.textContent.trim(), k = KINDS.find(x => x[0].test(t)); td.dataset.ic = k ? k[1] : 'x';
        if (/energy used/i.test(t)) { const m = (tr.cells[1] || {}).textContent && tr.cells[1].textContent.match(/(\d+)\D+(\d+)/); if (m) { const f = Math.min(1.2, +m[1] / Math.max(1, +m[2])); const bar = document.createElement('div'); bar.className = 'oc-bar' + (f > 1 ? ' over' : ''); bar.innerHTML = `<i style="width:${Math.min(100, f * 100)}%"></i>`; tr.cells[1].appendChild(bar); } } }
    }
    if (org) new MutationObserver(decorate).observe(org, { childList: true, subtree: true });
  }
})();
