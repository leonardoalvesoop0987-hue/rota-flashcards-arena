"""Verifica a arena visual da prática intercalada no navegador."""
import functools
import json
import os
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
fixture = root / 'test/fixtures/activities/pi-exemplo.arena-activity.json'
document = json.loads(fixture.read_text(encoding='utf-8'))


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


server = ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(QuietHandler, directory=str(root / 'dist')))
Thread(target=server.serve_forever, daemon=True).start()
base = f'http://127.0.0.1:{server.server_port}'

try:
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(headless=True)
        for width, pack, experience in [(390, 'fiscal', 'full'), (1280, 'operacao', 'full'),
                                        (390, 'fiscal', 'conventional')]:
            context = browser.new_context(viewport={'width': width, 'height': 800},
                                          is_mobile=width < 760, has_touch=width < 760,
                                          service_workers='block')
            page = context.new_page()
            errors = []
            page.on('pageerror', lambda error: errors.append(str(error)))
            page.goto(base + '/#atlas/ajustes')
            page.locator('#rpg-universe').select_option(pack)
            page.wait_for_function('document.querySelector("#save-status").hidden')
            page.goto(base + '/#estudos')
            page.locator('#deck-file').set_input_files(str(fixture))
            page.get_by_role('button', name='Salvar selecionados').click()
            page.get_by_role('button', name='Fechar', exact=True).click()
            page.locator('[data-act-card][data-type="pratica_intercalada"] a').first.click()
            page.locator('#act-experience').select_option(experience)
            page.get_by_role('button', name='Iniciar atividade').click()
            page.get_by_role('button', name='Iniciar', exact=True).click()
            if experience == 'full':
                scene = page.locator('.act-battle-stage .ax-duel-study')
                scene.wait_for()
                for image in [scene.locator('.ax-fight-hero'), scene.locator('.study-enemy-art img')]:
                    image.evaluate('img => img.decode()')
                    assert image.evaluate('img => img.naturalWidth > 0')
                page.locator('.rpg-combat-note summary').click()
                page.get_by_role('button', name='Defesa', exact=True).click()
                page.wait_for_function('document.querySelector(".rpg-combat-note summary").textContent.includes("Defesa")')
                if os.environ.get('ROTA_BATTLE_SCREEN') and width == 390:
                    page.screenshot(path=os.environ['ROTA_BATTLE_SCREEN'])
            else:
                assert page.locator('.act-battle-stage').count() == 0
            first = document['questions'][0]
            page.locator('[name="act-choice"][value="' + first['answerKey'] + '"]').check()
            page.get_by_role('button', name='Confirmar e corrigir').click()
            page.locator('.act-feedback').wait_for()
            if experience == 'full':
                page.locator('.study-impact').wait_for(timeout=5000)
                assert page.locator('.act-battle-hud').is_visible()
            page.get_by_role('button', name='Próxima questão').click()
            page.get_by_role('button', name='Confirmar e corrigir').wait_for()
            page.reload()
            page.get_by_role('button', name='Confirmar e corrigir').wait_for()
            assert not errors, errors
            context.close()
        browser.close()
        print('Arena, imagens, ações e retomada verificadas na prática intercalada.')
finally:
    server.shutdown()
