const fs = require('node:fs');
const path = require('node:path');
const source = fs.readFileSync(path.join(process.cwd(), 'tests/v_visual005_r3.js'), 'utf8');
const hit = source.match(/const hit = (.+);/)[1];
exports.check = async page => page.evaluate(predicate => {
  const hit = (0, eval)(predicate);
  const fixture = document.createElement('div');
  document.body.append(fixture);
  const rect = (left, width = 12) => {
    const el = document.createElement('div');
    el.style.cssText = 'position:fixed;top:10px;height:12px;pointer-events:none;left:' + left + 'px;width:' + width + 'px';
    fixture.append(el);
    const r = el.getBoundingClientRect();
    return { l:r.left, t:r.top, r:r.right, b:r.bottom };
  };
  try {
    const a = rect(10);
    const cases = [rect(16), rect(24), rect(21.5), rect(21.25)];
    return { viewport:[innerWidth,innerHeight], a, cases, hit:cases.map(b => hit(a,b)) };
  } finally { fixture.remove(); }
}, hit);
