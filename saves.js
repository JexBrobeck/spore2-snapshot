/* saves.js — build 53: saves that can't be lost.
   One format for everything: a world is written as a tagged JSON tree (typed arrays as base64, shared objects kept shared), gzipped.
   Slots in this browser (three named + the autosave) and world files (.s2w) use the same bytes, the same checks and the same upgrade chain.
   Nothing touches the running world until a save has been read, upgraded, checked in full and rebuilt on scratch planets. */
(function () {
  'use strict';
  const SAVE_VERSION = 2, FORMAT = 'spore2-world', MAX_FILE = 50e6, MAX_TEXT = 400e6, MAX_NODES = 5e6, MAX_DEPTH = 200;
  /* GPT-R70-F1: every explicit choice (a load the player asked for, an import, a committed replacement) bumps this, and boot work
     that started earlier checks it before it applies a world, publishes a status or touches the hold. Declared before every
     function that reads it (SENTINEL-R73-F21). */
  let choiceGen = 0;
  const TEXT_HEAD = 'S2W:';
  const SLOTS = ['slot1', 'slot2', 'slot3'];
  const CORE = ['elev', 'T', 'Tmean', 'rain', 'ice', 'soil', 'veg', 'q', 'cloud', 'biome']; /* whole-map fields every planet must have */
  const TA = { Float32Array: 'f32', Float64Array: 'f64', Int8Array: 'i8', Uint8Array: 'u8', Uint8ClampedArray: 'u8c', Int16Array: 'i16', Uint16Array: 'u16', Int32Array: 'i32', Uint32Array: 'u32' };
  const TA_BACK = { f32: Float32Array, f64: Float64Array, i8: Int8Array, u8: Uint8Array, u8c: Uint8ClampedArray, i16: Int16Array, u16: Uint16Array, i32: Int32Array, u32: Uint32Array };

  /* Classes a save may hold (the unseen roaming creatures of a planet): restored with their methods. */
  const CLASSES = () => { const C = (typeof window !== 'undefined' ? window : globalThis).CloseUp; return C ? { Patch: C.Patch, Roamer: C.Roamer } : {}; };
  /* A save object can carry a swap list: live objects (a planet, its lineages) that stand in the save as their pictured copies. */
  const SWAPS = new WeakMap();
  function bindLive(g, lives, extra) {
    const m = new Map(extra || []);
    g.system.bodies.forEach((b, i) => { const L = lives[i], S = b.planet; if (!L || !S) return; m.set(L, S);
      for (const key of ['species', 'fungi', 'animals']) if (Array.isArray(L[key]) && Array.isArray(S[key])) L[key].forEach((x, j) => { if (S[key][j] && x !== S[key][j]) m.set(x, S[key][j]); }); });
    SWAPS.set(g, m); return g;
  }
  // ---------- base64 ----------
  function b64(u8) { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); }
  function unb64(s) { const bin = atob(s), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; }

  // ---------- the tree: any save object to plain JSON and back ----------
  function toTree(root) {
    const count = new Map(), swap = SWAPS.get(root), cls = CLASSES(), clsName = v => { const c = v.constructor; return c && c !== Object && c.name && cls[c.name] === c ? c.name : null; };
    (function scan(v) { if (!v || typeof v !== 'object') return; if (swap && swap.has(v)) v = swap.get(v); const c = count.get(v) || 0; count.set(v, c + 1); if (c || ArrayBuffer.isView(v)) return;
      if (v instanceof Map) { for (const [k, x] of v) { scan(k); scan(x); } return; } if (v instanceof Set) { for (const x of v) scan(x); return; }
      if (Array.isArray(v)) { for (const x of v) scan(x); return; } for (const k of Object.keys(v)) scan(v[k]); })(root);
    const ids = new Map(); let nid = 0;
    function enc(v) {
      if (v === undefined) return { $u: 1 };
      if (typeof v === 'number') return isFinite(v) ? v : { $num: String(v) };
      if (v === null || typeof v === 'string' || typeof v === 'boolean') return v;
      if (typeof v === 'function' || typeof v === 'symbol' || typeof v === 'bigint') return { $u: 1 };
      if (swap && swap.has(v)) v = swap.get(v);
      if (ids.has(v)) return { $ref: ids.get(v) };
      const shared = count.get(v) > 1; let id = 0; if (shared) { id = ++nid; ids.set(v, id); }
      let out;
      if (ArrayBuffer.isView(v)) { const t = TA[v.constructor.name]; if (!t) return { $u: 1 }; out = { $ta: t, d: b64(new Uint8Array(v.buffer, v.byteOffset, v.byteLength)) }; }
      else if (v instanceof Map) out = { $map: [...v].map(([k, x]) => [enc(k), enc(x)]) };
      else if (v instanceof Set) out = { $set: [...v].map(enc) };
      else if (Array.isArray(v)) { out = new Array(v.length); for (let i = 0; i < v.length; i++) out[i] = enc(v[i]); }
      else { const o = {}; let esc = false; for (const k of Object.keys(v)) { if (typeof v[k] === 'function') continue; if (k[0] === '$') esc = true; o[k] = enc(v[k]); } const cn = clsName(v); out = cn ? { $cls: cn, $v: o } : esc ? { $o: o } : o; }
      return shared ? { $id: id, $v: out } : out;
    }
    return enc(root);
  }
  function fromTree(t, problems) {
    const ids = new Map(), cls = CLASSES(); let nodes = 0;
    const blank = inner => { if (inner && typeof inner === 'object' && '$cls' in inner) { const C = cls[inner.$cls]; if (!C) throw new Error('the save holds an unknown kind of thing (' + String(inner.$cls).slice(0, 20) + ')'); return Object.create(C.prototype); } return {}; };
    function dec(v, d) {
      if (++nodes > MAX_NODES) throw new Error('the save has far too many parts');
      if (d > MAX_DEPTH) throw new Error('the save is nested too deeply');
      if (v === null || typeof v !== 'object') { if (typeof v === 'number' && !isFinite(v)) throw new Error('a number in the save is not a real number'); return v; }
      if (Array.isArray(v)) { const a = new Array(v.length); for (let i = 0; i < v.length; i++) a[i] = dec(v[i], d + 1); return a; }
      if ('$u' in v) return undefined;
      if ('$num' in v) { problems.push('a number that is not finite (' + v.$num + ')'); return v.$num === 'NaN' ? NaN : v.$num[0] === '-' ? -Infinity : Infinity; }
      if ('$ref' in v) { if (!ids.has(v.$ref)) throw new Error('the save points at a part that is not there'); return ids.get(v.$ref); }
      if ('$id' in v) { const inner = v.$v, id = v.$id;
        if (inner && typeof inner === 'object' && !('$ta' in inner)) { /* make the container first, so a part that points back at it finds it */
          if (Array.isArray(inner)) { const a = new Array(inner.length); ids.set(id, a); for (let i = 0; i < inner.length; i++) a[i] = dec(inner[i], d + 1); return a; }
          if ('$map' in inner) { const m = new Map(); ids.set(id, m); for (const [k, x] of inner.$map) m.set(dec(k, d + 1), dec(x, d + 1)); return m; }
          if ('$set' in inner) { const s = new Set(); ids.set(id, s); for (const x of inner.$set) s.add(dec(x, d + 1)); return s; }
          const src = '$cls' in inner ? inner.$v : '$o' in inner ? inner.$o : inner, o = blank(inner); ids.set(id, o); for (const k of Object.keys(src)) o[k] = dec(src[k], d + 1); return o; }
        const x = dec(inner, d + 1); ids.set(id, x); return x; }
      if ('$ta' in v) { const C = TA_BACK[v.$ta]; if (!C || typeof v.d !== 'string') throw new Error('an unknown kind of number list'); const u = unb64(v.d);
        if (u.length % C.BYTES_PER_ELEMENT) throw new Error('a number list is cut short'); return new C(u.buffer, 0, u.length / C.BYTES_PER_ELEMENT); }
      if ('$map' in v) { const m = new Map(); for (const [k, x] of v.$map) m.set(dec(k, d + 1), dec(x, d + 1)); return m; }
      if ('$set' in v) return new Set(v.$set.map(x => dec(x, d + 1)));
      const src = '$cls' in v ? v.$v : '$o' in v ? v.$o : v, o = blank(v); for (const k of Object.keys(src)) o[k] = dec(src[k], d + 1); return o;
    }
    return dec(t, 0);
  }

  // ---------- the same text, written a slice at a time (build 57) ----------
  /* freezeAsync(g) gives the text JSON.stringify(toTree(g)) would, but builds it in slices of a few milliseconds so the page keeps drawing.
     The caller holds the planet still meanwhile (the clock waits while __saveHold is set). */
  const tick = () => new Promise(r => setTimeout(r, 0));
  async function drive(gen, slice) { const budget = { until: 0 }; for (;;) { budget.until = performance.now() + (slice || 8); const r = gen.next(budget); if (r.done) return r.value; await tick(); } }
  function* freezeGen(root) {
    const swap = SWAPS.get(root), cls = CLASSES(), clsName = v => { const c = v.constructor; return c && c !== Object && c.name && cls[c.name] === c ? c.name : null; };
    const count = new Map(); let n = 0, budget = yield 0;
    const due = () => (++n & 255) === 0 && performance.now() > budget.until;
    /* pass 1: which objects are reached more than once (kept shared) */
    const stack = [root];
    while (stack.length) { let v = stack.pop(); if (!v || typeof v !== 'object') continue; if (swap && swap.has(v)) v = swap.get(v); const c = count.get(v) || 0; count.set(v, c + 1); if (c || ArrayBuffer.isView(v)) continue;
      if (v instanceof Map) { for (const [k, x] of v) stack.push(k, x); } else if (v instanceof Set) { for (const x of v) stack.push(x); } else if (Array.isArray(v)) { for (let i = v.length - 1; i >= 0; i--) stack.push(v[i]); } else { const ks = Object.keys(v); for (let i = ks.length - 1; i >= 0; i--) stack.push(v[ks[i]]); }
      if (due()) budget = yield 0; }
    /* pass 2: write the text */
    const out = [], ids = new Map(); let nid = 0;
    function* enc(v) {
      if (due()) budget = yield 0;
      if (v === undefined) { out.push('{"$u":1}'); return; }
      const t = typeof v;
      if (t === 'number') { out.push(isFinite(v) ? JSON.stringify(v) : '{"$num":' + JSON.stringify(String(v)) + '}'); return; }
      if (v === null || t === 'string' || t === 'boolean') { out.push(JSON.stringify(v)); return; }
      if (t === 'function' || t === 'symbol' || t === 'bigint') { out.push('{"$u":1}'); return; }
      if (swap && swap.has(v)) v = swap.get(v);
      if (ids.has(v)) { out.push('{"$ref":' + ids.get(v) + '}'); return; }
      const shared = count.get(v) > 1; if (shared) { ids.set(v, ++nid); out.push('{"$id":' + nid + ',"$v":'); }
      if (ArrayBuffer.isView(v)) { const ta = TA[v.constructor.name]; out.push(ta ? '{"$ta":"' + ta + '","d":"' + b64(new Uint8Array(v.buffer, v.byteOffset, v.byteLength)) + '"}' : '{"$u":1}'); }
      else if (v instanceof Map) { out.push('{"$map":['); let first = true; for (const [k, x] of v) { out.push(first ? '[' : ',['); first = false; yield* enc(k); out.push(','); yield* enc(x); out.push(']'); } out.push(']}'); }
      else if (v instanceof Set) { out.push('{"$set":['); let first = true; for (const x of v) { if (!first) out.push(','); first = false; yield* enc(x); } out.push(']}'); }
      else if (Array.isArray(v)) { out.push('['); for (let i = 0; i < v.length; i++) { if (i) out.push(','); yield* enc(v[i]); } out.push(']'); }
      else { const ks = Object.keys(v).filter(k => typeof v[k] !== 'function'), cn = clsName(v), esc = !cn && ks.some(k => k[0] === '$');
        out.push(cn ? '{"$cls":' + JSON.stringify(cn) + ',"$v":{' : esc ? '{"$o":{' : '{');
        for (let i = 0; i < ks.length; i++) { out.push((i ? ',' : '') + JSON.stringify(ks[i]) + ':'); yield* enc(v[ks[i]]); }
        out.push(cn || esc ? '}}' : '}'); }
      if (shared) out.push('}');
    }
    yield* enc(root);
    return out.join('');
  }
  const freezeAsync = (g, slice) => drive(freezeGen(g), slice);

  // ---------- gzip ----------
  const canZip = typeof CompressionStream === 'function' && typeof DecompressionStream === 'function';
  async function gzip(str) { const bytes = new TextEncoder().encode(str); if (!canZip) return bytes;
    return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer()); }
  async function gunzip(u8) {
    if (!canZip) throw new Error('this browser cannot unpack compressed saves');
    const r = new Blob([u8]).stream().pipeThrough(new DecompressionStream('gzip')).getReader(), parts = []; let n = 0;
    for (;;) { const { done, value } = await r.read(); if (done) break; n += value.length; if (n > MAX_TEXT) { try { r.cancel(); } catch (e) {} throw new Error('the unpacked save would be over ' + fmtBytes(MAX_TEXT)); } parts.push(value); }
    const all = new Uint8Array(n); let o = 0; for (const p of parts) { all.set(p, o); o += p.length; } return new TextDecoder().decode(all);
  }

  // ---------- encode / decode ----------
  /* The text is made at once, synchronously, before any waiting: a running planet cannot change underneath it. Only the packing waits. */
  const freeze = g => JSON.stringify(toTree(g));
  async function encode(g) { return gzip(typeof g === 'string' ? g : freeze(g)); }
  /** Bytes, a File/Blob, or text (S2W: base64, or raw JSON) → the save object. Throws with a reason a person can read. */
  async function decode(input) {
    let bytes = null, text = null;
    if (input instanceof Blob) { if (input.size > MAX_FILE) throw new Error(`the file is ${fmtBytes(input.size)}; the limit is ${fmtBytes(MAX_FILE)}`); bytes = new Uint8Array(await input.arrayBuffer()); }
    else if (input instanceof Uint8Array) bytes = input;
    else if (input instanceof ArrayBuffer) bytes = new Uint8Array(input);
    else if (typeof input === 'string') { const s = input.trim(); if (!s) throw new Error('nothing was pasted');
      if (s.length > MAX_FILE) throw new Error('the pasted text is too long for a world'); /* R9: the same limit a text file gets */
      if (s.startsWith(TEXT_HEAD)) { try { bytes = unb64(s.slice(TEXT_HEAD.length).replace(/\s+/g, '')); } catch (e) { throw new Error('the pasted text is damaged (not valid base64)'); } }
      else if (s[0] === '{') text = s; else throw new Error('this is not a Spore 2 world (it should start with S2W:)'); }
    else throw new Error('nothing to read');
    if (bytes) { if (bytes.length > MAX_FILE) throw new Error(`the save is ${fmtBytes(bytes.length)}; the limit is ${fmtBytes(MAX_FILE)}`);
      if (bytes[0] === 0x1f && bytes[1] === 0x8b) { try { text = await gunzip(bytes); } catch (e) { throw new Error(/limit|over|cannot/.test(e.message) ? e.message : 'the file is damaged or cut short (it would not unpack)'); } }
      else if (bytes[0] === 0x7b) text = new TextDecoder().decode(bytes);
      else { /* FRONTDOOR-001 item 13 (DIR-D08): the bytes decide, never the file's name. A text file holding an S2W: world is read as that world; a JSON world is read as JSON; anything else is refused with a reason. */
        const text0 = new TextDecoder().decode(bytes).replace(/^\uFEFF/, ''), trimmed = text0.trim();
        if (trimmed.startsWith(TEXT_HEAD)) {
          try { bytes = unb64(trimmed.slice(TEXT_HEAD.length).replace(/\s+/g, '')); } catch (e) { throw new Error('the text file is damaged (not valid base64)'); }
          if (bytes.length > MAX_FILE) throw new Error(`the save is ${fmtBytes(bytes.length)}; the limit is ${fmtBytes(MAX_FILE)}`);
          if (bytes[0] === 0x1f && bytes[1] === 0x8b) { try { text = await gunzip(bytes); } catch (e) { throw new Error(/limit|over|cannot/.test(e.message) ? e.message : 'the file is damaged or cut short (it would not unpack)'); } }
          else if (bytes[0] === 0x7b) text = new TextDecoder().decode(bytes);
          else throw new Error('the S2W: text does not hold a world');
        }
        else if (trimmed[0] === '{') text = trimmed;
        else throw new Error('this is not a Spore 2 world file');
      } }
    let tree; try { tree = JSON.parse(text); } catch (e) { throw new Error('the save is damaged or cut short (it would not read)'); }
    const problems = []; const g = fromTree(tree, problems);
    if (problems.length) throw new Error('the save holds ' + problems[0]);
    return g;
  }

  // ---------- upgrades: one explicit step per version ----------
  const MIGRATIONS = {
    /* 1 → 2 (build 53): a marked format, settings kept with the world, and the sea's own fields made explicit on every planet */
    1: g => {
      g.format = FORMAT; g.settings = Object.assign({ speed: 1, player: '' }, g.settings || {});
      for (const b of (g.system && g.system.bodies) || []) if (b && b.planet) { const p = b.planet; if (p.seaLevelM === undefined) p.seaLevelM = 0; if (p.seaAdj === undefined) p.seaAdj = 0; if (p.seaReadM === undefined) p.seaReadM = p.seaLevelM; /* build 108: the reading the panel shows, added after older saves were made */ }
      g.v = 2; return g;
    }
  };
  function migrate(g) {
    if (!g || typeof g !== 'object') throw new Error('this is not a world');
    const v0 = g.v;
    if (!Number.isInteger(v0) || v0 < 1) throw new Error('the save has no version number');
    if (v0 > SAVE_VERSION) throw new Error(`the save was made by a newer version of the game (save version ${v0}; this game reads up to ${SAVE_VERSION})`);
    while (g.v < SAVE_VERSION) { const f = MIGRATIONS[g.v]; if (!f) throw new Error('no upgrade from save version ' + g.v); const before = g.v; g = f(g); if (g.v !== before + 1) throw new Error('an upgrade step went wrong'); }
    return { g, from: v0 };
  }

  // ---------- checks ----------
  function checkGame(g) {
    const bad = m => { throw new Error(m); };
    if (g.format !== FORMAT) bad('this is not a Spore 2 world');
    const sys = g.system; if (!sys || !Array.isArray(sys.bodies)) bad('the save has no solar system');
    if (!sys.bodies.length || sys.bodies.length > 64) bad(`the solar system has ${sys.bodies.length} bodies (1 to 64 allowed)`);
    if (!Number.isInteger(g.cur) || g.cur < 0 || g.cur >= sys.bodies.length) bad('the save points at a planet that is not there');
    if (!sys.bodies[g.cur] || !sys.bodies[g.cur].planet) bad('the planet you were on is missing from the save');
    for (const k of ['year', 'bank']) if (typeof g[k] !== 'number' || !isFinite(g[k])) bad(`the save's ${k} is not a number`);
    if (!Array.isArray(g.unlocked)) bad('the save has no list of powers');
    sys.bodies.forEach((b, bi) => { if (!b || typeof b !== 'object') bad('a body in the solar system is damaged'); const p = b.planet; if (!p) return;
      const nm = `planet ${b.name || bi + 1}`;
      if (!Number.isInteger(p.W) || !Number.isInteger(p.H) || p.W < 8 || p.H < 4 || p.W > 1024 || p.H > 512) bad(`${nm} has an impossible map size`);
      const N = p.W * p.H; if (p.N !== undefined && p.N !== N) bad(`${nm}: map size and tile count disagree`);
      if (!p.p || typeof p.p !== 'object') bad(`${nm} has no settings`);
      for (const f of CORE) { const a = p[f]; if (!ArrayBuffer.isView(a)) bad(`${nm} is missing its ${f} map`); if (a.length !== N) bad(`${nm}: the ${f} map has ${a.length} tiles, not ${N}`);
        if (a instanceof Float32Array || a instanceof Float64Array) for (let i = 0; i < a.length; i++) if (!isFinite(a[i])) bad(`${nm}: the ${f} map holds a value that is not a number`); }
      /* build 108 (audit F-03): every map a planet saves must hold real numbers, not only the CORE ones — Tmin, Tmax, _accT,
         _mn, _mx, artMut and the rest were accepted with NaN in them, and a corrupted world could then poison the simulation */
      for (const k of Object.keys(p)) { const a = p[k]; if (!ArrayBuffer.isView(a)) continue;
        if (a instanceof Float32Array || a instanceof Float64Array) for (let i = 0; i < a.length; i++) if (!isFinite(a[i])) bad(`${nm}: its ${k} map holds a value that is not a number`); }
      for (const key of ['species', 'fungi', 'animals']) { const L = p[key]; if (L === undefined) continue; if (!Array.isArray(L)) bad(`${nm}: its ${key} list is damaged`); if (L.length > 5000) bad(`${nm} has an impossible number of ${key}`);
        for (const sp of L) { if (!sp || typeof sp !== 'object') bad(`${nm}: a lineage is damaged`);
          for (const f of ['cover', 'suit']) { const c = sp[f]; if (!c) continue;
            /* build 108 (audit F-03): the values are checked too, not just the lengths; cover is a share of a tile (0 to 1) and
               suit is scaled by the lineage's vigour, so it may pass 1 a little */
            const lim = f === 'cover' ? 1 : 4, okV = v => isFinite(v) && v >= 0 && v <= lim;
            if (c.sp !== undefined || c.i) { if (!ArrayBuffer.isView(c.i) || !ArrayBuffer.isView(c.v) || c.i.length !== c.v.length) bad(`${nm}: where a lineage lives is damaged`);
              for (let i = 0; i < c.i.length; i++) { const k2 = c.i[i]; if (!Number.isInteger(k2) || k2 < 0 || k2 >= N) bad(`${nm}: a lineage lives off the map`); }
              if (c.v instanceof Float32Array || c.v instanceof Float64Array) for (let i = 0; i < c.v.length; i++) if (!okV(c.v[i])) bad(`${nm}: a lineage's ${f} holds an impossible value`); }
            else if (ArrayBuffer.isView(c)) { if (c.length !== N) bad(`${nm}: a lineage's map is the wrong size`);
              if (c instanceof Float32Array || c instanceof Float64Array) for (let i = 0; i < c.length; i++) if (!okV(c[i])) bad(`${nm}: a lineage's ${f} holds an impossible value`); }
            else bad(`${nm}: where a lineage lives is damaged`); } } }
      /* UI-001-P2: the death archive. A world written before the archive has none at all, which is allowed — that is
         what an older v2 save is. A world that has one must have all of it: `deadArchive()` in sim.js initialises only an
         absent field, so a half-written archive would fail later in the middle of a simulation step instead of here.
         Damaged archives are refused, never repaired. */
      if (p.deadLines !== undefined) {
        const A = p.deadLines;
        if (!A || typeof A !== 'object' || Array.isArray(A)) bad(`${nm}: its death archive is damaged`);
        for (const key of ['chain', 'shape']) if (!Array.isArray(A[key])) bad(`${nm}: its death ${key} list is missing`);
        if (A.chain.length > 256) bad(`${nm}: its death chain holds ${A.chain.length} entries, more than 256`);
        if (A.shape.length > 64) bad(`${nm}: its shape list holds ${A.shape.length} entries, more than 64`);
        for (const k of ['dropped', 'droppedProtected', 'deathsTotal', 'deathsRecorded', 'deathsRetained', 'tombDropped']) {
          if (!Number.isInteger(A[k]) || A[k] < 0) bad(`${nm}: its ${k} count is missing or not a whole number`);
          if ((k === 'dropped' || k === 'droppedProtected' || k === 'tombDropped') && A[k] > 65535) bad(`${nm}: its ${k} count is past 65,535`);
        }
        const seenChain = new Set();
        A.chain.forEach((e, i) => {
          if (!e || typeof e !== 'object' || Array.isArray(e)) bad(`${nm}: death record ${i} is damaged`);
          if (!Number.isInteger(e.id) || e.id < 1) bad(`${nm}: death record ${i} names no lineage`);
          if (seenChain.has(e.id)) bad(`${nm}: two death records name the same lineage (${e.id})`);
          seenChain.add(e.id);
          if (typeof e.kind !== 'string' || typeof e.name !== 'string' || typeof e.parentName !== 'string') bad(`${nm}: death record ${i} has no kind, name or parent name`);
          if (!Number.isInteger(e.parent) || e.parent < 0) bad(`${nm}: death record ${i} has a damaged parent`);
          if (!Number.isInteger(e.born) || !Number.isInteger(e.died) || e.died < e.born) bad(`${nm}: death record ${i} has impossible dates`);
          if (e.died > g.year) bad(`${nm}: death record ${i} died after the world's year`);
          if (e.group !== undefined && (!Number.isInteger(e.group) || e.group < 0)) bad(`${nm}: death record ${i} has a damaged group`);
        });
        A.shape.forEach((sh, i) => {
          if (!sh || typeof sh !== 'object' || Array.isArray(sh)) bad(`${nm}: shape ${i} is damaged`);
          if (!Number.isInteger(sh.id) || sh.id < 1) bad(`${nm}: shape ${i} names no lineage`);
          if (!Number.isInteger(sh.cells) || sh.cells < 0 || sh.cells > N) bad(`${nm}: shape ${i} holds an impossible number of cells`);
        });
        const T = A.tomb;
        if (!T || typeof T !== 'object' || Array.isArray(T)) bad(`${nm}: its tombstone block is missing`);
        if (!ArrayBuffer.isView(T.id) || !ArrayBuffer.isView(T.why)) bad(`${nm}: its tombstones are damaged`);
        if (!(T.id instanceof Uint32Array) || !(T.why instanceof Uint8Array)) bad(`${nm}: its tombstones are the wrong kind of list`);
        if (T.id.length !== 256 || T.why.length !== 256) bad(`${nm}: its tombstones are ${T.id.length} long, not 256`);
        if (!Number.isInteger(T.len) || T.len < 0 || T.len > 256) bad(`${nm}: its tombstone length is not 0 to 256`);
        const seen = new Set();
        for (let i = 0; i < T.len; i++) { const id = T.id[i];
          if (!Number.isInteger(id) || id < 1) bad(`${nm}: a tombstone names no lineage (id ${id})`);
          if (seen.has(id)) bad(`${nm}: two tombstones name the same lineage (${id})`);
          seen.add(id);
          if (T.why[i] !== 1) bad(`${nm}: a tombstone gives a reason that is not a lost death record (${T.why[i]})`); }
        for (let i = T.len; i < 256; i++) if (T.id[i] !== 0 || T.why[i] !== 0) bad(`${nm}: a tombstone sits past the ring's length`);
        /* at len 256 the ring is full: there is no first zero slot, so that check applies only below the cap */
        if (T.len < 256 && T.id[T.len] !== 0) bad(`${nm}: the first slot past the tombstone ring is not empty`);
      }
      if (p._jd) { const d = p._jd; if (![d.i, d.n, d.nm].every(Number.isInteger) || d.i < 0 || d.i > d.n) bad(`${nm}: the year's waiting work is damaged`); }
    });
    /* build 108 (independent audit, F-01): text that arrives with a world is drawn as text, never as markup. The names this game makes never
       contain < or >. Text that does — a world made by hand, or a question or a name a player typed — is not a reason to refuse the world, which
       would lock a player out of a save of their own: each such character becomes its lookalike ‹ or › while the world is still only a copy of
       itself, so no string that reaches the game can close a tag. (The panels also escape what they draw — ui.js, places.js and closeview.js —
       this is the second lock on the same door.) Returns how many strings were changed. */
    let changed = 0;
    const seen = new Set();
    (function walk(v, d) {
      if (d > 24 || v === null || typeof v !== 'object' || ArrayBuffer.isView(v) || seen.has(v)) return; seen.add(v);
      if (Array.isArray(v)) { for (let i = 0; i < v.length; i++) { const x = v[i]; if (typeof x === 'string') { if (/[<>]/.test(x)) { v[i] = plain(x); changed++; } } else walk(x, d + 1); } return; }
      if (v instanceof Map) { for (const [k, x] of [...v]) { let nk = k, nx = x;
          if (typeof k === 'string' && /[<>]/.test(k)) { nk = plain(k); v.delete(k); changed++; }
          if (typeof x === 'string') { if (/[<>]/.test(x)) { nx = plain(x); changed++; } } else walk(x, d + 1);
          if (nk !== k || nx !== x) v.set(nk, nx); } return; }
      if (v instanceof Set) { for (const x of [...v]) { if (typeof x === 'string') { if (/[<>]/.test(x)) { v.delete(x); v.add(plain(x)); changed++; } } else walk(x, d + 1); } return; }
      for (const k of Object.keys(v)) { const x = v[k]; if (typeof x === 'string') { if (/[<>]/.test(x)) { v[k] = plain(x); changed++; } } else walk(x, d + 1); }
    })(g, 0);
    return changed;
  }
  /** Rebuild every planet on scratch copies. Nothing here touches the running game. Returns the scratch planets. */
  function scratch(g) {
    const out = [];
    for (const b of g.system.bodies) { if (!b.planet) { out.push(null); continue; }
      let q; try { q = PlanetSim.Planet.restore(b.planet); } catch (e) { throw new Error(`planet ${b.name || ''} would not rebuild (${e.message})`); } out.push(q); }
    return out;
  }
  /** Read + upgrade + check + rebuild. Resolves to { g, from, preview, size } or rejects with a reason. */
  async function open(input) {
    const size = input instanceof Blob ? input.size : input && input.length || 0;
    const raw = await decode(input);
    return openObject(raw, size);
  }
  function openObject(raw, size) {
    const { g, from } = migrate(raw); const neutralised = checkGame(g); scratch(g); /* the scratch planets are thrown away; the real load rebuilds again from g */
    return { g, from, size, neutralised, preview: preview(g, size, from) };
  }

  // ---------- fingerprints: a readable summary and a hash of everything that can change the future ----------
  function summary(g) {
    let species = 0, fungi = 0, animals = 0, pop = 0, towns = 0, realms = 0, wars = 0, peoples = new Set(), planets = 0;
    for (const b of g.system.bodies) { const p = b.planet; if (!p) continue; planets++;
      species += (p.species || []).length; fungi += (p.fungi || []).length; animals += (p.animals || []).length;
      for (const a of p.animals || []) pop += a.pop || 0;
      for (const st of p.settlements || []) { towns++; peoples.add(b.name + ':' + st.sp); }
      realms += (p.realms || []).length; wars += (p.wars || []).filter(w => !w.ended).length; }
    const cp = g.system.bodies[g.cur].planet;
    return { planet: g.system.bodies[g.cur].name || 'world', year: cp.year, step: cp.step_ || 0, planets, species, fungi, animals, animalPop: Math.round(pop), peoples: peoples.size, towns, realms, wars };
  }
  const SKIP_TOP = new Set(['when', 'settings', 'meta']);
  function hash(g) {
    let h1 = 0x811c9dc5 | 0, h2 = 0x9e3779b9 | 0;
    const mixI = x => { h1 = Math.imul(h1 ^ x, 16777619); h2 = Math.imul(h2 ^ x, 0x85ebca6b) ^ (h2 >>> 13); };
    const f64 = new Float64Array(1), i32 = new Int32Array(f64.buffer);
    const mixN = x => { f64[0] = x; mixI(i32[0]); mixI(i32[1]); };
    const mixS = s => { mixI(s.length); for (let i = 0; i < s.length; i++) mixI(s.charCodeAt(i)); };
    const seen = new Map(), swap = SWAPS.get(g); let nid = 0;
    (function walk(v, top) {
      if (swap && v && typeof v === 'object' && swap.has(v)) v = swap.get(v);
      if (v === undefined) return mixI(1); if (v === null) return mixI(2);
      const t = typeof v; if (t === 'number') { mixI(3); return mixN(v); } if (t === 'string') { mixI(4); return mixS(v); } if (t === 'boolean') return mixI(v ? 5 : 6);
      if (t !== 'object') return mixI(7);
      if (seen.has(v)) { mixI(8); return mixI(seen.get(v)); } seen.set(v, ++nid);
      if (ArrayBuffer.isView(v)) { mixI(9); mixS(v.constructor.name); mixI(v.length); const u = new Uint8Array(v.buffer, v.byteOffset, v.byteLength); let i = 0;
        for (; i + 4 <= u.length; i += 4) mixI(u[i] | (u[i + 1] << 8) | (u[i + 2] << 16) | (u[i + 3] << 24)); for (; i < u.length; i++) mixI(u[i]); return; }
      if (v instanceof Map) { mixI(10); for (const [k, x] of v) { walk(k); walk(x); } return; }
      if (v instanceof Set) { mixI(11); for (const x of v) walk(x); return; }
      if (Array.isArray(v)) { mixI(12); mixI(v.length); for (let i = 0; i < v.length; i++) walk(v[i]); return; }
      mixI(13); const c = v.constructor; if (c && c !== Object && c.name) mixS(c.name); for (const k of Object.keys(v).sort()) { if (top && SKIP_TOP.has(k)) continue; if (typeof v[k] === 'function') continue; mixS(k); walk(v[k]); }
    })(g, true);
    return (h1 >>> 0).toString(16).padStart(8, '0') + (h2 >>> 0).toString(16).padStart(8, '0');
  }
  const fingerprint = g => ({ summary: summary(g), hash: hash(g) });
  /** The game as it would be saved again after loading: planets rebuilt and pictured afresh (for the round-trip check). */
  function reSnapshot(g, planets) { const g2 = Object.assign({}, g, { system: Object.assign({}, g.system, { bodies: g.system.bodies.map((b, i) => Object.assign({}, b, { planet: planets[i] ? planets[i].snapshot() : null })) }) });
    return bindLive(g2, planets, g.system.bodies.map((b, i) => [b.planet, g2.system.bodies[i].planet]).filter(x => x[0] && x[1])); } /* the roamers point at the read-back picture: it stands for the rebuilt planet */

  // ---------- helpers ----------
  function fmtBytes(n) { return n < 1024 ? n + ' B' : n < 1048576 ? (n / 1024).toFixed(0) + ' KB' : (n / 1048576).toFixed(n < 10485760 ? 1 : 0) + ' MB'; }
  const ago = t => { if (!t) return ''; const m = Math.round((Date.now() - t) / 60000); return m < 1 ? 'just now' : m < 60 ? m + ' min ago' : m < 1440 ? Math.round(m / 60) + ' h ago' : new Date(t).toLocaleDateString(); };
  const yearText = (y, geo) => 'year ' + Math.round(y).toLocaleString() + (geo ? ` (${(geo / 1e6).toFixed(2)} Myr deep time)` : '');
  function preview(g, size, from) { const s = summary(g); return Object.assign(s, { geo: g.geoYears || 0, when: g.when, size: size || 0, from, version: g.v, player: g.settings && g.settings.player || '' }); }
  function previewText(pv) {
    return `<b>${esc(pv.planet)}</b>, ${yearText(pv.year, pv.geo)}<br>${pv.species} plants, ${pv.fungi} fungi, ${pv.animals} animals · ${pv.peoples} ${pv.peoples === 1 ? 'people' : 'peoples'}, ${pv.towns} towns${pv.wars ? ', ' + pv.wars + ' at war' : ''}<br>` +
      `<small>${pv.planets} claimed ${pv.planets === 1 ? 'planet' : 'planets'}${pv.size ? ' · ' + fmtBytes(pv.size) : ''}${pv.when ? ' · saved ' + ago(pv.when) : ''}${pv.from < SAVE_VERSION ? ' · will be upgraded from version ' + pv.from : ''}</small>`;
  }
  /* build 108 (independent audit, F-01): the one escaping helper for text that came from a save. Quoted attributes and the
     apostrophe included, so it is safe in a template's attribute as well as its text. ui.js and places.js call Saves.esc. */
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  /* build 108: the game writes no angle brackets at all. Text a player types, and text a world brings, keeps ‹ and › where a < or > was, so no
     string the game holds can ever close a tag, whoever wrote it. esc is for drawing text; plain is for keeping it. */
  const plain = s => String(s == null ? '' : s).replace(/[<>]/g, c => (c === '<' ? '‹' : '›'));
  const $ = id => document.getElementById(id);
  const fileName = g => { const s = summary(g); return `spore2-${s.planet.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase() || 'world'}-year${Math.round(s.year)}.s2w`; };

  // ---------- the page side ----------
  const page = typeof document !== 'undefined';
  const api = { esc, plain, freezeAsync, bindLive, SAVE_VERSION, FORMAT, MAX_FILE, toTree, fromTree, encode, decode, migrate, checkGame, open, openObject, summary, hash, fingerprint, reSnapshot, scratch, fmtBytes, MIGRATIONS, TEXT_HEAD };
  if (typeof module !== 'undefined') module.exports = api;
  if (!page) return;
  window.Saves = api;

  const host = () => window.__save; /* snapshotGame, restoreGame, idb — from the page */
  const IMPORT_BACKUP = 'import-backup';
  const savesInFlight = new Map();
  let msgEl = null, lastAuto = 0, lastAutoWhy = '';

  function holdWorld() {
    window.__saveHold = (window.__saveHold || 0) + 1;
    return () => { window.__saveHold--; };
  }
  /* RECOVERY-STALE-001 (F9 to F12): one window per import attempt. It owns the lease, a goal hold token and the world hold,
     and it gives back exactly what it took, once each. Nothing here drains an autosave or waits for one (contract section 6). */
  let windowSeq = 0, importWindow = null;
  function beginWindow(request) {
    if (importWindow) return { refused: 'busy' };              /* a second attempt does not enter and touches no store */
    const attempt = ++windowSeq;
    const win = { attempt, owner: 'import-' + attempt, request, goalCap: null, goalHold: null, simRelease: null, closed: false, balanced: null };
    importWindow = win;
    try { win.simRelease = holdWorld(); }                       /* one resource per step, so a failure gives back only what was taken */
    catch (error) { endWindow(win); return { refused: 'acquisition', error }; }
    if (!win.simRelease) { endWindow(win); return { refused: 'acquisition', error: new Error('the world hold was not taken') }; }
    try {
      if (!window.Goals || !Goals.issue || !Goals.hold) throw new Error('the goal record is not ready');
      win.goalCap = Goals.issue(win.owner, 'settle');
      const goalHold = Goals.issue(win.owner, 'hold');
      if (Goals.hold(goalHold) !== true) throw new Error('the goal record is already held');   /* the window owns the token only once the hold returned true */
      win.goalHold = goalHold;
    } catch (error) { endWindow(win); return { refused: 'acquisition', error }; }
    return { win };
  }
  /* Idempotent, and it gives back only what this window took, once each. A release that throws, or a hold that is gone after
     its release, is not a balanced release: the return value says so, and its caller must not claim one. The world release is
     not idempotent, so its handle is cleared before the one call that uses it.
     The releases run in the reverse of the order they were taken: the goal hold first, then the world hold, the order contract
     3.7 and 3.8 name. That order is safe here: the apply, including Goals.load of the incoming record, has already returned
     before this runs, so a released goal token can only evaluate the world it should, and a failure in the goal release still
     gives the world hold back. */
  function endWindow(win) {
    if (!win || win.closed) return true;
    win.closed = true;
    let balanced = true;
    if (win.goalHold) {
      const token = win.goalHold; win.goalHold = null;
      try { if (!window.Goals || Goals.release(token) !== true) balanced = false; } catch (error) { balanced = false; }
      try { if (window.Goals && Goals.holdsOf && Goals.holdsOf(win.owner) !== 0) balanced = false; } catch (error) { balanced = false; }
    }
    if (win.simRelease) {
      const releaseWorld = win.simRelease; win.simRelease = null;
      try { releaseWorld(); } catch (error) { balanced = false; }
    }
    if (importWindow === win) importWindow = null;
    win.balanced = balanced;
    return balanced;
  }
  let saySeq = 0; /* PF-R2-F01: the newest status owns the line */
  const say = (t, kind) => {
    msgEl = msgEl || $('savemsg'); if (!msgEl) return;
    /* PF-10: an autosave can come due while a finger is down, and rewriting the status line then moves what is under
       it, so the write waits for the lift. PF-R2-F01: each waiting message carries a rising token, and only the newest
       one may publish — an older retry that comes due after a newer message has replaced it is dropped, so a stale
       status can never overwrite a fresh one after the guard clears. The 350 ms wait and the guard itself are unchanged. */
    const token = ++saySeq;
    const publish = () => {
      if (token !== saySeq) return;
      if (window.__fingerBusy && window.__fingerBusy()) { setTimeout(publish, 350); return; }
      msgEl.textContent = t; msgEl.dataset.kind = kind || '';
    };
    publish();
  };

  function snapshot() { const g = host().snapshotGame(); bindLive(g, host().livePlanets()); g.format = FORMAT; g.v = SAVE_VERSION;
    g.settings = { goals: window.Goals ? Goals.state() : null, speed: window.__speed ? window.__speed() : 1, player: (() => { try { return localStorage.getItem('spore2.player') || ''; } catch (e) { return ''; } })() }; return g; }
  /* SENTINEL-R73-F24: every record names the page that wrote it and the order it was written in, so a change made by this
     tab can be told from one made by another, and two saves with the same time stamp and byte count are not one record. */
  async function record(text, sum, g, name) { const bytes = await encode(text); return { v: SAVE_VERSION, bytes, meta: { name, planet: sum.planet, year: sum.year, geo: g.geoYears || 0, when: g.when, size: bytes.length, by: TAB, seq: ++writes } }; }
  const put = (slot, rec) => host().idb('readwrite', st => st.put(rec, slot));
  const get = slot => host().idb('readonly', st => st.get(slot));
  const del = slot => host().idb('readwrite', st => st.delete(slot));
  /** A stored slot → the save object. Handles the new records and the old raw objects written by builds before 53. */
  async function readSlot(slot) {
    let rec = await get(slot), legacy = false;
    if (!rec && slot === 'slot1') { rec = await get('manual'); legacy = !!rec; }
    if (!rec) return null;
    if (rec.bytes) return { rec, opened: await open(rec.bytes) };
    return { rec: { meta: { name: legacy ? 'Older save' : 'Autosave', when: rec.when } }, opened: openObject(rec, 0), legacy: true }; /* an old save kept as a raw object */
  }

  async function saveTo(slot, why, force) {
    if (slot === IMPORT_BACKUP) return false;
    /* GPT-R64-F1: nothing here decides when the hold ends. Only a load that succeeded, or a replacement the player
       committed on purpose, releases it; which body is on screen never does. */
    if (slot === 'auto' && resumeHold) { if (!saveTo.held || Date.now() - saveTo.held > 60000) { saveTo.held = Date.now(); say('Autosave is waiting: your last world is kept until you load it or start a new game.', 'warn'); } return false; } /* UX01-F1: a world from a past visit is waiting; nothing may overwrite its autosave until the player has it back or chooses otherwise */
    if (savesInFlight.size && slot === 'auto' && !force) return false;
    // Start the snapshot now. A pre-action autosave must capture the world before the action runs.
    const snapshotReady = (async () => {
      const release = holdWorld();
      try {
        const g = snapshot(), sum = summary(g);
        return { g, sum, text: await freezeAsync(g) };
      } finally { release(); }
    })();
    // Commit and read back in invocation order, even if snapshots finish out of order.
    return queueSave(slot, previous => {
      /* SENTINEL-R72-F11: the refusal above runs before the queue, so a write that waited its turn can reach this point after the
         hold went up, and it would then commit over a world the player is still owed. The same rule runs again here, at the moment
         of the write, and the window that refused it is not lost. */
      if (slot === 'auto' && resumeHold) return false;
      return writeSave(slot, why, previous, snapshotReady);
    });
  }

  async function queueSave(slot, write) {
    const save = write(savesInFlight.get(slot));
    savesInFlight.set(slot, save);
    try { return await save; }
    finally { if (savesInFlight.get(slot) === save) savesInFlight.delete(slot); }
  }

  async function writeSave(slot, why, previous, snapshotReady) {
    try {
      const [, snapshotResult] = await Promise.allSettled([previous, snapshotReady]);
      /* SENTINEL-R72-F11: this is the moment of the write, after this write's turn in the queue settled. A hold that went up
         while it waited refuses it here, so no write admitted before the hold can land on the world the player is still owed. */
      if (slot === 'auto' && resumeHold) return false;
      if (snapshotResult.status === 'rejected') throw snapshotResult.reason;
      const { g, sum, text } = snapshotResult.value;
      const rec = await record(text, sum, g, slotName(slot));
      /* SENTINEL-R72-F11: the last moment, and the one that decides: preparing the record takes time, so a hold that went up
         while this write was being prepared still stops it. Nothing reaches the auto slot while a world is still owed. */
      if (slot === 'auto' && resumeHold) return false;
      await put(slot, rec);
      if (slot === 'auto') { lastAuto = Date.now(); lastAutoWhy = why || ''; if (!/^Saved|^Loaded|^Could|^Check/.test(($('savemsg') || {}).textContent || '') || Date.now() - (saveTo.shown || 0) > 20000) say(`Autosaved ${sum.planet}, ${yearText(sum.year, g.geoYears)}${why ? ' (' + why + ')' : ''}.`); }
      else {
        /* read it back: the stored bytes must unpack to exactly the text that was written (the full rebuild-and-fingerprint check runs in the Lab and the tests) */
        let note = '';
        try { const back = await get(slot), txt = back && back.bytes ? (back.bytes[0] === 0x1f ? await gunzip(back.bytes) : new TextDecoder().decode(back.bytes)) : '';
          const ok = txt === text; note = ok ? ' Checked: it reads back exactly.' : ' Warning: it read back differently. Export a world file as well.'; window.__lastRoundTrip = { ok, bytes: rec.bytes.length }; }
        catch (e) { note = ' Warning: reading it back failed (' + e.message + '). Export a world file as well.'; window.__lastRoundTrip = { ok: false, err: e.message }; }
        say(`Saved to ${rec.meta.name}: ${rec.meta.planet}, ${yearText(rec.meta.year, rec.meta.geo)}, ${fmtBytes(rec.meta.size)}.${note}`, /Warning/.test(note) ? 'warn' : 'ok'); saveTo.shown = Date.now();
      }
      refresh();
      return true;
    } catch (e) { say('Could not save here: this browser is not letting the page keep data (' + (e && (e.name || e.message) || 'error') + ').', 'warn'); return false; }
  }
  // The live graph can be changed by a player action even while the clock is held.
  // Capture the complete tree within one event turn, before any storage work yields.
  const captureIdentity = g => hash(g) + ':' + hash({ captureSettings: g.settings });
  /* RECOVERY-STALE-001 (r2: RST-F01..F03). Two parts, kept apart on purpose:
     - AUTHORITATIVE: the two identity components the decision actually compared — the world hash and the captured-settings hash taken
       at capture and at the failed check (passed in; never recomputed later from retained objects) — plus the request check. When the
       request no longer matches, no current snapshot exists and none is invented.
     - BEST-EFFORT localization: up to 24 field paths three levels deep where the captured and current snapshots differ. Subtrees are
       hashed out of the save's own substitution context, Maps/Sets/typed arrays are atomic leaves, a differing subtree whose children
       show nothing is kept as "<path> (unresolved)", and the walk stops after 250 ms. It is a pointer, not an exhaustive explanation.
     Read-only: nothing reads the record back and the recovery decision does not depend on it. The last 8 records stay in window.__recoveryStale. */
  function staleTrace(phase, cap, cur, ms) {
    try {
      const rec = { phase, ms: Math.round(ms), sameRequest: cur.sameRequest, authoritative: null, localization: null };
      if (cur.sameRequest) {
        rec.authoritative = { worldEqual: cur.world === cap.world, settingsEqual: cur.settings === cap.settings, world: [cap.world, cur.world], settings: [cap.settings, cur.settings] };
        const a = cap.g, b = cur.g, t0 = performance.now(), paths = []; let truncated = null;
        const atomic = v => !v || typeof v !== 'object' || ArrayBuffer.isView(v) || v instanceof Map || v instanceof Set;
        const walk = (x, y, at, depth) => {
          if (truncated) return;
          if (paths.length >= 24) { truncated = 'paths'; return; }
          if (performance.now() - t0 > 250) { truncated = 'time'; return; }
          if (hash({ v: x }) === hash({ v: y })) return;
          if (depth >= 3 || atomic(x) || atomic(y) || Array.isArray(x) !== Array.isArray(y)) { paths.push(at || '(root)'); return; }
          const before = paths.length, keys = new Set([...Object.keys(x), ...Object.keys(y)]);
          for (const k of keys) { if (typeof x[k] === 'function' || typeof y[k] === 'function' || (!at && k === 'when')) continue; walk(x[k], y[k], at ? at + '.' + k : k, depth + 1); if (truncated) break; }
          if (!truncated && paths.length === before) paths.push((at || '(root)') + ' (unresolved)');
        };
        walk(a, b, '', 0);
        const owed = g => ((g && g.system && g.system.bodies) || []).map((q, i) => (q.claimed && q.planet && q.planet._half ? i : -1)).filter(i => i >= 0);
        rec.localization = { bestEffort: true, paths, truncated, msWalk: Math.round(performance.now() - t0),
          t: [a.system && a.system.t, b.system && b.system.t], bank: [a.bank, b.bank], owed: [owed(a), owed(b)],
          speed: [a.settings && a.settings.speed, b.settings && b.settings.speed] };
      }
      const L = window.__recoveryStale || (window.__recoveryStale = []); L.push(rec); if (L.length > 8) L.shift();
    } catch (e) { /* diagnostics must never affect the import */ }
  }
  function captureRecovery() {
    const g = snapshot();
    const world = hash(g), settings = hash({ captureSettings: g.settings }); /* RST-F01: the components of captureIdentity(g), kept for the trace */
    return { g, sum: summary(g), text: freeze(g), identity: world + ':' + settings, world, settings };
  }

  async function saveRecovery(capture, stillCurrent, gen) {
    return queueSave(IMPORT_BACKUP, async previous => {
      await previous;
      if (!stillCurrent('after-queue')) return 'stale';
      const stage = IMPORT_BACKUP + '-stage-' + Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-');
      try {
        const rec = await record(capture.text, capture.sum, capture.g, slotName(IMPORT_BACKUP));
        await put(stage, rec);
        const verified = await get(stage);
        const bytes = verified?.bytes;
        const readback = bytes && (bytes[0] === 0x1f ? await gunzip(bytes) : new TextDecoder().decode(bytes));
        if (readback !== capture.text) throw new Error('Recovery copy did not read back exactly');
        if (!stillCurrent('after-readback')) return 'stale';
        await host().idb('readwrite', store => {
          store.put(rec, IMPORT_BACKUP);
          return store.delete(stage);
        });
        setBackupNote(''); /* SENTINEL-R76-F37: this copy replaces the old one, and the old one's label with it */
        refresh();
        return 'saved';
      } catch (error) {
        /* SENTINEL-R74-F31: the failure is worth saying only while this import is still the player's choice; after a later one
           it would speak over that choice about something it can no longer describe. */
        if (choiceGen === gen && stillCurrent('verify-failed')) say('Could not verify a recovery copy: ' + (error?.message || String(error)) + '.', 'warn');
        return 'failed';
      } finally {
        // A failed cleanup leaves only an unlisted stage, never a new recovery copy.
        try { await del(stage); } catch (error) {}
      }
    });
  }

  /* fromBoot: boot's own load. defer: the caller (a backed import) ends the hold itself, only after its window has balanced. */
  function apply(opened, label, fromBoot, defer, gen) {
    if (gen !== undefined && gen !== choiceGen) return 'stale'; /* GPT-R73-F1: a stale choice applies nothing and says nothing; SENTINEL-R74-F27: it says so in its own value, so no caller reads it as an empty slot or a partial load */
    cancelImport();
    const g = opened.g; host().restoreGame(g); /* GPT-R61-F1: a restore that throws must not end the hold */
    /* GPT-R70-F2: the hold ends only when the whole load is done, goals and settings included. If those fail after the world
       is back, the player is told the load is partial and autosave stays paused, so nothing is overwritten. */
    try {
      if (window.Goals) Goals.load(g.settings && g.settings.goals); /* build 59: the goal record travels with the world (outside its fingerprint) */
      if (g.settings) { if (g.settings.speed && window.__setSpeed) window.__setSpeed(g.settings.speed); if (g.settings.player) { try { localStorage.setItem('spore2.player', g.settings.player); } catch (e) {} } }
    } catch (e) { setHold(true); /* GPT-R71-F2: a partial load protects whatever autosave exists, even if nothing was waiting before */
      say(`Loaded ${label} only in part: the world is back, but its goals or settings could not be restored (${e.message}). Autosave stays paused so nothing is overwritten; load it again or start a new game.`, 'warn'); return false; }
    const released = !defer && resumeHold; /* SENTINEL-R72-F14: a release is said where it happens, not only in the confirmation */
    if (!defer) setHold(false); /* the player's world is fully back, so nothing is waiting any more */
    say(`Loaded ${label}: ${opened.preview.planet}, ${yearText(opened.preview.year, opened.preview.geo)}.${opened.from < SAVE_VERSION ? ' Upgraded from version ' + opened.from + '.' : ''}${released ? ' Autosave is running again.' : ''}`, 'ok'); saveTo.shown = Date.now();
    return true;
  }
  const loadLabel = (slot, rec) => slot === 'auto' ? 'the autosave from ' + ago(rec.meta.when) : (rec.meta.name || slotName(slot)) + ' from ' + ago(rec.meta.when);
  async function loadFrom(slot) {
    const mine = ++choiceGen; /* GPT-R71-F1: the player's choice starts at the tap, so boot work still in flight is stale from here on */
    try { const r = await readSlot(slot);
      if (choiceGen !== mine) return 'stale'; /* GPT-R73-F1: a later choice landed while this slot was being read; it owns the world, the hold and the status. SENTINEL-R74-F27: the value says so. */
      if (!r) { say(slot === 'auto' ? 'No autosave here yet.' : `${slotName(slot)} is empty.`); return false; }
      const done = apply(r.opened, loadLabel(slot, r.rec), false, false, mine);
      if (done === 'stale') return 'stale'; /* SENTINEL-R74-F27: a superseded load is neither an empty slot nor a failed one, and says nothing */
      return done !== false; }
    catch (e) { if (choiceGen !== mine) return 'stale'; say('Could not load: ' + e.message + '. Your world is unchanged.' + (resumeHold ? ' Your last world is still kept: open the Game tab and tap Load on it to try again, or start a new game.' : ''), 'warn'); return false; } /* the failed-choice recovery path: the hold stays and the player is told how to finish */
  }
  /** Autosave: every 2 minutes while playing, and at moments that matter; at most once a minute for events, never with a message in the way. */
  function autosave(why, force) { if (!force && why && Date.now() - lastAuto < 60000) return Promise.resolve(false); return saveTo('auto', why, force); }

  // ---------- slot names ----------
  const names = (() => { try { return JSON.parse(localStorage.getItem('spore2.slotnames') || '{}'); } catch (e) { return {}; } })();
  /* UX01-F1-F26: a recovery copy written by an import that a later choice overtook is kept, because it holds a real world the
     player had on screen, and the slot says where it came from. The note is cleared when an import finishes and its copy becomes
     the current one. Nothing is said at the moment it happens, so a later choice keeps its own status (F32, F33). */
  const backupNote = () => { try { return localStorage.getItem('spore2.backupNote') || ''; } catch (e) { return ''; } };
  /* SENTINEL-R76-F34, F37: the label belongs to one copy of one import, so it carries that import's generation. A newer import
     never gets an older label written over its own; and a copy that is replaced or deleted takes its label with it. */
  function setBackupNote(t, gen) {
    try {
      if (t) {
        const held = Number(localStorage.getItem('spore2.backupNoteGen') || 0);
        if (gen !== undefined && held > gen) return; /* a newer import already described the copy on show */
        localStorage.setItem('spore2.backupNote', t);
        if (gen !== undefined) localStorage.setItem('spore2.backupNoteGen', String(gen));
      } else { localStorage.removeItem('spore2.backupNote'); localStorage.removeItem('spore2.backupNoteGen'); }
    } catch (e) {}
    refresh();
  }
  const slotName = s => s === 'auto' ? 'Autosave' : s === IMPORT_BACKUP ? 'Before last import' + backupNote() : names[s] || 'Slot ' + s.slice(4);
  function rename(s, n) { names[s] = n.slice(0, 30) || undefined; try { localStorage.setItem('spore2.slotnames', JSON.stringify(names)); } catch (e) {} refresh(); }

  // ---------- the panel ----------
  function build() {
    const sec = $('saves'); if (!sec) return;
    sec.innerHTML = `<h3 class="sv-h">Saves</h3><div id="svslots" class="sv-slots"></div>
      <div class="row sv-row"><button id="svexport">Export world</button><button id="svimport">Import world</button></div>
      <div id="svexp" class="sv-box" hidden><p class="note" id="svexpmsg"></p><textarea id="svexptext" readonly rows="3" aria-label="World as text"></textarea><div class="row"><button id="svcopy">Copy</button><button id="svexpclose">Close</button></div></div>
      <div id="svimp" class="sv-box" hidden><p class="note">Choose a world file (.s2w, or a text file holding S2W:…) or paste the text of one. The content is what is checked, never the file name.</p>
        <div class="row"><label class="sv-file"><input type="file" id="svfile" accept=".s2w,.s2w.txt,.txt,.json,application/gzip,application/json,text/plain"><span>Choose file</span></label></div>
        <textarea id="svpaste" rows="3" placeholder="…or paste S2W:… here" aria-label="Paste a world"></textarea>
        <div class="row"><button id="svcheck">Check pasted text</button><button id="svimpclose">Cancel</button></div>
        <div id="svprev" class="sv-prev" hidden></div></div>`;
    $('svexport').addEventListener('click', exportWorld);
    $('svimport').addEventListener('click', () => { $('svimp').hidden = false; $('svexp').hidden = true; cancelImport(); });
    $('svimpclose').addEventListener('click', () => { $('svimp').hidden = true; cancelImport(); });
    $('svexpclose').addEventListener('click', () => { $('svexp').hidden = true; });
    $('svcopy').addEventListener('click', async () => { const t = $('svexptext').value; let ok = false; try { await navigator.clipboard.writeText(t); ok = true; } catch (e) {}
      if (!ok) { const ta = $('svexptext'); ta.focus(); ta.select(); try { ok = document.execCommand('copy'); } catch (e) {} }
      $('svexpmsg').textContent = ok ? 'Copied. Paste it somewhere safe (a note, an email to yourself).' : 'This page is not allowed to use the clipboard here. The text is selected: copy it yourself.'; });
    $('svfile').addEventListener('change', ev => { const f = ev.target.files && ev.target.files[0]; if (f) check(f, f.name); ev.target.value = ''; });
    $('svcheck').addEventListener('click', () => check($('svpaste').value, 'pasted text'));
    $('svslots').addEventListener('click', ev => { const b = ev.target.closest('button[data-sv]'); if (!b) return; const s = b.dataset.slot, act = b.dataset.sv;
      if (act === 'save') saveTo(s); else if (act === 'load') loadFrom(s); else if (act === 'name') { const row = b.closest('.sv-slot'), inp = row.querySelector('input'); inp.hidden = !inp.hidden; if (!inp.hidden) { inp.value = slotName(s); inp.focus(); inp.select(); } }
      else if (act === 'clear') del(s).then(refresh); });
    $('svslots').addEventListener('change', ev => { const inp = ev.target.closest('input[data-slot]'); if (inp) { rename(inp.dataset.slot, inp.value.trim()); } });
    $('svslots').addEventListener('keydown', ev => { const inp = ev.target.closest('input[data-slot]'); if (inp && ev.key === 'Enter') inp.blur(); });
    refresh();
  }
  let refreshing = null;
  async function refresh() {
    const box = $('svslots'); if (!box) return;
    if (refreshing) return refreshing;
    refreshing = (async () => {
      const rows = [];
      for (const s of [...SLOTS, 'auto', IMPORT_BACKUP]) { let rec = null, legacy = false; try { rec = await get(s); if (!rec && s === 'slot1') { rec = await get('manual'); legacy = !!rec; } } catch (e) {}
        if (s === IMPORT_BACKUP && !rec) continue;
        const m = rec ? rec.meta || { name: legacy ? 'Older save' : slotName(s), planet: null, year: rec.year, geo: rec.geoYears, when: rec.when, size: 0 } : null;
        const info = m ? `${esc(m.planet || (rec.system && rec.system.bodies[rec.cur] ? rec.system.bodies[rec.cur].name : 'world'))}, ${yearText(m.year || 0, m.geo)}${m.size ? ' · ' + fmtBytes(m.size) : ''} · ${ago(m.when)}${legacy ? ' · older save' : ''}` : 'Empty';
        const readOnly = s === 'auto' || s === IMPORT_BACKUP;
        rows.push(`<div class="sv-slot" data-slot="${s}"><div class="sv-info"><b>${esc(slotName(s))}</b><small>${info}</small><input data-slot="${s}" hidden maxlength="30" aria-label="Name for ${esc(slotName(s))}"></div>
          <div class="sv-btns">${readOnly ? '' : `<button data-sv="save" data-slot="${s}"${rec ? ` data-confirm="Tap again: save over it"` : ''}>Save</button>`}<button data-sv="load" data-slot="${s}" ${rec ? 'data-confirm="Tap again: load over this world"' : 'disabled'}>Load</button>${readOnly ? '' : `<button data-sv="name" data-slot="${s}" aria-label="Rename ${esc(slotName(s))}">Name</button>`}</div></div>`);
      }
      box.innerHTML = rows.join('');
      refreshing = null;
    })();
    return refreshing;
  }

  // ---------- export ----------
  async function exportWorld() {
    const box = $('svexp'); $('svimp').hidden = true; cancelImport();
    try {
      window.__saveHold = (window.__saveHold || 0) + 1; let g, frozen; try { g = snapshot(); frozen = await freezeAsync(g); } finally { window.__saveHold = Math.max(0, window.__saveHold - 1); }
      const name = fileName(g), bytes = await encode(frozen), text = TEXT_HEAD + b64(bytes); window.dispatchEvent(new CustomEvent('spore2:export'));
      let downloaded = false; const inFrame = (() => { try { return window.top !== window; } catch (e) { return true; } })();
      try { const url = URL.createObjectURL(new Blob([bytes], { type: 'application/octet-stream' })), a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 30000); downloaded = true; } catch (e) {}
      $('svexptext').value = text; box.hidden = false;
      $('svexpmsg').textContent = downloaded && !inFrame ? `Downloaded ${name} (${fmtBytes(bytes.length)}). The same world as text is below if you would rather copy it.`
        : `Asked the browser to download ${name} (${fmtBytes(bytes.length)}). Inside the Claude viewer downloads are usually blocked, so if nothing arrived, tap Copy and keep the text somewhere safe.`;
      window.__lastExport = { name, size: bytes.length, text };
      autosave('after export', true);
    } catch (e) { box.hidden = false; $('svexptext').value = ''; $('svexpmsg').textContent = 'Could not export: ' + e.message; }
  }
  // ---------- import ----------
  let importRequest = null;
  function cancelImport() {
    importRequest = null;
    const preview = $('svprev');
    if (preview) { preview.hidden = true; preview.textContent = ''; }
  }

  async function check(input, label) {
    const request = { label, opened: null, confirming: false };
    importRequest = request;
    const preview = $('svprev');
    preview.hidden = false;
    preview.innerHTML = '<p class="note">Checking…</p>';
    try {
      const opened = await open(input);
      if (request !== importRequest) return;
      request.opened = opened;
      renderImport(request);
    } catch (error) {
      if (request !== importRequest) return;
      preview.innerHTML = `<p class="note sv-bad">Refused: ${esc(error.message)}. Nothing was changed.</p>`;
      window.__lastRefusal = error.message;
    }
  }

  function renderImport(request, status = '', unbalanced = false) {
    const backupFailed = status === 'failed' || status === 'failed-capture';
    const { opened } = request;
    const neutralised = opened.neutralised
      ? `<p class="note">Some text in this world held &lt; or &gt;, which this game never writes; ${opened.neutralised} piece${opened.neutralised === 1 ? '' : 's'} ${opened.neutralised === 1 ? 'was' : 'were'} drawn as ‹ and ›, so nothing in it can be read as a page instruction.</p>`
      : '';
    /* F12: each exit says what it really did. After promotion the verified copy exists, so the import does not claim that nothing
       was written; a staging removal that failed is never claimed; and a failure after the replacement began makes no claim about
       the world on screen. */
    const warning = backupFailed
      ? '<p class="note sv-bad" role="alert">The backup failed. Your current world is still open. Loading without a backup can permanently lose your unsaved changes.</p>'
      : status === 'failed-apply'
        ? '<p class="note sv-bad" role="alert">The replacement started but did not finish cleanly, so the world on screen may be the new one. Before last import holds your world from the capture.</p>'
        : status === 'busy'
          ? '<p class="note sv-bad" role="alert">Another import is still finishing. Nothing was changed. Wait for it, then try again.</p>'
          : status === 'unsettled'
            ? '<p class="note sv-bad" role="alert">The goal record could not be settled for this import. Nothing was changed. Review the import and try again.</p>'
            : status === 'stale-promoted'
              ? '<p class="note sv-bad" role="alert">Your world changed after the recovery copy was verified. No replacement was made and your current world is unchanged. Before last import now holds the world as it was when this import started.</p>'
              : status === 'stale'
                ? '<p class="note sv-bad" role="alert">Your world changed during the backup. It is still open. Review the import and try again.</p>'
                : '<p class="note">Loading replaces your current world. A recovery copy is kept in Before last import until the next import backup.</p>';
    const cleanup = unbalanced
      ? '<p class="note sv-bad" role="alert">The goal record could not be released after this attempt. It stays still until the page reloads, so nothing can be paid twice.</p>'
      : '';
    $('svprev').innerHTML = `<div class="sv-card">${previewText(opened.preview)}</div>${neutralised}${warning}${cleanup}
      <div class="row"><button id="svload" class="sv-go">${backupFailed ? 'Retry backup and load' : 'Load this world'}</button>
      ${backupFailed ? '<button id="svloadunbacked">Load without a backup</button>' : ''}<button id="svcancel">Cancel</button></div>`;
    $('svload').addEventListener('click', () => confirmImport(request, false));
    $('svloadunbacked')?.addEventListener('click', () => confirmImport(request, true));
    $('svcancel').addEventListener('click', () => { if (request === importRequest) cancelImport(); });
  }

  async function confirmImport(request, withoutBackup) {
    if (request !== importRequest || request.confirming) return;
    /* F12: a replacement with no backup is still an import. It may not bypass a window that another attempt holds, and it stays
       offered whenever no window is open. A refusal here changes nothing and leaves both taps usable. */
    if (withoutBackup && importWindow) {
      const note = $('svprev') && $('svprev').querySelector('.sv-bad');
      if (note) note.textContent = 'Another import is still finishing. Wait for it, then load without a backup. Your world is still open.';
      return;
    }
    request.confirming = true;
    const mine = ++choiceGen; /* GPT-R71-F1: a confirmed import is the player's choice from here, through every await below */
    if (withoutBackup) {
      /* the confirmed unbacked load: no window is open, so it takes no hold and writes no recovery copy */
      const done = apply(request.opened, 'the world from ' + request.label, false, false, mine);
      $('svimp').hidden = true;
      if (done === 'stale') return; /* SENTINEL-R74-F27: a superseded import applies nothing, says nothing and writes nothing */
      /* GPT-R71-F2: a partial load writes nothing. SENTINEL-R74-F33: neither does a load a later choice has overtaken. */
      if (done !== false) setTimeout(() => { if (choiceGen === mine) autosave('after loading a world file', true); }, 400);
      return;
    }
    $('svload').disabled = true;
    const unbacked = $('svloadunbacked');
    if (unbacked) unbacked.disabled = true;
    /* F9: one synchronous task, in this order: lease and holds, ownership, settlement, ownership, capture. No await runs before
       the capture, so nothing can change the goal record or the world between the settlement and the identity it is compared on. */
    const opened = beginWindow(request);
    if (!opened.win) {
      request.confirming = false;
      renderImport(request, opened.refused === 'busy' ? 'busy' : 'failed');
      const cancel = $('svcancel'); if (cancel) cancel.focus();
      return;
    }
    const win = opened.win;
    let phase = 'settling', outcome = 'failed', capture = null;
    try {
      if (request !== importRequest) outcome = 'superseded';             /* the lease came after the request was replaced */
      else {
        const settled = Goals.settle(win.goalCap);                       /* one evaluation, synchronously, before any capture */
        if (!settled || settled.refused) outcome = 'unsettled';
        else if (request !== importRequest) outcome = 'superseded';      /* the lease is ours, but the request was replaced meanwhile */
        else {
          phase = 'capture';
          capture = captureRecovery();                                   /* the full identity, taken after the settlement */
          /* RECOVERY-STALE-001 (diagnostics only; the decision is unchanged): when a check finds the capture no longer current, record WHY,
             read from the same two snapshots the comparison used — the captured one and the current one — never from extra simulation. */
          const t0 = performance.now();
          const stillCurrent = p => {
            /* same decision as request === importRequest && captureIdentity(snapshot()) === capture.identity, with its components named (RST-F01) */
            if (request !== importRequest) { staleTrace(p || 'unnamed', capture, { sameRequest: false }, performance.now() - t0); return false; }
            const g2 = snapshot(), world = hash(g2), settings = hash({ captureSettings: g2.settings });
            const ok = world + ':' + settings === capture.identity;
            if (!ok) staleTrace(p || 'unnamed', capture, { sameRequest: true, g: g2, world, settings }, performance.now() - t0);
            return ok;
          };
          phase = 'backup';
          outcome = await saveRecovery(capture, stillCurrent, mine);
          if (outcome === 'saved') {
            /* the transaction can also yield after promotion: the verified copy stays, and it holds the capture */
            if (!stillCurrent('before-replace')) outcome = 'stale-promoted';
            else if (choiceGen !== mine) outcome = 'stale-choice'; /* GPT-R73-F1: a later choice landed during the backup; it owns the world */
            else { phase = 'applying'; const done = apply(request.opened, 'the world from ' + request.label, false, true, mine);
              /* SENTINEL-R74-F27: a refusal is its own outcome, never a partial load */
              outcome = done === 'stale' ? 'stale-choice' : done === false ? 'partial' : 'applied'; }
          }
        }
      }
    } catch (error) {
      const what = phase === 'capture' ? 'capture a recovery copy' : phase === 'applying' ? 'finish loading the world' : 'write a recovery copy';
      /* SENTINEL-R76-F34: the whole catch belongs to this import. A later choice owns the status, so a failure it cannot see
         is not spoken; the value below still records the failure for the owner to report. */
      if (choiceGen === mine) say('Could not ' + what + ': ' + ((error && (error.message || String(error))) || 'error') + '.', 'warn');
      outcome = phase === 'applying' ? 'failed-apply' : phase === 'capture' ? 'failed-capture' : 'failed';
    } finally { win.balanced = endWindow(win); }                        /* one finally: every exit gives both holds back, once each */
    if (outcome === 'partial') { $('svimp').hidden = true; return; }
    /* SENTINEL-R74-F26: the newer choice owns the hold and the status, so nothing is said here; the recovery copy written
       above is kept, because it holds a world the player had on screen, and the slot now says where it came from. */
    if (outcome === 'stale-choice') { $('svimp').hidden = true; setBackupNote(' (from an import a later choice overtook)', mine); return; }   /* GPT-R71-F2: apply has said what is missing and kept protection; no delayed write */
    if (outcome === 'applied') {
      $('svimp').hidden = true;
      if (win.balanced === false) { setHold(true); say('Loaded, but the goal record could not be released. It stays still until the page reloads, so nothing can be paid twice. Autosave stays paused until then.', 'warn'); return; }   /* GPT-R71-F2: release only after a balanced window */
      setHold(false);
      setBackupNote('');                                                   /* SENTINEL-R74-F26: this copy is the current one */
      /* SENTINEL-R74-F33: the delayed write belongs to this choice only; a later one must not inherit it */
      setTimeout(() => { if (choiceGen === mine) autosave('after loading a world file', true); }, 400);   /* after the window has closed */
      return;
    }
    /* apply() cancels the request it serves, so a failed apply finds importRequest null: that is this request's own exit, and
       it must report. A newer request (a different object) still keeps its own state and is never overwritten here. */
    if (choiceGen !== mine) return; /* SENTINEL-R74-F32: a later choice owns the panel and the status, so a stale failure never repaints it */
    if (request !== importRequest && !(outcome === 'failed-apply' && importRequest === null)) return;
    request.confirming = false;
    renderImport(request, outcome, win.balanced === false);
    const cancel = $('svcancel'); if (cancel) cancel.focus();
  }

  // ---------- autosave moments ----------
  const IRREVERSIBLE = ['wipe', 'newp', 'earth', 'barren', 'newsys', 'primordial', 'seedall'];
  /* a confirmed second tap reaches here (the confirm guard stops first taps in the capture phase before this runs); the picture is taken now, before the click acts */
  document.addEventListener('click', ev => { const b = ev.target.closest && ev.target.closest('button'); if (!b) return;
    if (IRREVERSIBLE.includes(b.id) || (b.dataset.tool === 'kill' && b.getAttribute('aria-pressed') !== 'true')) autosave('before ' + (b.dataset.label || b.textContent || '').trim().toLowerCase(), true); }, true);
  let watch = null;
  setInterval(() => { const P = window.__planet; if (!P || document.hidden) return;
    const now = { planet: P, towns: (P.settlements || []).length, ended: (P.wars || []).filter(w => w.ended).length, kinds: (P.species || []).length + (P.animals || []).length + (P.fungi || []).length, sea: P.seaLevelM || 0 };
    if (!watch || watch.planet !== P) { watch = Object.assign(now, { sea0: now.sea }); return; }
    let why = '';
    if (!watch.towns && now.towns) why = 'first settlement';
    else if (now.ended > watch.ended) why = 'a war ended';
    else if (watch.kinds >= 10 && now.kinds < watch.kinds * 0.75) why = 'a wave of extinctions';
    else if (Math.abs(now.sea - watch.sea0) >= 50) why = 'the sea moved 50 m';
    now.sea0 = why === 'the sea moved 50 m' ? now.sea : watch.sea0;
    if (why) autosave(why);
    watch = now;
    if (resumeHold) (async () => { try { const r = await get('auto'), w = ident(r);
      if (!resumeHold) return; /* GPT-R70-F4: the hold may have ended while the read was pending */
      const mine = !!(r && r.meta && r.meta.by === TAB);
      if (heldWhen === null) heldWhen = w; /* only when the boot scan could not read the record itself */
      else if (w !== heldWhen) { heldWhen = w;
        if (mine) return; /* SENTINEL-R73-F24: this tab's own write is not another tab's, so it is not spoken */
        if (heldWhenSaid) return; heldWhenSaid = true;
        const m = (r && r.meta) || {}, named = [m.name, m.planet].filter(Boolean).join(', ') + (m.year ? ', year ' + m.year : '');
        /* SENTINEL-R73-F23: during a hold this tab cannot write the autosave slot, so the exact claim is that it did not
           overwrite the kept world, not that it wrote nothing at all. F24: the world that changed is named. */
        say('The saved world changed while this tab was waiting, probably from another tab of this game.' + (named ? ' It now holds ' + named + '.' : '') + ' Reload to see the newest world. This tab has not overwritten it.', 'warn'); } } catch (e) {} })();
  }, 5000);

  // ---------- start ----------
  /* UX01-F1: a returning player gets their world back. Until the newest save is open again, or the player starts a new game,
     no autosave is written, so the fresh world that opens first can never replace the only copy of the old one. */
  let resumeHold = true;
  const holdWatchers = [];
  /* SENTINEL-R73-F22: the hold has readers. The start screen's waiting note is built once, so it must hear about a hold
     that goes up or comes down while its panel is open, including a boot scan that ends after the panel was built. */
  function setHold(v) { v = !!v; if (resumeHold === v) return; resumeHold = v; for (const fn of holdWatchers) { try { fn(v); } catch (e) {} } }
  function newestKey(found) { let best = null; for (const [k, r] of found) { const w = r && ((r.meta || r).when || 0); if (r && (!best || w > best[1])) best = [k, w]; } return best && best[0]; }
  /* GPT-R64-F1, extended by GPT-R68: the hold ends for exactly these reasons. One is a load that succeeded, which is apply()
     below. The others are replacements the player committed on purpose, which say so through commitReplacement: New Game from
     the start screen, a confirmed New Planet, and - because their own confirmation now says in plain words that autosave will
     replace the waiting world - a confirmed Reset to Earth-like, New barren planet and New solar system. Which body is on
     screen is never a reason: Solar system Go calls switchTo and moves window.__planet on ordinary navigation, so a changed
     pointer says nothing about the player's world. */
  /* SENTINEL-R72-F14, F16: a replacement says that autosave runs again, and the reason the caller gave is kept, so the audit
     trail the path list describes exists in the code and a probe can read it. */
  let lastReplacement = null;
  function commitReplacement(why) { const was = resumeHold; choiceGen++; setHold(false);
    lastReplacement = { why: why || null, when: Date.now(), released: was };
    if (was) say('Autosave is running again: ' + (why || 'a new world') + ' replaced the world that was waiting.', 'info');
    return why || true; }
  /* GPT-R65: two tabs of the game share one store and the browser gives this page no cross-tab lock, so a waiting tab
     cannot stop another tab writing. It can notice: the waiting record's own time stamp is watched, and the player is told
     once when a different tab has written over it, instead of being left with a silent loss. */
  let heldWhen = null, heldWhenSaid = false;
  /* D1-BOOT-F1: true once this page's boot check of the store has ended, whatever it found. It never goes back to false
     within the page, so a caller that reads it late (a start screen built early, a test) always gets the same answer. */
  let scanned = false;
  /* GPT-R70-F4: a record is known by its time stamp and its size, so a rewrite with the same time stamp still shows; the
     baseline comes from the boot scan itself, so a write before the first poll still shows. A write the browser makes between
     two polls that restores the same stamp and size would not show; the message says "probably", not "always". */
  /* SENTINEL-R73-F24: the writer and its order are part of the identity, not just the time stamp and the size. */
  const TAB = 'tab-' + Math.random().toString(36).slice(2, 10), ident = r => r ? ((r.meta || r).when || 0) + ':' + (r.bytes ? r.bytes.length : 0) + ':' + (((r.meta || {}).by) || '-') + ':' + (((r.meta || {}).seq) || 0) : 'none';
  let writes = 0;
  function boot() { if (!host() || !$('saves')) { setTimeout(boot, 200); return; } msgEl = $('savemsg'); build();
    (async () => { const found = []; let complete = true; const g0 = choiceGen; const stale = () => choiceGen !== g0;
      for (const s of [...SLOTS, 'auto']) {
        try { const r = await get(s) || (s === 'slot1' ? await get('manual') : null); if (r) found.push([s, r]); }
        catch (e) { complete = false; break; } /* the scan stops at the first slot it cannot read */
      }
      /* GPT-R64-F2: a scan that stopped early proves nothing, even about the slots it did read, and it never auto-loads
         and never releases the hold: the auto slot may be the one that was never read. Only a complete scan decides. */
      if (stale()) return; /* GPT-R70-F1: the player chose while the scan ran; their choice stands, the hold is theirs */
      if (!complete) { setHold(true); say('Your saves could not be checked this time: the browser storage did not answer. Autosave is waiting until you open your world or start a new game.', 'warn'); return; }
      const key = newestKey(found);
      if (!key) { setHold(false); return; } /* every slot answered and is empty: nothing waits */
      const rec = found.find(([k]) => k === key)[1];
      heldWhen = key === 'auto' ? ident(rec) : ident(found.find(([k]) => k === 'auto') ? found.find(([k]) => k === 'auto')[1] : null);
      /* GPT-R70-F3: open exactly the record the scan chose, never a second read of the slot that a writer may have changed */
      let ok = false;
      /* the host may supply decodeRecord (tests use it to slow the decode); the game's own host does not, so open() decodes */
      try { const dec = host().decodeRecord || open; const opened = rec.bytes ? await dec(rec.bytes) : openObject(rec, 0);
        if (stale()) return;
        /* SENTINEL-R76-F36: this apply is passed the scan's own generation. The check above and this call run in one task, so
           neither can be true alone; the generation makes that true even if a later change puts an await between them. */
        ok = apply(opened, loadLabel(key, rec.bytes ? rec : { meta: { name: key === 'auto' ? 'Autosave' : 'Older save', when: rec.when } }), true, false, g0) === true; }
      catch (e) { ok = false; }
      if (stale()) return;
      if (ok) { if (window.__banner) window.__banner('Welcome back: your world is where you left it', 'info'); }
      else { setHold(true); say('Your last world is kept but could not open by itself. Open the Game tab and tap Load, or start a new game.', 'warn'); }
    })().finally(() => { scanned = true; });   /* D1-BOOT-F1: every exit of the boot check, including an early one, ends the scan */
  }
  api.commitReplacement = commitReplacement; api.holding = () => resumeHold; api.lastReplacement = () => lastReplacement;
  api.onHold = fn => { holdWatchers.push(fn); return () => { const i = holdWatchers.indexOf(fn); if (i >= 0) holdWatchers.splice(i, 1); }; };
  api.scanned = () => scanned;
  api.saveTo = saveTo; api.loadFrom = loadFrom; api.autosave = autosave; api.snapshot = snapshot; api.refresh = refresh; api.check = check; api.apply = (o, label) => { const mine = ++choiceGen; return apply(o, label, false, false, mine); }; /* an outside apply is a choice like any other (GPT-R71-F1); SENTINEL-R76-F36: it carries its own generation */ api.exportWorld = exportWorld;
  api.lastAuto = () => ({ at: lastAuto, why: lastAutoWhy });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
