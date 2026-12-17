"""Confere a separação do painel com um perfil local preenchido. Execute em cada build."""
import argparse
import os
from pathlib import Path

from playwright.sync_api import sync_playwright

parser = argparse.ArgumentParser()
parser.add_argument('--url', default='http://127.0.0.1:8765')
parser.add_argument('--preview', action='store_true')
args = parser.parse_args()
root = Path(__file__).resolve().parents[1]
edge = os.environ.get('EDGE_PATH', r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe')

with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=edge, headless=True)
    context = browser.new_context(viewport={'width': 390, 'height': 844})
    page = context.new_page()
    page.goto(args.url, wait_until='networkidle')
    page.goto(args.url + '/#estudos')
    page.locator('#deck-file').set_input_files(str(root / 'test/fixtures/deck-exemplo.json'))
    page.get_by_role('button', name='Salvar selecionados').click()
    page.get_by_role('heading', name='Resultado da importação').wait_for()
    page.get_by_role('button', name='Fechar', exact=True).click()

    def stored_profile():
        return page.evaluate('''async () => {
          const db = await new Promise((resolve,reject) => {
            const r=indexedDB.open('rota-flashcards',2); r.onsuccess=()=>resolve(r.result); r.onerror=()=>reject(r.error);
          });
          try {
            return await new Promise((resolve,reject)=>{
              const tx=db.transaction(['profile','atlasMeta']), values=[];
              for(const [i,store,key] of [[0,'profile','data'],[1,'atlasMeta','state']]){
                const r=tx.objectStore(store).get(key);r.onsuccess=()=>{values[i]=r.result;};
              }
              tx.oncomplete=()=>resolve(JSON.stringify(values));tx.onabort=()=>reject(tx.error);
            });
          } finally { db.close(); }
        }''')

    before = stored_profile()
    page.goto(args.url + '/#teste-atlas')
    if not args.preview:
        assert page.get_by_role('heading', name='Painel de teste').count() == 0
        print('Build normal bloqueou o painel.')
    else:
        page.get_by_role('button', name='Iniciar simulação').click()
        page.get_by_text('SIMULAÇÃO ATIVA').wait_for()
        page.get_by_role('button', name='Avançar 1 dia').click()
        page.goto(args.url + '/#atlas/ajustes')
        page.locator('[data-act="backup"]').first.click()
        page.get_by_text('Saia da simulação para exportar o progresso real.').wait_for()
        page.locator('#backup-file').set_input_files({'name':'teste.backup.json','mimeType':'application/json','buffer':b'{}'})
        page.get_by_text('Saia da simulação para restaurar um backup.').wait_for()
        page.goto(args.url + '/#estudos')
        page.locator('#deck-file').set_input_files(str(root / 'test/fixtures/activities/mini-exemplo.arena-activity.json'))
        page.get_by_role('button', name='Salvar selecionados').click()
        page.get_by_role('heading', name='Resultado da importação').wait_for()
        page.get_by_role('button', name='Fechar', exact=True).click()
        assert stored_profile() == before
        page.goto(args.url + '/#teste-atlas')
        page.get_by_role('button', name='Zerar dados de teste e sair').click()
        assert stored_profile() == before
        page.goto(args.url + '/#teste-atlas')
        page.get_by_role('button', name='Iniciar simulação').click()
        page.reload(wait_until='networkidle')
        page.get_by_role('button', name='Iniciar simulação').wait_for()
        assert stored_profile() == before
        print('Preview preservou o perfil real após edição, importação, saída e recarga.')
    browser.close()
