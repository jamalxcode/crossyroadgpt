"""Exercise both entry points with local assets and intercepted analytics only."""
from pathlib import Path
from urllib.parse import urlsplit, parse_qs
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parent.parent
host = 'chickengpt.sala.company'
origin = 'https://' + host
endpoint = 'https://salacompany.goatcounter.com/count'


def exercise(browser, path, transport):
    page = browser.new_page(service_workers='block', viewport=dict(width=390, height=844))
    hits = []
    unexpected = []
    scripts = []

    def intercept(route):
        url = route.request.url
        if url == 'https://gc.zgo.at/count.js':
            scripts.append(url)
            if transport == 'blocked':
                return route.abort()
            return route.continue_()
        if url.startswith(endpoint + '?'):
            q = parse_qs(urlsplit(url).query)
            hits.append((route.request.method, q['p'][0], q.get('e',['false'])[0]))
            return route.fulfill(status=200, body='')
        if not url.startswith(origin + '/'):
            unexpected.append(url)
            return route.abort()
        asset = root / urlsplit(url).path.lstrip('/')
        if asset.is_dir():
            asset = asset / 'index.html'
        if transport == 'blocked' and asset.name == 'counter.mjs':
            return route.abort()
        route.fulfill(path=asset)

    page.route('**/*', intercept)
    page.add_init_script('localStorage.cc4=JSON.stringify({quality:"Performance",rows:9})')
    if transport == 'fallback':
        page.add_init_script('navigator.sendBeacon=()=>false')
    if transport == 'optout':
        page.add_init_script('localStorage.skipgc="t"')
    page.goto(origin + path)
    page.wait_for_function('!!document.querySelector("#start").onclick')
    page.click('#start')
    page.keyboard.press('w')
    page.wait_for_function('document.querySelector("#score").textContent==="1"')
    page.click('#pause')
    page.click('#resume')
    page.keyboard.press('w')
    page.keyboard.press('w')
    page.wait_for_selector('#retry',timeout=20000)
    page.click('#retry')
    page.keyboard.press('w')
    for _ in range(70):
        if len(hits) == 11 or transport in ['blocked', 'optout']:
            break
        page.wait_for_timeout(100)
    page.wait_for_timeout(800)
    assert len(scripts) == 1, scripts
    assert not unexpected, unexpected
    start = ['run-start', 'mode/classic', 'character/sunny']
    end = ['death/car', 'run-rows/0-9', 'score/0-9', 'achievement/first-flight']
    method = 'GET' if transport == 'fallback' else 'POST'
    expected = [(method, host + path, 'false')]
    expected.extend(("POST", host + '/event/' + name, 'true') for name in start + end + start)
    if transport in ['blocked', 'optout']:
        expected = []
    assert sorted(hits) == sorted(expected), hits
    print(path, transport, len(hits), 'verified')
    page.close()


with sync_playwright() as pw:
    browser = pw.webkit.launch()
    for path, transport in [('/', 'beacon'), ('/v4/', 'fallback'), ('/', 'optout'), ('/', 'blocked')]:
        exercise(browser, path, transport)
    browser.close()
