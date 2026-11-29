/* Spore 2: the planet panel (build 46).
 * Planetary Life's floating panel: a cut-away picture of the planet, six live readouts, and the settings in tabs
 * (Geosphere, Atmosphere, Biosphere, and Sky for the star and the moon). Every slider explains itself while you move it,
 * and the planet answers live (Brendan, 26 Nov 2026): the clock runs fast for a few seconds after a change, the readouts
 * show which way things are heading, the picture and the map follow, and the sea falls or rises as ice grows or melts on land. */
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  (function wait() { if (window.__planet && window.__sys && $('ppic') && $('g-geo') && $('g-geo').children.length) init(); else setTimeout(wait, 80); })();

  function init() {
    const pane = $('pp'), tip = $('pptip'), read = $('ppread'), settle = $('ppsettle'), cv = $('ppic'), g = cv.getContext('2d');
    // ---- tabs ----
    for (const b of pane.querySelectorAll('[data-pt]')) b.addEventListener('click', () => {
      for (const x of pane.querySelectorAll('[data-pt]')) x.setAttribute('aria-selected', String(x === b));
      for (const p of pane.querySelectorAll('[data-ptp]')) p.hidden = p.dataset.ptp !== b.dataset.pt;
    });
    let boosted = false, boostT = 0, dragging = 0;
    // ---- tips: shown while a slider moves, or on hover / focus ----
    const show = d => { if (!d || !d.dataset.tip) return; const l = d.querySelector('label'); tip.innerHTML = `<b>${l ? l.textContent : ''}</b> ${d.dataset.tip}`; };
    pane.addEventListener('pointerover', e => { if (performance.now() - dragging > 1500) show(e.target.closest('.slider')); }); // a slider being moved keeps its own tip
    pane.addEventListener('focusin', e => show(e.target.closest('.slider')));
    pane.addEventListener('pointerdown', e => show(e.target.closest('.slider')));
    // ---- live answer: a short burst of fast time after a change ----
    window.__ppMoved = key => {
      dragging = performance.now(); const d = pane.querySelector(`.slider[data-key="${key}"]`); show(d);
      const play = $('play'), fast = $('fast');
      if (play && play.getAttribute('aria-pressed') !== 'true') return; // paused: the player wants it still
      if (fast && fast.getAttribute('aria-pressed') !== 'true') { fast.click(); boosted = true; }
      settle.hidden = !(fast && fast.getAttribute('aria-pressed') === 'true');
      clearTimeout(boostT); boostT = setTimeout(() => { if (boosted && fast.getAttribute('aria-pressed') === 'true') fast.click(); boosted = false; settle.hidden = true; }, 9000);
    };
    // ---- readouts ----
    const C = v => (isFinite(v) ? v.toFixed(1) : '–');
    const hist = {};
    function arrow(key, v, eps) { const h = hist[key] || (hist[key] = []); h.push(v); if (h.length > 6) h.shift(); const d = v - h[0]; return Math.abs(d) < eps ? '' : d > 0 ? '<i class="up" aria-label="rising">▲</i>' : '<i class="dn" aria-label="falling">▼</i>'; }
    function readouts() {
      const P = window.__planet, s = P && P.stats; if (!s || s.meanT === undefined) return;
      const sea = P.seaReadM === undefined ? (P.seaLevelM || 0) : P.seaReadM, items = [ /* build 108: the panel shows the sea's reading, which follows the ice's level slowly; the level itself is what the coasts and floods use */
        ['Coldest', C(s.minT) + ' °C', arrow('min', s.minT, 0.3)], ['Average', C(s.meanT) + ' °C', arrow('mean', s.meanT, 0.05)], ['Hottest', C(s.maxT) + ' °C', arrow('max', s.maxT, 0.3)],
        ['Sea level', (sea > 0 ? '+' : sea < 0 ? '−' : '') + Math.abs(sea) + ' m', arrow('sea', sea, 2)], ['Ice cover', Math.round((s.ice || 0) * 100) + '%', arrow('ice', s.ice || 0, 0.003)], ['Ocean', Math.round((P.p.ocean || 0) * 100) + '%', arrow('ocean', P.p.ocean || 0, 0.002)]];
      const WHY = { Average: 'temp', 'Sea level': 'sea', 'Ice cover': 'ice' }; /* build 58: tap a readout to ask why it moves */
      read.innerHTML = items.map(x => WHY[x[0]] ? `<div data-why="${WHY[x[0]]}" role="button" tabindex="0" title="Why?" class="st-read"><small>${x[0]}</small><b>${x[1]}</b>${x[2]}<i class="st-q">Why?</i></div>` : `<div><small>${x[0]}</small><b>${x[1]}</b>${x[2]}</div>`).join('');
    }
    // ---- the cut-away picture ----
    function picture() {
      const P = window.__planet, s = P && P.stats; if (!s) return;
      const W = cv.width, H = cv.height, p = P.p, dark = matchMedia('(prefers-color-scheme: dark)').matches || document.documentElement.dataset.theme === 'dark';
      g.clearRect(0, 0, W, H);
      const sky = g.createLinearGradient(0, 0, 0, H); const thin = Math.min(1, Math.max(0.15, Math.log10((p.pressure || 1) * 10) / 2));
      sky.addColorStop(0, dark ? '#0d1b33' : `rgba(${40 + 40 * (1 - thin)},${110 * thin + 30},${200 * thin + 40},1)`); sky.addColorStop(1, dark ? '#20406b' : '#9fd0f2');
      g.fillStyle = sky; g.fillRect(0, 0, W, H);
      // the planet: half a disc rising from the bottom, tilted by the axial tilt
      const cx = W / 2, cy = H * 1.42, R = H * 1.12, tilt = ((p.tilt || 0) * Math.PI) / 180;
      g.save(); g.translate(cx, cy); g.rotate(tilt * 0.35);
      const core = Math.min(1, (p.core || 1) / 2.2), layers = [[1, null], [0.93, `rgb(${150 + 60 * core},${70 + 40 * core},40)`], [0.78, `rgb(${210 + 40 * core},${110 + 60 * core},40)`], [0.6, `rgb(255,${170 + 60 * core},${60 + 80 * core})`]];
      // crust and surface: ocean and land shares, ice caps by ice cover
      g.beginPath(); g.arc(0, 0, R, Math.PI, 2 * Math.PI); g.closePath(); g.fillStyle = '#6b4f3a'; g.fill();
      const oc = p.ocean || 0, ice = Math.min(1, (s.ice || 0) * 1.6), seg = (a0, a1, col, r0, r1) => { g.beginPath(); g.arc(0, 0, r1, a0, a1); g.arc(0, 0, r0, a1, a0, true); g.closePath(); g.fillStyle = col; g.fill(); };
      const T = s.meanT, landCol = T > 24 ? '#c9b26a' : T > 8 ? '#5f9a4c' : T > -5 ? '#8f9a7a' : '#d8dde2';
      const N = 18; for (let i = 0; i < N; i++) { const a0 = Math.PI + (i / N) * Math.PI, a1 = a0 + Math.PI / N; seg(a0, a1, (i * 7) % N < oc * N ? '#1f5f9a' : landCol, R * 0.96, R); }
      const capA = ice * Math.PI * 0.42; seg(Math.PI, Math.PI + capA, '#f2f6f9', R * 0.95, R * 1.004); seg(2 * Math.PI - capA, 2 * Math.PI, '#f2f6f9', R * 0.95, R * 1.004);
      for (const [f, col] of layers.slice(1)) { g.beginPath(); g.arc(0, 0, R * f, Math.PI, 2 * Math.PI); g.closePath(); g.fillStyle = col; g.fill(); }
      g.beginPath(); g.arc(0, 0, R * 0.42, Math.PI, 2 * Math.PI); g.closePath(); const glow = g.createRadialGradient(0, 0, 0, 0, 0, R * 0.42); glow.addColorStop(0, '#fff6c8'); glow.addColorStop(1, `rgb(255,${190 + 50 * core},90)`); g.fillStyle = glow; g.fill();
      // the spin axis
      g.strokeStyle = 'rgba(255,255,255,.75)'; g.setLineDash([6, 6]); g.lineWidth = 2; g.beginPath(); g.moveTo(0, -R * 0.4); g.lineTo(0, -R * 1.18); g.stroke(); g.setLineDash([]);
      // trees and creatures standing on the curve, more as life covers more
      const lifeN = Math.round(Math.min(9, (s.plantCover || 0) * 14)); for (let i = 0; i < lifeN; i++) { const a = Math.PI * (1.3 + 0.4 * (i / Math.max(1, lifeN - 1))); const x = Math.cos(a) * R, y = Math.sin(a) * R; g.save(); g.translate(x, y); g.rotate(a + Math.PI / 2); g.fillStyle = '#2f6b33'; g.beginPath(); g.moveTo(-6, 0); g.lineTo(0, -16); g.lineTo(6, 0); g.fill(); g.restore(); }
      g.restore();
      // clouds: whiter with cloud albedo, more with cloud cover
      const cl = s.cloud || 0.5, ca = Math.min(1, (p.cloudAlbedo || 0.24) / 0.4);
      g.fillStyle = `rgba(255,255,255,${0.35 + 0.6 * ca})`;
      for (let i = 0; i < 1 + Math.round(cl * 3); i++) { const x = W * (0.18 + 0.27 * i), y = H * (0.2 + 0.06 * (i % 2)); g.beginPath(); g.ellipse(x, y, 34, 13, 0, 0, 7); g.ellipse(x + 22, y - 8, 22, 12, 0, 0, 7); g.ellipse(x - 20, y - 4, 18, 10, 0, 0, 7); g.fill(); }
      // sunlight: arrows in from the corner, and as many bounce back as the planet reflects
      const sol = Math.min(1.6, (p.solar || 1361) / 1361), al = s.albedo || 0.3, nIn = 4, nOut = Math.max(1, Math.round(al * 9));
      const arrowL = (x0, y0, x1, y1, col, w) => { g.strokeStyle = col; g.fillStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); const a = Math.atan2(y1 - y0, x1 - x0); g.beginPath(); g.moveTo(x1, y1); g.lineTo(x1 - 10 * Math.cos(a - 0.45), y1 - 10 * Math.sin(a - 0.45)); g.lineTo(x1 - 10 * Math.cos(a + 0.45), y1 - 10 * Math.sin(a + 0.45)); g.fill(); };
      for (let i = 0; i < nIn; i++) arrowL(W * 0.62 + i * 26, 6, W * 0.5 + i * 26, H * 0.48, `rgba(255,214,60,${0.55 + 0.3 * Math.min(1, sol)})`, 2 + 2 * sol);
      for (let i = 0; i < nOut; i++) arrowL(W * 0.3 + i * 12, H * 0.52, W * 0.2 + i * 12, H * 0.1, 'rgba(255,240,170,.85)', 1.6);
      // a label for what the picture says
      g.fillStyle = dark ? '#e8eef5' : '#0d2238'; g.font = '600 15px system-ui, sans-serif'; g.fillText(`reflects ${Math.round(al * 100)}%`, 12, H - 14);
      g.textAlign = 'right'; g.fillText(P.p.locked ? 'tidally locked' : `tilt ${(p.tilt || 0).toFixed(0)}°`, W - 12, H - 14); g.textAlign = 'left';
    }
    // ---- keep it fresh while it is open; follow the planet when it changes by itself ----
    const KEYS = [...pane.querySelectorAll('.slider[data-key]')].map(d => d.dataset.key);
    function tick() {
      if (pane.offsetParent === null) return; // not on screen
      readouts(); picture();
      if (performance.now() - dragging > 1500 && window.__syncSlider) for (const k of ['ocean', 'co2', 'o2', 'ch4']) if (KEYS.includes(k) && document.activeElement !== $('s-' + k)) window.__syncSlider(k);
    }
    setInterval(() => { if (!document.hidden) tick(); }, 700); tick();
    window.__pp = { readouts, picture, tick };
  }
})();
