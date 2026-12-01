// Run via tests/serve.js on the chosen checkout. The original gate is unchanged.
const path = require('node:path');

module.exports = async (page, log) => {
  const gate = process.env.QA_GATE;
  if (!['v_gate53', 'v_editor', 'v_ground', 'v_story'].includes(gate)) throw Error('Set QA_GATE to a supported page gate');
  await page.addInitScript(() => {
    const original = IDBFactory.prototype.deleteDatabase;
    IDBFactory.prototype.deleteDatabase = function (...args) {
      const deletion = original.apply(this, args);
      for (const type of ['success', 'error', 'blocked']) {
        deletion.addEventListener(type, () => console.info('QA deleteDatabase', args[0], type));
      }
      return deletion;
    };
  });
  page.on('console', message => {
    if (message.text().startsWith('QA ')) console.log(message.text());
  });
  const inspect = () => page.evaluate(() => ({
    animals: window.__planet?.animals?.length ?? null,
    animalIds: window.__planet?.animals?.map(animal => animal.id) ?? null,
    hasPlanet: Boolean(window.__planet),
    slots: Array.from(document.querySelectorAll('#svslots small'), item => item.textContent),
    localStorageKeys: Object.keys(localStorage),
    playing: document.getElementById('play')?.getAttribute('aria-pressed'),
    view: window.__sys?.()?.view ?? null
  }));
  // The initial page is already loaded by serve.js. Attach the deletion observer
  // before the gate's first deletion as well as on any subsequent navigation.
  await page.evaluate(() => {
    const original = IDBFactory.prototype.deleteDatabase;
    IDBFactory.prototype.deleteDatabase = function (...args) {
      const deletion = original.apply(this, args);
      for (const type of ['success', 'error', 'blocked']) {
        deletion.addEventListener(type, () => console.info('QA deleteDatabase', args[0], type));
      }
      return deletion;
    };
  });
  console.log('QA initial', JSON.stringify(await inspect()));
  if (gate === 'v_ground') {
    const evaluate = page.evaluate.bind(page);
    page.evaluate = async (fn, ...args) => {
      if (String(fn).includes('__camFly(k,11.9')) {
        console.log('QA ground selection', JSON.stringify(await evaluate(k => ({
          tile: k, land: window.__planet.elev[k] > 0, biome: window.__planet.biome[k],
          forestTiles: [...window.__planet.biome].filter(b => b === 8 || b === 12).length
        }), args[0])));
      }
      return evaluate(fn, ...args);
    };
  }
  if (gate === 'v_story') {
    await page.evaluate(() => {
      document.addEventListener('pointerup', event => {
        if (window.__sys?.()?.view !== 'ground') return;
        const canvas = document.getElementById('map');
        const r = canvas.getBoundingClientRect();
        const x = (event.clientX - r.left) * canvas.width / r.width;
        const y = (event.clientY - r.top) * canvas.height / r.height;
        console.info('QA ground pointer', JSON.stringify({
          target: event.target.id || event.target.className,
          x, y, hit: window.Ground.hit(x, y)
        }));
      }, true);
    });
    const click = page.mouse.click.bind(page.mouse);
    page.mouse.click = async (x, y, ...args) => {
      const observed = await page.evaluate(({ x, y }) => {
        if (window.__sys?.()?.view !== 'ground') return null;
        const target = document.elementFromPoint(x, y);
        return { x, y, width: innerWidth, height: innerHeight, target: target?.id || target?.className || null };
      }, { x, y });
      if (observed) console.log('QA planned pointer', JSON.stringify(observed));
      return click(x, y, ...args);
    };
  }
  if (gate === 'v_editor') {
    const evaluate = page.evaluate.bind(page);
    page.evaluate = async (fn, ...args) => {
      if (String(fn).includes('a.cover[i]')) console.log('QA before editor cover read', JSON.stringify(await inspect()));
      return evaluate(fn, ...args);
    };
  }
  const screenshot = page.screenshot.bind(page);
  page.screenshot = options => {
    if (!options?.path?.startsWith('/tmp/')) return screenshot(options);
    const { path: legacyPath, ...captureOptions } = options;
    console.log('QA baseline screenshot captured in memory', legacyPath);
    return screenshot(captureOptions);
  };
  try {
    return await require(path.resolve('tests', gate + '.js'))(page, log);
  } finally {
    console.log('QA final', JSON.stringify(await inspect()));
  }
};
