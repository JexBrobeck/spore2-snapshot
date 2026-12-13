'use strict';

function instrument(source) {
  function replace(anchor, replacement) {
    if (source.split(anchor).length !== 2) throw new Error('Probe anchor changed: ' + anchor);
    source = source.replace(anchor, replacement);
  }
  replace('    step(dt) {\n      this.t += dt;', '    step(dt) {\n      const persistPatch = __persist.probeNow();\n      this.t += dt;');
  replace('        // --- sense: nearest food, nearest threat, nearest kin', '        __persist.probeEligible();\n        const persistSense = __persist.probeNow();\n        // --- sense: nearest food, nearest threat, nearest kin');
  replace('        for (const b of A) {\n          if (b === a || !b.alive) continue;', '        const persistNeighbours = __persist.probeNow();\n        for (const b of A) {\n          if (b === a || !b.alive) continue;');
  replace('        if (fi >= 0) prey = null;', '        const persistAfterNeighbours = __persist.probeNow();\n        if (fi >= 0) prey = null;');
  replace('        const hid = think(a.brain, inp, out, a.nh);', [
    '        const persistBrain = __persist.probeNow();',
    '        const hid = think(a.brain, inp, out, a.nh);',
    '        __persist.probeAgent(persistNeighbours - persistSense + persistBrain - persistAfterNeighbours,',
    '          persistAfterNeighbours - persistNeighbours, __persist.probeNow() - persistBrain, a.nh);'
  ].join('\n'));
  // Patch.step ends immediately before describe; retain its native return behavior.
  replace('    }\n    counts() {', '      __persist.probePatch(persistPatch);\n    }\n    counts() {');
  return source;
}

module.exports = { instrument };
