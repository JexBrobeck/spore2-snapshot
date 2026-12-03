/* Formal capture run for FRONTDOOR-001 @ e2e2405.
   Drives the installed Chrome headlessly over CDP and writes exact-size PNGs.
   Run: bun capture.js <base-url> <out-dir>
   Every screenshot is a viewport capture at the requested CSS size, DPR 1 (desktop) or 2 (phone). */
const BASE = process.argv[2] || 'http://127.0.0.1:8731';
const OUT = process.argv[3] || '.';
const fs = require('fs');
const { spawn } = require('child_process');

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const PORT = 9337;
const profile = fs.mkdtempSync(require('os').tmpdir() + '/fd-cap-');

const sleep = ms => new Promise(r => setTimeout(r, ms));

async function httpJson(path, method = 'GET') {
  for (let i = 0; i < 60; i++) {
    try {
      const r = await fetch(`http://127.0.0.1:${PORT}${path}`, { method });
      if (r.ok) return await r.json();
    } catch (e) { /* not up yet */ }
    await sleep(250);
  }
  throw new Error('CDP not reachable: ' + path);
}

function cdp(wsUrl) {
  const ws = new WebSocket(wsUrl);
  let id = 0; const waiting = new Map();
  ws.addEventListener('message', ev => {
    const m = JSON.parse(ev.data);
    if (m.id && waiting.has(m.id)) { const { res, rej } = waiting.get(m.id); waiting.delete(m.id); m.error ? rej(new Error(JSON.stringify(m.error))) : res(m.result); }
  });
  const ready = new Promise((res, rej) => { ws.addEventListener('open', res); ws.addEventListener('error', rej); });
  return {
    ready,
    send(method, params = {}) {
      return new Promise((res, rej) => { const i = ++id; waiting.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params })); });
    },
    close() { ws.close(); },
  };
}

async function main() {
  const chrome = spawn(CHROME, [
    '--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
    '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--hide-scrollbars',
    '--disable-features=Translate', '--force-device-scale-factor=1', 'about:blank',
  ], { stdio: 'ignore' });

  const target = await httpJson('/json/new?' + encodeURIComponent('about:blank'), 'PUT');
  const c = cdp(target.webSocketDebuggerUrl);
  await c.ready;
  await c.send('Page.enable'); await c.send('Runtime.enable');

  const ev = async (body, awaitPromise = true) => {
    const r = await c.send('Runtime.evaluate', { expression: body, awaitPromise, returnByValue: true, userGesture: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.text + ' ' + JSON.stringify(r.exceptionDetails.exception && r.exceptionDetails.exception.description || ''));
    return r.result && r.result.value;
  };
  const shot = async name => {
    const r = await c.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false, fromSurface: true });
    const buf = Buffer.from(r.data, 'base64');
    fs.writeFileSync(`${OUT}/${name}.png`, buf);
    const dims = [buf.readUInt32BE(16), buf.readUInt32BE(20)];
    console.log(name, dims.join('x'));
    return dims;
  };
  const goto = async url => { await c.send('Page.navigate', { url }); await sleep(1200); };
  const ready = async () => ev(`(async () => { for (let i = 0; i < 80 && !window.__planet; i++) await new Promise(r => setTimeout(r, 250)); await new Promise(r => setTimeout(r, 700)); return !!window.__planet; })()`);
  const loadFixture = async name => ev(`(async () => {
    const t = await (await fetch('/tests/fixtures/${name}.s2w.txt')).text();
    const o = await Saves.open(t);
    Saves.apply(o, '${name}');
    for (let i = 0; i < 80 && !(window.__planet && __planet.animals && __planet.animals.length); i++) await new Promise(r => setTimeout(r, 150));
    await new Promise(r => setTimeout(r, 900));
    if (window.__sheet) __sheet(null);
    await new Promise(r => setTimeout(r, 500));
    const sh = document.getElementById('sheet');
    return { year: __planet.year, animals: __planet.animals.length, sheetOpen: sh ? !sh.hidden : null };
  })()`);

  const run = async (w, h, mobile, tag) => {
    await c.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: mobile ? 2 : 1, mobile });
    await c.send('Emulation.setTouchEmulationEnabled', mobile ? { enabled: true, maxTouchPoints: 5 } : { enabled: false });
    await goto(BASE + '/index.html'); await ready();
    // A fresh profile shows the welcome card on first load.
    /* the boot start layer (z 20) sits above the welcome card (z 10); finish it first, then show the card */
    const started = await ev(`(async () => {
      const layer = document.querySelector('.fr-start');
      if (!layer) return { layer: false };
      const pick = re => [...layer.querySelectorAll('button')].find(b => re.test(b.textContent.trim()));
      const hit = [];
      for (const [name, re] of [['normal', /^Normal$/i], ['find', /^Find a star$/i], ['start', /^Start$/i]]) {
        const b = pick(re); hit.push(name + ':' + !!b); if (b) b.click(); await new Promise(r => setTimeout(r, name === 'start' ? 4500 : 350));
      }
      return { layer: true, hit, gone: !document.querySelector('.fr-start') || getComputedStyle(document.querySelector('.fr-start')).display === 'none', year: window.__planet && __planet.year };
    })()`);
    console.log('start', JSON.stringify(started));
    await ev(`(() => { const w = document.getElementById('welcome'); if (w) { w.hidden = false; } return 1; })()`);
    await sleep(500);
    await shot(`${tag}-01-welcome`);
    await ev(`(() => { const w = document.getElementById('welcome'); if (w) w.remove(); try { localStorage.setItem('pl-welcomed', '1'); } catch (e) {} return 1; })()`); await sleep(400);
    await loadFixture('wartorn');
    await shot(`${tag}-02-world`);
    /* let the world run so the tray has real ledger rows, then pause before the shot */
    await ev(`(async () => {
      if (window.__setSpeed) __setSpeed(16);
      const pl = document.getElementById('play'); if (pl && pl.getAttribute('aria-pressed') !== 'true') pl.click();
      await new Promise(r => setTimeout(r, 6000));
      if (pl && pl.getAttribute('aria-pressed') === 'true') pl.click();
      await new Promise(r => setTimeout(r, 500));
      return document.querySelectorAll('.fr-recent-row').length;
    })()`);
    await ev(`(async () => { document.querySelector('.fr-recent-btn').click(); await new Promise(r => setTimeout(r, 400)); return 1; })()`);
    await shot(`${tag}-03-recent`);
    await ev(`(() => { const x = document.querySelector('.fr-recent-x'); if (x) x.click(); return 1; })()`);
    if (!mobile) {
      await ev(`(async () => { document.getElementById('btn3d').click(); await new Promise(r => setTimeout(r, 600)); return 1; })()`);
      await shot(`${tag}-04-3d`);
      await ev(`(() => { const b = [...document.querySelectorAll('button')].find(x => x.textContent.trim() === 'Stay'); if (b) b.click(); return 1; })()`);
      await ev(`(async () => { const b = [...document.querySelectorAll('#views button')].find(x => /Close-up/i.test(x.textContent)); if (b) b.click(); await new Promise(r => setTimeout(r, 1500)); return 1; })()`);
      await shot(`${tag}-05-closeup`);
      await ev(`(async () => { const b = [...document.querySelectorAll('#views button')].find(x => /^Map$/i.test(x.textContent.trim())); if (b) b.click(); await new Promise(r => setTimeout(r, 900)); return 1; })()`);
      await loadFixture('mature');
      await ev(`(async () => {
        if (window.__sheet) __sheet('peoples');
        await new Promise(r => setTimeout(r, 500));
        const box = document.getElementById('techbox'); box.open = true; box.dispatchEvent(new Event('toggle'));
        await new Promise(r => setTimeout(r, 300));
        const sel = document.getElementById('techsel'); setTimeout(() => {}, 0);
        const opt = [...sel.options].find(o => /Gripper/i.test(o.textContent)) || sel.options[sel.options.length - 1];
        sel.value = opt.value; sel.dispatchEvent(new Event('change'));
        await new Promise(r => setTimeout(r, 500));
        const body = document.querySelector('#sheet .fr-sheetbody');
        if (body) body.scrollTop = Math.max(0, box.offsetTop - 90);
        await new Promise(r => setTimeout(r, 300));
        return { people: opt.textContent, rows: document.querySelectorAll('#techtree .techrow').length, needs: [...document.querySelectorAll('#techtree .techrow')].filter(r => /Needs .+ first/.test(r.textContent)).length };
      })()`);
      await shot(`${tag}-06-technology`);
      await ev(`(async () => { if (window.__sheet) __sheet(null); await new Promise(r => setTimeout(r, 400)); return 1; })()`);
      await ev(`(async () => { const b = document.querySelector('[data-danger]'); if (b) b.click(); await new Promise(r => setTimeout(r, 500)); return document.querySelector('.fr-ask, [role="dialog"]') ? 1 : 0; })()`);
      await shot(`${tag}-07-danger`);
      await ev(`(async () => {
        const modal = [...document.querySelectorAll('div,section,dialog')].find(e => /This can't be undone/.test(e.textContent || '') && e.getBoundingClientRect().height > 0);
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        await new Promise(r => setTimeout(r, 400));
        return { stillOpen: !!modal && modal.getBoundingClientRect().height > 0 };
      })()`);
      await ev(`(async () => { const b = [...document.querySelectorAll('#views button')].find(x => /^Cells$/i.test(x.textContent.trim())); if (b) b.click(); await new Promise(r => setTimeout(r, 1200)); return 1; })()`);
      await shot(`${tag}-08-cells`);
    } else {
      await ev(`(async () => { const b = [...document.querySelectorAll('#views button')].find(x => /Close-up/i.test(x.textContent)); if (b) b.click(); await new Promise(r => setTimeout(r, 1200)); return 1; })()`);
      await shot(`${tag}-04-closeup`);
    }
  };

  const dims = [];
  await run(1400, 850, false, 'd1400');
  await run(400, 850, true, 'p400');
  c.close(); chrome.kill();
  console.log('DONE');
}

main().catch(e => { console.error('FAIL', e && e.stack || e); process.exit(1); });
