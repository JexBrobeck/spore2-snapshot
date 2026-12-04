// Build 60: the page's parts load in a safe order. Every script the page names exists; the game's parts (BOOT) exist, are preloaded and keep their order;
// at load time each part only uses names declared in itself or an earlier part (functions are hoisted only within their own file); no two parts declare the same name.
const fs = require('fs'), path = require('path'), T = require('./lib.js'), { check, done, acornGate } = T;
const ROOT = path.resolve(__dirname, '..'), html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
let acorn = null; try { acorn = require('acorn'); } catch (e) { try { acorn = require('/tmp/ac/node_modules/acorn'); } catch (e2) {} }
const srcs = [...html.matchAll(/<script src="([^"]+)"/g)].map(m => m[1]);
check('Every script the page names exists', srcs.every(f => fs.existsSync(path.join(ROOT, f))), 'all present', srcs.filter(f => !fs.existsSync(path.join(ROOT, f))).join(', ') || `${srcs.length} found`);
const m = html.match(/const BOOT = (\[[^\]]+\])/), BOOT = m ? JSON.parse(m[1]) : [];
const ORDER = ['game.js', 'render.js', 'closeview.js', 'places.js', 'ui.js', 'input.js', 'powers.js', 'view.js', 'loop.js'];
check('The game parts load in their written order', JSON.stringify(BOOT) === JSON.stringify(ORDER), ORDER.join(' → '), BOOT.join(' → '));
check('Each game part exists and is preloaded', BOOT.every(f => fs.existsSync(path.join(ROOT, f)) && html.includes(`<link rel="preload" as="script" href="${f}">`)), 'all', 'checked');
if (!acornGate('load-order analysis with acorn')) { /* GATE-RUNTIME-001: dependency problem, exit 2, not a FAIL */ } else {
  /* names each part declares at its top level, and names its top-level code uses while loading (outside any function body) */
  const declared = [], problems = [], dup = [];
  const seen = new Map();
  BOOT.forEach((f, i) => {
    const ast = acorn.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'), { ecmaVersion: 2022 }), mine = new Set();
    const addPat = p => { if (!p) return; if (p.type === 'Identifier') mine.add(p.name); else if (p.type === 'ObjectPattern') p.properties.forEach(q => addPat(q.value || q.argument)); else if (p.type === 'ArrayPattern') p.elements.forEach(addPat); else if (p.type === 'AssignmentPattern') addPat(p.left); else if (p.type === 'RestElement') addPat(p.argument); };
    for (const st of ast.body) { if (st.type === 'VariableDeclaration') st.declarations.forEach(d => addPat(d.id)); else if (st.type === 'FunctionDeclaration' || st.type === 'ClassDeclaration') mine.add(st.id.name); }
    for (const n of mine) { if (seen.has(n)) dup.push(`${n} (${seen.get(n)} and ${f})`); else seen.set(n, f); }
    declared.push(mine);
    const known = new Set(declared.flatMap(s => [...s]));
    /* walk top-level code, not entering function bodies; a call to a function declared in this part runs its body now, so walk that too (once) */
    const fnBodies = new Map(); for (const st of ast.body) if (st.type === 'FunctionDeclaration') fnBodies.set(st.id.name, st);
    const later = new Set(); BOOT.slice(i + 1).forEach(g => { const a2 = acorn.parse(fs.readFileSync(path.join(ROOT, g), 'utf8'), { ecmaVersion: 2022 }); for (const st of a2.body) { if (st.type === 'VariableDeclaration') st.declarations.forEach(d => { const s2 = new Set(); const ap = p => { if (!p) return; if (p.type === 'Identifier') s2.add(p.name); else if (p.type === 'ObjectPattern') p.properties.forEach(q => ap(q.value || q.argument)); else if (p.type === 'ArrayPattern') p.elements.forEach(ap); }; ap(d.id); s2.forEach(x => later.add(x)); }); else if (st.type === 'FunctionDeclaration') later.add(st.id.name); } });
    const visited = new Set();
    const walk = (n, inFn) => { if (!n || typeof n.type !== 'string') return;
      if (/Function/.test(n.type) && n.type !== 'FunctionDeclaration') return; /* arrows and function expressions run later */
      if (n.type === 'FunctionDeclaration') { if (!inFn) return; }
      if (n.type === 'CallExpression' && n.callee.type === 'Identifier' && fnBodies.has(n.callee.name) && !visited.has(n.callee.name)) { visited.add(n.callee.name); walk(fnBodies.get(n.callee.name).body, true); }
      if (n.type === 'Identifier' && later.has(n.name) && !known.has(n.name)) problems.push(`${f} uses ${n.name} (declared in a later part) while loading`);
      for (const k in n) { if (k === 'type') continue; const v = n[k]; if (Array.isArray(v)) v.forEach(c => walk(c, inFn)); else if (v && typeof v.type === 'string') { if (n.type === 'MemberExpression' && k === 'property' && !n.computed) continue; if (n.type === 'Property' && k === 'key' && !n.computed) continue; walk(v, inFn); } } };
    for (const st of ast.body) walk(st, false);
  });
  check('No two parts declare the same name', !dup.length, 'none', dup.slice(0, 5).join('; ') || 'none');
  check('While loading, no part uses a name from a later part', !problems.length, 'none', [...new Set(problems)].slice(0, 6).join('; ') || 'none');
}
done();
