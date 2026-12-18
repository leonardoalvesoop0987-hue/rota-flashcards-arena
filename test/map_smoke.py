"""Inspeção do mapa do Aurora em telas estreita e larga, com perfil descartável."""
import os
from pathlib import Path
import tempfile

from playwright.sync_api import sync_playwright

url = os.environ.get('ROTA_TEST_URL', 'http://127.0.0.1:8765')
edge = os.environ.get('EDGE_PATH', r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe')
out = Path(tempfile.gettempdir()) / 'rota-arena-smoke'
out.mkdir(exist_ok=True)
with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=edge, headless=True)
    page = browser.new_page(viewport={'width': 390, 'height': 844})
    page.goto(url, wait_until='networkidle')
    for width, height in [(390, 800), (360, 740), (1440, 900)]:
        page.set_viewport_size({'width': width, 'height': height})
        page.goto(url + '/#mapa/vale')
        page.locator('.ax-shell').wait_for()
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        page.screenshot(path=str(out / f'mapa-aurora-{width}.png'))
        for index in range(7):
            node=page.locator('.ax-landmark').nth(index)
            target=node.get_attribute('href')
            for child in [node.locator(':scope > :first-child'),node.locator('strong')]:
                child.evaluate("el => el.scrollIntoView({block:'center',inline:'center'})")
                assert child.evaluate('''el => {
                  const r=el.getBoundingClientRect();
                  return el.closest('a').contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
                }'''), (width, index)
                child.click()
                page.locator('dialog[open] [data-act="city-go"]').click()
                page.wait_for_function("(target) => location.hash===target || location.hash==='#atlas/'+target.slice(1)",arg=target)
                page.go_back()
                page.locator('.ax-landmark').nth(index).wait_for()
    browser.close()
print('Mapas capturados em', out)
