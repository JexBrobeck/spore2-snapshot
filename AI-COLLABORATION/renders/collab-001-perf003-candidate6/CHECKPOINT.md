# PERF-003 Candidate 6 checkpoint

## Shader readiness

On Candidate 5's evidence parent dac73bb7f279e900d7db841d4ed2dd69589c78ef, the isolated change polls the programs retained for materials traversed by the renderer's compile operation. The pinned renderer stores these variants by program key. This is a conservative set and may include historical variants for a compiled material. The unsupported-capability fallback and compilation diagnostics remain in place.

The focused Node suite passed six tests, including a cached variant whose readiness differs from the material's latest program. The native Chrome probe observed both reused variants polled. For the injected completion-query timeout, the actual browser deadline fired after 1001.5 ms of tracked readiness and 59 polls, released four programs, retained a usable 2D canvas, and returned false on a retry without misreporting a graphics context loss. Both initial and retry messages described the timeout. The bootstrap adapter's initial missing-timeline configuration error is separately preserved. The reported browser probe result was 2/2 with no page exceptions.

## Open verification

This checkpoint does not include a terrain construction change, matched Candidate 5/Candidate 6 timing, exact pixel comparison, or an acceptance result. The existing 100 ms criterion is unchanged. Continue with attribution of plane allocation, rotation, height writes, normals, color writes and bounding sphere in the cold terrain callback before modifying production construction.
