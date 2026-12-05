// PH-03 (frontdoor.css): on a phone the tool column is display:none until the rail is opened with
// .fr-railtoggle, and pressing Play folds it away again. A test that taps .fr-tool therefore has to open
// the rail first, the way a player does. On a wide screen the column is always visible and this does nothing.
// LAYOUT-SHELL-001 (SPEC-PHONE-LAYOUT-003 A2): on a phone the rail's home is the Experiment tray now, so a test
// opens that tray first — the same two steps a player takes (dock target, then the tool).
const { openTray } = require('./trays.js');
async function openTools(page) {
  try {
    const gone = await page.evaluate(() => { const t = document.querySelector('.fr-tools'); return !t || t.getClientRects().length === 0; });
    if (gone) await openTray(page, 'experiment');
    await page.evaluate(() => {
      const tools = document.querySelector('.fr-tools'), stage = document.getElementById('stage');
      const toggle = document.querySelector('.fr-railtoggle');
      if (!tools || !stage || !toggle || stage.classList.contains('sysview')) return;
      if (getComputedStyle(tools).display === 'none') toggle.click();
    });
  } catch (e) {}
}

module.exports = { openTools };
