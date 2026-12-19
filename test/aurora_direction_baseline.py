"""Captura a versão anterior em memória, sem alterar o checkout."""
import os
import subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
OUT = Path(os.environ.get('ROTA_VISUAL_OUT', str(ROOT / 'artifacts/atlas-direcao-visual')))
OUT.mkdir(parents=True, exist_ok=True)
URL = os.environ.get('ROTA_TEST_URL', 'http://127.0.0.1:8765')
EDGE = os.environ.get('EDGE_PATH', r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe')
html = (ROOT / 'dist/index.html').read_text(encoding='utf8')
for name in ('src/atlas/views.js', 'src/atlas/city-views.js'):
    current = (ROOT / name).read_text(encoding='utf8')
    previous = subprocess.check_output(['git', 'show', '67f3ea5:' + name], cwd=ROOT).decode('utf8').replace('\r\n', '\n')
    assert current in html, name
    html = html.replace(current, previous, 1)
styles = (ROOT / 'src/atlas/aurora.css').read_text(encoding='utf8')
assert styles in html
html = html.replace(styles, '', 1)

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=EDGE, headless=True)
    context = browser.new_context(viewport={'width': 1440, 'height': 900}, service_workers='block', reduced_motion='reduce')
    def serve_baseline(route):
        if route.request.resource_type == 'document':
            route.fulfill(status=200, content_type='text/html; charset=utf-8', body=html)
        else:
            route.continue_()
    context.route(URL + '/**', serve_baseline)
    page = context.new_page()
    page.goto(URL + '/#estudos')
    fixtures = ROOT / 'test/fixtures/activities'
    page.locator('#deck-file').set_input_files([str(fixtures / f) for f in (
        'pi-exemplo.arena-activity.json', 'simulado-exemplo.arena-activity.json',
        'mini-exemplo.arena-activity.json')])
    page.get_by_role('button', name='Salvar selecionados').click()
    page.get_by_role('heading', name='Resultado da importação').wait_for()
    page.get_by_role('button', name='Fechar', exact=True).click()
    page.goto(URL + '/#atlas')
    page.locator('.study-destination').first.wait_for()
    page.evaluate('document.fonts.ready')
    page.screenshot(path=str(OUT / 'antes-mapa-1440.png'), full_page=True)
    page.goto(URL + '/#estudos/pratica-intercalada')
    page.get_by_role('heading', name='Prática intercalada', exact=True).wait_for()
    page.screenshot(path=str(OUT / 'antes-lista.png'), full_page=True)
    browser.close()
