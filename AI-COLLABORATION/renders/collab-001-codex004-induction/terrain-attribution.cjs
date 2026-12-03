const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { setTimeout: delay } = require('node:timers/promises');
const tools = process.env.ISOLATION_TOOLS;
const {verifyBrowser}=require(process.env.ISOLATION_QUALIFY);
const arm=process.env.ISOLATION_ARM;
if (!['readiness','construction'].includes(arm)) throw Error('Expected readiness or construction arm');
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
  if (!detailed) files['vis3d.js'] = [
    ['surface.render(renderer);', "__isolation.submit(() => surface.render(renderer), () => surface.auditCompile(renderer));"]
  ];
  if (detailed) {
    files['vis3d-loader.js'].push(['mod.frame(snapshot(), dt)); else', "mod.frame(" + span('snapshot', 'snapshot()') + ", dt)); else"]);
    files['vis3d.js'] = [
      ["surface = createSurface({ tier: (snapshot && snapshot.tier) || o.tier || 'high' });",
       'surface = ' + span('scene-create', "createSurface({ tier: (snapshot && snapshot.tier) || o.tier || 'high' })") + ';'],
      ['surface.enter(snapshot);', span('surface-enter', 'surface.enter(snapshot)') + ';'],
      ['surface.frame(snap, dt);', span('surface-update', 'surface.frame(snap, dt)') + ';'],
      ['surface.render(renderer);', "__isolation.submit(() => surface.render(renderer), () => surface.auditCompile(renderer));"],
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
  if (!detailed) files['vis3d-surface.js'] = [];
  return Object.fromEntries(Object.entries(files).map(([file, edits]) => {
    const original = fs.readFileSync(file, 'utf8');
    let body = edits.reduce((text,[from,to]) => {
      if (file === 'vis3d.js' && (arm === 'readiness' || arm === 'construction') && from === 'surface.frame(snap, dt);') {
        return replaceOnce(text, 'surface.frame(snap, dt, renderer))', span('surface-update', 'surface.frame(snap, dt, renderer)') + ')');
      }
      if (file === 'vis3d.js' && text.includes('stagedEntry: true') && from.startsWith('surface = createSurface(')) {
        const opts = arm === 'construction' ? ', geometryCache, stagedEntry: true, boundedConstruction: true' : ', geometryCache, stagedEntry: true';
        return replaceOnce(text, from.replace("|| 'high' });", "|| 'high'" + opts + " });"),
          to.replace("|| 'high' })", "|| 'high'" + opts + " })"));
      }
      if (!text.includes(from) && text.includes('stagedEntry: true') && from === 'surface.frame(snap, dt);') {
        return replaceOnce(text, 'surface.frame(snap, dt))', span('surface-update', 'surface.frame(snap, dt)') + ')');
      }
      if (!text.includes(from) && file === 'vis3d.js' && from.startsWith('surface = createSurface(')) {
        return replaceOnce(text, from.replace("|| 'high' });", "|| 'high', geometryCache });"),
          to.replace("|| 'high' })", "|| 'high', geometryCache })"));
      }
      return replaceOnce(text,from,to);
    }, original.replace(/\r\n/g,'\n'));
    if (file === 'vis3d.js' && (arm === 'hold' || arm === 'compile')) body=replaceOnce(body, detailed ? "if (globalThis.__isolation.span('surface-update'" : 'if (surface.frame(snap, dt))',
      detailed ? "if (__isolation.awaitingSubmission || globalThis.__isolation.span('surface-update'" : 'if (__isolation.awaitingSubmission || surface.frame(snap, dt))');
    if (file === 'vis3d.js') body=replaceOnce(body,'  return api;',
      '  globalThis.__auditDispose=()=>{api.dispose();return {...renderer.info.memory};};\n  return api;');
    if (file === 'vis3d-surface.js') {
      if (detailed) {
        for (const [name, expression] of [
          ['terrain-allocation','new THREE.PlaneGeometry(SIZE, SIZE, prof.grid, prof.grid)'],
          ['terrain-rotation','      g.rotateX(-Math.PI / 2)'],
          ['terrain-normals','g.computeVertexNormals()'],
          ['terrain-bounds','g.computeBoundingSphere()']
        ]) body=replaceOnce(body,expression,span(name,expression.trim()));
        body=replaceOnce(body,'    for (let i = 0; i < n; i++) {\n      const x = p.getX(i), z = p.getZ(i), y = S.heightAtWorld(win, x, z);',
          "    globalThis.__isolation.span('terrain-heights', () => {\n    for (let i = 0; i < n; i++) {\n      const x = p.getX(i), z = p.getZ(i), y = S.heightAtWorld(win, x, z);");
        body=replaceOnce(body,'      p.setY(i, y);\n    }','      p.setY(i, y);\n    } });');
        body=replaceOnce(body,'    const nor = g.attributes.normal;','    const nor = g.attributes.normal;\n    globalThis.__isolation.span("terrain-colours", () => {');
        body=replaceOnce(body,'      col.setXYZ(i, c.r, c.g, c.b);\n    }','      col.setXYZ(i, c.r, c.g, c.b);\n    } });');
      }
      if (detailed) body = body.replace(/makeTerrain\((cached\?\.terrain)?\); makeWater\(\); makeInstances\(\); makeAnimals\(\);/,
        (_, arg) => span('terrain-construction', 'makeTerrain(' + (arg || '') + ')') + '; makeWater(); ' +
          span('vegetation-and-fungi', 'makeInstances()') + '; makeAnimals();');
      if ((arm === 'readiness' || arm === 'construction')) {
        body = replaceOnce(body, '          shaders.begin(renderer, scene, cam);',
          '          '+span('shader-begin','shaders.begin(renderer, scene, cam)')+';');
        body = replaceOnce(body, 'if (!shaders.poll())', 'if (!'+span('shader-poll','shaders.poll()')+')');
      }
      if (detailed && arm === 'construction') {
        body = replaceOnce(body,'? advancePreparation(preparation.work)', '? '+span('construction-work','advancePreparation(preparation.work)'));
      }
      if (!body.includes("function* prepareStructure")) throw Error('Staged comparator required');
      if (body.includes("function* prepareStructure")) {
        body = replaceOnce(body, '    render(renderer) {',
          '    auditCompile(renderer) { const before=renderer.info.programs.length; renderer.compile(scene,cam); return {before,after:renderer.info.programs.length}; },\n    render(renderer) {');
        if (detailed) body = replaceOnce(body, 'makeTerrain(cached?.terrain);', span('terrain-construction', 'makeTerrain(cached?.terrain)') + ';');
        if (detailed && arm !== 'construction') body = replaceOnce(body, '    makeInstances();\n    makeAnimals();', '    '+span('vegetation-and-fungi','makeInstances()')+';\n    makeAnimals();');
        body = replaceOnce(body, '      submitted = true;', '      submitted = true; globalThis.__geometryEvidence = evidence(renderer);');
      } else {
        body = replaceOnce(body, 'render(renderer) { renderer.render(scene, cam); }',
          "render(renderer) { renderer.render(scene, cam); globalThis.__geometryEvidence = evidence(renderer); }");
      }
      body = replaceOnce(body, '  const api = {',
        "  const evidence = renderer => { const counts = {ids:content.children.filter(m => m === terrain || m.userData.kind === 'plant' || m.userData.kind === 'fungus').map(m => m.geometry.id), resident:renderer.info.memory.geometries,textures:renderer.info.memory.textures}; if (globalThis.__auditPixel === true) { globalThis.__auditPixel = false; const saved = time; time = 2; const fixed = cam.clone(); fixed.position.set(16, win.centre + 12, 18); fixed.lookAt(0, win.centre + 0.9, 0); updateSky(); updatePlants(0); try { renderer.render(scene,fixed); globalThis.__auditPixel = {png:renderer.domElement.toDataURL('image/png'),geometry:[...content.children,...animalGroup.children].map(m=>({ attributes:Object.fromEntries(Object.entries(m.geometry.attributes).map(([k,a])=>[k,Array.from(a.array)])),index:m.geometry.index?Array.from(m.geometry.index.array):null,matrices:m.instanceMatrix?Array.from(m.instanceMatrix.array.slice(0,m.count*16)):null,colors:m.instanceColor?Array.from(m.instanceColor.array.slice(0,m.count*3)):null, transform:m.matrix.elements.slice() }))}; } finally {time=saved; updateSky(); updatePlants(0);} } return counts; };\n  const api = {");
    }
    return [file, { body, originalSha: sha(original), servedSha: sha(body) }];
  }));
}
function sha(value) { return createHash('sha256').update(value).digest('hex'); }

function install({detailed,arm}) {
  let active = null;
  const now = () => performance.now();
  function span(name, fn) {
    if (!active) return fn();
    const parent = active.parent;
    const row = { name, start: now(), end: null, parent };
    const index = active.rows.push(row) - 1;
    active.parent = index;
    try { return fn(); }
    finally { row.end = now(); active.parent = parent; }
  }
  const probe = {
    armed: false, first: null, firstSubmission: null, trigger: null, stable: null, span,
    frame(stamp, fn) {
      if (!probe.armed && !probe.stable) return fn();
      const first = probe.armed;
      probe.armed = false;
      const frame = { stamp, start: now(), end: null, rows: [], parent: null };
      active = frame;
      try { return fn(); }
      finally {
        if (frame.rows.some(row=>row.name==='render-submit') && probe.firstSubmission===null) probe.firstSubmission=stamp;
        frame.end = now();
        active = null;
        if (first) probe.first = frame;
        if (probe.stable) probe.stable.push(frame);
      }
    },
    submit(render, compile) {
      if ((arm === 'readiness' || arm === 'construction') || arm === 'staged') return span('render-submit',render);
      if (probe.trigger && probe.firstSubmission === null && probe.intervention === null) {
        if (arm === 'compile') probe.intervention = {programs:span('shader-precompile',compile)};
        else probe.intervention = {programs:null};
        probe.awaitingSubmission = true;
        return;
      }
      probe.awaitingSubmission = false;
      return span('render-submit',render);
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
      'texStorage2D','generateMipmap','useProgram','getActiveUniform','getActiveAttrib','getUniformLocation','getAttribLocation','getShaderPrecisionFormat','drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']) {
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
  const qualified = JSON.parse(fs.readFileSync(path.join(path.dirname(process.env.ISOLATION_QUALIFY),'qualification.json'),'utf8'));
  const actual = await verifyBrowser(seedPage);
  if (qualified.sha256 !== actual.sha256) throw Error('Browser executable identity changed after qualification');
  await seedPage.close();
  const session = await browser.newBrowserCDPSession();
  const { gpu } = await session.send('SystemInfo.getInfo');
  await session.detach();
  if (gpu.auxAttributes.displayType !== 'ANGLE_D3D11' || gpu.featureStatus.gpu_compositing !== 'enabled') throw Error('GPU acceleration mismatch');
  const fixture = fs.readFileSync('tests/fixtures/settled.s2w.txt','utf8');
  const result = { arm, variant:process.env.ISOLATION_VARIANT, testHead:process.env.ISOLATION_HEAD, browser:browser.version(), browserSha256:actual.sha256, headed: false, fixtureSha256: sha(fixture), gpu: gpu.auxAttributes.glRenderer,
    featureStatus: gpu.featureStatus, windows: [] };
  const save = () => fs.writeFileSync(process.env.ISOLATION_RESULT, JSON.stringify(result));
  let expected;
  for (const pair of [Number(process.env.ISOLATION_PAIR)]) {
    for (const detailed of [process.env.ISOLATION_DETAIL === '1']) {
      const window = { pair, detailed, startup: [], errors: [], observations: [] };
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
        await context.addInitScript(install, {detailed,arm});
        const page = await context.newPage();
        attach(page, e => window.startup.push(e));
        page.on('pageerror', e => window.errors.push(String(e)));
        page.on('console', m => { if (m.type() === 'error' || /3D frame failed/.test(m.text())) window.errors.push(m.text()); });
        await page.goto(url);
        await waitForBootstrap(page);
        const reset = await applyCpuThrottle(page, 4);
        window.throttle = cpuThrottleStatus(page);
        if (window.throttle.applied !== 4) throw Error('CPU throttle mismatch');
        try {
          for (const entry of ['cold','warm']) {
            await page.evaluate(P.pause);
            const exited = entry === 'warm' ? await page.evaluate(async()=>{
              climbOut();
              return { view, info:window.__vis3d.info() };
            }) : null;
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
              window.__isolation.stable = [];
              window.__isolation.first = null;
              window.__isolation.firstSubmission = null;
              window.__isolation.trigger = null;
              window.__isolation.intervention = null;
              window.__isolation.awaitingSubmission = false;
              window.__geometryIntervals = new Promise(resolve => {
                const stamps = [];
                function sample(t) {
                  stamps.push(t);
                  if (stamps.length === 2) window.__isolation.measureTrigger(i,j);
                  const submitted = window.__isolation.firstSubmission;
                  const standing = submitted===null ? [] : stamps.filter(stamp=>stamp>submitted);
                  const standingCount=new Set(standing).size;
                  if (submitted!==null && (standingCount>=40 || t>submitted+6000)) resolve(stamps);
                  else if(t>stamps[0]+10000) resolve(stamps);
                  else requestAnimationFrame(sample);
                }
                requestAnimationFrame(sample);
              });
            }, tile);
            await page.waitForFunction(() => window.__isolation.first, null, {timeout:15000});
            const stamps = await page.evaluate(() => window.__geometryIntervals);
            const measured = await page.evaluate(() => {
              const frames = __isolation.stable;
              __isolation.stable = null;
              const submission = frames.find(f => f.rows.some(r => r.name === 'render-submit'));
              return { first:__isolation.first, trigger:__isolation.trigger, frames, submission,
                intervention:__isolation.intervention, geometry:window.__geometryEvidence, preparation:__vis3d.info()?.preparation, shader:__vis3d.info()?.shaderReadiness };
            });
            window.pendingEvidence={entry,stamps,...measured};
            save();
            if ((arm === 'hold' || arm === 'compile') && !measured.intervention) throw Error('Missing experimental hold or preparation');
            if (!measured.submission) throw Error('Missing first submission');
            if (arm === 'readiness' ? measured.preparation.frames!==2 : measured.preparation.frames<2) throw Error('Unexpected repeated preparation: '+JSON.stringify(measured.preparation));
            if ((arm === 'readiness' || arm === 'construction') && measured.shader?.state !== 'ready') throw Error('A shader readiness strategy did not complete');
            if ((arm === 'hold' || arm === 'compile') && detailed && measured.submission.rows.some(r=>r.name==='surface-update')) throw Error('A fresh update ran before deferred submission');
            const descentStamps=stamps.filter(stamp=>stamp<=measured.submission.stamp);
            const standingStamps=stamps.filter(stamp=>stamp>measured.submission.stamp);
            if (new Set(standingStamps).size < 40) throw Error('Insufficient independent standing timestamps');
            const after = await page.evaluate(fingerprint);
            window.pendingEvidence.before=before;
            window.pendingEvidence.after=after;
            save();
            if (before.hash!==after.hash || before.year!==after.year || before.playing || after.playing) {
              throw Error('Paused authoritative fingerprint changed: '+JSON.stringify({before,after}));
            }
            const visual = await page.evaluate(P.surfaceNow);
            if (!visual.ok || !visual.triangles) throw Error('No surface geometry');
            await page.evaluate(()=>{window.__auditPixel=true;});
            await page.waitForFunction(()=>typeof window.__auditPixel==='object',null,{timeout:10000});
            const signature=await page.evaluate(()=>window.__auditPixel);
            const filename=path.basename(process.env.ISOLATION_RESULT,'.json')+'-'+entry+'.png';
            fs.writeFileSync(path.join(__dirname,filename),Buffer.from(signature.png.split(',')[1],'base64'));
            window.observations.push({entry, renderer, before, after, visual, descentStamps, standingStamps, exited, ...measured,
              png:filename, geometrySha256:sha(JSON.stringify(signature.geometry)), pngSha256:sha(signature.png)});
            delete window.pendingEvidence;
            save();
          }
          window.finalDisposal=await page.evaluate(()=>window.__auditDispose());
        } finally { await reset(); }
        log('pair ' + pair + ', detailed=' + detailed + ', observations=' + window.observations.length);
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

module.exports.variants=variants;
