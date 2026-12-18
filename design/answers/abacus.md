# Abacus's answers: can this PC run it? (SLICE-1, Q13)

Read-only inspection of the Owner's PC on 2026-12-17, nothing installed, nothing changed. Every number below was read off the
machine itself: CIM/WMI for the OS, CPU, RAM and disks, `dxdiag /t` for the DirectX feature levels, and `vulkaninfo --summary`
for the Vulkan devices. The Unity figures are quoted from Unity's own page, "System requirements for Unity 6.0"
(https://docs.unity.com/en-us/engine/6000.0/manual/get-started/install-and-upgrade/getting-started-installing-unity/system-requirements,
read 2026-12-17).

**Verdict: yes, this PC meets every stated requirement for both the Unity 6 Editor and a Windows player, on either GPU.**
Nothing is missing against the published list. The one thing to decide is not a requirement but a choice: which GPU Unity should
use, and on that I would force the RX 550.

## What the machine is

| Item | Measured |
| --- | --- |
| Machine | Dell OptiPlex 3070 |
| OS | Microsoft Windows 11 Pro, version 10.0.26300, build 26300, 64-bit |
| CPU | Intel Core i5-9500 @ 3.00 GHz, 6 cores, SSE2 |
| RAM | 15.81 GB total, 3.51 GB free at the time of reading |
| Disk C: | 49.66 GB free of 464.69 GB |
| GPU 1 (discrete) | Radeon RX 550, 4 GB dedicated, driver 31.0.21927.6001 (AMD 26.12.1), WDDM 3.1 |
| GPU 2 (integrated) | Intel UHD Graphics 630, driver 31.0.101.2141, WDDM 3.1 |

## Editor requirements, line by line

| Unity 6.0 Editor requirement | This PC | Result |
| --- | --- | --- |
| Windows 10 21H1 (build 19043) or newer, Windows 11 21H2 (build 22000) or newer | Windows 11 build 26300 | meets |
| X64 architecture with SSE2 | i5-9500, x64 | meets |
| DX10, DX11, DX12 or Vulkan capable GPU | RX 550 reports feature levels 12_0, 11_1, 11_0, 10_1, 10_0; Intel reports 12_1 down to 9_1 | meets |
| Hardware vendor officially supported drivers | AMD 26.12.1 proprietary (dated 2026-11-29); Intel 31.0.101.2141 (dated 2026-03-29) | meets |
| RAM: minimum 8 GB recommended | 15.81 GB | meets, with headroom |
| Disk: high IOPS recommended for builds | 49.66 GB free on C: | meets on space; see the disk note below |

## Player requirements, line by line

| Unity 6.0 Windows player requirement | This PC | Result |
| --- | --- | --- |
| Windows 10 21H1 (build 19043) or newer | build 26300 | meets |
| x86, x64 with SSE2 | x64 | meets |
| DX10, DX11, DX12 or Vulkan capable GPU | as above, both GPUs | meets |
| Hardware vendor officially supported drivers | as above | meets |

## Graphics API, measured rather than assumed

- **DirectX:** `dxdiag` reports DirectX 12 for both adapters, DDI version 12, driver model WDDM 3.1. The RX 550's top feature
  level is **12_0**; the Intel UHD 630's is **12_1**. Both are comfortably above the DX10/DX11 floor Unity states.
- **Vulkan:** the RX 550 exposes **Vulkan 1.3.260**, AMD proprietary driver 26.12.1, conformance 1.3.3.1, as a discrete GPU. The
  Intel UHD 630 exposes **Vulkan 1.3.215**, conformance 1.3.1.1. The loader is 1.3.301. So Vulkan is available on both, which
  means the Editor could be run on either backend.

## What is missing

**Nothing, against Unity's published list.** Q13 asked for what is missing; the honest answer is that the list is met in full, so
there is no gap to close and no reason to hold the slice on hardware.

Four things I would write down anyway, because they are not requirements but they will bite:

1. **Two GPUs, one of them integrated.** Unity picks a default adapter, and on a desktop with the monitor plugged into the
   motherboard it will pick the Intel UHD 630 and render everything on it, silently, at a fraction of the RX 550's speed. The
   machine also carries an "AMD switchable graphics" Vulkan layer, which is the mechanism that would hand the wrong adapter to a
   window. The slice should pin the adapter rather than discover this at frame-rate time: launch the Editor with
   `-force-device-index` (or set the AMD profile to High performance for Unity.exe), and check the first thing a build reports is
   "Radeon RX 550".
2. **3.5 GB free RAM at rest is the number to watch, not the 15.81 GB.** Unity's minimum is 8 GB total and this PC has double that,
   but the Editor plus a browser plus the queue tooling on a 16 GB machine is where the slice will actually run. It is enough;
   it is not generous.
3. **49.66 GB free is enough for the Editor and a build, and not much more.** A Unity 6 install with one platform module is
   roughly 10-15 GB, and a project's Library folder grows with use. Nothing is missing, but the slice should not plan to keep
   several Editor versions side by side on this disk.
4. **The RX 550 is a 2017 entry-level card.** It meets every stated requirement, and it is the weakest link for the planet-scale
   drawing the blueprint describes. That is a performance question, not a compatibility one, and it belongs in the slice's frame
   budget rather than in this answer. What I would ask of the slice: one scene at the blueprint's intended density, measured on
   this card, before the visual target is fixed.

## What I did not do

No install, no Unity Hub, no project, no benchmark: Q13 says read only and the Director's rule is no installs until he says so.
Everything above is a measurement of what is there plus Unity's own published figures. The frame-rate question is deliberately
left to be answered by a real measurement on this card rather than guessed from a spec sheet.
