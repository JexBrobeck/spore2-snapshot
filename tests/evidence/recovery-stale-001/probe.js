'use strict';
/* RECOVERY-STALE-001 diagnostic probe (evidence tool, not a tier suite). Proves the read-only trace names the cause of a stale backup.
   Each case pauses the backup at its staging readback (the same interception v_save_safety_recovery uses), makes ONE kind of change,
   releases it, and reads window.__recoveryStale:
     settings  — only localStorage 'spore2.player' changes  → expect worldHash true, settingsHash false, a settings.* path
     world     — one whole system step runs                  → expect worldHash false, a system.* path, calendar moved
     none      — nothing changes                             → expect the import to succeed and no new trace record
     cancelled — the player presses Cancel mid-backup        → expect sameRequest false, no comparison invented, no replacement
     map       — a Map in the live system is replaced         → expect the world component changed and the Map localized as one path
   Run: W=1400 H=850 node tests/serve.js tests/evidence/recovery-stale-001/probe.js */
module.exports = async (page, log) => {
  await page.waitForFunction(() => window.__save && window.Saves && document.getElementById('svcheck'));
  let passed = 0, failed = 0;
  const check = (n, ok, d) => { if (ok) passed++; else failed++; log(`${ok ? 'PASS' : 'FAIL'} ${n} — ${JSON.stringify(d)}`); };
  for (const kind of ['none', 'cancelled', 'settings', 'world', 'map', 'goals']) {
    const r = await page.evaluate(async kind => {
      const byId = id => document.getElementById(id), delay = ms => new Promise(r => setTimeout(r, ms));
      if (byId('welcome') && !byId('welcome').hidden) byId('welcomeok').click();
      if (byId('play').getAttribute('aria-pressed') === 'true') byId('play').click();
      const input = await (await fetch('tests/fixtures/living.s2w.txt')).text();
      __restart(Object.assign({}, PlanetSim.DEFAULTS, { seed: 4242 }));
      if (kind === 'map') window.__sys().system.__probeMap = new Map([['k', 1]]);
      byId('svimport').click(); await Saves.check(input, 'replacement');
      /* goals (DIR-D338 RST-R3-F01): put the world in a state the goal record has not latched yet — a nearly dry ocean, which
         goals.js c.dry records in mem.dry — in the same task as the click below. The capture therefore includes the dry world,
         and the latch is still pending; the scheduled check that the 2 s timer runs inside the held window writes mem alone.
         No module API is called, so this is the real path, and no world field is touched after the capture. */
      if (kind === 'goals') window.__planet.p.ocean = 0.01;
      const hashBefore = Saves.hash(Saves.snapshot()), bankBefore = window.__save.snapshotGame().bank;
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
      if (kind === 'map') window.__sys().system.__probeMap = new Map([['k', 2]]); /* a new Map object: the captured snapshot keeps the old one */
      if (kind === 'cancelled') byId('svcancel').click();
      if (kind === 'goals') { /* wait for the scheduled check itself to run inside the held window; 6 s is three timer periods */ for (let i = 0; i < 600; i++) { if (/dry/.test(JSON.stringify((window.Goals.state() || {}).mem || {}))) break; await delay(10); } }
      if (kind === 'world') { const h = window.__saveHold; window.__saveHold = 0; window.__test.step(); window.__test.step(); window.__saveHold = h; }
      if (held) held(); released = !!held;
      for (let i = 0; i < 300 && !(byId('svimp').hidden || /changed during the backup/.test((byId('svprev') || {}).textContent || '')); i++) { if (kind === 'cancelled' && i > 50) break; await delay(20); }
      __save.idb = idb; if (kind === 'settings') { if (old === null) localStorage.removeItem('spore2.player'); else localStorage.setItem('spore2.player', old); }
      const hashAfter = Saves.hash(Saves.snapshot()); if (kind === 'map') delete window.__sys().system.__probeMap;
      const bankAfter = window.__save.snapshotGame().bank;
      const L = window.__recoveryStale || [];
      return { released, worldKept: hashAfter === hashBefore, bankKept: bankAfter === bankBefore, imported: byId('svimp').hidden && hashAfter !== hashBefore, stale: /changed during the backup/.test((byId('svprev') || {}).textContent || ''), newRecords: L.length - before, last: L[L.length - 1] || null };
    }, kind);
    const t = r.last || {}, A = t.authoritative || {}, P = (t.localization || {}).paths || [];
    if (kind === 'none') check('none: the import succeeds and no stale record is written', r.released && r.imported && !r.stale && r.newRecords === 0, r);
    if (kind === 'cancelled') check('cancelled: no replacement; the record says sameRequest false with no world/settings comparison invented', r.released && r.worldKept && !r.imported && r.newRecords >= 1 && t.sameRequest === false && t.authoritative === null && t.localization === null, { worldKept: r.worldKept, n: r.newRecords, t });
    if (kind === 'settings') check('settings: refused as stale; authoritative world equal, settings changed; localized to settings.player', r.released && r.stale && r.newRecords >= 1 && A.worldEqual === true && A.settingsEqual === false && P.some(p => p.startsWith('settings')), { stale: r.stale, n: r.newRecords, t });
    if (kind === 'world') check('world: refused as stale; authoritative world changed; localized under system with the calendar moved', r.released && r.stale && r.newRecords >= 1 && A.worldEqual === false && P.some(p => p.startsWith('system')) && t.localization.t[0] !== t.localization.t[1], { stale: r.stale, n: r.newRecords, t });
    if (kind === 'map') check('map: refused as stale; authoritative world changed; the replaced Map is localized as one path, not silently dropped', r.released && r.stale && A.worldEqual === false && P.includes('system.__probeMap'), { stale: r.stale, paths: P, truncated: t.localization && t.localization.truncated });
    /* RST-R3-F01: this is a SYNTHETIC reproduction, not a confirmation of the hosted occurrence; the hosted one is named by its run.
       It must show a mem-only difference with on, done, paid and flags equal, and the world and the bank untouched. */
    if (kind === 'goals') check('goals (synthetic, scheduled path): a goal check inside the backup window refuses the import as settings-only stale, mem alone unequal, world and bank untouched', r.released && r.stale && r.worldKept && r.bankKept && r.newRecords >= 1 && A.worldEqual === true && A.settingsEqual === false && P.some(p => p.startsWith('settings.goals')) && t.goals && t.goals.equal === false && t.goals.parts && t.goals.parts.on === true && t.goals.parts.done === true && t.goals.parts.paid === true && t.goals.parts.flags === true && t.goals.parts.mem === false, { synthetic: true, stale: r.stale, worldKept: r.worldKept, bankKept: r.bankKept, paths: P, parts: t.goals && t.goals.parts, memKeys: t.goals && t.goals.current ? Object.keys(t.goals.current.mem || {}) : null });
    await page.reload(); await page.waitForFunction(() => window.__save && window.Saves && document.getElementById('svcheck'));
  }
  log(`${passed} passed, ${failed} failed`);
  return { passed, failed };
};
