// UX01-F1 probe: does a cold return start a fresh world, and does that world overwrite the only autosave before the player chooses?
module.exports = async (page, log) => {
  let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; log((c ? 'PASS ' : 'FAIL ') + m); };
  const readAuto = () => page.evaluate(() => new Promise(res => { window.__save.idb('readonly', st => st.get('auto')).then(r => res(r ? { year: (r.meta || {}).year, when: (r.meta || {}).when, planet: (r.meta || {}).planet } : null), () => res('err')); }));
  const yr = () => page.evaluate(() => { const P = window.__planet; return P ? Math.round(P.year || 0) : null; });
  await page.waitForFunction(() => window.__save && window.Saves && window.__planet, null, { timeout: 60000 });
  await page.evaluate(() => { if (window.__startScreen) __startScreen.close(); });
  await page.waitForTimeout(20000);
  const y1 = await yr(); await page.evaluate(() => Saves.autosave('', true)); await page.waitForTimeout(1500);
  const A = await readAuto(); log('session 1 world year', y1, 'autosave', JSON.stringify(A));
  ok(A && A.year > 0, 'session 1 wrote an autosave of the played world');
  const seed1 = await page.evaluate(() => JSON.stringify([__planet.seed, __planet.name]));
  await page.reload(); // cold return: same browser storage, page loaded again
  await page.waitForFunction(() => window.__save && window.Saves && window.__planet, null, { timeout: 60000 });
  await page.waitForTimeout(3000);
  const seed2 = await page.evaluate(() => JSON.stringify([__planet.seed, __planet.name]));
  const msg = await page.evaluate(() => [((document.getElementById('savemsg') || {}).textContent || '').trim(), ((document.getElementById('advicetext') || {}).textContent || '').trim(), document.getElementById('play') && document.getElementById('play').getAttribute('aria-pressed'), !!(document.querySelector('.start') && !document.querySelector('.start').hidden)]);
  log('session 1 world', seed1, 'session 2 world', seed2, 'year', await yr());
  log('on return: savemsg', JSON.stringify(msg[0]), '| advice', JSON.stringify(msg[1]), '| play pressed', msg[2]);
  ok(seed1 !== seed2, 'cold return opened a different (fresh) world, not the saved one');
  const B0 = await readAuto(); ok(B0 && B0.when === A.when, 'autosave still the session-1 world immediately after return');
  log('waiting 130 s with no input, as a player reading the screen would');
  await page.waitForTimeout(130000);
  const B = await readAuto(); log('autosave after 130 s', JSON.stringify(B), 'world year', await yr());
  ok(B && B.when !== A.when, 'the fresh world replaced the only autosave with no player choice (overwrite demonstrated)');
  const lost = await page.evaluate(async () => { const keys = ['auto','slot1','slot2','slot3','import-backup','manual']; const out = {}; for (const k of keys) { try { const r = await window.__save.idb('readonly', st => st.get(k)); out[k] = r ? ((r.meta||{}).year) : null; } catch (e) { out[k] = 'err'; } } return out; });
  log('stored records after 130 s (year by key)', JSON.stringify(lost));
  log(`${pass} passed, ${fail} failed`);
  return { passed: pass, failed: fail };
};
