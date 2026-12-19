"""Verificação visual local do quadro do Atlas. Requer Playwright e Edge."""
import json
import os
import tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
URL = os.environ.get('ROTA_TEST_URL', 'http://127.0.0.1:8765')
EDGE = os.environ.get('EDGE_PATH', r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe')
OUT = Path(os.environ.get('ROTA_VISUAL_OUT', str(ROOT / 'artifacts/atlas-direcao-visual')))
OUT.mkdir(parents=True, exist_ok=True)

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=EDGE, headless=True)
    context = browser.new_context(viewport={'width': 390, 'height': 844}, reduced_motion='reduce')
    page = context.new_page()
    page.set_default_timeout(10000)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(URL + '/#atlas', wait_until='domcontentloaded')
    page.get_by_role('button', name='Importar material').wait_for()
    page.screenshot(path=str(OUT / 'vazio.png'))
    page.goto(URL + '/#estudos')
    fixtures = ROOT / 'test/fixtures/activities'
    page.locator('#deck-file').set_input_files([str(fixtures / f) for f in (
        'pi-exemplo.arena-activity.json', 'simulado-exemplo.arena-activity.json',
        'mini-exemplo.arena-activity.json')])
    page.get_by_role('button', name='Salvar selecionados').click()
    page.get_by_role('heading', name='Resultado da importação').wait_for()
    page.get_by_role('button', name='Fechar', exact=True).click()
    page.goto(URL + '/#atlas')
    page.get_by_role('heading', name='Prática intercalada de Matemática').wait_for()
    for width, height in [(390, 844), (900, 844), (1440, 900), (320, 844)]:
        page.set_viewport_size({'width': width, 'height': height})
        if width == 320:
            page.evaluate("document.documentElement.style.fontSize='200%'")
        page.evaluate('document.fonts.ready')
        page.screenshot(path=str(OUT / f'mapa-{width}.png'), full_page=True)
        nodes = page.locator('.study-destination')
        assert nodes.count() == 4
        assert nodes.all_text_contents()[1].startswith('Simulados')
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        for node in nodes.all():
            node.scroll_into_view_if_needed()
            assert node.evaluate("""el => {
              const r=el.getBoundingClientRect();
              return r.width>=44 && r.height>=44 &&
                el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
            }""")
        page.evaluate("document.documentElement.style.fontSize=''")
    page.set_viewport_size({'width': 1440, 'height': 900})
    for method in ('pratica-intercalada', 'simulados', 'mini-simulados', 'flashcards'):
        page.locator(f'.study-destination[href="#estudos/{method}"]').click()
        page.wait_for_function(f"location.hash === '#estudos/{method}'")
        page.go_back()
        page.locator('.study-destination').first.wait_for()
    page.locator('.study-destination').first.focus()
    page.keyboard.press('Enter')
    page.wait_for_function("location.hash === '#estudos/pratica-intercalada'")
    page.go_back()
    page.goto(URL + '/#estudos/pratica-intercalada')
    page.screenshot(path=str(OUT / 'lista.png'), full_page=True)
    page.goto(URL + '/#atlas/ajustes')
    page.screenshot(path=str(OUT / 'ajustes.png'), full_page=True)
    page.get_by_role('link', name='Voltar', exact=True).click()
    page.wait_for_function("location.hash === '#atlas'")
    page.get_by_role('link', name='Nível 1').click()
    page.wait_for_function("location.hash === '#nivel'")
    page.go_back()
    page.get_by_role('link', name='Preparar prática').click()
    page.get_by_role('button', name='Iniciar atividade').click()
    page.get_by_role('button', name='Iniciar', exact=True).click()
    page.wait_for_function("location.hash.startsWith('#atividade-sessao/')")
    page.evaluate("location.hash='#atlas'")
    page.get_by_role('link', name='Continuar', exact=True).click()
    page.wait_for_function("location.hash.startsWith('#atividade-sessao/')")
    page.go_back()
    page.get_by_role('link', name='Continuar', exact=True).wait_for()
    page.evaluate('navigator.serviceWorker.ready')
    context.set_offline(True)
    page.reload(wait_until='domcontentloaded')
    page.locator('.study-destination').first.wait_for()
    page.evaluate('document.fonts.ready')
    assert page.evaluate("document.fonts.check('16px \"Source Sans 3\"') && document.fonts.check('16px Baskervville')")
    assert not errors, errors
    context.close()
    long_context = browser.new_context(viewport={'width': 390, 'height': 844}, reduced_motion='reduce')
    long_page = long_context.new_page()
    long_page.goto(URL + '/#estudos')
    practice = json.loads((fixtures / 'pi-exemplo.arena-activity.json').read_text(encoding='utf8'))
    practice['title'] = 'Prática intercalada de Matemática com frações, conjuntos e problemas de raciocínio'
    long_page.locator('#deck-file').set_input_files({
        'name': 'pratica-longa.json', 'mimeType': 'application/json',
        'buffer': json.dumps(practice, ensure_ascii=False).encode('utf8')})
    long_page.get_by_role('button', name='Salvar selecionados').click()
    long_page.get_by_role('heading', name='Resultado da importação').wait_for()
    long_page.get_by_role('button', name='Fechar', exact=True).click()
    long_page.goto(URL + '/#atlas')
    long_page.get_by_role('heading', name=practice['title']).wait_for()
    long_page.screenshot(path=str(OUT / 'titulo-longo.png'), full_page=True)
    assert long_page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    long_context.close()
    browser.close()
print(f'Capturas em {OUT}')
