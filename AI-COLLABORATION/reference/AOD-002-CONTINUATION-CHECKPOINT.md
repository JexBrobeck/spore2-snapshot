# AOD-002 continuation checkpoint

Written at the end of the first AOD-002 session. Read this first; it is enough to resume.

## State

- Branch `aod-001/surfaces` at `d14fe95` (pushed). Base `eefd5fe`.
- Ten modules in `spike2/procedural/`, six suites plus the harness export test, **128 checks passing**:
  `flora` 22, `fauna` 29, `fungi` 13, `camera+materials` 19, `settlement+budget` 29, `tilestream+hud` 16.
- Harness `spike2/procedural/index.html` committed but **never rendered**. Browser queue item B-1.
- M6-REP-01 R4 `c3dabc9` on `m6-rep-01-stable-anchors`, awaiting independent audit; do not revise it again this campaign.
- Register: `AOD-002-DEVELOPMENT-REGISTER.md`. Environment limits: `AOD-002-ENVIRONMENT-CAPABILITIES.md`.

## Next three tasks, in order

1. **B-1/B-2** — serve `spore2-aod` on port 3000, open `spike2/procedural/index.html?view=wide&seed=1`, screenshot,
   confirm a lit scene and a readable HUD, then the four subject views; record what is actually visible and replace the
   arithmetic triangle count with `renderer.info`.
2. **WP-02b** — integrate `flora.js` into `spike2/live/main.js` behind `?flora=1`, replacing the current instanced
   vegetation on the real terrain while keeping the existing path as the default. Node-check, then browser item B-4.
3. **WP-03b** — same treatment for `fungi.js` and one animated `fauna.js` creature, then `tilestream.js` for the
   multi-tile ring (B-5).

If no browser is available: do WP-02b/WP-03b source integration anyway, keep Node suites green, commit each with
"browser verification pending", and move to the next module rather than waiting.

## Commands that work

- Suites: `cd spore2-aod && for t in tests/t_aod_*.js; do node "$t"; done`
- Export contract: `node spike2/procedural/lab-exports.test.mjs`
- Serve: `cd spore2-aod && setsid nohup python3 -m http.server 3000 --bind 0.0.0.0 > /tmp/srv.log 2>&1 &`
  then stop by PID; never `pkill -f`.
- Push: `git -c credential.helper='!f() { echo username=x-access-token; echo "password=$GITHUB_TOKEN"; }; f' push origin <branch>`

## Do not

Merge to main, re-cut reference hashes, alter save formats, touch terrain R3.1 `d08d5b1`, VISUAL-005 R3 `810af9c`,
or M6-REP-01 R3 `6053228` evidence, or mark anything accepted.
