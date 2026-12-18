"""Foco da câmera e continuação por disciplina em Chromium."""
import json
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

URL = os.environ.get('ROTA_TEST_URL', 'http://127.0.0.1:8765')
EDGE = os.environ.get('EDGE_PATH', r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe')
OUT = Path(os.environ.get('ROTA_EVIDENCE_DIR', 'docs/rpg/upgrade/evidencias'))

def deck(key, subject, size):
    return {'format':'rota-flashcards.deck','schemaVersion':1,'deckId':key,'revision':1,
            'title':subject,'subject':subject,'source':'Teste',
            'cards':[{'id':'c'+str(i),'module':'Módulo','topic':'Tópico','kind':'Aplicação',
                      'prompt':subject+' questão '+str(i),'answer':'A','source':'Teste',
                      'options':['A','B'],'correct':0} for i in range(size)]}

def finish(page):
    page.locator('[data-act="choose"][data-value="0"]').click()
    page.locator('[data-act="grade"]').first.click()

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=EDGE, headless=True)
    page = browser.new_page(viewport={'width':1280,'height':720}, reduced_motion='reduce')
    page.goto(URL+'/#atlas')
    page.locator('[data-camera="expand"]').click()
    scene = page.locator('.camera-expanded')
    assert scene.get_attribute('role') == 'dialog'
    scene.locator('[data-camera="center"]').focus()
    page.keyboard.press('Tab')
    assert page.evaluate("document.activeElement.matches('.camera-viewport')")
    page.keyboard.press('Shift+Tab')
    assert page.evaluate("document.activeElement.matches('[data-camera=center]')")
    page.keyboard.press('Escape')
    assert not scene.count()
    assert page.evaluate("document.activeElement.matches('[data-camera=expand]')")
    page.locator('[data-camera="expand"]').click()
    page.locator('[data-camera="in"]').click()
    scene.locator('.city-node').first.focus()
    page.keyboard.press('Enter')
    page.locator('dialog[open]').wait_for()
    page.keyboard.press('Escape')
    assert not page.locator('dialog[open]').count() and scene.count()
    OUT.mkdir(parents=True, exist_ok=True)
    page.screenshot(path=str(OUT/'residual-camera-teclado.jpg'), type='jpeg', quality=80)
    page.keyboard.press('Escape')
    assert not scene.count()

    page.goto(URL+'/#inicio')
    docs = [deck('vale-teste','Contabilidade Pública',1),deck('direito-teste','Direito',21)]
    page.locator('#deck-file').set_input_files([
        {'name':d['deckId']+'.json','mimeType':'application/json','buffer':json.dumps(d).encode()} for d in docs])
    page.get_by_role('button',name='Salvar selecionados').click()
    page.get_by_text('2 salvos',exact=False).wait_for()
    page.keyboard.press('Escape')
    page.goto(URL+'/#inicio')
    page.locator('[data-act="city-scope"]').click()
    page.locator('[data-act="city-scope-start"][data-value="direito"]').click()
    for _ in range(20):
        assert 'Direito questão' in page.locator('.arena-session').inner_text()
        finish(page)
    page.get_by_role('button',name='Continuar em Direito').click()
    assert 'Direito questão' in page.locator('.arena-session').inner_text()
    finish(page)
    page.get_by_role('button',name='Continuar em Direito').click()
    page.get_by_role('button',name='Abrir fila geral').wait_for()
    page.keyboard.press('Escape')
    page.goto(URL+'/#inicio')
    page.locator('[data-act="city-scope"]').click()
    page.locator('[data-act="city-scope-start"][data-value="contabilidade publica"]').click()
    assert 'Contabilidade Pública questão' in page.locator('.arena-session').inner_text()
    finish(page)
    page.get_by_role('button',name='Continuar em Contabilidade Pública').wait_for()
    print(json.dumps({'browser':browser.version,'camera':'Tab, Shift+Tab, Escape e diálogo','scope':'Direito e Contabilidade Pública',
                      'continuation':'Direito após 20 cartões','exhaustion':'fila geral oferecida'},ensure_ascii=False))
    browser.close()
