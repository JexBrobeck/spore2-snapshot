'use strict';
/* persist-001-windows-host-receipts.cjs
 *
 * Collects the PERSIST-001 Phase 0(a) Windows host receipts in one run, in one fixed order,
 * so that the same collection is made every time and a reader who was not present can check it.
 *
 * Rule this script exists to obey: never set a viewport before reading a physical display value.
 * ABACUS-F3 was caused by reading window.screen after setViewportSize, which reports the emulated
 * value back. Here every physical value is read first, from a browser page that has had no viewport
 * set, and the emulated viewport is read last and labelled as emulated.
 *
 * Usage:
 *   node persist-001-windows-host-receipts.cjs <output-dir> <chrome-executable> [playwright-module-path]
 *
 * Writes <output-dir>/<receipt>.json for each receipt, plus RECEIPTS.json describing the collection,
 * plus SHA256SUMS. Nothing is written inside the repository. No setting on the host is changed.
 *
 * Exit 0 = every receipt collected. Exit 1 = a receipt failed; RECEIPTS.json records which.
 */

const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const { execFileSync } = require('child_process');

const [outDir, chromePath, playwrightPath] = process.argv.slice(2);
if (!outDir || !chromePath) {
  console.error('usage: node persist-001-windows-host-receipts.cjs <output-dir> <chrome-executable> [playwright-module-path]');
  process.exit(2);
}

const sha256 = buf => crypto.createHash('sha256').update(buf).digest('hex');
const write = (name, value) => {
  const file = path.join(outDir, name + '.json');
  fs.writeFileSync(file, JSON.stringify(value, null, 2) + '\n');
  return { file: name + '.json', sha256: sha256(fs.readFileSync(file)) };
};
const ps = script => {
  try {
    return execFileSync('powershell', ['-NoProfile', '-NonInteractive', '-Command', script],
      { encoding: 'utf8', timeout: 60000 }).trim();
  } catch (error) {
    return 'ERROR: ' + error.message.split('\n')[0];
  }
};

(async () => {
  fs.mkdirSync(outDir, { recursive: true });
  const results = [];
  const failures = [];
  const record = (label, value) => { results.push(write(label, value)); };

  // ---------------------------------------------------------------- 1. physical display, before any browser
  // Read from the operating system, not from a page, so no emulation can be involved.
  const physical = {
    collectedAt: new Date().toISOString(),
    source: 'Win32 API through System.Windows.Forms, and Win32_DesktopMonitor, read before any browser starts',
    screenBounds: ps('Add-Type -AssemblyName System.Windows.Forms; $s=[System.Windows.Forms.Screen]::PrimaryScreen; "$($s.Bounds.Width)x$($s.Bounds.Height)"'),
    workingArea: ps('Add-Type -AssemblyName System.Windows.Forms; $s=[System.Windows.Forms.Screen]::PrimaryScreen; "$($s.WorkingArea.Width)x$($s.WorkingArea.Height)"'),
    virtualScreen: ps('Add-Type -AssemblyName System.Windows.Forms; $s=[System.Windows.Forms.SystemInformation]::VirtualScreen; "$($s.Width)x$($s.Height)"'),
    bitsPerPixel: ps('Add-Type -AssemblyName System.Windows.Forms; [System.Windows.Forms.Screen]::PrimaryScreen.BitsPerPixel'),
    monitors: ps('Get-CimInstance Win32_DesktopMonitor -ErrorAction SilentlyContinue | ForEach-Object { $_.Name + " " + $_.ScreenWidth + "x" + $_.ScreenHeight }'),
    monitorNames: ps('Get-CimInstance -Namespace root\\wmi -ClassName WmiMonitorID -ErrorAction SilentlyContinue | ForEach-Object { ($_.UserFriendlyName | Where-Object { $_ -ne 0 } | ForEach-Object { [char]$_ }) -join "" }'),
    dpiScaling: ps('$k = Get-ItemProperty "HKCU:\\Control Panel\\Desktop\\WindowMetrics" -ErrorAction SilentlyContinue; if ($k) { $k.AppliedDPI } else { "unknown" }'),
    note: 'These are physical-display values. No browser was running when they were read.'
  };
  record('physical-display', physical);
  if (/ERROR/.test(physical.screenBounds)) failures.push('physical-display');

  // ---------------------------------------------------------------- 2. power scheme and overlay
  // The Windows 11 slider moves the overlay and leaves the base scheme alone, so both are recorded
  // and the overlay is the one that answers "what power mode is in force".
  const powerScript = [
    '$base = "HKLM:\\SYSTEM\\CurrentControlSet\\Control\\Power\\User\\PowerSchemes"',
    '$p = Get-ItemProperty $base',
    '$s = Get-ItemProperty "$base\\$($p.ActivePowerScheme)" -ErrorAction SilentlyContinue',
    '$o = Get-ItemProperty "$base\\$($p.ActiveOverlayAcPowerScheme)" -ErrorAction SilentlyContinue',
    '"schemeGuid=" + $p.ActivePowerScheme',
    '"schemeName=" + $s.FriendlyName',
    '"acOverlayGuid=" + $p.ActiveOverlayAcPowerScheme',
    '"acOverlayName=" + $o.FriendlyName'
  ].join('; ');
  const powerRaw = ps(powerScript);
  const field = key => {
    const match = new RegExp('^' + key + '=(.*)$', 'm').exec(powerRaw);
    return match ? match[1].trim() : null;
  };
  const power = {
    collectedAt: new Date().toISOString(),
    source: 'HKLM power schemes key, read directly',
    schemeGuid: field('schemeGuid'),
    schemeName: field('schemeName'),
    acOverlayGuid: field('acOverlayGuid'),
    acOverlayName: field('acOverlayName'),
    knownOverlays: {
      '961cc777-2547-4f9d-8174-7d86181b8a7a': 'Better Battery-life Overlay',
      '3af9b8d9-7c97-431d-ad78-34a8bfea439f': 'High Performance Overlay',
      'ded574b5-45a0-4f42-8737-46345c09c238': 'Max Performance Overlay'
    },
    note: 'The scheme name is not the receipt. The AC overlay GUID is, because the Windows 11 slider sets the overlay and leaves the base scheme alone.'
  };
  record('power', power);
  if (!power.acOverlayGuid) failures.push('power');

  // ---------------------------------------------------------------- 3. adapters, from the OS
  const gpuScript = [
    'Get-CimInstance Win32_VideoController | ForEach-Object { "adapter=" + $_.Name + " | driver " + $_.DriverVersion + " | status " + $_.Status }'
  ].join('; ');
  const gpuRaw = ps(gpuScript);
  const adapters = gpuRaw.split('\n').map(line => line.trim()).filter(Boolean).map(line => {
    const parts = line.replace(/^adapter=/, '').split(' | ');
    return { name: parts[0], driver: (parts[1] || '').replace(/^driver /, ''), status: (parts[2] || '').replace(/^status /, '') };
  });
  const hostScript = [
    '$cs = Get-CimInstance Win32_ComputerSystem',
    '"manufacturer=" + $cs.Manufacturer',
    '"model=" + $cs.Model',
    '"ramBytes=" + $cs.TotalPhysicalMemory',
    '$c = Get-CimInstance Win32_Processor | Select-Object -First 1',
    '"cpu=" + $c.Name',
    '"cores=" + $c.NumberOfCores',
    '"threads=" + $c.NumberOfLogicalProcessors',
    '$o = Get-CimInstance Win32_OperatingSystem',
    '"os=" + $o.Caption + " " + $o.Version + " build " + $o.BuildNumber'
  ].join('; ');
  const hostRaw = ps(hostScript);
  const hfield = key => {
    const match = new RegExp('^' + key + '=(.*)$', 'm').exec(hostRaw);
    return match ? match[1].trim() : null;
  };
  const host = {
    collectedAt: new Date().toISOString(),
    source: 'CIM, read directly',
    manufacturer: hfield('manufacturer'),
    model: hfield('model'),
    ramBytes: hfield('ramBytes'),
    cpu: hfield('cpu'),
    cores: hfield('cores'),
    threads: hfield('threads'),
    os: hfield('os'),
    nodeVersion: process.version,
    nodeExecutable: process.execPath,
    nodeExecutableSha256: sha256(fs.readFileSync(process.execPath)),
    session: {
      sessionName: process.env.SESSIONNAME || null,
      clientName: process.env.CLIENTNAME || null,
      sessionId: ps('(Get-Process -Id $PID).SessionId'),
      consoleUser: ps('(quser 2>&1) | Select-Object -First 2 | Out-String'),
      remoteDesktopService: ps('(Get-Service TermService -ErrorAction SilentlyContinue).Status'),
      explorerSessionId: ps('Get-Process explorer -ErrorAction SilentlyContinue | Select-Object -First 1 -ExpandProperty SessionId')
    },
    adapters,
    note: 'Session fields are read because a service session or a remote desktop is not the Owner\'s interactive desktop and would invalidate a frame measurement.'
  };
  record('host', host);
  if (!adapters.length) failures.push('host');

  // ---------------------------------------------------------------- 4. browser identity, from the file
  const browser = {
    collectedAt: new Date().toISOString(),
    path: chromePath,
    sha256: sha256(fs.readFileSync(chromePath)),
    sizeBytes: fs.statSync(chromePath).size,
    reportedVersion: (() => {
      try {
        return execFileSync(chromePath, ['--version'], { encoding: 'utf8', timeout: 30000 }).trim();
      } catch (error) {
        return 'ERROR: ' + error.message.split('\n')[0];
      }
    })()
  };
  record('browser', browser);

  // ---------------------------------------------------------------- 5. playwright resolution, from outside
  let playwright = { resolved: null, version: null, note: null };
  try {
    const pkg = playwrightPath
      ? require(path.join(playwrightPath, 'playwright', 'package.json'))
      : require('playwright/package.json');
    playwright = { resolved: pkg.name, version: pkg.version, from: playwrightPath || 'node resolution',
      note: 'Playwright must resolve from outside the checkout, per the protocol.' };
  } catch (error) {
    playwright = { resolved: null, version: null, error: error.code || error.message };
    failures.push('playwright');
  }
  record('playwright', playwright);

  if (playwright.version !== '1.65.2') failures.push('playwright-version');

  const { chromium } = playwrightPath ? require(path.join(playwrightPath, 'playwright')) : require('playwright');

  // ---------------------------------------------------------------- 6. browser-physical, no viewport set
  // THE ORDER HERE IS THE POINT. This page is opened and read with no viewport set, so window.screen
  // is the physical display as the browser sees it. A later step sets a viewport and labels the result.
  let browserPhysical = null;
  let browserEmulated = null;
  let refresh = null;
  let foreground = null;
  let acceleration = null;
  {
    const browserInstance = await chromium.launch({ executablePath: chromePath, headless: false,
      args: ['--no-first-run', '--no-default-browser-check'] });
    try {
      // viewport: null is REQUIRED. A plain newContext() still applies Playwright's default
      // 1280x720 viewport and makes window.screen report it, which is exactly ABACUS-F3.
      const context = await browserInstance.newContext({ viewport: null });
      const page = await context.newPage();
      await page.bringToFront();
      await page.waitForTimeout(2000);                      // the protocol's warm-up

      browserPhysical = await page.evaluate(() => ({
        screen: [screen.width, screen.height],
        avail: [screen.availWidth, screen.availHeight],
        inner: [innerWidth, innerHeight],
        outer: [outerWidth, outerHeight],
        devicePixelRatio,
        colorDepth: screen.colorDepth,
        orientation: screen.orientation ? screen.orientation.type : null,
        note: 'This context was created with viewport: null, so the browser window is its real size. A plain newContext() would have applied Playwright\'s default 1280x720 viewport and window.screen would report that instead, which is how ABACUS-F3 happened.'
      }));
      record('browser-physical', browserPhysical);

      // The disagreement between the operating system and the browser is the thing ABACUS-F3 was.
      // Print it is not enough: a collection whose two physical readings disagree must fail.
      const osScreen = physical.screenBounds;
      const browserScreen = browserPhysical.screen.join('x');
      if (osScreen !== browserScreen) failures.push('physical-display-disagrees-with-browser');

      foreground = await page.evaluate(() => ({
        visibilityState: document.visibilityState,
        hidden: document.hidden,
        hasFocus: document.hasFocus()
      }));
      record('foreground', foreground);
      if (foreground.visibilityState !== 'visible' || foreground.hidden) failures.push('foreground');

      // refresh over three windows after the warm-up, reported individually so a warm-up artefact
      // in the first window is visible rather than averaged away
      refresh = [];
      for (let i = 0; i < 3; i++) {
        refresh.push(await page.evaluate(() => new Promise(resolve => {
          const start = performance.now();
          const gaps = [];
          let last = performance.now();
          const step = now => {
            gaps.push(now - last);
            last = now;
            if (now - start < 2000) requestAnimationFrame(step);
            else {
              const seconds = (performance.now() - start) / 1000;
              const sorted = gaps.slice(1).sort((a, b) => a - b);
              resolve({
                frames: gaps.length,
                seconds: +seconds.toFixed(3),
                hz: +((gaps.length - 1) / seconds).toFixed(2),
                medianGapMs: +sorted[Math.floor(sorted.length / 2)].toFixed(3),
                minGapMs: +sorted[0].toFixed(3),
                maxGapMs: +sorted[sorted.length - 1].toFixed(3),
                visible: document.visibilityState,
                hasFocus: document.hasFocus()
              });
            }
          };
          requestAnimationFrame(step);
        })));
      }
      record('refresh', { windows: refresh, warmupMs: 2000, windowMs: 2000,
        note: 'Three consecutive two-second windows after a two-second warm-up. Reported individually; do not average them.' });
      if (refresh.some(r => r.hz < 55 || r.hz > 65)) failures.push('refresh-outside-60');

      // acceleration and the renderer actually in use, proved by a real draw
      acceleration = await page.evaluate(() => {
        const canvas = document.createElement('canvas');
        canvas.width = 512;
        canvas.height = 512;
        const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
        if (!gl) return { webgl: false };
        const debug = gl.getExtension('WEBGL_debug_renderer_info');
        gl.clearColor(0.2, 0.4, 0.6, 1);
        gl.clear(gl.COLOR_BUFFER_BIT);
        const pixel = new Uint8Array(4);
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
        return {
          webgl: true,
          version: gl.getParameter(gl.VERSION),
          renderer: debug ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL) : null,
          vendor: debug ? gl.getParameter(debug.UNMASKED_VENDOR_WEBGL) : null,
          pixel: Array.from(pixel),
          drawWorked: pixel[0] > 0,
          note: 'drawWorked means a real draw reached the renderer and readPixels returned the cleared colour, so this is the adapter in use and not merely a context that was created.'
        };
      });
      const cdp = await browserInstance.newBrowserCDPSession();
      const info = await cdp.send('SystemInfo.getInfo');
      acceleration.featureStatus = info.gpu.featureStatus;
      acceleration.devicesSeenByBrowser = info.gpu.devices.map(d => d.deviceString);
      acceleration.displayType = (info.gpu.auxAttributes || {}).displayType || null;
      record('acceleration', acceleration);
      if (!acceleration.drawWorked) failures.push('acceleration-draw');

      await context.close();

      // ------------------------------------------------------------ 7. the emulated viewport, LAST, and labelled
      const emulatedContext = await browserInstance.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
      const emulatedPage = await emulatedContext.newPage();
      browserEmulated = await emulatedPage.evaluate(() => ({
        requested: [1440, 900],
        requestedDeviceScaleFactor: 1,
        reportedScreen: [screen.width, screen.height],
        reportedInner: [innerWidth, innerHeight],
        reportedDevicePixelRatio: devicePixelRatio,
        emulated: true,
        note: 'THIS IS AN EMULATED VIEWPORT, NOT A DISPLAY MEASUREMENT. Playwright makes window.screen report the requested viewport, so a value read here describes the emulation. The physical display is in physical-display.json and browser-physical.json.'
      }));
      record('viewport-emulated', browserEmulated);
      await emulatedContext.close();
    } finally {
      await browserInstance.close();
    }
  }

  // ---------------------------------------------------------------- 8. what this collection is and is not
  const self = {
    collectedAt: new Date().toISOString(),
    script: 'persist-001-windows-host-receipts.cjs',
    scriptSha256: sha256(fs.readFileSync(__filename)),
    node: process.version,
    platform: process.platform,
    arch: process.arch,
    order: ['physical-display', 'power', 'host', 'browser', 'playwright', 'browser-physical', 'foreground',
      'refresh', 'acceleration', 'viewport-emulated'],
    guarantees: [
      'No viewport is set before any physical display value is read.',
      'The emulated viewport is collected last and is labelled emulated in its own file.',
      'The physical display is read twice, once from the OS before any browser starts and once from the browser with no viewport set, so the two can be compared.',
      'The renderer in use is proved by a real draw, not by the existence of a context.',
      'The power mode is recorded as scheme and overlay, because the Windows 11 slider moves the overlay only.',
      'No setting on the host is changed.'
    ],
    limitations: [
      'A SHA256SUMS proves these files are the ones hashed. It does not prove the host was in this state at any other moment.',
      'Frame timings are not collected here. This is the host manifest evidence only.',
      'The browser-physical reading is taken with no viewport set, so its inner size is the browser default window, not the measurement viewport.'
    ],
    failures
  };
  const selfFile = write('RECEIPTS', self);
  results.push(selfFile);

  // ---------------------------------------------------------------- 9. digests
  const sums = results.map(r => r.sha256 + '  ' + r.file).join('\n') + '\n';
  fs.writeFileSync(path.join(outDir, 'SHA256SUMS'), sums);

  console.log('wrote ' + results.length + ' files to ' + outDir);
  const osScreen = physical.screenBounds;
  const browserScreen = browserPhysical ? browserPhysical.screen.join('x') : 'unread';
  console.log('physical display: ' + osScreen + ' (OS) vs ' + browserScreen + ' (browser, no viewport set)' +
    (osScreen === browserScreen ? ' - agree' : ' - DISAGREE, this collection is not usable'));
  console.log('refresh Hz: ' + (refresh ? refresh.map(r => r.hz).join(', ') : 'unread'));
  console.log('renderer: ' + (acceleration && acceleration.renderer ? acceleration.renderer : 'unread'));
  console.log('power: scheme ' + power.schemeName + ', overlay ' + power.acOverlayName);
  console.log(failures.length ? 'FAILURES: ' + failures.join(', ') : 'all receipts collected');
  process.exit(failures.length ? 1 : 0);
})().catch(error => {
  console.error('collection failed: ' + error.stack);
  process.exit(1);
});
