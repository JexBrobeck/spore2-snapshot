// PH-03 (frontdoor.css): on a phone the tool column is display:none until the rail is opened with
// .fr-railtoggle, and pressing Play folds it away again. A test that taps .fr-tool therefore has to open
// the rail first, the way a player does. On a wide screen the column is always visible and this does nothing.
async function openTools(page) {
  try {
    await page.evaluate(() => {
      const tools = document.querySelector('.fr-tools'), stage = document.getElementById('stage');
      const toggle = document.querySelector('.fr-railtoggle');
      if (!tools || !stage || !toggle || stage.classList.contains('sysview')) return;
      if (getComputedStyle(tools).display === 'none') toggle.click();
    });
  } catch (e) {}
}

module.exports = { openTools };
