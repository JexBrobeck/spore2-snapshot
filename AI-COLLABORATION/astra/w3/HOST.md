# W3 isolated host proposal

Only the Astra Windows i5-9500 UHD630 host is proposed. No machine name or user paths required. The host.json manifestDigest covers JSON.stringify of the original ordered SHA-256 map. Metadata came from Win32_VideoController, Win32_Processor, powercfg, Node and the Playwright full Chromium binary. The headless full-browser check matched the Intel ANGLE D3D11 backend despite a second installed GPU. No Linux host is attributed. Any second host needs the identical Chromium version and its own observed backend record.

Preflight passed Windows Node 26.15.0, host.cjs --headless, host.cjs --synthetic and check.cjs --imports. No steps, real replay, timing samples or collection. Synthetic checks accept ten complete mock pages and reject missing, drifted, final-mismatch and wrong-backend records.

After director confirmation only, verify the live driver, power, thermal and display record against host.json, then run node host.cjs --visible on this manifest branch. Stop on drift or missing visibility. Use the unchanged admitted parent in a clean checkout for collection with W3_HOST_INFO set to JSON.stringify of host.json meta and the windows profile from the method. The parent verifies all ten replay pages against each count's first arm before entering timing. Every ordinal includes descriptor and submission checks. A mismatch stops the runner. Keep the raw records for node host.cjs --verify DIR on this branch to independently audit lengths, final identities, renderer and all ordinal hash comparisons. This supplemental command does not start collection. No real replay or timing credit until the director confirms the host and the checks succeed.

## R292 supersedes the parent checkout instructions above

Review only. The fixed manifest is for this new review commit. No replay or collection until re-admission. Use node smoke.cjs for arms 3–5 constructor checks only. The R286 offline audit now reads the historical source and locks at 30aa772. Future host verification compares the run pin with the current reviewed checkout. Repeat the headed preflight and require the recorded backend before any subsequently authorized collection.
