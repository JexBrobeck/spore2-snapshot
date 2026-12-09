// LAYOUT-SHELL-001 (SPEC-PHONE-LAYOUT-003 A2): on a phone (<=520 px) the frame's controls live in trays, and
// the World tray is the frame's own sheet. A test that clicks one opens its tray first, the way a player does.
// On a wide screen nothing is moved and these do nothing, so every old test keeps working unchanged.
async function openTray(page, name) {
  let did = false;
  try {
    did = await page.evaluate(n => {
      const dock = document.querySelector('.ls-dock');
      if (!dock || getComputedStyle(dock).display === 'none') return false;   // a wide screen: the frame is as it was
      if (n === 'world') {                                                    // the top line is the World opener
        const line = document.querySelector('[data-topline]');
        const sheet = document.getElementById('sheet');
        if (line && (!sheet || sheet.hidden)) line.click();
        return true;
      }
      if (n === 'place') {                                                    // a player opens it by tapping the planet; a test uses the shell's own controller
        if (window.__lsShell && window.__lsTray !== 'place') window.__lsShell.setTray('place');
        return !!window.__lsTray;
      }
      const b = document.querySelector('.ls-dockbtn[data-dock="' + n + '"]');
      if (!b) return false;
      if (b.getAttribute('aria-expanded') !== 'true') b.click();
      return true;
    }, name);
  } catch (e) { did = false; }
  if (did) await page.waitForTimeout(220);
  return did;
}

async function closeTray(page) {
  try { await page.evaluate(() => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))); } catch (e) {}
  await page.waitForTimeout(180);
}

// a control that the shell has moved is only visible in its tray: this makes a test's intent explicit
async function withTray(page, name, fn) {
  await openTray(page, name);
  const r = await fn();
  await closeTray(page);
  return r;
}

module.exports = { openTray, closeTray, withTray };
