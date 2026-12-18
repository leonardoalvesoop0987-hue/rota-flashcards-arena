"""Verifica a cidade e o mapa do Aurora no navegador a partir de dist/."""
import functools
import os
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
            page.goto(base + '/#atlas', wait_until='networkidle')
            scene = page.locator('.city-scene')
            scene.wait_for()
            assert page.locator('.city-node').count() == 6
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
            start = page.get_by_role('button', name='Experimentar baralho')
            assert start.is_visible()
            assert start.bounding_box()['height'] >= 44
            if screenshots and width == 390:
                Path(screenshots).mkdir(parents=True, exist_ok=True)
                page.screenshot(path=str(Path(screenshots) / 'cidade-aurora-390.png'))
            start.tap()
            page.locator('#question').wait_for()
            page.locator('.ax-fight-hero').evaluate('image => image.decode()')
            page.goto(base + '/#atlas/ajustes')
            assert page.locator('#rpg-universe').count() == 0
            assert 'Atlas da Aurora e estudo' in page.locator('main').inner_text()
            page.goto(base + '/#mapa/vale')
            page.locator('.ax-landmark').last.wait_for()
            assert page.locator('.ax-landmark').count() == 7
            assert not errors, errors
            context.close()
        desktop = browser.new_page(viewport={'width': 1440, 'height': 900})
        desktop.goto(base + '/#atlas')
        desktop.locator('.city-scene').wait_for()
        assert desktop.evaluate('document.documentElement.scrollWidth <= innerWidth')
        desktop.get_by_role('button', name='Academia Arcana').click()
        desktop.get_by_role('button', name='Abrir destino').click()
        desktop.wait_for_function("location.hash === '#atlas/baralhos'")
        browser.close()
    print('Cidade, acesso ao estudo e mapa do Aurora verificados em mobile e desktop.')
finally:
    server.shutdown()
