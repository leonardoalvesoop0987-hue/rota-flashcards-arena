"""Falhas controladas de arquivo e quota no worker real, em perfis separados."""
import functools
import json
import os
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1] / 'dist'
EDGE = os.environ.get('EDGE_PATH', r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe')
TARGET = '/poses/lume-1-guard.webp'

class Handler(SimpleHTTPRequestHandler):
    missing = False
    def log_message(self, *args):
        pass
    def do_GET(self):
        if self.missing and urlsplit(self.path).path == TARGET:
            self.send_error(404, 'Arquivo ausente na sonda')
        else:
            super().do_GET()

server = ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Handler, directory=str(ROOT)))
Thread(target=server.serve_forever, daemon=True).start()
url = f'http://127.0.0.1:{server.server_port}'
results = []
try:
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=EDGE, headless=True)
        for fault in ['missing', 'quota']:
            Handler.missing = fault == 'missing'
            context = browser.new_context(viewport={'width':390,'height':844})
            page = context.new_page()
            page.goto(url+'/#inicio')
            page.evaluate('navigator.serviceWorker.ready')
            page.wait_for_function('!!navigator.serviceWorker.controller')
            page.locator('[data-act="city-demo"]').click()
            page.locator('[data-act="choose"]').first.click()
            page.locator('[data-act="grade"]').first.wait_for()
            if fault == 'quota':
                worker = context.service_workers[0]
                worker.evaluate("""() => {
                  const put=Cache.prototype.put;
                  Cache.prototype.put=function(request,...args){
                    const url=typeof request==='string'?request:request.url;
                    if(url.includes('/poses/lume-1-guard.webp'))
                      return Promise.reject(new DOMException('Quota simulada','QuotaExceededError'));
                    return put.call(this,request,...args);
                  };
                }""")
            page.goto(url+'/#personagens/lume')
            page.locator('[data-act="atlas-offline-pack"]').click()
            message = page.get_by_text('Preparação parcial', exact=False)
            message.wait_for(timeout=120000)
            text = message.inner_text()
            cached = page.evaluate("""async () => {
              const c=await caches.open('rota-flashcards-assets-v1');
              const keys=await c.keys();return keys.map(k=>new URL(k.url).pathname)
                .filter(p=>p.startsWith('/poses/lume-')||p.startsWith('/atlas/lume-'));
            }""")
            assert len(cached)>0 and TARGET not in cached, (fault, text, cached)
            context.set_offline(True)
            page.goto(url+'/#atlas/estudo')
            page.locator('[data-act="grade"]').first.click()
            page.locator('.arena-session').wait_for()
            results.append({'fault':fault,'message':text,'cached_files':len(cached),'study_resumed':True})
            context.close()
        print(json.dumps({'browser':browser.version,'results':results},ensure_ascii=False))
        browser.close()
finally:
    server.shutdown()
