/* vis3d-frame-record.js — what the surface actually submitted, per frame (VISUAL-002 M1 diagnostics).
 *
 * Why this exists. The old diagnostic (`surface.debug()` → `fidelityRows` → `agentPose`) recomputed each animal's pose
 * from the live agents. That proved nothing about the instance matrices `updateAnimals` handed to Three.js, and it
 * advanced the animation state it was given. This recorder is written *from the submission path*: every matrix is read
 * back out of the `InstancedMesh` buffer after `setMatrixAt`, so it records bytes that were actually submitted.
 *
 * It is read-only by construction: it never calls into the renderer or the pose code, and `snapshot()` returns a fresh
 * copy every time. Storage is preallocated and bounded; a frame that overflows is marked `truncated` rather than
 * growing without limit.
 *
 * Frame token: every `begin()` takes the next `frameId`, and the agents, terrain window key and submissions of that
 * frame are tied to it. A comparison naming an older token is rejected by tests/rendered-frame.js.
 */

const SHAPES = ['body', 'belly', 'head', 'eye', 'leg', 'tail', 'fin', 'wing', 'beak', 'trunk', 'arm', 'foot', 'tooth'];
const OUTCOME = { none: 0, submitted: 1, cropped: 2, nospec: 3, capacity: 4, invalid: 5, noparts: 6 };
const OUTCOME_NAME = ['none', 'submitted', 'cropped', 'nospec', 'capacity', 'invalid', 'noparts'];

export function createFrameRecorder(opts) {
  const o = opts || {};
  const maxAgents = Math.max(1, o.maxAgents || 96);
  const maxInstances = Math.max(1, o.maxInstances || 2048);

  const inId = new Int32Array(maxAgents);
  const inX = new Float64Array(maxAgents), inY = new Float64Array(maxAgents), inTh = new Float64Array(maxAgents);
  const inOut = new Uint8Array(maxAgents);
  const capAgent = new Int32Array(maxInstances);
  const capShape = new Uint8Array(maxInstances);
  const capSlot = new Int32Array(maxInstances);
  const capLocal = new Float64Array(maxInstances * 16);
  const capWorld = new Float64Array(maxInstances * 16);

  let frameId = 0, at = 0, agentCount = 0, nAg = 0, nIn = 0;
  let winRef = null, winKey = '', droppedAgents = 0, droppedInstances = 0;

  function begin(meta) {
    const m = meta || {};
    frameId += 1;
    at = Number.isFinite(m.time) ? m.time : 0;
    winRef = m.win || null;
    winKey = m.winKey || '';
    const agents = Array.isArray(m.agents) ? m.agents : [];
    agentCount = agents.length;
    nAg = 0; nIn = 0;
    droppedAgents = 0; droppedInstances = 0;
  }

  /** Record one authoritative agent input, in the order the renderer considered it. Returns its slot, or -1. */
  function agent(a) {
    if (!a || nAg >= maxAgents) { if (a) droppedAgents += 1; return -1; }
    const i = nAg++;
    inId[i] = a.id | 0;
    inX[i] = +a.x; inY[i] = +a.y; inTh[i] = +(a.th || 0);
    inOut[i] = OUTCOME.none;
    return i;
  }

  /** Why an agent produced no instances (or that it did). */
  function outcome(slot, kind) {
    if (slot < 0 || slot >= nAg) return;
    inOut[slot] = Object.prototype.hasOwnProperty.call(OUTCOME, kind) ? OUTCOME[kind] : OUTCOME.none;
  }

  /**
   * Record one submitted instance. `buffer` is the InstancedMesh's own matrix array and `slot` the index written;
   * the world matrix is copied from there, not from the value the caller composed, so this observes the submission.
   */
  function submit(slot, agentId, shape, instanceSlot, local, buffer, bufferSlot) {
    if (nIn >= maxInstances) { droppedInstances += 1; return false; }
    if (!buffer || !(bufferSlot >= 0) || (bufferSlot + 1) * 16 > buffer.length) return false;
    const i = nIn++;
    capAgent[i] = agentId | 0;
    const si = SHAPES.indexOf(shape);
    capShape[i] = si >= 0 ? si : 255;
    capSlot[i] = instanceSlot | 0;
    if (local && local.length >= 16) for (let k = 0; k < 16; k++) capLocal[i * 16 + k] = +local[k];
    else for (let k = 0; k < 16; k++) capLocal[i * 16 + k] = NaN;
    for (let k = 0; k < 16; k++) capWorld[i * 16 + k] = +buffer[bufferSlot * 16 + k];
    return true;
  }

  /** Only meaningful as a marker; the record is final once the caller stops submitting. */
  function end() { return frameId; }

  function clear() {
    frameId += 1; at = 0; agentCount = 0; nAg = 0; nIn = 0;
    winRef = null; winKey = ''; droppedAgents = 0; droppedInstances = 0;
  }

  /**
   * A fresh copy of the last frame. Read-only: nothing here can alter the renderer or the animation state.
   * `currentWinKey` lets a caller prove the terrain window is still the one the frame was built with; when it is not,
   * the heights are withheld rather than reported for the wrong window.
   */
  function snapshot(currentWinKey) {
    const stale = currentWinKey !== undefined && currentWinKey !== winKey;
    const inputs = new Array(nAg);
    for (let i = 0; i < nAg; i++) inputs[i] = { id: inId[i], x: inX[i], y: inY[i], th: inTh[i], outcome: OUTCOME_NAME[inOut[i]] };
    const captured = new Array(nIn);
    for (let i = 0; i < nIn; i++) {
      const local = new Array(16), world = new Array(16);
      for (let k = 0; k < 16; k++) { local[k] = capLocal[i * 16 + k]; world[k] = capWorld[i * 16 + k]; }
      captured[i] = { agentId: capAgent[i], shape: SHAPES[capShape[i]] || 'unknown', slot: capSlot[i], local, world };
    }
    const heights = winRef && winRef.heights && !stale ? Array.from(winRef.heights) : null;
    return {
      frameId, at, agentCount, agentsRecorded: nAg, instances: nIn,
      truncated: droppedAgents > 0 || droppedInstances > 0,
      dropped: { agents: droppedAgents, instances: droppedInstances },
      caps: { maxAgents, maxInstances },
      shapes: SHAPES.slice(),
      inputs, captured,
      winKey, winStale: stale,
      win: heights ? { n: winRef.n, cell: winRef.cell, size: winRef.size, centre: winRef.centre, heights } : null
    };
  }

  return { begin, agent, outcome, submit, end, clear, snapshot, OUTCOME, OUTCOME_NAME, SHAPES, caps: { maxAgents, maxInstances } };
}
