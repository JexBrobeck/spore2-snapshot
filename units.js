/* Spore 2 — units (build 80b): show temperatures in Celsius or Fahrenheit, as the player chooses.
 * The game thinks and writes in Celsius. When the player picks Fahrenheit, every temperature on the page is rewritten as it appears:
 * a reading (12 °C, a range "24 to 28 °C", "3 / 30 °C") becomes °F by F = C × 9/5 + 32; a change ("by up to 12 °C", "2 °C warmer",
 * "°C vs. the average") becomes °F by × 9/5 alone. Switching back rewrites them the other way. The choice is kept on the device.
 */
(function (root) {
  'use strict';
  const KEY = 'spore2.unit';
  let unit = null;
  try { unit = localStorage.getItem(KEY); } catch (e) {}
  /* PH-07: a browser set to a United States locale starts in Fahrenheit; the toggle still decides from then on,
     and an explicit earlier choice always wins. */
  if (unit !== 'F' && unit !== 'C') {
    let langs = [];
    try { langs = navigator.languages && navigator.languages.length ? [...navigator.languages] : [navigator.language || '']; } catch (e) { langs = []; }
    unit = langs.some(l => /^en[-_]US\b/i.test(String(l))) ? 'F' : 'C';
  }
  const num = '[-−]?\\d+(?:[.,]\\d+)?';
  const RE = new RegExp(`(${num})((?:\\s*(?:to|/|–|→)\\s*${num})*)(\\s?)°([CF])\\b`, 'g');
  const DELTA_BEFORE = /(?:by(?: up to)?|of|±|\+|change(?:d)? by|rise of|fall of|up to)\s*$/i, DELTA_AFTER = /^\s*(?:vs\b|warmer|colder|cooler|hotter|higher|lower|change|per\b|a year)/i;
  const conv = (v, from, to, delta) => (from === to ? v : to === 'F' ? (delta ? v * 1.8 : v * 1.8 + 32) : delta ? v / 1.8 : (v - 32) / 1.8);
  const fmt = (orig, v) => { const d = (orig.split(/[.,]/)[1] || '').length; return (v < 0 ? '-' : '') + Math.abs(v).toFixed(d); };
  /** Rewrite every temperature in a string into the chosen unit. */
  function text(s, to) {
    to = to || unit;
    if (!s || s.indexOf('°') < 0) return s;
    return s.replace(RE, (m, a, rest, sp, from, off, all) => {
      if (from === to) return m;
      const delta = DELTA_BEFORE.test(all.slice(Math.max(0, off - 16), off)) || DELTA_AFTER.test(all.slice(off + m.length, off + m.length + 12));
      const one = x => { const v = parseFloat(x.replace('−', '-').replace(',', '.')); return isFinite(v) ? fmt(x, conv(v, from, to, delta)) : x; };
      return one(a) + rest.replace(new RegExp(num, 'g'), one) + sp + '°' + to;
    });
  }
  /* rewrite text nodes as the page changes */
  function walk(node) {
    if (node.nodeType === 3) { const t = node.nodeValue; if (t && t.indexOf('°') >= 0) { const n = text(t); if (n !== t) node.nodeValue = n; } return; }
    if (node.nodeType !== 1 || node.tagName === 'SCRIPT' || node.tagName === 'STYLE') return;
    for (let c = node.firstChild; c; c = c.nextSibling) walk(c);
  }
  let obs = null;
  function start() {
    if (typeof document === 'undefined' || obs) return;
    obs = new MutationObserver(ms => { for (const m of ms) { if (m.type === 'characterData') walk(m.target); else for (const n of m.addedNodes) walk(n); } });
    obs.observe(document.body, { subtree: true, childList: true, characterData: true });
    walk(document.body);
  }
  function set(u) { unit = u === 'F' ? 'F' : 'C'; try { localStorage.setItem(KEY, unit); } catch (e) {} if (typeof document !== 'undefined') { walk(document.body); document.querySelectorAll('[data-unit]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.unit === unit))); } }
  const api = { text, set, get: () => unit, start };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else { root.Units = api; if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start(); }
})(typeof window !== 'undefined' ? window : globalThis);
