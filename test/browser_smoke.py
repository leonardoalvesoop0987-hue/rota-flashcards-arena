"""Smoke da PWA. Requer Python Playwright e Edge instalado. Execute após o build."""
import argparse
import json
import os
from pathlib import Path
import re
import tempfile
from playwright.sync_api import sync_playwright

parser = argparse.ArgumentParser()
parser.add_argument('--url', default='http://127.0.0.1:8765')
parser.add_argument('--large', action='store_true')
args = parser.parse_args()
root = Path(__file__).resolve().parents[1]
out = Path(tempfile.gettempdir()) / 'rota-arena-smoke'
out.mkdir(exist_ok=True)
edge = os.environ.get('EDGE_PATH', r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe')

with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=edge, headless=True)
    context = browser.new_context(viewport={'width': 390, 'height': 844}, accept_downloads=True)
    page = context.new_page()
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(args.url, wait_until='networkidle')
    page.goto(args.url + '/#estudos')
    page.locator('#deck-file').set_input_files([
        str(root / 'test/fixtures/deck-exemplo.json'),
        str(root / 'test/fixtures/deck-cinco.flashcards.json'),
        *[str(root / f'test/fixtures/activities/{kind}-exemplo.arena-activity.json') for kind in ['simulado', 'mini', 'pi']]
    ])
    page.get_by_role('button', name='Salvar selecionados').click()
    page.get_by_role('heading', name='Resultado da importação').wait_for()
    page.get_by_role('button', name='Fechar', exact=True).click()
    page.locator('[data-act-card]').first.wait_for()
    assert page.locator('[data-act-card]').count() == 3
    conflicting = json.loads((root / 'test/fixtures/deck-exemplo.json').read_text(encoding='utf-8'))
    conflicting['title'] += ' revisado'
    page.locator('#deck-file').set_input_files({'name':'conflito.json','mimeType':'application/json',
                                                'buffer':json.dumps(conflicting).encode()})
    page.locator('[data-batch-copy]').check()
    page.get_by_role('button', name='Salvar selecionados').click()
    page.get_by_role('heading', name='Resultado da importação').wait_for()
    assert '1 salvos' in page.locator('#dialog').inner_text()
    page.get_by_role('button', name='Fechar', exact=True).click()
    page.screenshot(path=str(out / 'estudos-mobile.png'), full_page=True)
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    page.locator('[data-act-card][data-type="simulado"] a').first.click()
    page.locator('#act-experience').select_option('conventional')
    page.get_by_role('button', name='Iniciar atividade').click()
    page.get_by_role('button', name='Iniciar', exact=True).click()
    page.locator('[name="act-choice"]').first.check()
    page.locator('[data-act="act-nav"]').first.wait_for()
    page.wait_for_function("document.querySelector('#save-status').hidden")
    page.screenshot(path=str(out / 'prova-mobile.png'), full_page=True)
    page.get_by_role('button', name=re.compile('Entregar prova')).click()
    page.get_by_role('button', name='Entregar', exact=True).click()
    page.get_by_role('heading', name='Resultado da atividade').wait_for()
    page.goto(args.url + '/#estudos')
    page.locator('#deck-file').set_input_files([
        str(root / f'test/fixtures/conversion/{kind}.arena-activity.json')
        for kind in ['com-gabarito', 'sem-gabarito']
    ])
    page.get_by_role('button', name='Salvar selecionados').click()
    page.get_by_role('heading', name='Resultado da importação').wait_for()
    page.get_by_role('button', name='Fechar', exact=True).click()
    page.locator('[data-act-card]').filter(has_text='Amostra com-gabarito').locator('a').first.click()
    page.locator('#act-experience').select_option('conventional')
    page.get_by_role('button', name='Iniciar atividade').click()
    page.get_by_role('button', name='Iniciar', exact=True).click()
    page.locator('[name="act-choice"]').first.check()
    page.get_by_role('button', name='Confirmar e corrigir').click()
    page.get_by_role('button', name='Próxima questão').click()
    page.get_by_role('button', name='Ampliar imagem').wait_for()
    context.set_offline(True)
    page.get_by_role('button', name='Ampliar imagem').click()
    page.get_by_role('button', name='Ampliar', exact=True).click()
    assert page.locator('#zoom-level').inner_text() == '150%'
    page.screenshot(path=str(out / 'imagem-offline.png'))
    page.get_by_role('button', name='Fechar', exact=True).click()
    context.set_offline(False)
    page.goto(args.url + '/#estudos')
    page.locator('[data-act-card]').filter(has_text='Amostra sem-gabarito').locator('a').first.click()
    assert page.get_by_role('button', name='Iniciar atividade').is_disabled()
    page.goto(args.url + '/#ajustes')
    backup_button = page.locator('[data-act="backup"]').first
    with page.expect_download() as download:
        backup_button.click()
    small = out / 'small.backup.json'
    download.value.save_as(str(small))
    page.locator('#backup-file').set_input_files(str(small))
    page.get_by_role('heading', name='Restaurar backup').wait_for()
    page.get_by_role('button', name='Restaurar', exact=True).click()
    page.wait_for_function("!document.querySelector('#dialog').open")
    if args.large:
        raw = json.loads(small.read_text(encoding='utf-8'))
        large = page.evaluate('''async raw => {
          raw.data.decks[0].deck.source = 'x'.repeat(44045247);
          delete raw.checksum;
          const bytes = new TextEncoder().encode(JSON.stringify(raw));
          const hash = await crypto.subtle.digest('SHA-256', bytes);
          raw.checksum = [...new Uint8Array(hash)].map(n=>n.toString(16).padStart(2,'0')).join('');
          return JSON.stringify(raw);
        }''', raw)
        page.locator('#backup-file').set_input_files({'name':'large.backup.json','mimeType':'application/json','buffer':large.encode()})
        page.get_by_role('heading', name='Restaurar backup').wait_for(timeout=120000)
        if page.locator('[name="restore-economy"]').count():
            page.locator('[name="restore-economy"][value="incoming"]').check()
        page.get_by_role('button', name='Restaurar', exact=True).click()
        page.wait_for_function("!document.querySelector('#dialog').open", timeout=120000)
        page.goto(args.url + '/#ajustes')
        with page.expect_download(timeout=120000) as download:
            page.locator('[data-act="backup"]').first.click()
        large_file = out / 'large-roundtrip.backup.json'
        download.value.save_as(str(large_file))
        assert large_file.stat().st_size > 40 * 1024 * 1024
        print('Backup grande restaurado e exportado:', large_file.stat().st_size, 'bytes')
    page.set_viewport_size({'width': 1440, 'height': 900})
    page.goto(args.url + '/#atlas')
    page.screenshot(path=str(out / 'mapa-desktop.png'), full_page=True)
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    assert not errors, errors
    print('Smoke concluído. Capturas:', out)
    browser.close()
