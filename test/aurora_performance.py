"""Comparação em Chromium. A base é montada em memória com git show."""
import argparse
import functools
import gzip
import hashlib
import json
import os
import re
import statistics
import subprocess
import time
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Lock, Thread
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
EDGE = os.environ.get('EDGE_PATH', r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe')
BASE = 'd6f8ef657d700a901900c3373f34f4367b15122b'

def git(*args):
    return subprocess.check_output(['git', *args], cwd=ROOT)

def baseline_html(revision):
    def read(path):
        return git('show', revision+':'+path).decode('utf-8').replace('\r\n','\n')
    build = read('scripts/build.mjs')
    parts = re.findall(r"'([^']+)'", re.search(r'const parts = \[(.*?)\];', build).group(1))
    styles = ['theme.css','training.css','arena.css','atlas/atlas.css','atlas/menus.css',
              'atlas/rpg.css','atlas/city.css','activities.css']
    poses = sorted(p.stem for p in (ROOT/'assets/poses').glob('*.webp'))
    inline = "'use strict';\n(async()=>{\nconst ATLAS_PREVIEW=true;\nconst ATLAS_POSES="+json.dumps(poses, separators=(',',':'))+";\n"
    inline += '\n\n'.join(read('src/'+p) for p in parts)+'\n})();\n'
    return read('src/shell.html').replace('<!-- STYLES -->','<style>\n'+'\n'.join(read('src/'+p) for p in styles)+'</style>').replace(
        '<!-- APP -->','<script>\n'+inline+'</script>').encode()

class Server(ThreadingHTTPServer):
    def __init__(self, html):
        super().__init__(('127.0.0.1',0),functools.partial(Handler,directory=str(ROOT/'dist')))
        self.html, self.records, self.lock = html, [], Lock()
    def snapshot(self):
        with self.lock:
            return len(self.records)
    def since(self, start):
        with self.lock:
            return list(self.records[start:])

class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass
    def do_GET(self):
        path = urlsplit(self.path).path
        file = Path(self.translate_path(path))
        if path in ['/', '/index.html']:
            body, mime = self.server.html, 'text/html; charset=utf-8'
        elif file.is_file():
            body, mime = file.read_bytes(), self.guess_type(str(file))
        else:
            self.send_error(404)
            return
        compressed = 'gzip' in self.headers.get('Accept-Encoding','') and (
            mime.startswith('text/') or 'javascript' in mime or 'json' in mime)
        if compressed:
            body = gzip.compress(body, mtime=0)
        with self.server.lock:
            self.server.records.append({'path':path,'bytes':len(body)})
        self.send_response(200)
        self.send_header('Content-Type',mime)
        self.send_header('Content-Length',str(len(body)))
        self.send_header('Cache-Control','public, max-age=3600')
        if compressed:
            self.send_header('Content-Encoding','gzip')
        self.end_headers()
        try:
            self.wfile.write(body)
        except (BrokenPipeError, ConnectionResetError, ConnectionAbortedError):
            pass

def percentile(values, p):
    return sorted(values)[max(0,min(len(values)-1,(len(values)*p+99)//100-1))]

def transfer(server, start):
    rows=server.since(start)
    return {'body_bytes':sum(r['bytes'] for r in rows),'requests':len(rows),
            'art_body_bytes':sum(r['bytes'] for r in rows if r['path'].startswith(('/atlas/','/desktop/','/poses/')))}

def settled(page):
    page.wait_for_load_state('networkidle')
    page.evaluate("() => Promise.all([...document.images].map(i=>i.decode().catch(()=>{})))")

def measure(browser, server):
    url=f'http://127.0.0.1:{server.server_port}'
    shells, warm_shells, cold_scenes, warm_scenes, grades, heaps = [], [], [], [], [], []
    timings=[]
    rounds=1 if os.environ.get('ROTA_PERF_QUICK') else 5
    for run in range(rounds):
        context=browser.new_context(viewport={'width':390,'height':844},device_scale_factor=1,
                                    is_mobile=True,has_touch=True,service_workers='block')
        page=context.new_page()
        cdp=context.new_cdp_session(page)
        cdp.send('Network.enable')
        cdp.send('Network.emulateNetworkConditions',{'offline':False,'latency':150,
                 'downloadThroughput':200000,'uploadThroughput':200000})
        start=server.snapshot()
        t=time.perf_counter()
        page.goto(url+'/#inicio')
        page.locator('[data-act="city-demo"]').wait_for()
        shells.append(round((time.perf_counter()-t)*1000))
        settled(page)
        shell_transfer=transfer(server,start)
        start=server.snapshot()
        page.locator('[data-act="city-demo"]').click()
        page.locator('.arena-session').wait_for()
        settled(page)
        cold_scene=transfer(server,start)
        start=server.snapshot()
        second=context.new_page()
        t=time.perf_counter()
        second.goto(url+'/#inicio')
        second.locator('main').wait_for()
        warm_shells.append(round((time.perf_counter()-t)*1000))
        settled(second)
        warm_shell=transfer(server,start)
        start=server.snapshot()
        second.goto(url+'/#atlas/estudo')
        second.locator('.arena-session').wait_for()
        settled(second)
        warm_scene=transfer(server,start)
        cold_scenes.append(cold_scene['body_bytes'])
        warm_scenes.append(warm_scene['body_bytes'])
        timings.append({'shell_cold':shell_transfer,'shell_warm':warm_shell,
                        'scene_cold':cold_scene,'scene_warm':warm_scene})
        for _ in range(3):
            page.locator('[data-act="choose"]').first.click()
            page.locator('.arena-feedback').wait_for()
            if page.locator('[data-act="recall"]').count():
                page.locator('[data-act="recall"]').first.click()
            try:
                page.locator('[data-act="grade"]').first.wait_for(timeout=5000)
            except Exception:
                print('Estado após resposta',page.url,page.locator('.arena-session').inner_text(),flush=True)
                raise
            elapsed=page.evaluate("""() => new Promise(resolve=>{
              const start=performance.now(),obs=new MutationObserver(()=>{
                if(document.querySelector('.arena-session')?.dataset.answered==='false'){
                  obs.disconnect();resolve(performance.now()-start);
                }
              });
              obs.observe(document.querySelector('main'),{childList:true,subtree:true});
              document.querySelector('[data-act=grade]').click();
            })""")
            grades.append(round(elapsed,2))
        cdp.send('Performance.enable')
        for i in range(10):
            route='#mapa/vale' if i%2==0 else '#atlas'
            scene='territory-vale' if i%2==0 else 'city-vale'
            page.evaluate('(route)=>location.hash=route',route)
            page.wait_for_function('([route,scene])=>location.hash===route && !!document.querySelector(\'[data-scene="'+scene+'"]\')',
                                   arg=[route,scene])
            page.evaluate('() => new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
            metrics={m['name']:m['value'] for m in cdp.send('Performance.getMetrics')['metrics']}
            heaps.append(round(metrics.get('JSHeapUsedSize',0)))
        if run==rounds-1:
            page.locator('[data-camera="expand"]').click()
            page.locator('[data-camera="in"]').click()
            viewport=page.locator('.camera-viewport')
            plane=page.locator('.camera-plane')
            box=viewport.bounding_box()
            x,y=box['x']+box['width']*.5,box['y']+box['height']*.5
            before=plane.evaluate('(n)=>n.style.transform')
            page.mouse.move(x-40,y-20)
            page.mouse.down()
            page.mouse.move(x+40,y+20,steps=8)
            after=plane.evaluate('(n)=>n.style.transform')
            page.mouse.up()
            assert before!=after, (before,after)
            page.evaluate("""() => {
              window.frameTimes=[];window.recordFrames=true;let last=performance.now();
              function tick(t){window.frameTimes.push(t-last);last=t;if(window.recordFrames)requestAnimationFrame(tick)}
              requestAnimationFrame(tick);
            }""")
            end=time.monotonic()+20
            moves=0
            while time.monotonic()<end:
                page.mouse.move(x-40,y-20)
                page.mouse.down()
                page.mouse.move(x+40,y+20,steps=4)
                page.mouse.up()
                moves+=1
            frames=page.evaluate('() => {window.recordFrames=false;return window.frameTimes.slice(1)}')
            gesture={'seconds':20,'drags':moves,'before':before,'after':after,
                     'frame_p75_ms':round(percentile(frames,75),2),'frame_p95_ms':round(percentile(frames,95),2),
                     'frame_intervals_ms':[round(v,2) for v in frames]}
        second.close()
        context.close()
    # Gravação de uma biblioteca sintética de 1.000 cartões pela interface.
    context=browser.new_context(service_workers='block')
    page=context.new_page()
    page.goto(url+'/#inicio')
    cards=[{'id':'c'+str(i),'module':'Módulo','topic':'Tópico','kind':'Aplicação',
            'prompt':'Questão '+str(i),'answer':'A','source':'Teste','options':['A','B'],'correct':0} for i in range(1000)]
    deck={'format':'rota-flashcards.deck','schemaVersion':1,'deckId':'perf','revision':1,
          'title':'Biblioteca sintética','subject':'Teste','source':'Teste','cards':cards}
    page.locator('#deck-file').set_input_files({'name':'perf.json','mimeType':'application/json','buffer':json.dumps(deck).encode()})
    t=time.perf_counter()
    page.get_by_role('button',name='Salvar selecionados').click()
    page.get_by_text('1 salvos',exact=False).wait_for()
    save_ms=round((time.perf_counter()-t)*1000,2)
    context.close()
    return {'index_sha256':hashlib.sha256(server.html).hexdigest(),'shell_cold_ms':shells,
            'shell_cold_p75_ms':percentile(shells,75),'shell_cold_median_ms':statistics.median(shells),
            'shell_warm_ms':warm_shells,'shell_warm_median_ms':statistics.median(warm_shells),
            'scene_cold_body_bytes':cold_scenes,'scene_warm_body_bytes':warm_scenes,'transfers':timings,
            'grade_p95_ms':percentile(grades,95),'grade_samples_ms':grades,'heap_after_real_route_changes_bytes':heaps,
            'gesture':gesture,'save':{'profile':'novo','decks':1,'cards':1000,'elapsed_ms':save_ms}}

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--output',type=Path)
    args=parser.parse_args()
    variants={'base':baseline_html(BASE),'corrigida':(ROOT/'dist/index.html').read_bytes()}
    servers={key:Server(html) for key,html in variants.items()}
    for server in servers.values():
        Thread(target=server.serve_forever,daemon=True).start()
    try:
        with sync_playwright() as pw:
            browser=pw.chromium.launch(executable_path=EDGE,headless=True)
            result={'base_sha':BASE,'head_sha':git('rev-parse','HEAD').decode().strip(),
                    'browser':browser.version,'device':'Chromium emulado 390x844, DPR 1, Windows',
                    'protocol':('1' if os.environ.get('ROTA_PERF_QUICK') else '5')+' rodadas; 150 ms, 200 kB/s; SW bloqueado para medir HTTP frio e quente; bytes de corpo com gzip',
                    'variants':{key:measure(browser,server) for key,server in servers.items()}}
            browser.close()
        text=json.dumps(result,ensure_ascii=False,indent=2)
        if args.output:
            args.output.write_text(text+'\n',encoding='utf-8')
        print('Medição gravada em '+str(args.output) if args.output else text)
    finally:
        for server in servers.values():
            server.shutdown()
