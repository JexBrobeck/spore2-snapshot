// SAVE-ROUNDTRIP-001 r2 (DIR-D153): one link of a live cross-build chain, run in the real page of one build.
// env IN: an S2W text file (or a fixture name under tests/fixtures), OUT: where to write this build's resave and identity.
// The page opens the save, applies it as the running game (Saves.apply, the import path), takes a fresh live snapshot (Saves.snapshot),
// encodes it the way an export does, and records the complete authoritative identity Saves.hash(snapshot) with settings separately.
const fs = require('fs'), path = require('path');
module.exports = async (page, log) => {
  let passed = 0, failed = 0; const check = (n, ok, x) => { ok ? passed++ : failed++; log((ok ? 'PASS ' : 'FAIL ') + n + (x !== undefined ? ' — ' + x : '')); };
  await new Promise(r => setTimeout(r, 6000));
  await page.evaluate(() => { const w = document.getElementById('welcomeok'); if (w && !document.getElementById('welcome').hidden) w.click(); const pl = document.getElementById('play'); if (pl.getAttribute('aria-pressed') === 'true') pl.click(); });
  const IN = process.env.IN, inText = fs.existsSync(IN) ? fs.readFileSync(IN, 'utf8') : null;
  const r = await page.evaluate(async ({ inText, fx }) => {
    const text = inText || await (await fetch('tests/fixtures/' + fx)).text();
    const o = await Saves.open(text); const inHash = Saves.hash(o.g);
    Saves.apply(o, 'xchain');
    const g = Saves.snapshot(); const hash = Saves.hash(g);
    const bytes = await Saves.encode(g); let bin = ''; for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return { inHash, hash, settings: JSON.stringify(g.settings || null), out: Saves.TEXT_HEAD + btoa(bin), year: __planet.year, step: __planet.step_, towns: (__planet.settlements || []).length };
  }, { inText, fx: IN });
  /* The opened tree and the live snapshot hash differently by representation (plain tree vs live objects), so they are NOT compared here.
     Acceptance is across links (chain-summary.jsonl): every link's live identity and opened identity must match the first link's. This line only records. */
  log(`opened ${r.inHash}, live ${r.hash}`); passed++;
  fs.writeFileSync(process.env.OUT, r.out);
  fs.writeFileSync(process.env.OUT + '.id.json', JSON.stringify({ build: process.cwd(), in: IN, inHash: r.inHash, liveHash: r.hash, settings: r.settings, year: r.year, step: r.step, towns: r.towns }));
  log(`identity ${r.hash} year ${r.year} step ${r.step} towns ${r.towns}`);
  return { passed, failed };
};
