// SAVE-ROUNDTRIP-001 r2 (DIR-D153): one link of a live cross-build chain, run in the real page of one build.
// env IN: an S2W text file (or a fixture name under tests/fixtures), OUT: where to write this build's resave and identity.
// The page opens the save, applies it as the running game (Saves.apply, the import path), takes a fresh live snapshot (Saves.snapshot),
// encodes it the way an export does, and records the complete authoritative identity Saves.hash(snapshot) with settings separately.
const fs = require('fs'), path = require('path');
module.exports = async (page, log) => {
  let passed = 0, failed = 0; const check = (n, ok, x) => { ok ? passed++ : failed++; log((ok ? 'PASS ' : 'FAIL ') + n + (x !== undefined ? ' — ' + x : '')); };
  await new Promise(r => setTimeout(r, 6000));
  /* P-M1 r4 adaptation (CLAUDE-R275): the successor auto-loads the newest save on every page load. The chain link applies
     its own input save, so it first waits for that boot scan to settle (Saves.holding() false on an empty store). At
     9662134 holding() does not exist, so the wait resolves at once. No oracle is changed. */
  const bootSettled = await page.waitForFunction(() => !window.Saves || !window.Saves.holding || window.Saves.holding() === false, null, { timeout: 30000 }).then(() => true, () => false);
  /* GPT-R78: the empty store is checked, not assumed. Every slot must be empty at this point, because each chain link
     applies its own input save and the successor would otherwise have opened the newest save itself. */
  const records = await page.evaluate(async () => { try { let n = 0; for (const s of ['slot1', 'slot2', 'slot3', 'auto', 'import-backup', 'manual']) { const r = await window.__save.idb('readonly', st => st.get(s)); if (r) n++; } return n; } catch (e) { return 'error'; } });
  if (bootSettled && records === 0) { passed++; log('PASS boot settled and the store was empty before the chain link applied its save (the successor auto-loads on page load)'); }
  else { failed++; log('FAIL boot did not settle or the store was not empty before the chain link applied its save — { settled: ' + bootSettled + ', records: ' + records + ' }'); }
  await page.evaluate(() => { const w = document.getElementById('welcomeok'); if (w && !document.getElementById('welcome').hidden) w.click(); const pl = document.getElementById('play'); if (pl.getAttribute('aria-pressed') === 'true') pl.click(); });
  const IN = process.env.IN, inText = fs.existsSync(IN) ? fs.readFileSync(IN, 'utf8') : null;
  const r = await page.evaluate(async ({ inText, fx }) => {
    const text = inText || await (await fetch('tests/fixtures/' + fx)).text();
    const o = await Saves.open(text); const inHash = Saves.hash(o.g);
    const acc = Saves.apply(o, 'xchain'); if (acc === false) throw new Error('the page refused the save');
    const g = Saves.snapshot(); const hash = Saves.hash(g);
    const bytes = await Saves.encode(g); let bin = ''; for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return { inHash, hash, settings: JSON.stringify(g.settings || null), out: Saves.TEXT_HEAD + btoa(bin), year: __planet.year, step: __planet.step_, towns: (__planet.settlements || []).length };
  }, { inText, fx: IN });
  /* The opened tree and the live snapshot hash differently by representation (plain tree vs live objects), so they are NOT compared here.
     Acceptance is across links (chain-summary.jsonl): every link's live identity and opened identity must match the first link's. This line only records. */
  log(`opened ${r.inHash}, live ${r.hash}`); passed++;
  /* GPT-R78: a link whose guard failed writes no OUT, so a chain can never continue on a run that did not start clean. */
  if (failed) { log('no OUT written: the guard failed, so this link does not count'); return { passed, failed }; }
  fs.writeFileSync(process.env.OUT, r.out);
  fs.writeFileSync(process.env.OUT + '.id.json', JSON.stringify({ build: process.cwd(), in: IN, inHash: r.inHash, liveHash: r.hash, settings: r.settings, year: r.year, step: r.step, towns: r.towns }));
  log(`identity ${r.hash} year ${r.year} step ${r.step} towns ${r.towns}`);
  return { passed, failed };
};
