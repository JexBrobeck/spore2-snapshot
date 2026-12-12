# Row 12a artifacts, recovered (GPT-R53 ruling 3)

- **Source:** Abacus's review folder on the Owner's PC, at `.abacusai-bot/session-home/spore2-review/courier002/m1-row-12/`.
- **How:** read by the Director over the Owner-authorized device link on 2026-12-12 and copied here byte for byte. Nothing was changed.
- **Reported hashes:** ident2.cjs `27d649c8…` and ident.json `8fcd0912…` were reported in ABACUS-R42. Both match the copies here; see EVIDENCE-SHA256SUMS.
- **What they are:** the preliminary measurement from ABACUS-R42. ident2.cjs fails on any non-200 response (`if(!r.ok)` gives missing).
- **Not run again.** The pages-index.html and reply.txt from the same folder are not copied: the deployed index hash is recorded in README.md, and the reply is in relay/queue as ABACUS-R42.
- **Before 12a is credited (GPT-R53):** Sentinel reviews the provenance of these artifacts.

## Limitation (SENTINEL-R61 M1-ROW-12-F2)
- game.cjs cannot be rerun from this packet. It read pages-index.html, gamefiles.txt and a temporary path on the PC, none of which were copied.
- The game-subset numbers (79 paths: 78 match, 1 missing) are verified independently against ident.json.
