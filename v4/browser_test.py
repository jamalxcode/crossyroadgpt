import os,sys,time,subprocess,atexit
from playwright.sync_api import sync_playwright
from pathlib import Path
os.chdir(Path(__file__).resolve().parent.parent)
web='webkit'  in sys.argv
full='3d' in sys.argv
port=8810+int(web)+2*int(full)
server=subprocess.Popen(['python','-m','http.server',str(port),'--directory','.'],stderr=subprocess.DEVNULL);atexit.register(server.terminate);time.sleep(.6)
with sync_playwright() as p:
 b=p.webkit.launch() if web else p.chromium.launch(executable_path=os.getenv('CHROME'),args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 t=b.new_page(viewport=dict(width=390,height=844),has_touch=True,is_mobile=True)
 t.set_default_timeout(19000)
 errors=[]
 t.on('pageerror',lambda e:(errors.append(e),print('ERR',e,e.stack[:200])) if len(errors)<5 else None)
 t.on('console',lambda m:print(m.type,m.text[:180]) if m.type in ['warning','error'] and 'ReadPixels' not in m.text else None)
 t.on('response',lambda r: print('http',r.status,r.url) if r.status>=400 else None)
 if full:t.add_init_script('localStorage.cc4=JSON.stringify({quality:"Cinematic"})')
 if not full:t.add_init_script('if(!localStorage.cc4)localStorage.cc4=JSON.stringify({quality:"Performance"})')
 t.goto(f'http://127.0.0.1:{port}/v4/')
 t.wait_for_function("!!document.querySelector('#start').onclick")
 t.tap('#garage');t.tap('#next');print(t.inner_text('#panel'));t.tap('#close')
 t.tap('#start')
 t.wait_for_timeout(3000 if full else 500)
 print('class',t.evaluate('document.body.className'))
 assert t.locator('#world' if full else '#lite').is_visible()
 if full:
  t.wait_for_timeout(2200)
  assert not errors
  print('class2',t.evaluate('document.body.className'));b.close();quit()
 t.touchscreen.tap(180,520);t.wait_for_function("document.querySelector('#score').textContent=='1'");print(t.inner_text('#hud'))
 t.tap('#pause');t.tap('#resume')
 t.keyboard.press('w');t.keyboard.press('w')
 t.wait_for_selector('#retry');print(t.inner_text('#panel'))
 t.tap('#retry');t.tap('#pause');t.tap('#leave')
 t.tap('#adventure');t.tap('#start');t.tap('#map0')
 t.tap('#pause');t.tap('#leave')
 t.tap('#settings');t.tap('#padOpt');t.tap('#done')
 t.tap('#chaos');t.tap('#start');t.tap('[data-dir=w]')
 for w,h in [(320,568),(844,390),(768,850),(1536,864)]:
  t.set_viewport_size(dict(width=w,height=h));t.wait_for_timeout(350)
  assert t.locator('[data-dir=w]').is_visible()
 print("Frame sample, ms", t.evaluate("""async()=>{let times=[];for(let k=0;k<61;k++)times.push(await new Promise(requestAnimationFrame));return (times[60]-times[0])/60}"""))
 t.tap('#pause');t.tap('#leave')
 t.tap('#more');t.tap('#pass');t.tap('[data-dir=w]');t.tap('#pause');t.tap('#leave')
 t.tap('#more');t.fill('#code','ABC123');t.tap('#join')
 t.mouse.move(130,410);t.mouse.down();t.mouse.move(130,310);t.mouse.up()
 t.wait_for_function("document.querySelector('#score').textContent=='1'")
 t.tap('#pause');t.tap('#leave')
 print('cache',t.evaluate('navigator.serviceWorker.ready.then(async()=>[await caches.keys(),(await (await caches.open("cc4-4.0.1")).keys()).length])'))
 server.terminate();server.wait();t.reload();t.wait_for_function("!!document.querySelector('#start').onclick");t.tap('#start');t.tap('[data-dir=w]');t.wait_for_function("document.querySelector('#score').textContent=='1'")
 print('Offline OK');assert not errors
 b.close()
