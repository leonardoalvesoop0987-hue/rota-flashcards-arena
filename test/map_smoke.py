"""Inspeção dos três universos em telas estreita e larga, com perfil descartável."""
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
    for pack in ['operacao', 'fiscal', 'aurora']:
        page.goto(url + '/#atlas/ajustes')
        page.locator('#rpg-universe').select_option(pack)
        page.wait_for_function("document.querySelector('#save-status').hidden")
        for width, height in [(390, 800), (360, 740), (1440, 900)]:
            page.set_viewport_size({'width': width, 'height': height})
            page.goto(url + '/#atlas')
            page.locator('.ax-shell').wait_for()
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
            if pack != 'aurora':
                assert page.evaluate('''() => {
                  const foot=document.querySelector('.ax-map-foot').getBoundingClientRect();
                  return [...document.querySelectorAll('.ax-landmark')].every(el=>{
                    const r=el.getBoundingClientRect();return r.bottom<=foot.top||r.top>=foot.bottom||r.right<=foot.left||r.left>=foot.right;
                  });
                }''')
            page.screenshot(path=str(out / f'mapa-{pack}-{width}.png'))
            for index in range(7):
                node=page.locator('.ax-landmark').nth(index)
                target=node.get_attribute('href')
                for child in [node.locator(':scope > :first-child'),node.locator('strong')]:
                    child.scroll_into_view_if_needed()
                    assert child.evaluate('''el => {
                      const r=el.getBoundingClientRect();
                      return el.closest('a').contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
                    }''')
                    child.click()
                    page.wait_for_function('(target) => location.hash===target',arg=target)
                    page.go_back()
                    page.locator('.ax-landmark').nth(index).wait_for()
    browser.close()
print('Mapas capturados em', out)
