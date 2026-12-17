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
    for pack in ['fiscal', 'operacao', 'aurora']:
        page.goto(url + '/#atlas/ajustes')
        page.locator('#rpg-universe').select_option(pack)
        page.wait_for_function("document.querySelector('#save-status').hidden")
        for width, height in [(390, 800), (800, 390)]:
            page.set_viewport_size({'width': width, 'height': height})
            page.goto(url + '/#atlas')
            for index in range(7):
                node = page.locator('.ax-landmark').nth(index)
                target = node.get_attribute('href')
                for child in [node.locator(':scope > :first-child'), node.locator('strong')]:
                    child.evaluate("el => el.scrollIntoView({block:'center',inline:'center'})")
                    box = child.bounding_box()
                    x, y = box['x'] + box['width']/2, box['y'] + box['height']/2
                    assert child.evaluate('(el, p) => el.closest("a").contains(document.elementFromPoint(p.x,p.y))',
                                          {'x': x, 'y': y}), (pack, width, index)
                    page.touchscreen.tap(x, y)
                    page.wait_for_function('(target) => location.hash === target', arg=target)
                    page.go_back()
                    page.locator('.ax-landmark').nth(index).wait_for()
    browser.close()
    print('Toques Android verificados nas duas orientações.')
