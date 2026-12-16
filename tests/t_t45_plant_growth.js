// T45 (VISIBLE-001): the 3D plant growth grammar, checked without a browser.
//  1. One species record and tier give one deterministic growth graph; no simulation state is read or written.
//  2. Every form (mat, rosette, herb, shrub, tree) and leaf kind grows the primitives it claims.
//  3. The geometry builder turns each graph into flat vertex-coloured triangles whose count matches the graph.
//  4. The worst single plant on each tier fits the declared vegetation triangle budget at that tier's instance cap.
//  5. Tiers degrade monotonically (high > mid > low) and keep the same silhouette (form and base).
//  5a. T50: fungi grow from the same grammar (six forms, caps, gill discs, fringe), fit the fungi budget and step down.
const path = require('path'), { pathToFileURL } = require('url');
const T = require('./lib.js'), { check, num, done } = T;
const PG = require(path.join(T.GAME, 'vis3d-plant-growth.js'));
const S = require(path.join(T.GAME, 'vis3d-surface-core.js'));

(async () => {
  try {
    const models = await import(pathToFileURL(path.join(T.GAME, 'vis3d-models.js')).href);

    const mk = (L, extra) => Object.assign({ id: 5, name: 'p', g: { h: 0.6 }, color: [80, 140, 70], leafType: 'broad', L }, extra || {});
    const forms = { mat: mk({ stem: 0, branches: 0, leaves: 0, repro: 0 }), rosette: mk({ stem: 0, branches: 0, leaves: 2, repro: 0 }),
      herb: mk({ stem: 1, branches: 0, leaves: 2, repro: 2 }), shrub: mk({ stem: 2, branches: 2, leaves: 2, repro: 2 }),
      tree: mk({ stem: 3, branches: 3, leaves: 2, repro: 3 }) };

    /* 1 — determinism and purity */
    {
      const a = PG.plantGrowth(forms.tree, 'high'), b = PG.plantGrowth(forms.tree, 'high');
      check('One species record and tier give one identical growth graph', JSON.stringify(a) === JSON.stringify(b), 'same JSON', JSON.stringify(a).length + ' chars');
      const frozen = Object.freeze(forms.tree);
      let ok = true; try { PG.plantGrowth(frozen, 'high'); } catch (e) { ok = false; }
      check('Growth reads the species record only and writes nothing to it', ok, 'frozen record accepted', ok ? 'accepted' : 'threw');
      const c = PG.plantGrowth(Object.assign({}, forms.tree, { id: 9 }), 'high');
      check('Two species ids of the same traits grow different branch azimuths', JSON.stringify(a.segments) !== JSON.stringify(c.segments), 'different graph', 'ids 5 vs 9');
    }

    /* 2 — every form grows its primitives */
    {
      const got = {};
      for (const [name, sp] of Object.entries(forms)) {
        const g = PG.plantGrowth(sp, 'high');
        got[name] = g.form === name && g.triangles > 0 && (g.segments.length > 0 || g.sheets.length > 0);
        check(`The ${name} form is named and grows geometry`, got[name], name + ', > 0 triangles', `${g.form}, ${g.triangles} tris, ${g.segments.length} segments, ${g.knots.length} knots, ${g.sheets.length} sheets`);
      }
      check('Every form gets its own form name', Object.values(got).every(Boolean), '5 forms', Object.keys(got).length + '/5');
      const kinds = { broad: 'broad', deciduous: 'broad', needle: 'needle', blade: 'blade', succulent: 'succulent', drip: 'drip' };
      let ok = 0;
      for (const [type, kind] of Object.entries(kinds)) {
        const g = PG.plantGrowth(mk({ stem: 3, branches: 2, leaves: 2, repro: 1 }, { leafType: type }), 'high');
        if (g.leafType === kind && g.sheets.length > 0 && g.sheets.every(s => s.kind === kind)) ok++;
      }
      check('Every leaf type maps to its own sheet kind', ok === Object.keys(kinds).length, Object.keys(kinds).length + ' types', ok);
      let tapered = 0, total = 0;
      for (const sp of Object.values(forms)) for (const s of PG.plantGrowth(sp, 'high').segments) { total++; if (s.ra > s.rb && s.rb > 0) tapered++; }
      check('Every growth segment is a tapered prism (base wider than tip)', total > 0 && tapered === total, total + ' tapered', tapered + '/' + total);
      const tree = PG.plantGrowth(forms.tree, 'high');
      const trunk = tree.segments[0];
      check('The tree trunk is a five-sided prism with three growth intervals', trunk.sides === 5 && trunk.bands === 3, '5 sides, 3 bands', trunk.sides + ' sides, ' + trunk.bands + ' bands');
      check('Branch junctions carry knot polyhedra up close', tree.knots.length >= 2, '>= 2 knots', tree.knots.length);
      const knee = PG.plantGrowth(forms.shrub, 'high'), noKnee = PG.plantGrowth(forms.shrub, 'low');
      check('Distant plants drop their knots', knee.knots.length > 0 && noKnee.knots.length === 0, 'high > 0, low = 0', knee.knots.length + ' / ' + noKnee.knots.length);
      const needle = PG.plantGrowth(mk({ stem: 3, branches: 2, leaves: 2, repro: 1 }, { leafType: 'needle' }), 'high');
      const drip = PG.plantGrowth(mk({ stem: 3, branches: 2, leaves: 2, repro: 1 }, { leafType: 'drip' }), 'high');
      const broad = PG.plantGrowth(mk({ stem: 3, branches: 2, leaves: 2, repro: 1 }, { leafType: 'broad' }), 'high');
      const avgLen = g => g.sheets.reduce((a, s) => a + s.len, 0) / Math.max(1, g.sheets.length);
      check('Drip leaves hang longer than broad leaves', avgLen(drip) > avgLen(broad) * 1.1, 'drip > 1.1 x broad', avgLen(drip).toFixed(2) + ' vs ' + avgLen(broad).toFixed(2));
      check('Needle leaves grow as spikes', needle.sheets.every(s => s.kind === 'needle') && needle.sheets.length > 0, 'all needle', needle.sheets.length + ' needles');
    }

    /* 3 — the geometry builder matches each graph exactly */
    {
      let built = 0, total = 0, mismatch = '';
      for (const tier of ['high', 'mid', 'low']) for (const sp of Object.values(forms)) for (const leafType of ['broad', 'needle', 'blade', 'succulent', 'drip']) {
        const g = PG.plantGrowth(Object.assign({}, sp, { leafType }), tier);
        total++;
        const geo = models.plantLatticeGeometry(g);
        const n = geo && geo.attributes.position.count;
        const ok = !!geo && n === g.triangles * 3 && geo.attributes.normal.count === n && geo.attributes.color.count === n && geo.boundingSphere && geo.boundingSphere.radius > 0;
        if (ok) built++; else if (!mismatch) mismatch = tier + '/' + g.form + '/' + leafType + ': ' + (n ? n / 3 : 0) + ' vs ' + g.triangles;
      }
      check('Every growth graph builds geometry with the exact triangle count it declares', built === total, total + ' graphs', built + '/' + total + (mismatch ? ' (' + mismatch + ')' : ''));
      const g = PG.plantGrowth(forms.tree, 'high'), geo = models.plantLatticeGeometry(g);
      const pos = geo.attributes.position.array, col = geo.attributes.color.array, nrm = geo.attributes.normal.array;
      let finite = true, unit = true;
      for (let i = 0; i < pos.length; i++) if (!Number.isFinite(pos[i]) || !Number.isFinite(col[i])) finite = false;
      for (let i = 0; i < nrm.length; i += 3) { const l = Math.hypot(nrm[i], nrm[i + 1], nrm[i + 2]); if (Math.abs(l - 1) > 1e-4) unit = false; }
      check('Lattice positions and colours are finite and normals are unit length', finite && unit, 'finite, unit normals', (pos.length / 9) + ' triangles');
      geo.dispose();
    }

    /* 4 — worst single plant against the vegetation budget at the tier's instance cap */
    {
      for (const tier of ['high', 'mid', 'low']) {
        const max = PG.maxPlantTriangles(tier), cap = S.tierProfile(tier).plants, budget = S.budget(tier).vegetation[0];
        num('t45_' + tier + '_plant_max', max); num('t45_' + tier + '_vegetation_worst', max * cap);
        check(`The ${tier} tier's worst single plant fits the vegetation triangle budget at ${cap} instances`, max * cap <= budget, '<= ' + budget, max + ' x ' + cap + ' = ' + max * cap);
      }
    }

    /* 5a — T50: fungi grow from the same grammar */
    {
      const ff = (L, extra) => Object.assign({ id: 5, name: 'f', fungus: true, g: { h: 0.2 }, color: [150, 110, 100], mode: 'rot', L }, extra || {});
      const forms = { mat: ff({ roots: 0, stalk: 0, cap: 0, digest: 0 }), club: ff({ roots: 0, stalk: 1, cap: 0, digest: 0 }),
        bracket: ff({ roots: 0, stalk: 0, cap: 2, digest: 0 }), button: ff({ roots: 1, stalk: 1, cap: 1, digest: 0 }),
        broad: ff({ roots: 1, stalk: 1, cap: 2, digest: 0 }), gilled: ff({ roots: 1, stalk: 1, cap: 3, digest: 2 }) };
      const a = PG.fungusGrowth(forms.gilled, 'high'), b = PG.fungusGrowth(forms.gilled, 'high');
      check('T50: one fungus record and tier give one identical growth graph', JSON.stringify(a) === JSON.stringify(b), 'same JSON', JSON.stringify(a).length + ' chars');
      const frozen = Object.freeze(forms.gilled);
      let ok = true; try { PG.fungusGrowth(frozen, 'high'); } catch (e) { ok = false; }
      check('T50: fungus growth reads the frozen species record only', ok, 'frozen record accepted', ok ? 'accepted' : 'threw');
      const c = PG.fungusGrowth(Object.assign({}, forms.gilled, { id: 9 }), 'high');
      check('T50: two fungus ids of the same traits grow different graphs', JSON.stringify(a.segments) !== JSON.stringify(c.segments) || JSON.stringify(a.sheets) !== JSON.stringify(c.sheets), 'different graph', 'ids 5 vs 9');
      let named = 0;
      for (const [name, sp] of Object.entries(forms)) {
        const g = PG.fungusGrowth(sp, 'high');
        const good = g.form === name && g.triangles > 0 && g.segments.length > 0;
        if (good) named++;
        check(`T50: the ${name} fungus grows a named body with ${g.triangles} triangles`, good, name + ', > 0 triangles', `${g.form}, ${g.triangles} tris, ${g.segments.length} segments, ${g.caps.length} caps, ${g.sheets.length} sheets, ${g.knots.length} knots`);
      }
      check('T50: every fungus form has its own name', named === Object.keys(forms).length, Object.keys(forms).length + ' forms', named + '/' + Object.keys(forms).length);
      const capped = ['button', 'broad', 'gilled', 'bracket'].every(n => PG.fungusGrowth(forms[n], 'high').caps.length >= 2);
      check('T50: capped fungi grow a domed cap and an underside gill disc', capped, '>= 2 caps', capped ? 'ok' : 'missing');
      const gh = PG.fungusGrowth(forms.gilled, 'high'), gm = PG.fungusGrowth(forms.gilled, 'mid'), gl = PG.fungusGrowth(forms.gilled, 'low');
      check('T50: gilled fringe blades thin out with distance and drop on low tier', gh.sheets.length === 6 && gm.sheets.length === 4 && gl.sheets.length === 0, '6 / 4 / 0', gh.sheets.length + ' / ' + gm.sheets.length + ' / ' + gl.sheets.length);
      let built = 0, total = 0, mismatch = '';
      for (const tier of ['high', 'mid', 'low']) for (const sp of Object.values(forms)) {
        const g = PG.fungusGrowth(sp, tier), geo = models.plantLatticeGeometry(g), n = geo && geo.attributes.position.count;
        total++;
        const good = !!geo && n === g.triangles * 3 && geo.index === null && geo.attributes.normal.count === n && geo.attributes.color.count === n && geo.boundingSphere && geo.boundingSphere.radius > 0;
        if (good) built++; else if (!mismatch) mismatch = tier + '/' + g.form + ': ' + (n ? n / 3 : 0) + ' vs ' + g.triangles;
      }
      check('T50: every fungus graph builds flat vertex-coloured geometry with its exact triangle count', built === total, total + ' graphs', built + '/' + total + (mismatch ? ' (' + mismatch + ')' : ''));
      for (const tier of ['high', 'mid', 'low']) {
        const max = PG.maxFungusTriangles(tier), cap = S.tierProfile(tier).fungi, budget = S.budget(tier).fungi[0];
        num('t50_' + tier + '_fungus_max', max); num('t50_' + tier + '_fungus_worst', max * cap);
        check(`T50: the ${tier} tier's worst single fungus fits the fungi triangle budget at ${cap} instances`, max * cap <= budget, '<= ' + budget, max + ' x ' + cap + ' = ' + max * cap);
      }
      let mono = 0;
      for (const sp of Object.values(forms)) {
        const h = PG.fungusGrowth(sp, 'high'), m = PG.fungusGrowth(sp, 'mid'), l = PG.fungusGrowth(sp, 'low');
        if (h.triangles > m.triangles && m.triangles > l.triangles && h.form === l.form && h.size === l.size) mono++;
      }
      check('T50: fungus tiers step down in triangles and keep form and size', mono === Object.keys(forms).length, Object.keys(forms).length + ' forms', mono + '/' + Object.keys(forms).length);
    }

    /* 5 — tiers degrade monotonically and keep the silhouette */
    {
      let mono = 0, total = 0;
      for (const sp of Object.values(forms)) {
        const h = PG.plantGrowth(sp, 'high'), m = PG.plantGrowth(sp, 'mid'), l = PG.plantGrowth(sp, 'low');
        total++;
        if (h.triangles > m.triangles && m.triangles > l.triangles) mono++;
        if (h.form !== l.form || h.size !== l.size) mono -= 100;
      }
      check('High, mid and low tiers step down in triangles and keep form and size', mono === total, total + ' forms', mono + '/' + total);
      const th = PG.plantGrowth(forms.tree, 'high'), tl = PG.plantGrowth(forms.tree, 'low');
      check('Distant trees use fewer prism sides and no growth-join bands', tl.segments.every(s => s.sides <= 4) && tl.segments.every(s => s.bands === 1) && th.segments.some(s => s.bands > 1), 'high bands > 1, low 1', th.segments.map(s => s.bands).join(',') + ' / ' + tl.segments.map(s => s.bands).join(','));
    }
  } catch (err) {
    check('T45 plant growth suite ran', false, 'no exception', (err && err.stack || err).toString().split('\n')[0]);
  } finally {
    done();
  }
})();
