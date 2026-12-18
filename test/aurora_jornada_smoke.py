"""Percurso de duas disciplinas e retorno à missão do Vale."""
import json
import os
from pathlib import Path
import tempfile
from playwright.sync_api import sync_playwright

URL = os.environ.get('ROTA_TEST_URL', 'http://127.0.0.1:8765')
EDGE = os.environ.get('EDGE_PATH', r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe')
OUT = Path(tempfile.gettempdir()) / 'rota-aurora-finalizacao'
OUT.mkdir(exist_ok=True)

def document(id, subject):
    return {'format':'rota-flashcards.deck','schemaVersion':1,'deckId':id,'revision':1,
            'title':subject,'subject':subject,'source':'Teste',
            'cards':[{'id':'c1','module':'Módulo','topic':'Tópico','kind':'Aplicação',
                      'prompt':'Pergunta de '+subject,'answer':'A','source':'Teste',
                      'options':['A','B'],'correct':0}]}

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=EDGE, headless=True)
    page = browser.new_page(viewport={'width':390,'height':844}, reduced_motion='reduce')
    page.goto(URL + '/#inicio')
    files = [document('vale-teste','Contabilidade Pública'), document('direito-teste','Direito')]
    page.locator('#deck-file').set_input_files([
        {'name':d['deckId']+'.json','mimeType':'application/json','buffer':json.dumps(d).encode()} for d in files])
    page.get_by_role('button', name='Salvar selecionados').click()
    page.get_by_text('2 salvos', exact=False).wait_for()
    page.keyboard.press('Escape')
    page.goto(URL + '/#inicio')
    page.locator('[data-act="city-study"]').click()
    page.wait_for_function("location.hash === '#atlas/estudo'")
    for _ in range(2):
        page.locator('[data-act="choose"][data-value="null"]').click()
        page.locator('[data-act="grade"]').first.click()
    page.get_by_text('Sessão mista', exact=True).wait_for()
    page.screenshot(path=str(OUT / 'resultado-misto.png'), full_page=True)
    page.get_by_role('button', name='Revisar erros').click()
    page.locator('.arena-session').wait_for()
    page.goto(URL + '/#mapa/vale')
    page.locator('.ax-landmark').filter(has_text='Estudos').click()
    page.locator('dialog[open] [data-act="city-go"]').click()
    page.wait_for_function("location.hash.includes('territorio/vale-decks')")
    page.locator('[data-act="city-topic-preview"]').first.click()
    page.locator('[data-act="city-topic-start"]').click()
    if page.locator('dialog[open]').count():
        page.get_by_role('button', name='Iniciar treino').click()
    page.wait_for_function("location.hash === '#atlas/estudo'")
    page.locator('[data-act="choose"][data-value="0"]').click()
    page.locator('[data-act="grade"]').first.click()
    page.get_by_role('button', name='Voltar ao mapa').click()
    page.wait_for_function("location.hash === '#mapa/vale'")
    page.locator('.atlas-return-banner').wait_for()
    page.screenshot(path=str(OUT / 'retorno-vale.png'), full_page=True)
    page.locator('#atlas-territory-select').select_option('subject:direito')
    page.wait_for_function("location.hash.toLowerCase().includes('subject%3adireito')")
    page.locator('.ax-landmark').filter(has_text='Estudos').click()
    page.locator('dialog[open] [data-act="city-go"]').click()
    page.locator('[data-act="city-topic-preview"]').first.click()
    page.locator('[data-act="city-topic-start"]').click()
    page.locator('[data-act="choose"][data-value="0"]').click()
    page.locator('[data-act="grade"]').first.click()
    page.get_by_role('button', name='Voltar ao mapa').click()
    page.wait_for_function("location.hash.toLowerCase().includes('subject%3adireito')")
    page.locator('.atlas-return-banner').wait_for()
    browser.close()
print('Jornada mista, revisão e retorno ao Vale verificados em', OUT)
