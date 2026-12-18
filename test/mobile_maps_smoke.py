"""Verifica os mapas verticais no navegador a partir de dist/."""
import functools
import os
import re
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import sync_playwright


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


root = Path(__file__).resolve().parents[1]
server = ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(QuietHandler, directory=str(root / 'dist')))
Thread(target=server.serve_forever, daemon=True).start()
base = f'http://127.0.0.1:{server.server_port}'
screenshots = os.environ.get('ROTA_MAP_SCREENSHOTS')

try:
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(headless=True)
        for width, height in [(360, 740), (390, 800), (430, 932)]:
            context = browser.new_context(viewport={'width': width, 'height': height}, is_mobile=True, has_touch=True)
            page = context.new_page()
            errors = []
            page.on('pageerror', lambda error: errors.append(str(error)))
            for pack in ['fiscal', 'operacao']:
                page.goto(base + '/#atlas/ajustes', wait_until='networkidle')
                page.locator('#rpg-universe').select_option(pack)
                page.wait_for_function('document.querySelector("#save-status").hidden')
                page.goto(base + '/#atlas', wait_until='networkidle')
                trail = page.locator('.ax-trail-portrait')
                trail.wait_for()
                background = trail.evaluate('el => getComputedStyle(el).backgroundImage')
                assert 'world-mobile.webp' in background, (pack, width, background)
                url = re.search(r'url\(["\']?(.*?)["\']?\)', background).group(1)
                size = page.evaluate('''url => new Promise((resolve,reject) => {
                    const img=new Image();img.onload=()=>resolve([img.naturalWidth,img.naturalHeight]);
                    img.onerror=reject;img.src=url;
                })''', url)
                assert size[0] * 3 == size[1] * 2, size
                boxes = [node.bounding_box() for node in page.locator('.ax-landmark').all()]
                for i, a in enumerate(boxes):
                    assert a['height'] >= 44 and a['x'] >= 0 and a['x'] + a['width'] <= width + 1
                    for b in boxes[i+1:]:
                        assert (a['x'] + a['width'] <= b['x'] + 1 or b['x'] + b['width'] <= a['x'] + 1
                                or a['y'] + a['height'] <= b['y'] + 1 or b['y'] + b['height'] <= a['y'] + 1), (pack, width, a, b)
                if screenshots and width == 390:
                    Path(screenshots).mkdir(parents=True, exist_ok=True)
                    page.screenshot(path=str(Path(screenshots) / f'mapa-{pack}-vertical.png'))
                for i in range(7):
                    node = page.locator('.ax-landmark').nth(i)
                    target = node.get_attribute('href')
                    node.locator('strong').tap()
                    page.wait_for_function('(target) => location.hash === target', arg=target)
                    page.go_back()
                    trail.wait_for()
            assert not errors, errors
            context.close()
        desktop = browser.new_page(viewport={'width': 1440, 'height': 900})
        desktop.goto(base + '/#atlas/ajustes')
        desktop.locator('#rpg-universe').select_option('fiscal')
        desktop.wait_for_function('document.querySelector("#save-status").hidden')
        desktop.goto(base + '/#atlas')
        assert 'world-mobile.webp' not in desktop.locator('.ax-trail-world').evaluate('el => getComputedStyle(el).backgroundImage')
        browser.close()
    print('Mapas verticais, áreas de toque e navegação verificados em 360, 390 e 430 px.')
finally:
    server.shutdown()
