"""Verifica a passagem de uma PWA antiga para o mapa e a rolagem atuais."""
import functools
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
legacy = True


class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def do_GET(self):
        path = urlsplit(self.path).path
        if path in ('/', '/index.html', '/sw.js'):
            name = 'sw.js' if path == '/sw.js' else 'index.html'
            content = (root / 'dist' / name).read_bytes()
            if legacy and name == 'sw.js':
                content = content.replace(b'await self.skipWaiting();', b'')
            if legacy and name == 'index.html':
                content = content.replace(b'</head>', b'<meta name="legacy-test" content="1"></head>')
            self.send_response(200)
            self.send_header('Content-Type', 'application/javascript' if name == 'sw.js' else 'text/html; charset=utf-8')
            self.send_header('Cache-Control', 'no-cache')
            self.send_header('Content-Length', str(len(content)))
            self.end_headers()
            self.wfile.write(content)
        else:
            super().do_GET()


server = ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Handler, directory=str(root / 'dist')))
Thread(target=server.serve_forever, daemon=True).start()
base = f'http://127.0.0.1:{server.server_port}'

try:
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(headless=True)
        context = browser.new_context(viewport={'width': 390, 'height': 800}, is_mobile=True, has_touch=True)
        map_page = context.new_page()
        map_page.goto(base + '/#inicio')
        map_page.evaluate('navigator.serviceWorker.ready')
        map_page.wait_for_function('!!navigator.serviceWorker.controller')
        print('PWA antiga ativa', flush=True)
        map_page.get_by_role('button', name='Experimentar baralho').click()
        map_page.wait_for_function("location.hash === '#atlas/estudo'")
        map_page.goto(base + '/#mapa/vale')
        await_legacy = '''async () => {
          const cache = await caches.open('rota-flashcards-assets-v1');
          await cache.put(location.origin + '/universes/fiscal/maps/world.webp', new Response('legacy'));
          await caches.open('rota-flashcards-pack-pins-v1');
        }'''
        map_page.evaluate(await_legacy)
        assert map_page.locator('meta[name="legacy-test"]').count() == 1
        print('Mapa antigo aberto', flush=True)

        study = context.new_page()
        study.goto(base + '/#atlas/estudo')
        study.locator('.arena-choice').nth(2).click()
        study.locator('[data-act="grade"]').first.click()
        study.get_by_role('button', name='Revelar resposta', exact=True).click()
        study.locator('.arena-feedback .answer-table').wait_for()
        print('Estudo aberto', flush=True)
        study.evaluate("""() => {
          navigator.serviceWorker.addEventListener('controllerchange',()=>window.updated=true,{once:true});
        }""")
        legacy = False
        study.evaluate('navigator.serviceWorker.getRegistration().then(r=>r.update())')
        print('Atualização solicitada', flush=True)
        study.wait_for_function('window.updated === true', timeout=90000)
        print('Novo worker ativo', flush=True)
        map_page.wait_for_function('navigator.serviceWorker.getRegistration().then(r=>r.active?.state==="activated")')
        map_page.reload()
        map_page.locator('meta[name="legacy-test"]').wait_for(state='detached', timeout=90000)
        map_page.locator('.ax-landmark').first.wait_for()
        assert not map_page.evaluate("caches.has('rota-flashcards-pack-pins-v1')")
        assert not map_page.evaluate("caches.match('/universes/fiscal/maps/world.webp').then(Boolean)")
        assert study.locator('.arena-feedback .answer-table').is_visible()
        study.locator('#pwa-update button').click()
        study.locator('.arena-feedback .answer-table').wait_for()
        assert study.locator('meta[name="legacy-test"]').count() == 0
        study.locator('[data-act="recall"]').first.click()
        study.locator('[data-act="grade"]').first.click()
        browser.close()
        print('Atualização da PWA preservou a sessão e abriu o mapa do Aurora.')
finally:
    server.shutdown()
