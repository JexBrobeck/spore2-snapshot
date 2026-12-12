// P-M1 r4 planted control for the guard (GPT-R78, duet-R29): a stored record is put in the auto slot before the guard runs,
// so the guard must FAIL. The run is kept as evidence; a PASS here would mean the guard can be satisfied by a page that
// already holds a save, which is exactly what it exists to rule out.
'use strict';
module.exports = async (page, log) => {
  let passed = 0, failed = 0;
  const check = (n, ok, d) => { ok ? passed++ : failed++; log((ok ? 'PASS ' : 'FAIL ') + n + (d !== undefined ? ' — ' + JSON.stringify(d) : '')); };
  await page.waitForFunction(() => window.__save && window.Saves, null, { timeout: 60000 });
  /* the plant: one record in auto, written before the guard is read */
  await page.evaluate(async () => { try { await window.__save.idb('readwrite', st => st.put({ v: 2, bytes: new Uint8Array([1, 2, 3]), meta: { name: 'planted', planet: 'plant', year: 1, when: Date.now(), size: 3 } }, 'auto')); } catch (e) {} });
  const settled = await page.waitForFunction(() => !window.Saves || !window.Saves.holding || window.Saves.holding() === false, null, { timeout: 30000 }).then(() => true, () => false);
  const records = await page.evaluate(async () => { try { let n = 0; for (const s of ['slot1', 'slot2', 'slot3', 'auto', 'import-backup', 'manual']) { const r = await window.__save.idb('readonly', st => st.get(s)); if (r) n++; } return n; } catch (e) { return 'error'; } });
  /* the guard as the three probes use it */
  const guardOk = settled && records === 0;
  check('PLANTED: the guard must FAIL when the store already holds a record', guardOk === false, { settled, records, guardOk });
  log(guardOk ? 'planted run did not fail: the guard is satisfied by a stored save' : 'planted run failed as it must');
  return { passed, failed };
};
