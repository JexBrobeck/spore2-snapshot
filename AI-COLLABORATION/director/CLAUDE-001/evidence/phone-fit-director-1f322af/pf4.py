import sys
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
  b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=swiftshader'])
  for url,tag in [('http://127.0.0.1:8020/','base'),('http://127.0.0.1:8030/','cand')]:
    ctx=b.new_context(viewport={'width':1400,'height':850},locale='en-US'); pg=ctx.new_page(); pg.goto(url); pg.wait_for_timeout(3000)
    for n in ['Start','Start watching']:
      bt=pg.get_by_role('button',name=n,exact=True)
      if bt.count() and bt.first.is_visible(): bt.first.click(); pg.wait_for_timeout(2000)
    out=[]
    for i in range(4):
      pg.wait_for_timeout(8000)
      s=pg.locator('.fr-story:not([hidden])').first; s.wait_for(timeout=60000)
      line=s.inner_text().strip()[:60]; s.dispatch_event('click'); pg.wait_for_timeout(1200)
      title=pg.evaluate("()=>{const d=document.querySelector('.st-why');return d?d.innerText.split('\\n').slice(0,2).join(' | '):null}")
      out.append((line,title))
      cl=pg.locator('.st-why').get_by_role('button',name='Close')
      if cl.count(): cl.first.click(force=True); pg.wait_for_timeout(500)
    print(tag); [print('  ',o) for o in out]; ctx.close()
  b.close()
