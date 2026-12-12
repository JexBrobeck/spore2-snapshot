// Isolated fresh page. Drive 120 presentation seconds per speed at the loader's
// maximum dt, holding the authoritative clock paused as in tests/v_3d.js.
module.exports = async function rotationPage(page, log = console.log) {
  await page.waitForFunction(() => window.__planet && window.Clock && window.Saves);
  const rows = await page.evaluate(async () => {
    const play = document.getElementById('play');
    if (play.getAttribute('aria-pressed') === 'true') play.click();
    if (play.getAttribute('aria-pressed') !== 'false') throw Error('pause unavailable');
    const { create } = await import('./vis3d.js');
    const THREE = await import('./vendor/three/three.module.min.js');
    const planet = window.__planet, canvas = document.createElement('canvas');
    if (!(planet.p.day > 0) || planet.p.locked) throw Error('unlocked fixture required');
    const view = create(canvas, {tier:'low'});
    const snap = {planet, biomes:window.BIOMES, tier:'low'};
    view.resize(200,150,1);
    const beforeRender = THREE.Scene.prototype.onBeforeRender;
    const speed = Clock.speed, rows = [];
    let spin, drift, draws;
    THREE.Scene.prototype.onBeforeRender = function (...args) {
      this.traverse(o => {
        if (o.isMesh && o.geometry.parameters.radius === 1.012) {
          spin = o.parent.rotation.y;
          drift = o.rotation.y;
          draws++;
        }
      });
      return beforeRender.apply(this,args);
    };
    const state = () => [Saves.hash(Saves.snapshot()), Clock.steps, planet.step_, window.__sys().system.t];
    try {
      for (const rate of [1,64]) {
        Clock.setSpeed(rate);
        draws = 0;
        view.frame(snap,0);
        const a = state(), start = spin, rel = drift;
        for (let i=0;i<2400;i++) {
          view.frame(snap,0.05);
          if (i%100 === 99) await new Promise(requestAnimationFrame);
        }
        const b = state();
        if (!a[0] || JSON.stringify(a)!==JSON.stringify(b) || Clock.speed!==rate ||
            draws!==2401 || !(view.info().triangles>0) ||
            !(Math.abs(spin-start-120*Math.PI*2*24/(90*planet.p.day))<1e-8) ||
            !(Math.abs(drift-rel-120*Math.PI*2*(1/95-1/60))<1e-8))
          throw Error(JSON.stringify({rate,a,b,draws,spin,drift}));
        rows.push({rate,a,b,draws,radians:spin-start});
      }
    } finally {
      THREE.Scene.prototype.onBeforeRender = beforeRender;
      Clock.setSpeed(speed);
      view.dispose();
    }
    return rows;
  });
  log(JSON.stringify(rows));
  return {pass:rows.length,fail:0};
};
