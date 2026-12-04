'use strict';

// Run with tests/serve.js. Faults are injected at the existing storage and file-read seams.
module.exports = async (page, log) => {
  await page.waitForFunction(() => window.__save && window.Saves && document.querySelector('#svcheck'));
  const results = await page.evaluate(async () => {
    const outcomes = [];
    const check = (name, ok, detail = '') => outcomes.push({ name, ok, detail });
    const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
    const deferred = () => {
      let resolve;
      const promise = new Promise(done => { resolve = done; });
      return { promise, resolve };
    };
    const until = async predicate => {
      for (let attempt = 0; attempt < 750; attempt++) {
        if (predicate()) return true;
        await delay(20);
      }
      return false;
    };
    const byId = id => document.getElementById(id);
    const click = id => byId(id)?.click();
    if (byId('welcome') && !byId('welcome').hidden) click('welcomeok');
    if (byId('play')?.getAttribute('aria-pressed') === 'true') click('play');
    const fingerprint = () => Saves.hash(Saves.snapshot());
    const read = async name => (await fetch('tests/fixtures/' + name + '.s2w.txt')).text();
    const [a, b] = await Promise.all(['young', 'living'].map(read));
    const [worldA, worldB] = await Promise.all([a, b].map(text => Saves.open(text)));
    // Fixture decode and normal page restore can expose different derived fields. Compare live fingerprints.
    Saves.apply(worldA, 'expected A');
    const hashA = fingerprint();
    Saves.apply(worldB, 'expected B');
    const hashB = fingerprint();
    const showsB = () => byId('svprev').textContent.includes('year ' + worldB.preview.year);
    const idb = __save.idb;
    const backupSlot = 'import-backup';
    const reset = () => { __restart(Object.assign({}, PlanetSim.DEFAULTS, { seed: 4242 })); click('svimport'); return fingerprint(); };
    const restore = () => { __save.idb = idb; };
    const get = slot => idb('readonly', store => store.get(slot));

    const confirmImport = async () => {
      for (let attempt = 0; attempt < 2; attempt++) {
        click('svload');
        await until(() => byId('svloadunbacked') || byId('svimp').hidden ||
          (!byId('svload')?.disabled && /world changed during the backup/.test(byId('svprev').textContent)));
        if (byId('svloadunbacked') || byId('svimp').hidden) break;
      }
    };

    // Allow the actual code to serialize and reopen real fixtures. Only the transaction result is forced.
    try {
      const before = reset();
      __save.idb = (mode, fn) => mode === 'readwrite'
        ? Promise.reject(new Error('control: storage unavailable')) : idb(mode, fn);
      await Saves.check(b, 'B');
      await confirmImport();
      check('Failed backup leaves the original world open', fingerprint() === before);
      check('Bypass requires an explicit new action with a loss warning',
        byId('svloadunbacked')?.textContent === 'Load without a backup' && /permanently lose/.test(byId('svprev').textContent), byId('svprev').textContent);
      click('svcancel');
      check('Cancel after backup failure keeps the original world', fingerprint() === before && byId('svprev').hidden);
      reset();
      await Saves.check(b, 'B');
      await confirmImport();
      const bypass = byId('svloadunbacked');
      bypass?.click();
      check('Explicit bypass loads the displayed world', !!bypass && fingerprint() === hashB && byId('svimp').hidden,
        'button ' + !!bypass + ', expected ' + hashB + ', got ' + fingerprint() + ', ' + byId('savemsg').textContent);
    } finally { restore(); }

    {
      const before = reset();
      await Saves.check(b, 'B');
      await confirmImport();
      await delay(500);
      await Saves.autosave('control: follow-up', true);
      const [backup, auto] = await Promise.all([get(backupSlot), get('auto')]);
      const openedBackup = backup && await Saves.open(backup.bytes);
      const openedAuto = auto && await Saves.open(auto.bytes);
      if (openedAuto) Saves.apply(openedAuto, 'inspect autosave');
      const autoHash = fingerprint();
      if (openedBackup) Saves.apply(openedBackup, 'inspect backup');
      const backupHash = fingerprint();
      check('Normal and follow-up autosaves use a different key from the recovery copy',
        !!backup && !!auto && backupHash === before && autoHash === hashB,
        'backup ' + backupHash + '/' + before + ', auto ' + autoHash + '/' + hashB);
      check('The recovery row is loadable but has no save-over control',
        !!document.querySelector('[data-slot="import-backup"] button[data-sv="load"]:enabled') &&
          !document.querySelector('[data-slot="import-backup"] button[data-sv="save"]'));
      check('The pre-import world can be reopened at its exact fingerprint',
        !!backup && await Saves.loadFrom(backupSlot) && fingerprint() === before);
    }

    {
      reset();
      const gate = deferred();
      class LateWorld extends Blob {
        async arrayBuffer() { await gate.promise; return super.arrayBuffer(); }
      }
      const early = Saves.check(new LateWorld([a]), 'A');
      await Saves.check(b, 'B');
      gate.resolve();
      await early;
      check('Preview retains the most recent selection when an earlier file completes last',
        showsB());
      await confirmImport();
      check('Confirmation loads the same most recently selected world', fingerprint() === hashB, 'A=' + hashA + ' B=' + hashB + ' actual=' + fingerprint());
      await delay(500);
      const pending = deferred();
      class CancelledWorld extends Blob {
        async arrayBuffer() { await pending.promise; return super.arrayBuffer(); }
      }
      const before = reset();
      const cancelled = Saves.check(new CancelledWorld([a]), 'cancelled');
      click('svimpclose');
      pending.resolve();
      await cancelled;
      check('Closing the import invalidates an unfinished file read',
        byId('svimp').hidden && !byId('svprev').querySelector('#svload') && fingerprint() === before);
    }

    {
      const before = reset();
      const write = deferred(), entered = deferred();
      let blocked = false;
      __save.idb = (mode, fn) => {
        if (mode === 'readwrite' && !blocked) {
          blocked = true;
          entered.resolve();
          return write.promise.then(() => idb(mode, fn));
        }
        return idb(mode, fn);
      };
      try {
        await Saves.check(a, 'A');
        click('svload');
        if (await until(() => blocked)) {
          await entered.promise;
          await Saves.check(b, 'B');
          write.resolve();
          await delay(400);
        } else write.resolve();
        check('A superseded confirmation cannot apply after its backup completes',
          fingerprint() === before && !byId('svimp').hidden && showsB());
      } finally { write.resolve(); restore(); }
    }

    {
      reset();
      const write = deferred();
      const calls = [];
      const snapshotGame = __save.snapshotGame;
      let name = 'first';
      __save.snapshotGame = () => {
        const g = snapshotGame();
        g.system.bodies[g.cur].name = name;
        return g;
      };
      __save.idb = (mode, fn) => idb(mode, mode === 'readonly' ? fn : store => {
        const operation = fn({ put: (record, slot) => ({ record, slot }) });
        calls.push(operation.record.meta.planet);
        return store.put(operation.record, operation.slot);
      });
      // Hold the first transaction outside IDB, where serialization is the application's responsibility.
      const persist = __save.idb;
      let started = 0;
      __save.idb = (mode, fn) => {
        if (mode !== 'readwrite') return persist(mode, fn);
        started++;
        return started === 1 ? write.promise.then(() => persist(mode, fn)) : persist(mode, fn);
      };
      try {
        const first = Saves.saveTo('slot3');
        await until(() => started === 1);
        name = 'second';
        const second = Saves.saveTo('slot3');
        await delay(300);
        const serialized = started === 1;
        write.resolve();
        const saved = await Promise.all([first, second]);
        const final = await get('slot3');
        check('Same-slot saves commit in invocation order and preserve both invocation snapshots',
          serialized && saved.every(Boolean) && calls.join(',') === 'first,second' && final?.meta.planet === 'second',
          'write order ' + calls.join(',') + ', final ' + final?.meta.planet);
      } finally { write.resolve(); restore(); __save.snapshotGame = snapshotGame; }
    }
    return outcomes;
  });
  for (const result of results) log((result.ok ? 'PASS ' : 'FAIL ') + result.name + (result.detail ? ' — ' + result.detail : ''));
  const passed = results.filter(result => result.ok).length;
  return { passed, failed: results.length - passed };
};
