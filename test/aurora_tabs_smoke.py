"""Duas abas, gravação recusada e retomada sem duplicar a resposta."""
import os
from playwright.sync_api import sync_playwright

URL = os.environ.get('ROTA_TEST_URL', 'http://127.0.0.1:8765')
EDGE = os.environ.get('EDGE_PATH', r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe')

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=EDGE, headless=True)
    context = browser.new_context(viewport={'width':390,'height':844}, reduced_motion='reduce')
    first = context.new_page()
    first.add_init_script("""(() => {
      const put=IDBObjectStore.prototype.put;
      IDBObjectStore.prototype.put=function(...args){
        if(window.failNextPut){window.failNextPut=false;throw new DOMException('Quota simulada','QuotaExceededError');}
        return put.apply(this,args);
      };
    })()""")
    first.goto(URL+'/#inicio')
    first.locator('[data-act="city-demo"]').click()
    first.locator('.arena-session').wait_for()
    second=context.new_page()
    second.goto(URL+'/#atlas/estudo')
    second.locator('[data-act="choose"]').first.wait_for()
    first.evaluate('window.failNextPut=true')
    first.locator('[data-act="choose"]').first.click()
    first.wait_for_function('window.failNextPut===false')
    first.locator('[data-act="choose"]').first.wait_for()
    first.locator('[data-act="choose"]').first.click()
    first.locator('[data-act="grade"]').first.wait_for()
    second.locator('[data-act="grade"]').first.wait_for()
    first.evaluate("document.querySelector('[data-act=grade]').click()")
    second.evaluate("document.querySelector('[data-act=grade]')?.click()")
    first.evaluate('rotaWaitForSave()')
    second.evaluate('rotaWaitForSave()')
    result=first.evaluate("""() => new Promise((resolve,reject)=>{
      const r=indexedDB.open('rota-flashcards');
      r.onsuccess=()=>{const db=r.result,t=db.transaction('profile'),q=t.objectStore('profile').get('data');
        q.onsuccess=()=>resolve(q.result);q.onerror=reject;t.oncomplete=()=>db.close();};
      r.onerror=reject;
    })""")
    assert len(result['attempts'])==1, len(result['attempts'])
    assert result['active']['pos']==1
    context.close()
    browser.close()
print('Abas concorrentes e recuperação de gravação verificadas.')
