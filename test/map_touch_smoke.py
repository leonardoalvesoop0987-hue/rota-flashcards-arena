"""Toques no mapa em emulação Android, incluindo orientação horizontal."""
import os
from playwright.sync_api import sync_playwright

url = os.environ.get('ROTA_TEST_URL', 'http://127.0.0.1:8765')
edge = os.environ.get('EDGE_PATH', r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe')
with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=edge, headless=True)
    device = {**playwright.devices['Pixel 5'], 'viewport': {'width': 390, 'height': 800}}
    context = browser.new_context(**device)
    page = context.new_page()
    for width, height in ([] if os.environ.get('ROTA_GESTURES_ONLY') else [(390, 800), (800, 390)]):
        page.set_viewport_size({'width': width, 'height': height})
        page.goto(url + '/#mapa/vale')
        for index in range(7):
            node = page.locator('.ax-landmark').nth(index)
            target = node.get_attribute('href')
            for child in [node.locator(':scope > :first-child'), node.locator('strong')]:
                child.evaluate("el => el.scrollIntoView({block:'center',inline:'center'})")
                box = child.bounding_box()
                x, y = box['x'] + box['width']/2, box['y'] + box['height']/2
                assert child.evaluate('(el, p) => el.closest("a").contains(document.elementFromPoint(p.x,p.y))',
                                      {'x': x, 'y': y}), (width, index)
                page.touchscreen.tap(x, y)
                page.locator('dialog[open] [data-act="city-go"]').tap()
                page.wait_for_function("(target) => location.hash===target || location.hash==='#atlas/'+target.slice(1)", arg=target)
                page.go_back()
                page.locator('.ax-landmark').nth(index).wait_for()
    page.set_viewport_size({'width':800,'height':390})
    page.goto(url + '/#mapa/vale')
    page.reload()
    page.evaluate('window.scrollTo(0,0)')
    page.locator('[data-camera="expand"]').tap()
    page.locator('.camera-expanded').wait_for()
    page.evaluate('() => new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))')
    viewport=page.locator('.camera-viewport').bounding_box()
    x,y=viewport['x']+viewport['width']/2,viewport['y']+viewport['height']/2
    page.evaluate("""() => {window.pointerLog=[];for(const type of ['pointerdown','pointermove','pointerup','pointercancel'])
      document.addEventListener(type,e=>window.pointerLog.push([type,e.pointerId,e.clientX,e.clientY,e.target.className]),true)}""")
    cdp=context.new_cdp_session(page)
    cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[
        {'x':x-25,'y':y,'id':1},{'x':x+25,'y':y,'id':2}]})
    cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[
        {'x':x-65,'y':y,'id':1},{'x':x+65,'y':y,'id':2}]})
    try:
        page.wait_for_function("""() => {
          const t=document.querySelector('.camera-plane').style.transform;
          return t.includes('scale(')&&Number(t.split('scale(')[1].split(')')[0])>1;
        }""", timeout=5000)
    except Exception:
        print('Diagnóstico do gesto', viewport, page.evaluate("({events:window.pointerLog,transform:document.querySelector('.camera-plane').style.transform})"))
        raise
    cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
    assert page.locator('.camera-plane').evaluate("el => Number(el.style.transform.split('scale(')[1].split(')')[0]) > 1")
    page.set_viewport_size({'width':390,'height':800})
    page.locator('[data-camera="expand"]').tap()
    browser.close()
    print('Toques Android verificados nas duas orientações.')
