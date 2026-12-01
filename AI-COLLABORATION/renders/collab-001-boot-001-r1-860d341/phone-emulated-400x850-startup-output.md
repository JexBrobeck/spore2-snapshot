# BOOT-001-R1 raw phone-emulated-400x850 startup output

Candidate: `860d341fd8652eb2624597f12927386c6b363777`
Production correction: `2625b6e67d4128e750a862e68c9420e036028bf5`
Outer process exit: 0

```text
HEAD=860d341fd8652eb2624597f12927386c6b363777
NODE=v24.22.3
CHROME_PATH=C:\Program Files\Google\Chrome\Application\chrome.exe
=== LAUNCH 1 viewport=400x850 ===
note: readiness elapsed 1648 ms
note: initial state {"saves":true,"savesEsc":true,"hasSys":false,"sysFrame":null,"sysError":null,"scopeFrame":"undefined","scopeATick":"undefined","loop":false,"splashHidden":false,"startOverlay":false,"startApi":false,"newgame":false,"playback":true,"view":null,"pageErrors":0}
note: final state   {"saves":true,"savesEsc":true,"hasSys":true,"sysFrame":2,"sysError":null,"scopeFrame":"number","scopeATick":"number","loop":true,"splashHidden":true,"startOverlay":true,"startApi":true,"newgame":true,"playback":true,"view":"surface","pageErrors":0}
PASS readiness is reached within the 30 s ceiling — ready after 1648 ms
PASS Saves is defined by the time the game runs — Saves.esc present: true
PASS __sys() does not throw — readable
PASS __sys() reports an initialized frame counter — frame=2
PASS frame and aTick are initialized in the page scope, not a temporal dead zone — frame:number aTick:number
PASS the loop is installed — typeof tick: function
PASS the splash is cleared once boot completes — splash hidden: true
PASS the start screen finished initializing — overlay: true, __startScreen.open/close: true, #newgame: true
PASS playback is active before frame advancement is required — #play aria-pressed true: true
PASS the frame counter advances while the page runs — frame 2 -> 3 in 109 ms
PASS Saves is still present after the observation window
PASS __sys() still does not throw after the observation window — readable
PASS the start screen opens through its own interface — open() returned
PASS the start screen card renders when it is opened — overlay: true, card: true, heading: "NEW GAME"
PASS the start screen overlay is visible while it is open — overlay hidden: false
PASS the start screen closes again — overlay hidden after close(): true
note: start screen opened and closed; close() records spore2.started in localStorage, as it does for a player
PASS no page error during boot or the observation window — none observed across the 1648 ms readiness wait and the 142 ms that followed
page errors: none
runner: 17 passed, 0 failed (returned counts) — ok: every check passed
LAUNCH_1_EXIT=0
=== LAUNCH 2 viewport=400x850 ===
note: readiness elapsed 2286 ms
note: initial state {"saves":true,"savesEsc":true,"hasSys":false,"sysFrame":null,"sysError":null,"scopeFrame":"undefined","scopeATick":"undefined","loop":false,"splashHidden":false,"startOverlay":false,"startApi":false,"newgame":false,"playback":true,"view":null,"pageErrors":0}
note: final state   {"saves":true,"savesEsc":true,"hasSys":true,"sysFrame":2,"sysError":null,"scopeFrame":"number","scopeATick":"number","loop":true,"splashHidden":true,"startOverlay":true,"startApi":true,"newgame":true,"playback":true,"view":"surface","pageErrors":0}
PASS readiness is reached within the 30 s ceiling — ready after 2286 ms
PASS Saves is defined by the time the game runs — Saves.esc present: true
PASS __sys() does not throw — readable
PASS __sys() reports an initialized frame counter — frame=2
PASS frame and aTick are initialized in the page scope, not a temporal dead zone — frame:number aTick:number
PASS the loop is installed — typeof tick: function
PASS the splash is cleared once boot completes — splash hidden: true
PASS the start screen finished initializing — overlay: true, __startScreen.open/close: true, #newgame: true
PASS playback is active before frame advancement is required — #play aria-pressed true: true
PASS the frame counter advances while the page runs — frame 2 -> 5 in 214 ms
PASS Saves is still present after the observation window
PASS __sys() still does not throw after the observation window — readable
PASS the start screen opens through its own interface — open() returned
PASS the start screen card renders when it is opened — overlay: true, card: true, heading: "NEW GAME"
PASS the start screen overlay is visible while it is open — overlay hidden: false
PASS the start screen closes again — overlay hidden after close(): true
note: start screen opened and closed; close() records spore2.started in localStorage, as it does for a player
PASS no page error during boot or the observation window — none observed across the 2286 ms readiness wait and the 248 ms that followed
page errors: none
runner: 17 passed, 0 failed (returned counts) — ok: every check passed
LAUNCH_2_EXIT=0
=== LAUNCH 3 viewport=400x850 ===
note: readiness elapsed 1615 ms
note: initial state {"saves":true,"savesEsc":true,"hasSys":false,"sysFrame":null,"sysError":null,"scopeFrame":"undefined","scopeATick":"undefined","loop":false,"splashHidden":false,"startOverlay":false,"startApi":false,"newgame":false,"playback":true,"view":null,"pageErrors":0}
note: final state   {"saves":true,"savesEsc":true,"hasSys":true,"sysFrame":1,"sysError":null,"scopeFrame":"number","scopeATick":"number","loop":true,"splashHidden":true,"startOverlay":true,"startApi":true,"newgame":true,"playback":true,"view":"surface","pageErrors":0}
PASS readiness is reached within the 30 s ceiling — ready after 1615 ms
PASS Saves is defined by the time the game runs — Saves.esc present: true
PASS __sys() does not throw — readable
PASS __sys() reports an initialized frame counter — frame=1
PASS frame and aTick are initialized in the page scope, not a temporal dead zone — frame:number aTick:number
PASS the loop is installed — typeof tick: function
PASS the splash is cleared once boot completes — splash hidden: true
PASS the start screen finished initializing — overlay: true, __startScreen.open/close: true, #newgame: true
PASS playback is active before frame advancement is required — #play aria-pressed true: true
PASS the frame counter advances while the page runs — frame 1 -> 3 in 116 ms
PASS Saves is still present after the observation window
PASS __sys() still does not throw after the observation window — readable
PASS the start screen opens through its own interface — open() returned
PASS the start screen card renders when it is opened — overlay: true, card: true, heading: "NEW GAME"
PASS the start screen overlay is visible while it is open — overlay hidden: false
PASS the start screen closes again — overlay hidden after close(): true
note: start screen opened and closed; close() records spore2.started in localStorage, as it does for a player
PASS no page error during boot or the observation window — none observed across the 1615 ms readiness wait and the 145 ms that followed
page errors: none
runner: 17 passed, 0 failed (returned counts) — ok: every check passed
LAUNCH_3_EXIT=0
```

