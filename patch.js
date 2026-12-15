const fs = require('fs');
const root = 'C:/Users/Brendan/AppData/Local/Temp/t45';
function patch(rel, fn) {
  const p = root + '/' + rel;
  let s = fs.readFileSync(p, 'utf8');
  const eol = s.includes('\r\n') ? '\r\n' : '\n';
  const norm = s.replace(/\r\n/g, '\n');
  const before = norm;
  const out = fn(norm);
  if (out === before) throw Error('no change in ' + rel);
  fs.writeFileSync(p, out.replace(/\n/g, eol));
  console.log('patched', rel);
}
patch('vis3d-surface.js', s => {
  let t = s.replace(
    "import { plantGeometry, fungusGeometry, animalGeometries, ANIMAL_PARTS } from './vis3d-models.js';",
    "import { plantGeometry, plantLatticeGeometry, fungusGeometry, animalGeometries, ANIMAL_PARTS } from './vis3d-models.js';");
  t = t.replace(
    "const S = window.Vis3DSurface;\nconst SIZE = S.SIZE, CROP = S.CROP;",
    "const S = window.Vis3DSurface;\nconst PG = window.Vis3DPlant || null; // T45 growth grammar; null only where a host loads the surface without it\nconst SIZE = S.SIZE, CROP = S.CROP;");
  t = t.replace(
    "const matPlant = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0, flatShading: true });",
    "/* DoubleSide: T45 leaf sheets are folded kites, seen from either face. */\n  const matPlant = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0, flatShading: true, side: THREE.DoubleSide });");
  t = t.replace(
    "  function geoFor(sp) {\n    const key = formKey(sp), hit = plantCache.get(key); if (hit) return hit;\n    const d = specFor(sp);\n    const g = sp.fungus ? fungusGeometry(d, prof.leaf > 0.7 ? 1 : 0) : plantGeometry(d, prof.leaf > 0.7 ? 1 : 0);\n    plantCache.set(key, g); return g;\n  }",
    "  function geoFor(sp) {\n    const key = formKey(sp) + ':' + tier, hit = plantCache.get(key); if (hit) return hit;\n    const d = specFor(sp);\n    /* T45: plants draw from the growth grammar at the current tier; fungi keep their descriptor geometry. */\n    const g = sp.fungus ? fungusGeometry(d, prof.leaf > 0.7 ? 1 : 0)\n      : PG ? plantLatticeGeometry(PG.plantGrowth(sp, tier)) : plantGeometry(d, prof.leaf > 0.7 ? 1 : 0);\n    plantCache.set(key, g); return g;\n  }");
  return t;
});
patch('vis3d-surface-core.js', s => {
  let t = s.replace(
    "high: { terrain: [10000, 1], water: [1000, 1], vegetation: [52000, 6], fungi: [12000, 3], animals: [55000, 13], effects: [2000, 2], total: [135000, 48] },",
    "high: { terrain: [10000, 1], water: [1000, 1], vegetation: [55000, 6], fungi: [12000, 3], animals: [55000, 13], effects: [2000, 2], total: [138000, 48] },");
  t = t.replace(
    "/* Per-category ceilings. Calls: 1 terrain + 1 water + <=5 plant species + <=3 fungus species + 13 animal part",
    "/* Per-category ceilings (T45: high vegetation 52000 -> 55000: a worst-case grown tree is 210 triangles x 260 instances = 54600; total 135000 -> 138000, still inside SPEC-LIFE section 5). Calls: 1 terrain + 1 water + <=5 plant species + <=3 fungus species + 13 animal part");
  return t;
});
patch('index.html', s => s.replace('<script src="vis3d-surface-core.js"></script>', '<script src="vis3d-surface-core.js"></script>\n<script src="vis3d-plant-growth.js"></script>'));
patch('tests/run.js', s => {
  const has = s.includes("'t_vis3d_surface'");
  console.log('run.js has t_vis3d_surface:', has);
  let t = s;
  if (has) t = t.replace(/'t_vis3d_surface'/g, "'t_vis3d_surface', 't_t45_plant_growth'");
  else {
    const lines = t.split('\n');
    for (let i = 0; i < lines.length; i++) {
      if (/^  (quick|full): \[/.test(lines[i]) && lines[i].includes("'t_rendered_frame'")) {
        lines[i] = lines[i].replace("'t_rendered_frame'", "'t_rendered_frame', 't_t45_plant_growth'");
      }
    }
    t = lines.join('\n');
  }
  return t;
});
