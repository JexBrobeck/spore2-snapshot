// VISUAL-002 M1: exercise the animal rendering path, not only the pure descriptor.
// The surface module needs `window.Vis3DSurface` exactly as the page provides it. Three.js scene geometry does not
// need a WebGL context, so this runs in Node and catches argument/accumulation errors the pure tests cannot see.
const path = require('path'), { pathToFileURL } = require('url');
const T = require('./lib.js'), { check, done } = T;
const S = require(path.join(T.GAME, 'vis3d-surface-core.js'));
global.window = { Vis3DSurface: S };

const W = 144, H = 72, N = W * H, K = 50 * W + 70;

(async () => {
  let surface = null;
  try {
    const models = await import(pathToFileURL(path.join(T.GAME, 'vis3d-models.js')).href);
    const { windowLight } = await import(pathToFileURL(path.join(T.GAME,'vis3d-windows.js')).href);
    {
      const sky={W:1,H:1,cloud:[0]},star={x:0,y:0,z:-1};
      const night=windowLight(sky,0,star);sky.cloud[0]=1;
      check('T68 town glow follows night and the globe cloud mask',night===1&&windowLight(sky,0,star)===.4&&
        windowLight(sky,0,{...star,z:1})===0,'1/.4/0',night);
    }
    const { tangentSun, skyTint, hemiFor, hazeRange } = await import(pathToFileURL(path.join(T.GAME, 'vis3d-sky.js')).href);
    const THREE = await import(pathToFileURL(path.join(T.GAME, 'vendor/three/three.module.min.js')).href);
    const M = require(path.join(T.GAME, 'vis3d-core.js'));
    const scene = await import(pathToFileURL(path.join(T.GAME, 'vis3d-surface.js')).href);

    const elev = new Float32Array(N).fill(1000), biome = new Uint8Array(N).fill(8);
    const cover = new Float32Array(N); cover[K] = 0.5;
    const sp = {
      id: 7, name: 'render-grazer', animal: true, diet: 'herb', land: true, color: [160, 130, 100], speed: { land: 1, water: 0, air: 0 },
      L: { limbs: 2, ends: 1, tail: 1, reach: 1, eyes: 1, skin: 1, size: 1 }, cover
    };
    const P = {
      W, H, N, p: { seed: 11 }, elev, biome,
      flow: new Float32Array(N), ice: new Float32Array(N), cloud: new Float32Array(N),
      plantTot: new Float32Array(N).fill(0.5), Tmean: new Float32Array(N).fill(12), rain: new Float32Array(N).fill(800),
      species: [], fungi: [], animals: [sp]
    };

    let error = 0;
    for (const angle of [0,.61,Math.PI,5.3]) for (const tilt of [-.6,.15]) {
      const turn = new THREE.Quaternion().setFromEuler(new THREE.Euler(0,angle,tilt,'ZYX'));
      const light = new THREE.Vector3(.6,.1,-.5).normalize();
      const local = light.clone().applyQuaternion(turn.clone().invert());
      for (let cell=0; cell<N; cell++) {
        const normal = new THREE.Vector3().copy(M.spherePointFromCell(cell%W,Math.floor(cell/W),W,H)).applyQuaternion(turn);
        const direction = tangentSun(new THREE.Vector3(),local,P,cell);
        error = Math.max(error, Math.abs(normal.dot(light)-direction.y), Math.abs(direction.length()-1));
      }
    }
    check('Local noon and terminator match the spinning tilted globe', error<1e-12, '<1e-12',error);

    check('T71 haze keeps the subject clear at both zoom limits',[7,30.25].every(d=>{
      const {near,far}=hazeRange(d);return near>d&&far-near===15&&far<d+22;
    }),'3 to 18 beyond subject','tile rim 22');
    const levels=[-.6,-.18,0,.15,.29,.7].map(y=>{
      const horizon=new THREE.Color(),zenith=new THREE.Color(),sky=new THREE.Color(),soil=new THREE.Color();
      const b=S.biomeProfile(8),{day}=skyTint({y},b,horizon,zenith);
      const intensity=hemiFor(day,horizon,b,sky,soil);
      return {intensity,cool:sky.b>sky.r&&sky.b>sky.g};
    });
    check('T86 cool moonlight, continuous rise and unchanged noon',levels[0].cool&&levels[0].intensity===.65&&
      levels.every((x,i)=>!i||x.intensity>=levels[i-1].intensity)&&levels.at(-1).intensity===1.04,
      '.65 to 1.04',levels.map(x=>x.intensity).join('/'));

    {
      const { createSettlementsLayer,lot }=await import(pathToFileURL(path.join(T.GAME,'vis3d-settlements-layer.js')).href);
      window.Buildings=require(path.join(T.GAME,'buildings.js'));
      const homes=createSettlementsLayer(),group=new THREE.Group();
      const arch={styles:[{v:0,wall:'mud',roof:'flat',storeys:'s1',window:'none'},
        {v:1,wall:'brick',roof:'tile',storeys:'s3',window:'glass'}]};
      const st={k:K,sp:1,homes:[{s:0,v:1},{s:1,d:.5,v:0},{s:2,d:2,v:1},{s:3,d:3,v:1}]};
      const world={W,H,seed:12,animals:[{id:1,arch}],settlements:[st]};
      const ctx={P:world,focus:K,level:'ground',THREE,group,cellToLocal:()=>({x:0,z:0}),groundY:()=>.1};
      const old=JSON.stringify(world),a=homes.build(ctx),g=group.children[0].geometry;
      const pos=g.attributes.position.array.slice();
      check('T66 four recorded homes include historical style, empty and ruin forms',
        g.attributes.occupiedPane.array.reduce((a,b)=>a+b,0)===18&&
        a.houses===4&&a.triangles===54&&a.draws===1&&pos.every(Number.isFinite),'54 triangles',a.triangles);
      homes.frame(ctx);check('T66 stable lots and retained mesh',group.children[0].geometry===g&&
        old===JSON.stringify(world),'same geometry and world',homes.stats().houses);
      ctx.triBudget=8;homes.frame(ctx);
      check('T66 keeps a footprint per home at a tight cap',homes.stats().triangles===8&&homes.stats().houses===4,'8',homes.stats().triangles);
      world.settlements.push({k:K+1,sp:1,homes:[{s:0,v:1}]});
      ctx.cellToLocal=i=>({x:(i-K%W)*44/9,z:0});ctx.triBudget=4;homes.frame(ctx);
      const lots=homes.stats(),geo=group.children[0].geometry;
      check('T104 tight allocation shares footprints across two towns',lots.footprints===2&&lots.detailed===0&&
        lots.omitted===3&&geo.attributes.position.getX(6)>3&&!geo.attributes.occupiedPane.array.some(Boolean),
        '2 footprints, 3 omitted, no panes',JSON.stringify(lots));
      world.settlements=[];
      homes.frame(ctx);
      check('T118 replaced town list invalidates lots at the same step',
        homes.stats().houses===0&&group.children.length===0,'no lots',homes.stats().houses);
      // The furthest eave is sqrt(.55^2+.47^2) lot units from its centre.
      // This bound covers all headings, seeds, wall and pane vertices.
      let extent=0;
      for(let n=1;n<=window.Buildings.MAX_HOUSES;n++){
        const q=lot(12,K,n-1,n);
        extent=Math.max(extent,Math.hypot(q.x,q.z)+q.size*Math.hypot(.55,.47));
      }
      check('T104 every lot fits inside its cell at every recorded density',extent<22/9,'below 22/9',extent);
      ctx.triBudget=0;homes.frame(ctx);
      check('T66 zero budget releases all batches',!group.children.length,'no mesh',group.children.length);
      homes.dispose();
    }
    {
      const { createBoats }=await import(pathToFileURL(path.join(T.GAME,'vis3d-boats.js')).href);
      window.Boats=require(path.join(T.GAME,'boats.js'));
      const boat={form:3,len:20,sail:.6,outrig:1,twin:0,oars:0,power:0,nav:.2};
      const world={W:16,H:12,elev:Array(192).fill(50),settlements:[{k:32,sp:7}],animals:[{id:7,boat}]};
      world.elev[47]=-300;
      const ctx={P:world,group:new THREE.Group(),focus:32,cellToLocal:()=>({x:-4.89,y:-.3,z:0})};
      const fleet=createBoats(),old=JSON.stringify(world);
      fleet.build(ctx);fleet.frame(ctx);
      const pos=ctx.group.children[0].geometry.attributes.position.array,a=pos.slice();
      ctx.time=1;fleet.frame(ctx);
      check('T69 wrapped mooring pitches on T57 waves without a voyage',fleet.stats().count===1&&
        pos.every(Number.isFinite)&&a.some((x,i)=>x!==pos[i])&&JSON.stringify(world)===old,'1',fleet.stats().count);
      world.elev[47]=20;fleet.build(ctx);
      check('T69 no boat on land',!ctx.group.children.length,'0',ctx.group.children.length);fleet.dispose();
    }
    {
      const { sunShadows }=await import(pathToFileURL(path.join(T.GAME,'vis3d-shadows.js')).href);
      const light=new THREE.DirectionalLight(),sh=sunShadows(light),floor={};
      const f=(tier='high',phone=false,dt=.016)=>{sh.frame(tier,phone,dt,[],floor);return sh.info();};
      const sizes=[f(),f('mid'),f('high',true),f('low'),f('high',false,.04),f()];
      check('T70 tier limits and first late interval drop',sizes.join('/')==='1024/512/0/0/0/0','1024/512/0/0/0/0',sizes.join('/'));
      for(let i=0;i<130;i++)f();
      const r={shadowMap:{enabled:false}};
      let enabled=false;sh.render(r,()=>{enabled=r.shadowMap.enabled;});
      check('T70 recovers only after headroom and restores renderer',enabled&&!r.shadowMap.enabled&&
        floor.receiveShadow,'on then off',enabled);
      light.intensity=0;check('T70 no night map',!f()&&!light.castShadow,'0',sh.info());
      sh.release();
    }
    const { createWater } = await import(pathToFileURL(path.join(T.GAME, 'vis3d-water.js')).href);
    const { weatherAt } = await import(pathToFileURL(path.join(T.GAME,'vis3d-weather.js')).href);
    const climate=Object.freeze({cloud:Object.freeze([0,1,2]),rain:Object.freeze([1800,200,1800])});
    check('Rain requires both wet climate and cloud', !weatherAt(climate,0).lines && !weatherAt(climate,1).lines &&
      !weatherAt({},0).lines,'dry','clear and arid cells');
    check('Rain clamps cloud and caps lines by tier',weatherAt(climate,2).cloud===1 &&
      weatherAt(climate,2).lines===768 && weatherAt(climate,2,true).lines===192,'768/192',weatherAt(climate,2).lines);
    const sea = createWater(), win = S.terrainWindow(P,K,64);
    const depth = (w,x,z) => .2*x-.1*z;
    for(const [tier,narrow,tris] of [['high',false,968],['mid',false,800],['low',false,288],['high',true,288]]){
      const mesh=sea.update(win,S.SIZE,depth,tier,narrow);
      check('Wave budget '+tier+' narrow='+narrow,mesh.index.count===3*tris&&
        mesh===sea.update(win,S.SIZE,depth,tier,narrow),tris,mesh.index.count/3);
    }
    const data=sea.mat.uniforms.bottom.value.image.data;
    const decode=i=>(256*data[4*i]+data[4*i+1])*12/65535-6;
    check('Depth stores the relief orientation, clipped only at six units',data.length===16900&&
      Math.abs(decode(0)-2.232)<.001&&Math.abs(decode(64+64*65)+2.168)<.001, 'NW deeper than SE',decode(0));
    const iceWorld={...P,W:12,H:12,ice:new Float32Array(144),elev:new Float32Array(144).fill(-100)};
    iceWorld.ice[0]=1;
    const frozen=S.terrainWindow(iceWorld,0,32),middle=16*33+16;
    check('T123 ice interpolation wraps the date line and clamps poles',
      S.coverAt(iceWorld,iceWorld.ice,-.5,-2)===.5&&frozen.ice[middle]===255,'half/full',frozen.ice[middle]);
    const frozenMesh=sea.update(frozen,S.SIZE,S.heightAtWorld,'low',true);
    check('T123 sea ice shares the depth sample and calms the waves',
      sea.mat.uniforms.bottom.value.image.data[4*middle+2]===255&&frozenMesh.attributes.depthBelow.getX(84)===0,
      'ice, no displacement',frozenMesh.attributes.depthBelow.getX(84));
    iceWorld.ice[0]=0;
    check('T123 ice edits invalidate the tile without changing detached samples',
      S.coverKey(iceWorld,0)!==frozen.coverKey&&frozen.ice[middle]===255&&S.frost([0,0,0],1)[0]===238*.85,
      'new cover, same relief',frozen.ice[middle]);
    sea.dispose();
    const bloomSea=createWater();
    const alpha=()=>{
      const w=S.terrainWindow(iceWorld,0,32);
      bloomSea.update(w,S.SIZE,S.heightAtWorld,'low',true);
      return bloomSea.mat.uniforms.bottom.value.image.data[4*middle+3];
    };
    const missing=alpha();
    iceWorld.plank=new Float32Array(144);
    const clear=alpha(),clearKey=S.coverKey(iceWorld,0);
    iceWorld.plank[0]=1;
    check('T124 missing, clear and full bloom are distinct at fixed relief',missing===0&&clear===1&&alpha()===255&&
      S.coverKey(iceWorld,0)!==clearKey,'0,1,255',[missing,clear,alpha()]);
    bloomSea.dispose();

    const agent = { id: 1, alive: true, x: 300, y: 150, th: 0.4, thrust: 1, sick: 0, sp };
    const patch = { k: K, agents: [agent] };
    const snap = { planet: P, biomes: null, patch, focus: K, tier: 'high', sun: { x: 0.5, y: 0.8, z: 0.3 }, view: 'close' };

    check('Animal batching has thirteen shared part geometries', Object.keys(models.animalGeometries('high')).length === 13, '13 geometries', Object.keys(models.animalGeometries('high')).length);

    surface = scene.createSurface({ tier: 'high' });
    surface.resize(640, 360);
    surface.enter(snap);

    const seen = [];
    for (let i = 0; i < 3; i++) { surface.frame(snap, 0.016); seen.push(surface.surfaceInfo().animals); }
    const info = surface.surfaceInfo(), dbg = surface.debug();
    check('The animal render path builds part matrices without throwing', true, 'no exception', 'rendered ' + info.animals);
    check('The rendered animal count resets each frame instead of accumulating', seen.join(',') === '1,1,1', '1,1,1', seen.join(','));
    check('Debug reports one visible agent and no hidden agent', dbg.animals === 1 && dbg.hidden === 0 && dbg.agents === 1, '1 / 0 / 1', [dbg.animals, dbg.hidden, dbg.agents].join(' / '));
    check('Draw calls stay inside thirteen animal categories plus terrain, water and sky', info.calls > 0 && info.calls <= 16, '<= 16 total calls', info.calls);
    check('The animal path draws triangles and creates the shared geometries', info.triangles > 0 && info.geometries >= 13, '> 0 and >= 13', info.triangles + ' tris, ' + info.geometries + ' geoms');
    check('No plants or fungi are invented for an animal-only tile', info.plants === 0 && info.fungi === 0, '0 / 0', info.plants + ' / ' + info.fungi);

    const w0 = surface.debug().win;
    P.elev[K - 1] += 3000;
    surface.frame(snap, 0.016);
    const w1 = surface.debug().win;
    check('A neighbouring relief change refreshes the rendered terrain window', !!(w0 && w1 && w1.max > w0.max + 1e-4), 'a taller neighbour window', (w0 && w0.max).toFixed(2) + ' → ' + (w1 && w1.max).toFixed(2));

    agent.x = 5; // outside the central 80 % crop
    surface.frame(snap, 0.016);
    const hidden = surface.surfaceInfo(), hdbg = surface.debug();
    check('An agent outside the crop is hidden, not counted as rendered', hidden.animals === 0 && hdbg.hidden === 1, '0 drawn / 1 hidden', hidden.animals + ' / ' + hdbg.hidden);

    agent.x = 300;
    surface.frame(snap, 0.016);
    check('A returning agent is counted once, not cumulatively', surface.surfaceInfo().animals === 1, '1', surface.surfaceInfo().animals);
    surface.dispose();
    // T45-F5. Inspect the actual objects in the content group. An old set
    // outside the layer would be invisible to the factory's own statistics.
    window.Vis3DPlant = require(path.join(T.GAME, 'vis3d-plant-growth.js'));
    const { createPlantsLayer } = await import(pathToFileURL(path.join(T.GAME, 'vis3d-plants-layer.js')).href);
    const plants = createPlantsLayer();
    const coverage = () => new Float32Array(N).fill(.7);
    P.species = [{ id: 31, L: { roots: 1, stem: 3, branches: 2, leaves: 2, repro: 1 },
      color: [50, 150, 60], leafType: 'broad', g: { h: .55 }, cover: coverage() }];
    P.fungi = [{ id: 32, fungus: true, L: { roots: 1, stalk: 1, cap: 2, digest: 1 },
      color: [150, 110, 100], mode: 'rot', g: { h: .2 }, cover: coverage() }];
    let ctx, builds = 0, frames = 0, releases = 0;
    const probe = { id: 'probe', levels: ['ground'],
      build(c) { ctx = c; builds++; }, frame() { frames++; }, dispose() { releases++; } };
    const ground = { ...snap, patch: null };
    surface = scene.createSurface({ layers: [plants, probe, createPlantsLayer()] });
    surface.resize(1400, 850);
    surface.enter(ground);
    const meshes = () => ctx.group.children.filter(m => m.isInstancedMesh);
    function soleOwner(label) {
      const all = meshes(), stats = plants.stats(), actual = surface.surfaceInfo();
      check(label, actual.plants > 0 && actual.fungi > 0 && all.length === stats.draws &&
        all.every(m => m.userData.layer === 'plants') && actual.plants + actual.fungi === stats.instances &&
        all.reduce((n, m) => n + m.count, 0) === stats.instances &&
        stats.triangles <= stats.budgetTris && stats.instances <= 320,
        'one factory set', JSON.stringify({ meshes: all.length, stats }));
    }
    soleOwner('Plants and fungi have exactly one owner on entry');
    check('T87: the surface passes the plants layer its declared 64000 ground budget and stays inside the high tier total',
      plants.stats().budgetTris === 64000 && plants.stats().triangles <= 64000 && surface.surfaceInfo().triangles <= S.budget('high').total[0],
      '64000 / <= 138000', plants.stats().budgetTris + ' / ' + surface.surfaceInfo().triangles);
    const riversInfo = surface.surfaceInfo().rivers;
    check('T87/T109-F10: the ground rivers get the 8000 reserve as ctx.triBudget inside the same high-tier ceiling',
      !!riversInfo && riversInfo.budgetTris === 8000 && plants.stats().budgetTris + riversInfo.budgetTris <= S.budget('high').total[0],
      '8000 and plants + rivers inside 138000', riversInfo ? riversInfo.budgetTris + ' / ' + (plants.stats().budgetTris + riversInfo.budgetTris) : 'no rivers');
    const first = meshes(), disposed = new Set();
    for (const m of first) m.addEventListener('dispose', () => disposed.add(m));
    const firstPose = first[0].instanceMatrix.array.slice();
    surface.frame(ground, .08);
    check('Steady frames animate without rebuilding vegetation', first.every(m => meshes().includes(m)) &&
      firstPose.some((v, i) => v !== first[0].instanceMatrix.array[i]), 'reuse and sway', meshes().length);
    P.species[0].cover[K] = .35;
    surface.frame(ground, .016);
    soleOwner('Cover refresh has no legacy or stale plant meshes');
    check('Ecology replacement frees the previous set without restarting other layers',
      disposed.size === first.length && first.every(m => !m.parent) && builds === 1 && frames === 2,
      'all freed and probe continuous', [disposed.size, first.length, builds, frames]);
    P.elev[K + 1] += 1200;
    surface.frame(ground, .016);
    soleOwner('Relief refresh has exactly one set');
    surface.resize(400, 820);
    surface.frame(ground, .016);
    check('Portrait limits apply on resize without a new focus', plants.stats().budgetTris === 29540 && plants.stats().triangles <= 30000,
      'portrait high room 29540', plants.stats().budgetTris + ' / ' + plants.stats().triangles);
    check('T87: portrait surface triangles stay inside the high tier total', surface.surfaceInfo().triangles <= S.budget('high').total[0],
      '<= 138000', surface.surfaceInfo().triangles);
    check('T87/T109-F10: portrait high keeps the 8000 river reserve as the rivers ctx.triBudget inside the 90000 viewport cap',
      surface.surfaceInfo().rivers?.budgetTris === 8000, '8000', surface.surfaceInfo().rivers?.budgetTris);
    surface.frame({ ...ground, focus: K + 1 }, .016);
    soleOwner('A focus change replaces the ground attachments');
    check('Ground lifecycle follows the cell with matching height',
      builds === 2 && releases === 1 && ctx.focus === K + 1 && ctx.tile.size === S.SIZE &&
      ctx.groundY(0, 0) === S.heightAtWorld(ctx.tile.win, 0, 0), 'one rebuild', [builds, releases, ctx.focus]);
    surface.exit();
    check('Exit frees vegetation and detaches the other layer once', !ctx.group.children.length &&
      plants.stats().level === null && releases === 2, 'empty group', [ctx.group.children.length, releases]);
    surface.dispose();

    /* T87: the mid tier lowers the declared 64000 budget to the room left in its own 110000-triangle tier, less the 8000 river reserve. */
    const midPlants = createPlantsLayer();
    const midSurface = scene.createSurface({ layers: [midPlants] });
    midSurface.resize(1400, 850);
    midSurface.enter({ ...ground, tier: 'mid' });
    midSurface.frame({ ...ground, tier: 'mid' }, .016);
    check('T87: the mid tier caps plants at the room left inside the 110000-triangle tier',
      midPlants.stats().budgetTris === 52612 && midPlants.stats().triangles <= 52612 &&
      midSurface.surfaceInfo().triangles <= S.budget('mid').total[0],
      '52612 / <= 110000', midPlants.stats().budgetTris + ' / ' + midSurface.surfaceInfo().triangles);
    midSurface.dispose();

    const disabled = new WeakSet();
    let throws = 0, cleanups = 0;
    const broken = { id: 'broken', levels: ['ground'], build() {},
      frame() { throws++; throw Error('test layer failure'); }, dispose() { cleanups++; } };
    const warn = console.warn, warnings = [];
    try {
      console.warn = (...a) => warnings.push(a);
      for (let i = 0; i < 2; i++) {
        surface = scene.createSurface({ layers: [broken, plants, probe], droppedLayers: disabled });
        surface.enter(ground);
        surface.frame(ground, .016);
        surface.frame(ground, .016);
        soleOwner('Other layers survive a failing layer, visit ' + (i + 1));
        surface.dispose();
      }
    } finally { console.warn = warn; }
    check('A throwing layer is dropped for the session and reported once',
      throws === 1 && cleanups === 1 && warnings.length === 1 && disabled.has(broken),
      'one call, cleanup and warning', [throws, cleanups, warnings.length]);
  } catch (err) {
    check('The animal render path builds part matrices without throwing', false, 'no exception', (err && err.stack || err).toString().split('\n')[0]);
  } finally {
    if (surface) surface.dispose();
    done();
  }
})();
