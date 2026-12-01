# Video frame capture attempts

## Attempt 1 — headless video element

Environment: Windows; Node.js 24.22.3; Playwright 1.65.1; system Google Chrome.  
Observed main-video duration: `1409.661` seconds.

```text
CAPTURED 84s 01-first-cell-globe.jpg
CAPTURED 100s 02-hydrothermal-vents.jpg
CAPTURED 382s 03-microscopic-bodies.jpg
CAPTURED 750s 04-terrestrial-organisms.jpg
CAPTURED 855s 05-freeze-globe.jpg
CAPTURED 1005s 06-after-the-ice.jpg
CAPTURED 1202s 07-asteroid.jpg
CAPTURED 1323s 08-year-four-billion.jpg
VIDEO_DURATION=1409.661
exit=0
```

Visual inspection showed that the saved images contained blank or unrelated composited page pixels rather than the requested video frames. They were renamed with the `FAILED-headless-video-surface-` prefix and retained as non-qualifying evidence.

## Attempt 2 — software-composited player container

The first failed images were preserved before this attempt. Chrome was launched with `--disable-gpu`; the main video was selected by duration; the player was asked to play briefly at each target timestamp before capture.

```text
locator.evaluate: AbortError: The play() request was interrupted by a new load request. https://goo.gl/LdLk22
    at C:\Projects\spore2-snapshot\AI-COLLABORATION\renders\collab-001-video-djCPgQ0mjd4\capture-video-frames.js:43:17
exit=1
```

No further automated frame-capture repair was attempted. Four official YouTube generated stills were downloaded instead and are identified separately in the manifest.

