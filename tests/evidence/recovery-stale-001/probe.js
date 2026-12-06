'use strict';
/* RECOVERY-STALE-001 diagnostic probe (evidence tool, not a tier suite). Proves the read-only trace names the cause of a stale backup.
   Each case pauses the backup at its staging readback (the same interception v_save_safety_recovery uses), makes ONE kind of change,
   releases it, and reads window.__recoveryStale:
     settings  — only localStorage 'spore2.player' changes  → expect worldHash true, settingsHash false, a settings.* path
     world     — one whole system step runs                  → expect worldHash false, a system.* path, calendar moved
     none      — nothing changes                             → expect the import to succeed and no new trace record
   Run: W=1400 H=850 node tests/serve.js tests/evidence/recovery-stale-001/probe.js */
module.exports = async (page, log) => {
  await page.waitForFunction(() => window.__save && window.Saves && document.getElementById('svcheck'));
  let passed = 0, failed = 0;
  const check = (n, ok, d) => { if (ok) passed++; else failed++; log(`${ok ? 'PASS' : 'FAIL'} ${n} — ${JSON.stringify(d)}`); };
  for (const kind of ['none', 'settings', 'world']) {
    const r = await page.evaluate(async kind => {
      const byId = id => document.getElementById(id), delay = ms => new Promise(r => setTimeout(r, ms));
      if (byId('welcome') && !byId('welcome').hidden) byId('welcomeok').click();
      if (byId('play').getAttribute('aria-pressed') === 'true') byId('play').click();
      const input = await (await fetch('tests/fixtures/living.s2w.txt')).text();
      __restart(Object.assign({}, PlanetSim.DEFAULTS, { seed: 4242 }));
      byId('svimport').click(); await Saves.check(input, 'replacement');
      const before = (window.__recoveryStale || []).length, idb = __save.idb; let released = false, held = null;
      __save.idb = async (mode, fn) => {
        const key = mode === 'readonly' ? fn({ get: k => k }) : null;
        if (held || typeof key !== 'string' || !key.startsWith('import-backup-stage-')) return idb(mode, fn);
        const stored = await idb(mode, fn);
        return new Promise(res => { held = () => res(stored); });
      };
      byId('svload').click();
      for (let i = 0; i < 200 && !held; i++) await delay(10);
      const old = localStorage.getItem('spore2.player');
      if (kind === 'settings') localStorage.setItem('spore2.player', (old || '') + '-probe');
      if (kind === 'world') { const h = window.__saveHold; window.__saveHold = 0; window.__test.step(); window.__test.step(); window.__saveHold = h; }
      if (held) held(); released = !!held;
      for (let i = 0; i < 300 && !(byId('svimp').hidden || /changed during the backup/.test(byId('svprev').textContent)); i++) await delay(20);
      __save.idb = idb; if (kind === 'settings') { if (old === null) localStorage.removeItem('spore2.player'); else localStorage.setItem('spore2.player', old); }
      const L = window.__recoveryStale || [];
      return { released, imported: byId('svimp').hidden, stale: /changed during the backup/.test(byId('svprev').textContent), newRecords: L.length - before, last: L[L.length - 1] || null };
    }, kind);
    const t = r.last || {};
    if (kind === 'none') check('none: the import succeeds and no stale record is written', r.released && r.imported && !r.stale && r.newRecords === 0, r);
    if (kind === 'settings') check('settings: refused as stale; the trace says world unchanged, settings changed, with a settings path', r.released && r.stale && r.newRecords >= 1 && t.worldHash === true && t.settingsHash === false && (t.paths || []).some(p => p.startsWith('settings')), { stale: r.stale, n: r.newRecords, t });
    if (kind === 'world') check('world: refused as stale; the trace says the world changed, with a system path and the calendar moved', r.released && r.stale && r.newRecords >= 1 && t.worldHash === false && (t.paths || []).some(p => p.startsWith('system')) && t.t && t.t[0] !== t.t[1], { stale: r.stale, n: r.newRecords, t });
    await page.reload(); await page.waitForFunction(() => window.__save && window.Saves && document.getElementById('svcheck'));
  }
  log(`${passed} passed, ${failed} failed`);
  return { passed, failed };
};
