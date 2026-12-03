"""Optional browser check; requires Python Playwright and local Chromium."""
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parent
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage'],timeout=12000)
    errors=[]
    for w,h in [(1280,850),(390,844)]:
        page=browser.new_page(viewport={'width':w,'height':h},accept_downloads=True)
        page.set_default_timeout(4000)
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto('http://127.0.0.1:8765/preview.html',wait_until='domcontentloaded')
        assert page.locator('#date').inner_text()=='Year 320'
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        if w==1280:page.screenshot(path=str(root/'atlas-desktop.png'),full_page=True)
        page.get_by_role('button',name='Visit Glasswater Marsh').click()
        page.get_by_role('button',name='PLANT Silver reed',exact=False).click()
        page.get_by_role('button',name='Record observation',exact=True).click()
        page.get_by_role('button',name='Bookmark site').click()
        page.get_by_role('button',name='360',exact=True).click()
        page.get_by_role('button',name='Record observation',exact=True).click()
        page.get_by_role('tab',name='Chronicle').click()
        page.locator('article').filter(has_text='A population bottleneck').get_by_role('button',name='Record evidence').click()
        assert 'Complete' in page.locator('#questionList').inner_text()
        page.get_by_role('button',name='Return to bookmark').click()
        assert page.locator('#date').inner_text()=='Year 320'
        assert '78%' in page.locator('#panel').inner_text()
        page.get_by_role('tab',name='Journal').click()
        assert page.locator('#journalCount').inner_text()=='3 notes'
        with page.expect_download() as d:page.get_by_role('button',name='Export journal').click()
        import json
        assert len(json.loads(Path(d.value.path()).read_text())['entries'])==3
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        if w==390:page.screenshot(path=str(root/'journal-mobile.png'),full_page=True)
        print(f'PASS {w}x{h}: visit, inspect, record, history, investigation, bookmark, export, no horizontal overflow',flush=True)
        page.close()
    assert not errors,errors
    browser.close()
    print('PASS no page errors',flush=True)
