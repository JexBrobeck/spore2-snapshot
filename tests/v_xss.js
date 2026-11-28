// build 108 (independent audit, F-01): text that came in with a world is drawn as text, never as markup.
//  1. a world whose text carries markup is refused at the door, before any panel can draw it;
//  2. a world that is sound is still accepted;
//  3. every lineage given markup is drawn as text by the panels that list names (ui.js and the designer dropdown);
//  4. nothing in the page creates an element from it or runs its handler.
// Verified by hand in a real browser on 28 November 2026; this file is that check, kept.
module.exports = async (page, log) => {
  const s = ms => new Promise(r => setTimeout(r, ms));
  await s(6000);
  let pass = 0, fail = 0;
  const check = (n, ok, x) => { ok ? pass++ : fail++; log((ok ? 'PASS ' : 'FAIL ') + n + (x !== undefined ? ' — ' + x : '')); };

  const door = await page.evaluate(() => {
    const mk = () => { const g = window.__save.snapshotGame(); g.format = window.Saves.FORMAT; g.v = window.Saves.SAVE_VERSION; return g; };
    const clean = mk(), dirty = mk();
    dirty.system.bodies[dirty.cur].name = '<img src=x onerror="window.__xss=1">';
    const why = g => { try { window.Saves.checkGame(g); return 'ACCEPTED'; } catch (e) { return 'refused: ' + e.message; } };
    return { clean: why(clean), dirty: why(dirty) };
  });
  check('A world that is sound still opens', door.clean === 'ACCEPTED', door.clean.slice(0, 60));
  check('A world whose text carries markup is refused before it is loaded', door.dirty !== 'ACCEPTED' && /markup|< or >/.test(door.dirty), door.dirty.slice(0, 90));

  // 3 and 4: markup in every lineage name, then let the panels redraw
  const panels = await page.evaluate(async () => {
    const s = ms => new Promise(r => setTimeout(r, ms));
    const p = window.__planet, bomb = '<img src=x onerror="window.__xss=(window.__xss||0)+1; window.__xssAt=(this.closest(\'[id]\')||{id:\'?\'}).id">';
    p.p.geo = 1000;
    for (let i = 0; i < 8 && p.species.length === 0; i++) { window.__test.runSteps(40); await s(60); }
    window.__xss = 0; window.__xssAt = '';
    for (const x of p.species) x.name = bomb;
    for (const x of p.animals) x.name = bomb;
    for (const x of p.fungi) x.name = bomb;
    p.year = -1; try { document.getElementById('dking').dispatchEvent(new Event('change')); } catch (e) {}
    await s(3500);
    const el = id => document.getElementById(id);
    return { fired: window.__xss, at: window.__xssAt, imgs: document.querySelectorAll('img[src="x"]').length,
      lin: el('lin') ? el('lin').innerHTML.includes('&lt;img') : null, dparent: el('dparent') ? el('dparent').innerHTML.includes('&lt;img') : null };
  });
  check('The lineage list draws such a name as text, not as an element', panels.imgs === 0 && panels.lin === true, `${panels.imgs} elements built, escaped: ${panels.lin}`);
  check('The designer dropdown draws such a name as text too', panels.dparent === true, `escaped: ${panels.dparent}`);
  check('Nothing in the page runs it', !panels.fired, panels.fired ? `a handler ran in #${panels.at}` : 'no handler ran');

  const esc = await page.evaluate(() => window.Saves.esc('<b>"x" & \'y\'</b>'));
  check('The shared escaping helper escapes every dangerous character', esc === '&lt;b&gt;&quot;x&quot; &amp; &#39;y&#39;&lt;/b&gt;', esc);

  log(pass + ' passed, ' + fail + ' failed');
};
