const { appendFileSync } = require('node:fs');
const { performance } = require('node:perf_hooks');
const { setTimeout: delay } = require('node:timers/promises');

const observations = new WeakMap();

function attach(page, write) {
  const start = performance.now();
  const elapsed = () => Math.round(performance.now() - start);
  let fatal;
  let wakeFatal;
  const failed = new Promise(resolve => { wakeFatal = resolve; });
  function record(event, detail) { write({ elapsedMs: elapsed(), event, detail }); }
  function fail(reason) {
    if (fatal) return;
    fatal = reason;
    record('fatal-bootstrap', reason);
    wakeFatal();
  }
  const handlers = {
    framenavigated: frame => { if (frame === page.mainFrame()) record('navigation-committed', frame.url()); },
    domcontentloaded: () => record('domcontentloaded'),
    load: () => record('navigation-load'),
    pageerror: error => { record('page-error', error.stack || String(error)); fail(error.message || String(error)); },
    console: message => { if (message.type() === 'error') record('console-error', message.text()); },
    crash: () => fail('page crashed')
  };
  for (const [event, handler] of Object.entries(handlers)) page.on(event, handler);
  const observation = {
    record, fail, failed, elapsed, get fatal() { return fatal; },
    detach() {
      for (const [event, handler] of Object.entries(handlers)) page.off(event, handler);
    }
  };
  observations.set(page, observation);
  return observation;
}

function snapshot() {
  const splash = document.getElementById('splash');
  let sys = null;
  let sysError = null;
  try { if (typeof window.__sys === 'function') sys = window.__sys(); }
  catch (error) { sysError = String(error); }
  return {
    documentState: document.readyState,
    vis3d: !!window.__vis3d, sys: typeof window.__sys === 'function', planet: !!window.__planet,
    setView: typeof setView === 'function', climbOut: typeof climbOut === 'function',
    saves: typeof window.Saves?.esc === 'function',
    frameInitialized: Number.isFinite(sys?.frame), sysError,
    splashHidden: splash?.hidden === true,
    splashError: /^Could not load .+\. Please reload\.$/.test(splash?.textContent || '') ? splash.textContent : null
  };
}

async function waitForBootstrap(page, { timeoutMs = 60000, pollMs = 50 } = {}) {
  const observation = observations.get(page);
  if (!observation) throw Error('Startup observer was not attached before navigation');
  const deadline = performance.now() + timeoutMs;
  const started = observation.elapsed();
  let last;
  observation.record('navigation-returned-to-runner', null);
  const operation = async () => {
    while (performance.now() < deadline && !observation.fatal) {
      const state = await page.evaluate(snapshot);
      if (observation.fatal || performance.now() >= deadline) return false;
      const encoded = JSON.stringify(state);
      if (last !== encoded) observation.record('bootstrap-state', state);
      last = encoded;
      if (state.splashError || state.sysError) {
        observation.fail(state.splashError || state.sysError);
        return false;
      }
      if (state.vis3d && state.sys && state.planet && state.setView && state.climbOut &&
          state.saves && state.frameInitialized && state.splashHidden) return true;
      await delay(Math.min(pollMs, Math.max(0, deadline - performance.now())));
    }
    return false;
  };
  let timer;
  try {
    const ready = await Promise.race([
      operation(), observation.failed.then(() => false),
      new Promise(resolve => { timer = setTimeout(() => resolve(false), timeoutMs); })
    ]);
    const result = { elapsedWaitMs: observation.elapsed() - started, fromPageCreationMs: observation.elapsed() };
    if (ready && !observation.fatal) { observation.record('ready', result); return result; }
    const reason = observation.fatal || 'bootstrap readiness deadline exceeded';
    observation.record('readiness-failed', { ...result, reason });
    throw Error(reason);
  } finally {
    clearTimeout(timer);
    observation.detach();
  }
}

function observeFirstPage(chromium) {
  const launch = chromium.launch.bind(chromium);
  chromium.launch = async (...args) => {
    const browser = await launch(...args);
    const newContext = browser.newContext.bind(browser);
    browser.newContext = async (...contextArgs) => {
      const context = await newContext(...contextArgs);
      const newPage = context.newPage.bind(context);
      let observed = false;
      context.newPage = async (...pageArgs) => {
        const page = await newPage(...pageArgs);
        if (!observed) {
          observed = true;
          attach(page, entry => appendFileSync(process.env.NATIVE_BOOT_TIMELINE, JSON.stringify(entry) + '\n'));
        }
        return page;
      };
      return context;
    };
    return browser;
  };
}

module.exports = { attach, waitForBootstrap, observeFirstPage };
