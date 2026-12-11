'use strict';

module.exports = async (page, log) => {
  if (process.env.RC_PLANT) await page.evaluate(p => { window.__rcPlant = p; }, process.env.RC_PLANT); /* planted controls only; never set in a tier */
  await page.waitForFunction(() => window.__save && window.Saves && document.getElementById('svcheck'));
  const rows = await page.evaluate(async () => {
    const results = [];
    const check = (name, pass, detail = '') => results.push({name, pass: !!pass, detail});
    const byId = id => document.getElementById(id);
    const click = id => byId(id)?.click();
    const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
    const until = async predicate => {
      for (let attempt = 0; attempt < 375; attempt++) {
        if (predicate()) return true;
        await delay(20);
      }
      return false;
    };
    if (byId('welcome') && !byId('welcome').hidden) click('welcomeok');
    if (byId('play').getAttribute('aria-pressed') === 'true') click('play');
    const input = await (await fetch('tests/fixtures/living.s2w.txt')).text();
    const opened = await Saves.open(input);
    const solarInput = opened.g.system.bodies[opened.g.cur].planet.p.solar;
    const worldHash = () => Saves.hash(Saves.snapshot());
    const idb = __save.idb;
    const protectedKey = 'import-backup', stagePrefix = protectedKey + '-stage-';
    /* Only the staging copy's readback is held or faulted. Ordinary reads of the protected slot (the slot list refreshing, an autosave) must pass
       through: catching one of those first made the check inspect the earlier backup (150fde26…, Windows and PHONE-FIT runs), DIR-D155. */
    const recoveryRead = key => typeof key === 'string' && key.startsWith(stagePrefix);
    const get = key => idb('readonly', store => store.get(key));
    const recovery = async () => {
      const stored = await get(protectedKey);
      return stored ? Saves.hash(await Saves.decode(stored.bytes)) : null;
    };
    const prepare = async seed => {
      __restart(Object.assign({}, PlanetSim.DEFAULTS, {seed}));
      click('svimport');
      await Saves.check(input, 'replacement');
      return worldHash();
    };
    const oneRead = (mode, fn) => mode === 'readonly' ? fn({ get: key => key }) : null;
    const plant = window.__rcPlant || '';
    const tryNormal = async () => {
      if (plant === 'stale' && !window.__rcPlanted) { window.__rcPlanted = true; return until(() => false); } /* planted control: an earlier backup exists, this import never runs */
      click('svload');
      return until(() => byId('svimp').hidden || !!(byId('svloadunbacked') && !byId('svloadunbacked').disabled) ||
        /world changed during the backup/.test(byId('svprev').textContent));
    };

    /* PG-RECOVERY (AUD-D211): setup earns credit only when THIS backed import succeeded and the protected record is the exact world it replaced.
       tryNormal ends on three outcomes; only 'imported' is a successful setup. A previous backup, a refused import or a late backup from another
       operation fails here, and the diagnostics say which of those happened (harness timing vs application refusal). */
    const T0 = performance.now(), diag = [];
    if (plant === 'stale') { await prepare(99); window.__rcPlanted = true; await (async () => { click('svload'); await until(() => byId('svimp').hidden); })(); window.__rcPlanted = false; await delay(800); }
    const preHash = await prepare(4242);
    const priorRecord = await recovery();
    diag.push('prepared@' + Math.round(performance.now() - T0) + ' pre=' + String(preHash).slice(0, 12) + ' priorRecord=' + String(priorRecord).slice(0, 12));
    const tnOk = await tryNormal();
    const outcome = !tnOk ? 'timeout' : byId('svimp').hidden ? 'imported'
      : /world changed during the backup/.test(byId('svprev').textContent) ? 'world-changed' : 'unbacked-offered';
    diag.push('outcome=' + outcome + '@' + Math.round(performance.now() - T0) + ' svprev=' + JSON.stringify((byId('svprev') || {}).textContent || '').slice(0, 140));
    let good = null, waited = 0;
    if (outcome === 'imported') for (; waited < 5000; waited += 50) { good = await recovery(); if (good === preHash) break; await delay(50); }
    const postHash = worldHash();
    diag.push('record=' + String(good).slice(0, 12) + ' after ' + waited + 'ms; matchesPre=' + (good === preHash) + ' worldReplaced=' + (postHash !== preHash));
    /* DIR-D331: a key can be listed while its record reads back empty. Say which of the two it is, for every key: present or not,
       and the value's shape (no bytes, a typed array and its length, its metadata). A null record beside a live key then names its
       own cause instead of leaving a bare key list to argue about. Read-only. */
    /* DIR-D338 RST-R3-F2: keys and values are read in ONE readonly transaction, so the evidence cannot mix two states of the store.
       The dump is capped at 4000 characters and says so when it cuts; keys are few and shapes short, so the cap should not
       be reached, but it is a cap. Stage keys are labelled, and nothing is called
       harmless before it has been captured. */
    if (good !== preHash) {
      let dump = null;
      try {
        dump = await idb('readonly', st => {
          const box = { keys: null, vals: null, get result() { return this.keys && this.vals ? this.keys.map((k, i) => [k, this.vals[i]]) : null; } };
          st.getAllKeys().onsuccess = e => { box.keys = e.target.result; };
          st.getAll().onsuccess = e => { box.vals = e.target.result; };
          return box;
        });
      } catch (e) { dump = [['(store)', 'read failed: ' + e.message]]; }
      const shape = (dump || []).map(([k, v]) => {
        const stage = typeof k === 'string' && k.startsWith(stagePrefix) ? 'stage ' : '';
        if (typeof k !== 'string') return [String(k), 'unreadable key'];
        if (v === undefined) return [stage + k, 'key present, value undefined'];
        if (v === null) return [stage + k, 'key present, value null'];
        const bytes = v.bytes;
        return [stage + k, !bytes ? 'record without bytes'
          : (bytes.constructor && bytes.constructor.name) + ' ' + (bytes.length === undefined ? '?' : bytes.length) + ' bytes'
            + (v.meta ? ' meta ' + (v.meta.planet || '?') + '@' + (v.meta.year || 0) + ' bytes=' + (v.meta.size || 0) : ' no meta')];
      });
      diag.push('idb store, one transaction: ' + JSON.stringify(shape).slice(0, 4000) + (JSON.stringify(shape).length > 4000 ? '…(truncated at 4000)' : ''));
    }
    window.__recoveryDiag = diag;
    const setupOk = outcome === 'imported' && good === preHash && postHash !== preHash;
    /* RST-F04: on the setup predicate's own failure, print the newest RECOVERY-STALE-001 record whole (and how many there are) — read-only evidence */
    if (!setupOk) { const L = window.__recoveryStale || [], last = L.length ? JSON.stringify(L[L.length - 1]) : 'none'; diag.push('RECOVERY-STALE-001 records=' + L.length + ' newest=' + (last.length > 6000 ? last.slice(0, 6000) + '…(truncated)' : last)); }
    check('Setup: this backed import succeeded and its protected record is the exact pre-import world', setupOk, diag.join(' | '));

    await prepare(731);
    const priorSolar = __planet.p.solar;
    let before;
    let inspected = false, releaseRead, stagedHash, stagedSolar;
    __save.idb = async (mode, fn) => {
      const key = oneRead(mode, fn);
      if (!recoveryRead(key) || inspected) return idb(mode, fn);
      const stored = await idb(mode, fn);
      const decoded = await Saves.decode(stored.bytes);
      stagedHash = Saves.hash(decoded);
      stagedSolar = decoded.system.bodies[decoded.cur].planet.p.solar;
      return new Promise(resolve => {
        releaseRead = () => resolve(stored);
        inspected = true;
      });
    };
    let changed;
    try {
      /* The slot list reads the protected slot while the hook is installed, as it can at any moment in play: that read must not be taken for the stage. */
      await Saves.refresh();
      before = worldHash();
      click('svload');
      if (await until(() => inspected || byId('svimp').hidden) && inspected) {
        __planet.set('solar', priorSolar + 17);
        changed = worldHash();
        releaseRead();
        await until(() => /world changed during the backup/.test(byId('svprev').textContent) || byId('svimp').hidden);
      }
      check('Staged bytes retain the isolated pre-mutation snapshot', inspected && stagedHash === before && stagedSolar === priorSolar,
        'captured ' + before + ', staged ' + stagedHash);
      check('An authorized intervening mutation invalidates the confirmation and preserves the changed world',
        !!changed && changed !== before && worldHash() === changed && __planet.p.solar === priorSolar + 17 &&
        !byId('svimp').hidden && /world changed during the backup/.test(byId('svprev').textContent));
      check('Stale capture preserves the previous protected backup', !!good && await recovery() === good);
    } finally { releaseRead?.(); __save.idb = idb; }
    check('The earlier backup is recoverable after the stale attempt',
      !!good && await Saves.loadFrom(protectedKey) && worldHash() === good);

    const beforeRetry = await prepare(732);
    let throwRead = true, readFaults = 0;
    __save.idb = async (mode, fn) => {
      const key = oneRead(mode, fn);
      if (!recoveryRead(key)) return idb(mode, fn);
      readFaults++;
      if (throwRead) throw Error('control: cannot read stage');
      const stored = await idb(mode, fn);
      return { ...stored, bytes: new TextEncoder().encode('corrupt readback') };
    };
    try {
      await Saves.refresh(); /* a protected-slot read here must not count as a staging readback fault */
      await tryNormal();
      check('Readback rejection leaves both the world and earlier backup intact',
        readFaults === 1 && worldHash() === beforeRetry && await recovery() === good && !!byId('svloadunbacked'));
      throwRead = false;
      await tryNormal();
      check('Corrupt readback on retry leaves both the world and earlier backup intact',
        readFaults === 2 && worldHash() === beforeRetry && await recovery() === good && !!byId('svloadunbacked'));
    } finally { __save.idb = idb; }
    await tryNormal();
    check('Successful retry promotes the verified backup and loads the replacement',
      byId('svimp').hidden && __planet.p.solar === solarInput && worldHash() !== beforeRetry && await recovery() === beforeRetry);
    check('The promoted recovery restores the world from immediately before successful retry',
      await Saves.loadFrom(protectedKey) && worldHash() === beforeRetry);
    return results;
  });
  for (const row of rows) log((row.pass ? 'PASS ' : 'FAIL ') + row.name + (row.detail ? ' — ' + row.detail : ''));
  return { passed: rows.filter(row => row.pass).length, failed: rows.filter(row => !row.pass).length };
};
