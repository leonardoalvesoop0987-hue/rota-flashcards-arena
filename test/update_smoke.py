"""Testa dois builds locais com sessão ativa e packs completo/parcial. Requer servidor de dist/.

Inicie com o build normal. O teste gera Preview e restaura o build normal ao sair.
"""
import os
from pathlib import Path
import subprocess
import time

from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
url = os.environ.get('ROTA_TEST_URL', 'http://127.0.0.1:8765')
edge = os.environ.get('EDGE_PATH', r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe')


def build(preview):
    env = os.environ.copy()
    env['ROTA_PREVIEW'] = '1' if preview else ''
    subprocess.run(['rtk', 'proxy', 'npm', 'run', 'build'], cwd=root, env=env, check=True)


def pack_message(page, action, pack, cancel=False):
    return page.evaluate('''async ({action,pack,cancel}) => {
      const reg=await navigator.serviceWorker.ready;
      return await new Promise((resolve,reject)=>{
        const channel=new MessageChannel(), timer=setTimeout(()=>reject(Error('Tempo do pack excedido')),180000);
        channel.port1.onmessage=event=>{
          const v=event.data;
          if(cancel&&v.current&&!v.done)channel.port1.postMessage({action:'cancel'});
          if(v.done||v.error){clearTimeout(timer);channel.port1.close();v.error?reject(Error(v.error)):resolve(v);}
        };
        reg.active.postMessage({action,pack},[channel.port2]);
      });
    }''', {'action': action, 'pack': pack, 'cancel': cancel})


try:
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=edge, headless=True)
        context = browser.new_context()
        page = context.new_page()
        page.goto(url, wait_until='networkidle')
        page.evaluate('navigator.serviceWorker.ready')
        page.wait_for_function('!!navigator.serviceWorker.controller')
        page.goto(url + '/#estudos')
        page.locator('#deck-file').set_input_files(str(root / 'test/fixtures/activities/mini-exemplo.arena-activity.json'))
        page.get_by_role('button', name='Salvar selecionados').click()
        page.get_by_role('heading', name='Resultado da importação').wait_for()
        page.get_by_role('button', name='Fechar', exact=True).click()
        page.locator('[data-act-card]').first.locator('a').first.click()
        page.locator('#act-experience').select_option('conventional')
        page.get_by_role('button', name='Iniciar atividade').click()
        page.get_by_role('button', name='Iniciar', exact=True).click()
        page.locator('[name="act-choice"]').first.check()
        page.wait_for_function("document.querySelector('#save-status').hidden")
        session_url = page.url
        keeper = context.new_page()
        keeper.goto(url)
        full = pack_message(page, 'download-pack', 'operacao')
        assert full['done']
        before = pack_message(page, 'pack-info', 'operacao')
        assert before['cached'] == before['total'] and before['pinned']
        partial = pack_message(page, 'download-pack', 'fiscal', cancel=True)
        assert partial.get('cancelled')
        part_info = pack_message(page, 'pack-info', 'fiscal')
        assert 0 < part_info['cached'] < part_info['total'] and part_info['pinned']
        page.evaluate("""() => navigator.serviceWorker.addEventListener(
            'controllerchange',()=>window.updated=true,{once:true})""")
        build(True)
        page.evaluate('navigator.serviceWorker.getRegistration().then(r=>r.update())')
        page.wait_for_function('window.updated === true', timeout=120000)
        page.wait_for_function('navigator.serviceWorker.getRegistration().then(r=>r.active?.state==="activated")')
        context.set_offline(True)
        page.reload(wait_until='domcontentloaded')
        assert page.url == session_url
        assert page.locator('[name="act-choice"]').first.is_checked()
        assert pack_message(page, 'pack-info', 'operacao')['cached'] == before['total']
        context.set_offline(False)
        page.close()
        keeper.close()
        new = context.new_page()
        # A ativação pode conferir hashes antes de assumir clientes novos.
        deadline = time.monotonic() + 120
        while True:
            new.goto('about:blank')
            time.sleep(3)
            new.goto(url + '/#teste-atlas', wait_until='domcontentloaded')
            try:
                new.get_by_role('heading', name='Painel de teste').wait_for(timeout=5000)
                break
            except Exception:
                if time.monotonic() >= deadline:
                    raise
        assert pack_message(new, 'pack-info', 'operacao')['cached'] == before['total']
        assert pack_message(new, 'pack-info', 'fiscal')['cached'] == part_info['cached']
        assert pack_message(new, 'download-pack', 'fiscal')['done']
        context.set_offline(True)
        assert new.evaluate("fetch('universes/operacao/maps/scene-0-map.webp').then(r=>r.ok)")
        context.set_offline(False)
        new.goto(session_url)
        assert new.locator('[name="act-choice"]').first.is_checked()
        browser.close()
        print('Atualização local preservou sessão e packs; download parcial retomado.')
finally:
    build(False)
