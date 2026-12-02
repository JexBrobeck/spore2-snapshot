/* Bounded polling for the bundled Three.js renderer. compileAsync owns an uncancellable timer;
 * poll the same extension-backed program state from our frame loop so disposal stops all polling. */
const PARALLEL_COMPILE = 'KHR_parallel_shader_compile';
const DEFAULT_TIMEOUT_MS = 1000;

export function createShaderReadiness({ now = () => performance.now(), timeoutMs = DEFAULT_TIMEOUT_MS } = {}) {
  let state = 'idle', strategy = null, started = null, ended = null;
  let polls = 0, programCount = 0, reason = null, programs = [];

  function finish(next, why = null) {
    state = next;
    reason = why;
    ended = now();
    programs = [];
  }

  function fail(error) {
    finish('failed', String(error?.message ?? error));
    throw error;
  }

  return {
    begin(renderer, scene, camera) {
      if (state !== 'idle') throw new Error('Shader readiness already started');
      started = now();
      state = 'pending';
      try {
        const parallel = renderer.extensions?.has(PARALLEL_COMPILE) ?? false;
        const existing = new Set(renderer.info?.programs);
        const materials = renderer.compile(scene, camera);
        if (now() - started >= timeoutMs) throw new Error('CloseUp shader readiness deadline exceeded');
        // The pinned Three.js version uses these exact material records in compileAsync.
        // A renderer without that capability keeps the normal synchronous validation path.
        const selected = parallel && materials && renderer.properties?.get
          ? [...new Set([
              ...Array.from(materials, material => renderer.properties.get(material)?.currentProgram),
              ...(renderer.info?.programs ?? []).filter(program => !existing.has(program))
            ])]
          : [];
        if (selected.length && selected.every(program => typeof program?.isReady === 'function')) {
          strategy = 'parallel';
          programs = selected;
          programCount = selected.length;
        } else {
          strategy = 'synchronous';
          finish('ready', parallel ? 'program-readiness-unavailable' : 'extension-unavailable');
        }
      } catch (error) {
        fail(error);
      }
    },
    poll() {
      if (state !== 'pending') return state === 'ready';
      try {
        if (now() - started >= timeoutMs) throw new Error('CloseUp shader readiness deadline exceeded');
        polls++;
        if (programs.every(program => program.isReady())) finish('ready');
        return state === 'ready';
      } catch (error) {
        return fail(error);
      }
    },
    cancel(why) {
      if (state === 'pending' || state === 'ready') finish('cancelled', why);
    },
    info() {
      return { state, strategy, polls, programCount, reason, elapsedMs: started === null ? null : (ended ?? now()) - started };
    }
  };
}
