"""Treino offline com pack instalado e universo alterado durante a sessão."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
url = os.environ.get('ROTA_TEST_URL', 'http://127.0.0.1:8765')
edge = os.environ.get('EDGE_PATH', r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe')

with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=edge, headless=True)
    context = browser.new_context(viewport={'width': 390, 'height': 800})
    page = context.new_page()
    page.goto(url)
    page.evaluate('navigator.serviceWorker.ready')
    page.wait_for_function('!!navigator.serviceWorker.controller')
    result = page.evaluate("""async () => {
      const reg=await navigator.serviceWorker.ready;
      return await new Promise((resolve,reject)=>{
        const channel=new MessageChannel();
        const timer=setTimeout(()=>reject(Error('Tempo excedido')),180000);
        channel.port1.onmessage=({data})=>{
          if(data.done||data.error){clearTimeout(timer);channel.port1.close();data.error?reject(Error(data.error)):resolve(data);}
        };
        reg.active.postMessage({action:'download-pack',pack:'operacao'},[channel.port2]);
      });
    }""")
    assert result['done']
    page.goto(url + '/#atlas/ajustes')
    page.locator('#rpg-universe').select_option('operacao')
    page.wait_for_function("document.querySelector('#save-status').hidden")
    page.evaluate("location.hash='estudos'")
    page.locator('#deck-file').set_input_files(str(root / 'test/fixtures/deck-exemplo.json'))
    page.get_by_role('button', name='Salvar selecionados').click()
    page.get_by_role('heading', name='Resultado da importação').wait_for()
    page.get_by_role('button', name='Fechar', exact=True).click()
    page.evaluate("location.hash='atlas/baralhos'")
    page.locator('[data-act="start"]').first.click()
    page.locator('.ax-fight-hero').wait_for()
    page.evaluate("location.hash='atlas/ajustes'")
    page.locator('#rpg-universe').select_option('fiscal')
    page.wait_for_function("document.querySelector('#save-status').hidden")
    page.evaluate("location.hash='atlas/estudo'")
    page.locator('.ax-fight-hero').wait_for()
    context.set_offline(True)
    page.reload(wait_until='domcontentloaded')
    for image in page.locator('.ax-fight-hero, .study-enemy-art img').all():
        image.evaluate('(img) => img.decode()')
        assert image.evaluate('(img) => img.naturalWidth > 0')
    assert '/universes/operacao/' in page.locator('.ax-fight-hero').get_attribute('src')
    page.locator('[data-act="choose"]').first.click()
    page.locator('.arena-feedback').wait_for()
    recall = page.locator('[data-act="recall"]')
    if recall.count():
        recall.first.click()
    page.locator('[data-act="grade"]').first.click()
    page.locator('#question').wait_for()
    browser.close()
    print('Treino offline retomado com o universo do encontro preservado.')
