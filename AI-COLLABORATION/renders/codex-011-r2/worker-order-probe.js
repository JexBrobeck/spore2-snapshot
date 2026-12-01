module.exports = async (page, log) => {
  await page.waitForFunction(() => Number.isFinite(window.__sys?.()?.frame));
  const mode = process.env.QA_REPLY || 'success';
  await page.evaluate(() => {
    const NativeWorker = window.Worker;
    const trace = window.__qaWorker = { requests: [], queue: [], terminations: 0 };
    window.Worker = class extends NativeWorker {
      constructor(...args) {
        super(...args);
        if (!String(args[0]).includes('vis3d-geo-worker.js')) return;
        Object.defineProperty(this, 'onmessage', {
          set: handler => this.addEventListener('message', event => {
            trace.queue.push({ data: event.data, deliver: data => handler.call(this, { data }) });
          })
        });
      }
      postMessage(value, ...args) {
        trace.requests.push({ id: value.id, key: value.key });
        return super.postMessage(value, ...args);
      }
      terminate() { trace.terminations++; return super.terminate(); }
    };
    if (playing) document.getElementById('play').click();
    setView('globe');
  });
  await page.click('#btn3d');
  await page.waitForFunction(() => __qaWorker.queue.length >= 1);
  await page.evaluate(() => { switchTo((__sys().cur + 1) % __sys().system.bodies.length); setView('globe'); });
  await page.waitForFunction(() => __qaWorker.queue.length >= 2);
  const report = await page.evaluate(mode => {
    const [old, current] = __qaWorker.queue;
    const before = __vis3d.geo();
    old.deliver(mode === 'error' ? { id: old.data.id, key: old.data.key, ok: false, error: 'superseded QA reply' } : old.data);
    const afterOld = __vis3d.geo();
    if (mode !== 'error') current.deliver(current.data);
    const afterCurrent = __vis3d.geo();
    return { requests: __qaWorker.requests, before, afterOld, afterCurrent, terminations: __qaWorker.terminations };
  }, mode);
  const stayed = report.afterOld.texture === report.before.texture &&
    report.afterOld.build.builds === report.before.build.builds &&
    report.afterOld.pending && report.afterOld.worker && !report.afterOld.error;
  const refined = mode === 'error' || (report.afterCurrent.build.mode === 'worker' && !report.afterCurrent.pending);
  if (mode !== 'error') {
    await page.evaluate(() => document.getElementById('map3d').dispatchEvent(new Event('webglcontextlost', { cancelable: true })));
    await page.waitForFunction(() => !__vis3d.active());
    report.disposal = await page.evaluate(() => ({ active: __vis3d.active(), terminations: __qaWorker.terminations }));
  }
  console.log('QA_ORDER', JSON.stringify({ mode, ...report }));
  let pass = 0, fail = 0;
  const check = (name, ok) => { if (ok) pass++; else fail++; log((ok ? 'PASS ' : 'FAIL ') + name); };
  check('Superseded reply leaves current worker, pending request and texture intact', stayed);
  if (mode !== 'error') {
    check('Current worker result refines the current globe', refined);
    check('Context loss disposes the worker', report.disposal.terminations > report.terminations && !report.disposal.active);
  }
  log(pass + ' passed, ' + fail + ' failed');
};
