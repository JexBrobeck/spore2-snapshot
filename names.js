/* Spore 2 — names (build 75b): every plant, animal and fungus gets a name of its own, and a Latin one.
 *
 * Common names are made of sounds, so no two worlds share a Gripper or a Woolback. The Latin name is a genus and a species, as naturalists
 * write them: the genus is kept down a line of descent (a daughter species stays in its parent's genus) until it changes what it is (land and
 * sea, what it eats, its size, or for plants and fungi the shape of the thing); the species part describes it in Latin when something about it
 * stands out (borealis for a cold-lover, ferox for a fierce hunter, gigas for a giant) and otherwise Latinizes its common name (tharnelii).
 * Draws come from a stream of the world's seed and the species' id, never the planet's own, so naming changes nothing else in the world.
 */
(function (root) {
  'use strict';
  const hash = (...xs) => { let h = 2166136261 >>> 0; for (const x of xs) { h = Math.imul(h ^ (x | 0), 16777619) >>> 0; h = (h ^ (h >>> 13)) >>> 0; } return (Math.imul(h, 0x5bd1e995) >>> 0) ^ 0x2545f491; };
  const stream = seed => { let h = seed >>> 0; return () => { h = (Math.imul(h ^ (h >>> 15), 2246822519) + 0x6d2b79f5) >>> 0; h = (h ^ (h >>> 13)) >>> 0; return h / 4294967296; }; };
  const pick = (r, a) => a[Math.floor(r() * a.length)];
  const cap = w => w[0].toUpperCase() + w.slice(1);
  const ON = ['b', 'br', 'c', 'ch', 'd', 'dr', 'f', 'g', 'gr', 'h', 'k', 'kr', 'l', 'm', 'n', 'p', 'pr', 'r', 's', 'sk', 'sl', 'st', 't', 'th', 'tr', 'v', 'w', 'z'];
  const NU = ['a', 'e', 'i', 'o', 'u', 'a', 'e', 'o', 'ai', 'ou', 'ea'];
  const CO = ['', '', 'n', 'r', 'l', 'm', 's', 'th', 'k', 'nd', 'rn', 'sk'];
  const END = { plant: ['a', 'is', 'wort', 'leaf', 'el', 'ra', 'ine', 'ow'], animal: ['on', 'ax', 'ith', 'or', 'ek', 'ul', 'ard', 'oth'], fungus: ['um', 'es', 'cap', 'ix', 'ell', 'spore', 'mold'] };
  const syl = r => pick(r, ON) + pick(r, NU) + pick(r, CO);
  function common(kind, r) {
    const a = syl(r), b = r() < 0.35 ? syl(r) : '', e = pick(r, END[kind] || END.animal);
    const join = (x, y) => (/[aeiou]$/.test(x) && /^[aeiou]/.test(y) ? x.slice(0, -1) : x) + y;
    let w = join(a + b, e);
    if (w.length > 10) w = join(a, e); /* a long name is cut back to one sound and its ending, never in the middle */
    return cap(w.replace(/(.)\1\1+/g, '$1$1'));
  }
  /* Latin */
  const ROOT = ['vel', 'thar', 'mor', 'cal', 'dra', 'phy', 'lith', 'ser', 'cor', 'ner', 'ast', 'bel', 'cyn', 'ox', 'pter', 'rhin', 'tal', 'ven', 'xyl', 'zon', 'gal', 'hel', 'lyc', 'myr', 'nod', 'pol', 'sau', 'ther', 'crypt', 'leuc', 'mel', 'chlor', 'dact', 'gnath', 'pach', 'brach', 'macr', 'micr', 'scler', 'tric'];
  const GEN = {
    land: [['odon', 'm'], ['therium', 'n'], ['us', 'm'], ['ops', 'm'], ['ictis', 'f'], ['onyx', 'm'], ['cola', 'f']],
    sea: [['ichthys', 'm'], ['aspis', 'f'], ['odus', 'm'], ['caris', 'f'], ['ella', 'f'], ['onema', 'n']],
    plant: [['ia', 'f'], ['anthus', 'm'], ['phyllum', 'n'], ['opsis', 'f'], ['ella', 'f'], ['dendron', 'n'], ['carpus', 'm']],
    fungus: [['myces', 'm'], ['ella', 'f'], ['porus', 'm'], ['cybe', 'f'], ['oderma', 'n']]
  };
  /* adjectives with masculine, feminine and neuter forms (invariant ones repeat) */
  const ADJ = {
    cold: ['borealis', 'borealis', 'boreale'], hot: ['tropicus', 'tropica', 'tropicum'], big: ['magnus', 'magna', 'magnum'], giant: ['gigas', 'gigas', 'gigas'],
    small: ['minor', 'minor', 'minus'], fierce: ['ferox', 'ferox', 'ferox'], hunter: ['rapax', 'rapax', 'rapax'], sea: ['marinus', 'marina', 'marinum'],
    herd: ['gregarius', 'gregaria', 'gregarium'], wise: ['sapiens', 'sapiens', 'sapiens'], swift: ['velox', 'velox', 'velox'], tall: ['altus', 'alta', 'altum'],
    dry: ['deserti', 'deserti', 'deserti'], wet: ['palustris', 'palustris', 'palustre'], parasite: ['parasiticus', 'parasitica', 'parasiticum'], rot: ['putridus', 'putrida', 'putridum'],
    climbing: ['scandens', 'scandens', 'scandens'], seed: ['seminifer', 'seminifera', 'seminiferum']
  };
  const G = { m: 0, f: 1, n: 2 };
  function genusOf(kind, sp, r) {
    const set = kind === 'plant' ? GEN.plant : kind === 'fungus' ? GEN.fungus : sp.land === false ? GEN.sea : GEN.land;
    const [end, gender] = pick(r, set), r1 = pick(r, ROOT), r2 = pick(r, ROOT), ro = r() < 0.25 && r1.length + r2.length <= 7 ? r1 + 'o' + r2 : r1;
    let g = ro + (/[^aeiou]$/.test(ro) && /^[^aeiou]/.test(end) ? 'o' : '') + end; /* Leuc-o-cola, Crypt-o-phyllum: Greek joins its parts with o */
    g = g.replace(/([aeiou])([aeiou])/, (m, a, b) => (a === b ? a : m)).replace(/oo/g, 'o');
    return { genus: cap(g), gender };
  }
  /** What stands out about a species, as an adjective key (or '' when nothing does). */
  function trait(kind, sp) {
    const g = sp.g || {}, L = sp.L || {};
    if (kind === 'animal') {
      if ((sp.wits || 0) >= 0.85) return 'wise';
      if (sp.diet === 'carn') return (sp.attack || 0) > 0.6 ? 'fierce' : 'hunter';
      if ((L.size || 0) >= 2) return (sp.id % 3) ? 'big' : 'giant';
      if (g.tOpt !== undefined && g.tOpt < 4) return 'cold';
      if (g.tOpt !== undefined && g.tOpt > 26) return 'hot';
      if ((sp.social || 0) > 0.75) return 'herd';
      if ((sp.speed || 0) > 0.7) return 'swift';
      return '';
    }
    if (kind === 'plant') {
      if ((L.stem || L.stalk || 0) >= 3) return 'tall';
      if (sp.rNeed !== undefined && sp.rNeed < 150) return 'dry';
      if (sp.rNeed !== undefined && sp.rNeed > 1400) return 'wet';
      if (g.tOpt !== undefined && g.tOpt < 4) return 'cold';
      if (g.tOpt !== undefined && g.tOpt > 26) return 'hot';
      if (L.repro >= 1) return 'seed';
      return '';
    }
    if (sp.mode === 'para') return 'parasite';
    if (sp.mode === 'rot' && (sp.id % 2)) return 'rot';
    return '';
  }
  /** The genus is kept while a species is what its parent was. */
  const sameKind = (kind, sp, par) => par && par.latin && (kind !== 'animal' || (par.land === sp.land && par.diet === sp.diet && (par.L || {}).size === (sp.L || {}).size)) && (kind !== 'plant' || par.type === sp.type) && (kind !== 'fungus' || par.mode === sp.mode);
  /** Name a new species: { name, latin, genus, gender }. kind: 'plant' | 'animal' | 'fungus'. */
  function name(kind, worldSeed, sp, parent) {
    const r = stream(hash(worldSeed, sp.id, kind.length * 7919));
    const nm = common(kind, r);
    let genus, gender;
    if (sameKind(kind, sp, parent)) { genus = parent.genus || parent.latin.split(' ')[0]; gender = parent.gender || 'm'; }
    else ({ genus, gender } = genusOf(kind, sp, r));
    const t = trait(kind, sp);
    const own = nm.toLowerCase().replace(/[aeiou]+$/, '') + (r() < 0.5 ? 'ii' : 'ensis');
    let epithet = t && r() < 0.45 ? ADJ[t][G[gender] || 0] : own;
    if (parent && parent.latin === `${genus} ${epithet}`) epithet = own; /* a daughter never takes its parent's whole name */
    return { name: nm, latin: `${genus} ${epithet}`, genus, gender };
  }
  const api = { name, common, trait, ADJ };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Names = api;
})(typeof window !== 'undefined' ? window : globalThis);
