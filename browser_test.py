"""Run with Python Playwright and Chromium. CHROME may point to a custom binary."""
import os, threading, http.server, time, pathlib
from playwright.sync_api import sync_playwright
os.chdir(pathlib.Path(__file__).parent)
class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),Handler)
threading.Thread(target=server.serve_forever,daemon=True).start()
url='http://127.0.0.1:%d/'%server.server_port
errors=[]
with sync_playwright() as pw:
    b=pw.webkit.launch() if os.getenv("WEBKIT") else pw.chromium.launch(executable_path=os.getenv("CHROME"),args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
    ctx=b.new_context(has_touch=True,is_mobile=True,viewport=dict(width=390,height=844))
    page=ctx.new_page()
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.on('request',lambda req: errors.append(req.url) if not req.url.startswith((url,"blob:"+url)) else None)
    page.goto(url+'v3.html')
    def ready():
        page.wait_for_function('!!document.getElementById("daily").onclick')
        page.evaluate('document.fonts.ready')
    def click(key):
        page.locator('#'+key).click(timeout=15000)
    ready()
    page.evaluate('navigator.serviceWorker.ready.then(()=>true)')
    for w,h in [(390,844),(320,568),(344,882),(768,850),(850,768),(844,390),(1280,800),(667,375),(360,800)]:
        page.set_viewport_size(dict(width=w,height=h))
        page.wait_for_function('innerWidth==='+str(w))
        missing=page.evaluate("""()=>[...document.querySelectorAll('header button,#home button')].filter(b=>b.offsetWidth).filter(b=>{
         const r=b.getBoundingClientRect()
         return r.left<0||r.right>innerWidth||r.top<0||r.bottom>innerHeight||!b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
        }).map(b=>b.id)""")
        print('menu',w,h,missing,flush=True)
        assert not missing
    page.evaluate('''async()=>{
        const {Run}=await import('./sim.mjs'), {draw}=await import('./scene.mjs')
        for(const n of [0,24,48,72,96,120,144,168]){
            const r=new Run(42); r.y=n; r.x=n%48===0?-4:4
            draw(r,0,n%5,.1,n%48===0)
        }
    }''')
    click('help');click('close');click('goals');click('close')
    click('next');click('name')
    assert page.locator('#toast').is_visible()
    click('prev');click('audio');click('audio');click('daily')
    page.touchscreen.tap(180,510)
    page.wait_for_function('document.getElementById("score").textContent==="1"')
    page.set_viewport_size(dict(width=760,height=820))
    click('camera')
    page.mouse.move(385,510);page.mouse.down();page.mouse.move(445,510);page.mouse.up()
    page.wait_for_timeout(1300)
    page.keyboard.press('p')
    assert page.locator('#resume').is_visible()
    click('resume')
    page.evaluate("async()=>{for(let i=0;i<18;i++)await new Promise(requestAnimationFrame)}")
    times=page.evaluate("""async()=>{let samples=[];for(let i=0;i<12;i++)samples.push(await new Promise(requestAnimationFrame));return samples}""")
    print('software rendering ms/frame',round((times[-1]-times[0])/11,1),flush=True)
    page.keyboard.press('ArrowUp')
    page.wait_for_selector('#retry',timeout=60000)
    click('retry')
    assert page.inner_text('#score')=='0'
    page.evaluate("window.dispatchEvent(new Event('blur'))")
    click('exit')
    page.evaluate("""()=>{let s=JSON.parse(localStorage.cc3);s.coins=8;localStorage.cc3=JSON.stringify(s)}""")
    server.shutdown();server.server_close()
    page.reload();ready()
    click('flock');click('bird1')
    assert page.inner_text('#wallet')=='3'
    page.reload();ready()
    assert page.text_content('#name')=='Pepper'
    click('start')
    page.keyboard.press('w')
    page.wait_for_function('document.getElementById("score").textContent==="1"')
    page.goto(url+'v2/')
    assert '2.0' in page.title()
    assert not errors,errors
    print('Browser checks passed')
    b.close()
server.shutdown()
