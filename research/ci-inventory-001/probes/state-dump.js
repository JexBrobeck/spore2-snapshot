/* CI-INVENTORY-001 — page-side readouts shared by the two probes.
 *
 * Loaded through page.addScriptTag in a probe, or inlined by string in page.evaluate. It only reads:
 * no handler is installed, no state is written, no game control is pressed by this file.
 */
'use strict';

/* The settings identity exactly as saves.js builds it: hash({ captureSettings: snapshot().settings }). */
async function settingsIdentity() {
  const s = window.Saves;
  const settings = {
    goals: window.Goals ? Goals.state() : null,
    speed: window.__speed ? window.__speed() : 1,
    player: (() => { try { return localStorage.getItem('spore2.player') || ''; } catch (e) { return ''; } })()
  };
  return { hash: s.hash({ captureSettings: settings }), goalsMemKeys: settings.goals && settings.goals.mem ? Object.keys(settings.goals.mem) : null, goalsOn: settings.goals ? settings.goals.on : null };
}

/* Everything a save decision can depend on, read without touching the world. */
async function saveReadout() {
  const p = window.__planet;
  const half = p && typeof p.half === 'number' ? p.half : null;
  const s = await settingsIdentity();
  return {
    world: window.Saves.hash(window.Saves.snapshot()),
    settings: s.hash,
    goalsMemKeys: s.goalsMemKeys,
    goalsOn: s.goalsOn,
    play: (document.getElementById('play') || {}).getAttribute ? document.getElementById('play').getAttribute('aria-pressed') : null,
    half: half,
    year: p ? Math.round(p.year) : null,
    bank: p ? p.bank : null,
    solar: p && p.p ? p.p.solar : null,
    at: Math.round(performance.now())
  };
}

module.exports = { settingsIdentity, saveReadout };
