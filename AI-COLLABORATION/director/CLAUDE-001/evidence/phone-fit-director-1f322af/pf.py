import sys, collections
from playwright.sync_api import sync_playwright
def run(url,tag):
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=swiftshader'])
    ctx=b.new_context(viewport={'width':430,'height':932},device_scale_factor=3,is_mobile=True,has_touch=True,locale='en-US')
    pg=ctx.new_page(); errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)))
    pg.goto(url); pg.wait_for_timeout(3000)
    for n in ['Start','Start watching']:
      bt=pg.get_by_role('button',name=n,exact=True)
      if bt.count() and bt.first.is_visible(): bt.first.tap(); pg.wait_for_timeout(2000)
    bt=pg.get_by_role('button',name='×16',exact=True)
    if bt.count() and bt.first.is_visible(): bt.first.tap()
    pg.wait_for_timeout(15000)
    # dead-zone grid over the middle band, left 70% of width
    res=pg.evaluate("""()=>{const out={};for(let y=300;y<=700;y+=24)for(let x=12;x<=300;x+=24){const e=document.elementFromPoint(x,y);if(!e)continue;const cs=getComputedStyle(e);const tag=e.tagName.toLowerCase()+(e.id?'#'+e.id:'')+(e.className&&typeof e.className=='string'?'.'+e.className.split(' ')[0]:'');const clear=(cs.backgroundColor=='rgba(0, 0, 0, 0)'||cs.backgroundColor=='transparent')&&e.tagName!='CANVAS'&&!e.textContent.trim();if(clear)out[tag]=(out[tag]||0)+1;}return out}""")
    whys=pg.evaluate("""()=>[...document.querySelectorAll('*')].filter(e=>e.children.length==0&&/Why\\?/.test(e.textContent)&&e.offsetParent).map(e=>{const r=e.getBoundingClientRect();const t=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return {txt:e.textContent.trim().slice(0,30),top:!!t&&(t===e||e.contains(t)||t.contains(e)),y:Math.round(r.y)}})""")
    pg.screenshot(path=f'/home/claude/pf-{tag}.png')
    print(tag,'errors',len(errs),'| transparent interceptors in map band:',res,'| Why?:',whys)
    b.close()
run(sys.argv[1],sys.argv[2])
