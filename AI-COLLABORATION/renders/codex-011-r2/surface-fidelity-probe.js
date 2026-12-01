const path = require('node:path');
const rf = require(path.resolve('tests/rendered-frame.js'));
const gate = require(path.resolve('tests/v_3d_surface.js'));

module.exports = async (page, log) => {
  const verify = rf.verify;
  rf.verify = function (...args) {
    const result = verify.apply(this, args);
    console.log('R2_FIDELITY', JSON.stringify({ stats: result.stats, failures: result.failures }));
    const [frame, core] = args;
    if (frame?.win && result.failures.some(failure => failure.code === 'transform')) {
      const rows = frame.inputs.flatMap(input => {
        const body = frame.captured.find(part => part.agentId === input.id && part.part === 0);
        if (!body) return [];
        const world = core.patchToWorld(input.x, input.y);
        const ground = core.heightAtWorld(frame.win, world.x, world.z);
        const actualGroupY = body.world[13] - body.local[13];
        if (Math.abs(actualGroupY - ground - 0.02) < 0.0001) return [];
        const swimming = (input.sp?.L?.limbs | 0) === 1;
        const waterlineGroupY = core.WATER_Y + (swimming ? -0.012 : 0.012) + 0.02;
        return [{ id: input.id, x: input.x, y: input.y, ground, wet: ground < core.WATER_Y, swimming,
          waterline: core.WATER_Y, waterlineGroupY, impliedBob: actualGroupY - waterlineGroupY,
          actualGroupY, expectedGroupY: ground + 0.02, worldY: body.world[13], localY: body.local[13] }];
      });
      console.log('R2_POSE', JSON.stringify({ frameId: frame.frameId, winKey: frame.winKey, rows }));
    }
    return result;
  };
  try { return await gate(page, log); }
  finally { rf.verify = verify; }
};
