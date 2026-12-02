const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { setTimeout: delay } = require('node:timers/promises');
const tools = process.env.ISOLATION_TOOLS;
const P = require(path.join(tools, 'lib/page'));
const { applyCpuThrottle, cpuThrottleStatus } = require(path.join(tools, 'lib/cpu-throttle'));

function replaceOnce(text, from, to) {
  if (text.split(from).length !== 2) throw Error('Expected exactly one frozen insertion point: ' + from);
  return text.replace(from, to);
}

function variants(detailed) {
  const span = (name, body) => "globalThis.__isolation.span('" + name + "', () => " + body + ")";
  const files = { 'vis3d-loader.js': [
    ['try { mod.frame(snapshot(), dt); }', "try { if (curView() === 'close') __isolation.frame(ts, () => mod.frame(snapshot(), dt)); else mod.frame(snapshot(), dt); }"]
  ] };
  if (detailed) {
    files['vis3d-loader.js'].push(['mod.frame(snapshot(), dt)); else', "mod.frame(" + span('snapshot', 'snapshot()') + ", dt)); else"]);
    files['vis3d.js'] = [
      ["surface = createSurface({ tier: (snapshot && snapshot.tier) || o.tier || 'high' });",
       'surface = ' + span('scene-create', "createSurface({ tier: (snapshot && snapshot.tier) || o.tier || 'high' })") + ';'],
      ['surface.enter(snapshot);', span('surface-enter', 'surface.enter(snapshot)') + ';'],
      ['surface.frame(snap, dt);', span('surface-update', 'surface.frame(snap, dt)') + ';'],
      ['surface.render(renderer);', 'globalThis.__split.submit(() => ' + span('render-submit', 'surface.render(renderer)') + ');'],
      ["refreshTextures(P, snap.biomes, snap.tier === 'low' ? 512 : snap.tier === 'high' ? 2048 : 1024);",
       span('planet-textures', "refreshTextures(P, snap.biomes, snap.tier === 'low' ? 512 : snap.tier === 'high' ? 2048 : 1024)") + ';']
    ];
    files['vis3d-surface.js'] = [
      ['const scene = new THREE.Scene();', "const scene = new THREE.Scene();\n  const matrixUpdate = scene.updateMatrixWorld.bind(scene);\n  scene.updateMatrixWorld = force => " + span('scene-matrix-traversal', 'matrixUpdate(force)') + ';'],
      ['win = S.terrainWindow(P, k, prof.grid);', 'win = ' + span('terrain-window', 'S.terrainWindow(P, k, prof.grid)') + ';'],
      ['const next = S.terrainWindow(P, k, prof.grid), rk = S.reliefKey(next);', 'const next = ' + span('terrain-window-sync', 'S.terrainWindow(P, k, prof.grid)') + ', rk = ' + span('relief-key-sync', 'S.reliefKey(next)') + ';'],
      ['else syncEcology(sn);', 'else ' + span('ecology-sync', 'syncEcology(sn)') + ';'],
      ['updateAnimals(dt);', span('animal-update', 'updateAnimals(dt)') + ';']
    ];
  }
  return Object.fromEntries(Object.entries(files).map(([file, edits]) => {
    const original = fs.readFileSync(file, 'utf8');
            let body = edits.reduce((text,[from,to]) => {
      if (!text.includes(from) && file === 'vis3d.js' && from.startsWith('surface = createSurface(')) {
        return replaceOnce(text, from.replace("|| 'high' });", "|| 'high', geometryCache });"),
          to.replace("|| 'high' })", "|| 'high', geometryCache })"));
      }
      return replaceOnce(text,from,to);
    }, original);
    if (file === 'vis3d.js') {
      body = replaceOnce(body, '  return api;', '  globalThis.__auditDispose = () => { api.dispose(); return renderer.info.memory; };\n  return api;');
    }
    if (file === 'vis3d-surface.js') {
      body = body.replace(/makeTerrain\((cached\?\.terrain)?\); makeWater\(\); makeInstances\(\); makeAnimals\(\);/,
        (_, arg) => span('terrain-construction', 'makeTerrain(' + (arg || '') + ')') + '; makeWater(); ' +
          span('vegetation-and-fungi', 'makeInstances()') + '; makeAnimals();');
      body = replaceOnce(body, 'render(renderer) { renderer.render(scene, cam); }',
        "render(renderer) { renderer.render(scene, cam); globalThis.__geometryEvidence = { ids: content.children.filter(m => m === terrain || m.userData.kind === 'plant' || m.userData.kind === 'fungus').map(m => m.geometry.id), resident: renderer.info.memory.geometries }; if (globalThis.__auditPixel === true) { globalThis.__auditPixel = false; const oldTime = time; time = 2; const fixed = cam.clone(); fixed.position.set(16, win.centre + 12, 18); fixed.lookAt(0, win.centre + 0.9, 0); updateSky(); updatePlants(0); try { renderer.render(scene, fixed); globalThis.__auditPixel = renderer.domElement.toDataURL('image/png'); globalThis.__auditGeometry = [...content.children, ...animalGroup.children].map(m => ({ attributes:Object.fromEntries(Object.entries(m.geometry.attributes).map(([k,a]) => [k,Array.from(a.array)])), index:m.geometry.index ? Array.from(m.geometry.index.array) : null, matrices:m.instanceMatrix ? Array.from(m.instanceMatrix.array.slice(0,m.count*16)) : null, colors:m.instanceColor ? Array.from(m.instanceColor.array.slice(0,m.count*3)) : null, transform:m.matrix.elements.slice() })); } finally { time = oldTime; updateSky(); updatePlants(0); } } }");
    }
    return [file, { body, originalSha: sha(original), servedSha: sha(body) }];
  }));
}
function sha(value) { return createHash('sha256').update(value).digest('hex'); }

function install({detailed,splitMode}) {
  let active = null;
  const now = () => performance.now();
  function span(name, fn) {
    if (!active || !detailed) return fn();
    const parent = active.parent;
    const row = { name, start: now(), end: null, parent };
    const index = active.rows.push(row) - 1;
    active.parent = index;
    try { return fn(); }
    finally { row.end = now(); active.parent = parent; }
  }
  const split = {
    mode: splitMode, target:false, pending:false, result:null,
    submit(render) {
      if(!split.target)return render();
      const queueAt=now();
      const submit=stamp=>{
        const start=now();
        try { return render(); }
        finally {split.result={queueAt,start,end:now(),stamp};split.pending=false;}
      };
      if(!splitMode)return submit(null);
      split.pending=true;
      requestAnimationFrame(submit);
    }
  };
  window.__split=split;
  const probe = {
    armed: false, first: null, trigger: null, stable: null, span,
    frame(stamp, fn) {
      if (split.pending) return;
      if (!probe.armed && !probe.stable) return fn();
      const first = probe.armed;
      probe.armed = false;
      const frame = { stamp, start: now(), end: null, rows: [], parent: null };
      active = frame; split.target=first;
      try { return fn(); }
      finally {
        frame.end = now(); split.target=false;
        active = null;
        if (first) probe.first = frame;
        if (probe.stable) probe.stable.push(frame);
      }
    },
    measureTrigger(i, j) {
      const record = { start: now(), rows: [], parent: null, end: null };
      active = record;
      try {
        probeAt = { i, j };
        diveExact = true;
        setView('close');
      } finally {
        record.end = now();
        active = null;
        probe.trigger = record;
        probe.armed = true;
      }
    }
  };
  window.__isolation = probe;
  if (detailed) {
    for (const name of ['createProgram','compileShader','linkProgram','getProgramInfoLog','getProgramParameter',
      'getShaderInfoLog','getShaderParameter','bufferData','bufferSubData','texImage2D','texSubImage2D',
      'texStorage2D','generateMipmap','drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']) {
      const original = WebGL2RenderingContext.prototype[name];
      WebGL2RenderingContext.prototype[name] = function (...args) {
        if (!active) return Reflect.apply(original, this, args);
        return span('GL.' + name, () => Reflect.apply(original, this, args));
      };
    }
  }
}

function fingerprint() {
  const state = __save.snapshotGame();
  Saves.bindLive(state, __save.livePlanets());
  return { hash: Saves.hash(state), year: __planet.year, playing,
    patchTime: patch?.t ?? null, agents: patch?.agents.length ?? null };
}
function stable(ms) {
  return new Promise(resolve => {
    const probe = window.__isolation;
    const started = performance.now();
    const stamps = [];
    probe.stable = [];
    function sample(t) {
      stamps.push(t);
      if (performance.now() - started < ms) requestAnimationFrame(sample);
      else {
        const frames = probe.stable;
        probe.stable = null;
        resolve({ started, ended: performance.now(), stamps, frames });
      }
    }
    requestAnimationFrame(sample);
  });
}

module.exports = async function run(seedPage, log) {
  const { attach, waitForBootstrap } = require(path.resolve(process.env.ISOLATION_BOOTSTRAP));
  const browser = seedPage.context().browser();
  const url = seedPage.url();
  await seedPage.close();
  if (browser.version() !== '158.0.8127.38') throw Error('Browser version mismatch');
  const session = await browser.newBrowserCDPSession();
  const { gpu } = await session.send('SystemInfo.getInfo');
  await session.detach();
  if (gpu.auxAttributes.displayType !== 'ANGLE_D3D11' || gpu.featureStatus.gpu_compositing !== 'enabled') throw Error('GPU acceleration mismatch');
  const fixture = fs.readFileSync('tests/fixtures/settled.s2w.txt','utf8');
  const result = { browser: browser.version(), headed: false, fixtureSha256: sha(fixture), gpu: gpu.auxAttributes.glRenderer,
    featureStatus: gpu.featureStatus, windows: [] };
  const save = () => fs.writeFileSync(process.env.ISOLATION_RESULT, JSON.stringify(result));
  let expected;
  for (const pair of [1,2,3]) {
    for(const splitMode of pair===2?[true,false]:[false,true]){
      const detailed=true;
      const window = { pair, detailed, splitMode, startup: [], errors: [], network: [], observations: [] };
      result.windows.push(window);
      const context = await browser.newContext({ viewport:{width:400,height:850}, deviceScaleFactor:2, isMobile:true, hasTouch:true });
      try {
        const modules = variants(detailed);
        window.modules = Object.fromEntries(Object.entries(modules).map(([name,m]) => [name,{ originalSha:m.originalSha, servedSha:m.servedSha }]));
        await context.route(/\/(vis3d-loader|vis3d-surface|vis3d)\.js(?:\?|$)/, route => {
          const module = modules[new URL(route.request().url()).pathname.split('/').at(-1)];
          return module ? route.fulfill({contentType:'text/javascript',body:module.body}) : route.continue();
        });
        await context.route(/fonts\.(googleapis|gstatic)/, route => route.abort());
        await context.addInitScript(install, {detailed,splitMode});
        const page = await context.newPage();
        attach(page, e => window.startup.push(e));
        page.on('pageerror', e => window.errors.push(String(e)));
        page.on('console', m => { if (m.type() === 'error' || /3D frame failed/.test(m.text())) window.errors.push(m.text()); });
        page.on('requestfailed', req => window.network.push({ url:req.url(), type:req.resourceType(), error:req.failure()?.errorText }));
        page.on('response', res => { if (res.status() >= 400) window.network.push({url:res.url(), status:res.status()}); });
        await page.goto(url);
        await waitForBootstrap(page);
        const reset = await applyCpuThrottle(page, 4);
        window.throttle = cpuThrottleStatus(page);
        if (window.throttle.applied !== 4) throw Error('CPU throttle mismatch');
        try {
          for (const entry of ['cold']) {
            await page.evaluate(P.pause);
            if (entry === 'warm') await page.evaluate(P.leaveClose);
            const loaded = entry === 'cold' ? await page.evaluate(P.loadFixture,{text:fixture,label:'Isolation fixture'}) : {ok:true};
            if (!loaded.ok) throw Error(JSON.stringify(loaded));
            if ((await page.evaluate(P.pause)).playing) throw Error('Fixture did not pause');
            const tile = await page.evaluate(P.findTile);
            if (!tile.ok) throw Error(JSON.stringify(tile));
            const globe = await page.evaluate(P.goView,{view:'globe'});
            const layer = await page.evaluate(P.set3d,{on:true});
            if (!globe.ok || !layer.active) throw Error('Globe unavailable');
            await page.waitForFunction(() => window.__vis3d.info()?.triangles > 0);
            const renderer = await page.evaluate(() => {
              const gl = document.querySelector('#map3d').getContext('webgl2');
              const ext = gl.getExtension('WEBGL_debug_renderer_info');
              return { id: ext && gl.getParameter(ext.UNMASKED_RENDERER_WEBGL), viewport:[innerWidth,innerHeight], dpr:devicePixelRatio };
            });
            if (!renderer.id?.includes('Intel(R) UHD Graphics 630') || !renderer.id.includes('Direct3D11') ||
                renderer.viewport.join('x') !== '400x850' || renderer.dpr !== 2) throw Error('Renderer or viewport mismatch');
            const before = await page.evaluate(fingerprint);
            const identity = JSON.stringify({before, tile:[tile.i,tile.j]});
            if (expected === undefined) expected = identity;
            if (identity !== expected) throw Error('Fixture mismatch: ' + identity + ' expected ' + expected);
            await delay(900);
            await page.evaluate(({i,j}) => {
              window.__isolation.first = null;
              window.__geometryIntervals = new Promise(resolve => {
                const stamps = [];
                function sample(t) {
                  stamps.push(t);
                  if (stamps.length === 2) window.__isolation.measureTrigger(i,j);
                  if (window.__isolation.first && window.__split.result && t > window.__isolation.first.stamp + 500) resolve(stamps);
                  else requestAnimationFrame(sample);
                }
                requestAnimationFrame(sample);
              });
            }, tile);
            await page.waitForFunction(() => window.__isolation.first, null, {timeout:15000});
            await page.waitForFunction(() => window.__split.result, null, {timeout:15000});
            const measured = await page.evaluate(() => ({ first:__isolation.first, trigger:__isolation.trigger, submission:window.__split.result, geometry:window.__geometryEvidence }));
            const stamps = await page.evaluate(() => window.__geometryIntervals);
            const visual = await page.evaluate(P.surfaceNow);
            if (!visual.ok || !visual.triangles) throw Error('No surface geometry');
            const after = await page.evaluate(fingerprint);
            window.observations.push({entry, renderer, before, after, visual, stamps, ...measured});
            save();
          }
          await page.evaluate(() => { window.__auditPixel = true; });
          await page.waitForFunction(() => typeof window.__auditPixel === 'string');
          const pixel = await page.evaluate(() => window.__auditPixel);
          const name = (splitMode?'split':'control') + '-' + pair + '.png';
          fs.writeFileSync(path.join(path.dirname(process.env.ISOLATION_RESULT), name), Buffer.from(pixel.split(',')[1], 'base64'));
          window.pixel = name;
          window.geometrySignature=sha(JSON.stringify(await page.evaluate(()=>window.__auditGeometry)));
          window.finalFingerprint=await page.evaluate(fingerprint);
          save();
        } finally { await reset(); }
        log('pair ' + pair + ', split=' + splitMode + ', observations=' + window.observations.length);
      } catch (error) {
        window.failure = error.stack || String(error);
        log(window.failure);
      } finally { await context.close(); save(); }
    }
  }
  const failed = result.windows.filter(w => w.failure || w.errors.some(e => !/ERR_|Failed to load/.test(e))).length;
  return { passed:result.windows.length-failed, failed };
};

module.exports.variants = variants;







