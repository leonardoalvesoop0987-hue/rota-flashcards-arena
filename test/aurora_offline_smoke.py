"""Preparo, retomada e fallback offline em um perfil de navegador descartável."""
import os
from playwright.sync_api import sync_playwright

URL = os.environ.get('ROTA_TEST_URL', 'http://127.0.0.1:8765')
EDGE = os.environ.get('EDGE_PATH', r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe')

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=EDGE, headless=True)
    context = browser.new_context(viewport={'width': 390, 'height': 844})
    page = context.new_page()
    page.goto(URL + '/#inicio')
    page.evaluate('navigator.serviceWorker.ready')
    page.wait_for_function('!!navigator.serviceWorker.controller')
    page.locator('[data-act="city-demo"]').click()
    page.wait_for_function("location.hash === '#atlas/estudo'")
    page.locator('[data-act="choose"]').first.click()
    page.locator('[data-act="grade"]').first.wait_for()
    page.goto(URL + '/#personagens/rota')
    page.locator('[data-act="atlas-offline-pack"]').click()
    page.get_by_text('Pacote disponível offline', exact=False).wait_for(timeout=120000)
    page.goto(URL + '/#mapa/vale')
    page.locator('[data-act="atlas-offline-pack"]').click()
    page.get_by_text('Pacote disponível offline', exact=False).wait_for(timeout=120000)
    stats = page.evaluate("""async () => {
      const c=await caches.open('rota-flashcards-assets-v1');
      const keys=await c.keys();let bytes=0;
      for(const k of keys)bytes+=(await (await c.match(k)).arrayBuffer()).byteLength;
      return {files:keys.length,bytes};
    }""")
    assert stats['files'] > 0 and stats['bytes'] > 0
    context.set_offline(True)
    page.goto(URL + '/#atlas/estudo')
    page.locator('[data-act="grade"]').first.wait_for()
    page.locator('[data-act="grade"]').first.click()
    page.locator('.arena-session').wait_for()
    page.goto(URL + '/#personagens/lume')
    page.locator('[data-act="atlas-offline-pack"]').click()
    page.get_by_text('Preparação parcial', exact=False).wait_for(timeout=15000)
    page.goto(URL + '/#atlas/estudo')
    page.locator('.arena-session').wait_for()
    browser.close()
print('Preparo e retomada offline verificados. Cache adicional:', stats)
