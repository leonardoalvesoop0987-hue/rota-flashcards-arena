"""Percurso e enquadramento do Atlas em Chromium/Edge."""
import os
from pathlib import Path
import tempfile
from playwright.sync_api import sync_playwright

URL = os.environ.get('ROTA_TEST_URL', 'http://127.0.0.1:8765')
EDGE = os.environ.get('EDGE_PATH', r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe')
OUT = Path(tempfile.gettempdir()) / 'rota-aurora-finalizacao'
OUT.mkdir(exist_ok=True)

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=EDGE, headless=True)
    context = browser.new_context(viewport={'width': 390, 'height': 844}, reduced_motion='reduce')
    page = context.new_page()
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(URL + '/#inicio')
    page.locator('[data-act="city-demo"]').click()
    page.wait_for_function("location.hash === '#atlas/estudo'")
    assert page.locator('html').get_attribute('data-motion') == 'off'
    page.locator('[data-act="choose"]').first.click()
    page.reload()
    page.locator('[data-act="grade"]').first.wait_for()
    page.screenshot(path=str(OUT / 'estudo-revelado-390.png'))
    page.locator('[data-act="grade"]').first.click()
    page.goto(URL + '/#atlas')
    for width, height in [(390, 844), (1280, 720), (1440, 900), (1920, 1080)]:
        page.set_viewport_size({'width': width, 'height': height})
        page.locator('.city-node').first.wait_for()
        page.screenshot(path=str(OUT / f'cidade-{width}.png'), full_page=True)
        nodes = page.locator('.city-node')
        assert nodes.count() == 6
        boxes = []
        for i in range(6):
            node = nodes.nth(i)
            node.scroll_into_view_if_needed()
            box = node.evaluate("""el => {const r=el.getBoundingClientRect();
              return {x:r.x+scrollX,y:r.y+scrollY,width:r.width,height:r.height}}""")
            boxes.append(box)
            assert node.evaluate("""el => {
              const r=el.getBoundingClientRect();
              return [0.35,0.65].every(f => el.contains(document.elementFromPoint(r.left+r.width*f,r.top+r.height*.6)));
            }"""), (width, i)
        for i, a in enumerate(boxes):
            for b in boxes[i+1:]:
                assert min(a['x']+a['width'], b['x']+b['width']) <= max(a['x'], b['x']) or \
                    min(a['y']+a['height'], b['y']+b['height']) <= max(a['y'], b['y']), (width, boxes)
    page.set_viewport_size({'width': 1280, 'height': 720})
    page.evaluate("document.documentElement.style.fontSize='200%'")
    page.locator('.city-scene[data-label-layout="flow"]').wait_for()
    assert page.locator('.city-node').count() == 6
    page.evaluate("document.documentElement.style.fontSize=''")
    page.wait_for_function("!document.querySelector('.city-scene[data-label-layout=flow]')")
    page.locator('[data-camera="expand"]').click()
    page.locator('[data-camera="in"]').click()
    page.locator('.city-node').nth(4).focus()
    page.keyboard.press('Enter')
    page.locator('dialog[open] [data-act="city-go"]').click()
    page.wait_for_function("location.hash === '#atlas/estatisticas'")
    page.go_back()
    page.locator('.camera-expanded .city-node').nth(4).wait_for()
    page.wait_for_function("document.querySelectorAll('.city-node')[4] === document.activeElement")
    page.keyboard.press('Escape')
    page.locator('[data-camera="expand"]').wait_for()
    assert not errors, errors
    browser.close()
print('Percurso, retomada, movimento reduzido e seis destinos verificados em', OUT)
