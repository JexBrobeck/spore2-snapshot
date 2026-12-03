import re
from playwright.sync_api import sync_playwright
R=r'-?\d+(?:\.\d+)?\s?°\s?[FC]?'
with sync_playwright() as p:
  b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=swiftshader'])
  for loc in ['en-US','en-GB']:
    pg=b.new_page(viewport={'width':1400,'height':850},locale=loc)
    pg.goto('http://127.0.0.1:8012/'); pg.wait_for_timeout(3000)
    for name in ['Start','Start watching']:
      bt=pg.get_by_role('button',name=name,exact=True)
      if bt.count() and bt.first.is_visible():
        bt.first.click(); pg.wait_for_timeout(2500)
    found=[]
    for (x,y) in [(700,600),(500,500),(900,300)]:
      pg.mouse.click(x,y); pg.wait_for_timeout(1200)
      found+=re.findall(R,pg.inner_text('body'))
    pg.screenshot(path=f'/home/claude/cav-formal/manual-temp2-{loc}.png')
    lay=pg.get_by_text('LAYER',exact=False)
    print(loc, found[:10])
  b.close()
