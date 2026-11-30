/* vis3d-frame-record.js — what the surface actually submitted, per frame (VISUAL-002 M1 diagnostics).
 *
 * Why this exists. The old diagnostic (`surface.debug()` → `fidelityRows` → `agentPose`) recomputed each animal's pose
 * from the live agents. That proved nothing about the instance matrices `updateAnimals` handed to Three.js, and it
 * advanced the animation state it was given. This recorder is written *from the submission path*: every matrix is read
 * back out of the `InstancedMesh` buffer after `setMatrixAt`, so it records bytes that were actually submitted.
 *
 * Read-only by construction: it never calls into the renderer or the pose code, and `snapshot()` returns a fresh copy.
 * Storage is preallocated and bounded; a frame that overflows is marked `truncated` rather than growing without limit.
 *
 * Identity. A body plan contains repeated categories — four legs, two eyes, two wings, three fins. An instance is
 * therefore identified by the agent plus the *descriptor part ordinal* (`part`), never by `shape` alone. Two shape
 * fields are recorded: `shape` is what the descriptor asked for, and `mesh` is the instanced category that actually drew
 * it. They differ only where the renderer deliberately reuses a category (the descriptor's `box` feet are drawn by the
 * `foot` mesh), so the distinction stays visible instead of being flattened into one field.
 */

const SHAPES = ['body', 'belly', 'head', 'eye', 'leg', 'tail', 'fin', 'wing', 'beak', 'trunk', 'arm', 'foot', 'tooth'];
const OUTCOME = { none: 0, submitted: 1, cropped: 2, nospec: 3, capacity: 4, invalid: 5, noparts: 6 };
const OUTCOME_NAME = ['none', 'submitted', 'cropped', 'nospec', 'capacity', 'invalid', 'noparts'];
/* The species fields modelSpec() reads. They are copied as data so the verifier can rebuild the descriptor itself. */
const SPEC_FIELDS = ['id', 'name', 'animal', 'fungus', 'diet', 'leafType', 'mode', 'color', 'L', 'g'];

/**
 * The supported diagnostic workload, shared by the production renderer and its tests so the two cannot drift apart.
 * It covers the declared tier (160 animals) at the largest body plan the descriptors produce (17 parts, so 2720 parts)
 * and the production per-category slot total (`max(8, need × 25 + 8)` summing to 4104), with margin.
 */
export const FRAME_LIMITS = Object.freeze({ maxAgents: 192, maxInstances: 6144 });

export function createFrameRecorder(opts) {
  const o = opts || {};
  const maxAgents = Math.max(1, o.maxAgents || FRAME_LIMITS.maxAgents);
  const maxInstances = Math.max(1, o.maxInstances || FRAME_LIMITS.maxInstances);

  const inId = new Int32Array(maxAgents);
  const inX = new Float64Array(maxAgents), inY = new Float64Array(maxAgents), inTh = new Float64Array(maxAgents);
  const inOut = new Uint8Array(maxAgents);
  const inSp = new Array(maxAgents);
  const capAgent = new Int32Array(maxInstances);
  const capPart = new Int32Array(maxInstances);
  const capShape = new Array(maxInstances);   /* descriptor category, as text */
  const capMesh = new Array(maxInstances);   /* the instanced category that drew it, as text */
  const meshGiven = new Uint8Array(SHAPES.length);
  const capSlot = new Int32Array(maxInstances);
  const capLocal = new Float64Array(maxInstances * 16);
  const capWorld = new Float64Array(maxInstances * 16);
  const meshCount = new Int32Array(SHAPES.length);

  let frameId = 0, at = 0, focus = -1, agentCount = 0, nAg = 0, nIn = 0, tierCap = 0;
  let winRef = null, winKey = '', droppedAgents = 0, droppedInstances = 0;

  const copySpec = sp => {
    if (!sp) return null;
    const out = {};
    for (const f of SPEC_FIELDS) {
      if (sp[f] === undefined) continue;
      if (f === 'L' || f === 'g') out[f] = Object.assign({}, sp[f]);
      /* `color` is the one mutable array the renderer reads. Copy it, so neither the authoritative species nor this
         record can be changed through a returned snapshot. */
      else out[f] = f === 'color' && Array.isArray(sp[f]) ? sp[f].slice() : sp[f];
    }
    return out;
  };

  function begin(meta) {
    const m = meta || {};
    frameId += 1;
    at = Number.isFinite(m.time) ? m.time : 0;
    focus = Number.isFinite(m.focus) ? m.focus : -1;
    tierCap = Number.isFinite(m.tierCap) ? m.tierCap : 0;
    winRef = m.win || null;
    winKey = m.winKey || '';
    const agents = Array.isArray(m.agents) ? m.agents : [];
    agentCount = agents.length;
    nAg = 0; nIn = 0;
    droppedAgents = 0; droppedInstances = 0;
    meshCount.fill(0); meshGiven.fill(0);
  }

  /** Record one authoritative agent input, in the order the renderer considered it. Returns its slot, or -1. */
  function agent(a) {
    if (!a || nAg >= maxAgents) { if (a) droppedAgents += 1; return -1; }
    const i = nAg++;
    inId[i] = a.id | 0;
    inX[i] = +a.x; inY[i] = +a.y; inTh[i] = +(a.th || 0);
    inOut[i] = OUTCOME.none;
    inSp[i] = copySpec(a.sp);
    return i;
  }

  /** Why an agent produced no instances (or that it did). */
  function outcome(slot, kind) {
    if (slot < 0 || slot >= nAg) return;
    inOut[slot] = Object.prototype.hasOwnProperty.call(OUTCOME, kind) ? OUTCOME[kind] : OUTCOME.none;
  }

  /**
   * Record one submitted instance. `buffer` is the InstancedMesh's own matrix array and `bufferSlot` the index written;
   * the world matrix is copied from there, not from the value the caller composed, so this observes the submission.
   * `part` is the descriptor ordinal, which is what makes four legs four distinct parts; `shape` is the descriptor's
   * category and `mesh` the instanced category that drew it.
   */
  function submit(slot, agentId, part, shape, mesh, instanceSlot, local, buffer, bufferSlot) {
    if (nIn >= maxInstances) { droppedInstances += 1; return false; }
    if (!buffer || !(bufferSlot >= 0) || (bufferSlot + 1) * 16 > buffer.length) return false;
    const i = nIn++;
    capAgent[i] = agentId | 0;
    capPart[i] = part | 0;
    /* Both are kept as text. The descriptor category and the instanced category differ where a category is reused
       (the `box` feet), and flattening either to a slot index would erase exactly that distinction. */
    capShape[i] = shape === undefined ? 'unknown' : String(shape);
    capMesh[i] = mesh === undefined ? 'unknown' : String(mesh);
    capSlot[i] = instanceSlot | 0;
    if (local && local.length >= 16) for (let k = 0; k < 16; k++) capLocal[i * 16 + k] = +local[k];
    else for (let k = 0; k < 16; k++) capLocal[i * 16 + k] = NaN;
    for (let k = 0; k < 16; k++) capWorld[i * 16 + k] = +buffer[bufferSlot * 16 + k];
    return true;
  }

  /** The mesh count the renderer finished with, per category, so coverage can be checked against the buffers. */
  function meshCounts(counts) {
    if (!counts) return;
    for (let i = 0; i < SHAPES.length; i++) {
      meshCount[i] = counts[SHAPES[i]] | 0;
      /* An absent entry is not the same as a count of zero, so it is recorded as absent. */
      meshGiven[i] = Object.prototype.hasOwnProperty.call(counts, SHAPES[i]) ? 1 : 0;
    }
  }

  function end() { return frameId; }

  /** Drop the record. Called when the surface exits or is disposed, so no stale frame outlives its scene. */
  function clear() {
    frameId += 1; at = 0; focus = -1; agentCount = 0; nAg = 0; nIn = 0; tierCap = 0;
    winRef = null; winKey = ''; droppedAgents = 0; droppedInstances = 0;
    for (let i = 0; i < maxAgents; i++) { inSp[i] = null; inOut[i] = 0; }
    meshCount.fill(0); meshGiven.fill(0);
  }

  /**
   * A fresh copy of the last frame. Read-only: nothing here can alter the renderer or the animation state.
   * `currentWinKey` lets a caller prove the terrain window is still the one the frame was built with; when it is not,
   * the heights are withheld rather than reported for the wrong window.
   */
  function snapshot(currentWinKey) {
    const stale = currentWinKey !== undefined && currentWinKey !== winKey;
    const inputs = new Array(nAg);
    for (let i = 0; i < nAg; i++) inputs[i] = { id: inId[i], x: inX[i], y: inY[i], th: inTh[i], outcome: OUTCOME_NAME[inOut[i]], sp: inSp[i] ? copySpec(inSp[i]) : null };
    const captured = new Array(nIn);
    for (let i = 0; i < nIn; i++) {
      const local = new Array(16), world = new Array(16);
      for (let k = 0; k < 16; k++) { local[k] = capLocal[i * 16 + k]; world[k] = capWorld[i * 16 + k]; }
      captured[i] = {
        agentId: capAgent[i], part: capPart[i],
        shape: capShape[i] || 'unknown', mesh: capMesh[i] || 'unknown',
        slot: capSlot[i], local, world
      };
    }
    const heights = winRef && winRef.heights && !stale ? Array.from(winRef.heights) : null;
    const meshes = {}, meshMissing = [];
    for (let i = 0; i < SHAPES.length; i++) { meshes[SHAPES[i]] = meshCount[i]; if (!meshGiven[i]) meshMissing.push(SHAPES[i]); }
    return {
      frameId, at, focus, tierCap, agentCount, agentsRecorded: nAg, instances: nIn,
      truncated: droppedAgents > 0 || droppedInstances > 0,
      dropped: { agents: droppedAgents, instances: droppedInstances },
      caps: { maxAgents, maxInstances },
      shapes: SHAPES.slice(),
      inputs, captured, meshes, meshMissing,
      winKey, winStale: stale,
      win: heights ? { n: winRef.n, cell: winRef.cell, size: winRef.size, centre: winRef.centre, heights } : null
    };
  }

  return { begin, agent, outcome, submit, meshCounts, end, clear, snapshot, OUTCOME, OUTCOME_NAME, SHAPES, SPEC_FIELDS, caps: { maxAgents, maxInstances } };
}
