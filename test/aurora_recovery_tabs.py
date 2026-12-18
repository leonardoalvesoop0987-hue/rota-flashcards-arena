"""Duas abas tentam concluir a mesma recuperação no IndexedDB real."""
import asyncio
import json
import os
from playwright.async_api import async_playwright

URL=os.environ.get('ROTA_TEST_URL','http://127.0.0.1:8765')
EDGE=os.environ.get('EDGE_PATH',r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe')

async def read_atlas(page):
    return await page.evaluate("""() => new Promise((resolve,reject)=>{
      const request=indexedDB.open('rota-flashcards',2);
      request.onerror=()=>reject(request.error);
      request.onsuccess=()=>{
        const db=request.result,tx=db.transaction('atlasMeta'),r=tx.objectStore('atlasMeta').get('state');
        r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);tx.oncomplete=()=>db.close();
      };
    })""")

async def main():
    async with async_playwright() as pw:
        browser=await pw.chromium.launch(executable_path=EDGE,headless=True)
        context=await browser.new_context()
        a=await context.new_page()
        await a.clock.install(time='2026-06-10T15:00:00Z')
        await a.goto(URL+'/#inicio')
        deck={'format':'rota-flashcards.deck','schemaVersion':1,'deckId':'recuperacao','revision':1,
              'title':'Recuperação','subject':'Direito','source':'Teste',
              'cards':[{'id':'c'+str(i),'module':'M','topic':'T','kind':'Aplicação','prompt':'Questão '+str(i),
                        'answer':'A','source':'Teste','options':['A','B'],'correct':0} for i in range(3)]}
        await a.locator('#deck-file').set_input_files({'name':'deck.json','mimeType':'application/json',
                                                     'buffer':json.dumps(deck).encode()})
        await a.get_by_role('button',name='Salvar selecionados').click()
        await a.get_by_text('1 salvos',exact=False).wait_for()
        await a.keyboard.press('Escape')
        await a.goto(URL+'/#inicio')
        await a.locator('[data-act="city-study"]').click()
        for _ in range(3):
            await a.locator('[data-act="choose"][data-value="1"]').click()
            await a.locator('[data-act="grade"]').first.click()
        await a.get_by_role('button',name='Continuar fila geral').wait_for()
        await a.clock.set_system_time('2026-06-11T15:00:00Z')
        await a.goto(URL+'/#inicio')
        await a.locator('[data-act="city-study"]').click()
        for _ in range(2):
            await a.locator('[data-act="choose"][data-value="0"]').click()
            await a.locator('[data-act="grade"]').first.click()
        await a.locator('[data-act="choose"][data-value="0"]').click()
        await a.locator('[data-act="grade"]').first.wait_for()
        b=await context.new_page()
        await b.clock.install(time='2026-06-11T15:00:00Z')
        await b.goto(URL+'/#atlas/estudo')
        await b.locator('[data-act="grade"]').first.wait_for()
        await asyncio.gather(a.locator('[data-act="grade"]').first.click(),
                             b.locator('[data-act="grade"]').first.click(),return_exceptions=True)
        await a.wait_for_function("location.hash.includes('resultado') || !document.querySelector('.arena-session')")
        atlas=await read_atlas(a)
        receipts=[(k,v) for k,v in atlas['rpg']['economy']['receipts'].items() if k.startswith('mission:recovery:')]
        assert len(receipts)==1 and receipts[0][1]['amount']['gold']==20, receipts
        assert len(atlas['recoveryEvidence'])==3, atlas['recoveryEvidence']
        await b.reload()
        again=await read_atlas(b)
        assert again['rpg']['economy']['receipts'][receipts[0][0]]==receipts[0][1]
        print(json.dumps({'browser':browser.version,'tabs':2,'recoveries':3,'recovery_receipts':1,'gold':20}))
        await browser.close()

asyncio.run(main())
