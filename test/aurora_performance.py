"""Amostra emulada de A12. Requer Chromium com protocolo DevTools."""
import json
import os
import statistics
import time
import functools
import gzip
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1] / 'dist'
class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass
    def do_GET(self):
        path = urlsplit(self.path).path
        if path in ('/', '/index.html', '/sw.js', '/install.js', '/manifest.webmanifest'):
            name = 'index.html' if path == '/' else path.lstrip('/')
            raw = (ROOT / name).read_bytes()
            compressed = 'gzip' in self.headers.get('Accept-Encoding', '')
            body = gzip.compress(raw) if compressed else raw
            self.send_response(200)
            self.send_header('Content-Type', self.guess_type(name))
            self.send_header('Content-Length', str(len(body)))
            self.send_header('Cache-Control', 'no-cache')
            if compressed:
                self.send_header('Content-Encoding', 'gzip')
            self.end_headers()
            self.wfile.write(body)
        else:
            super().do_GET()

server = ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Handler, directory=str(ROOT)))
Thread(target=server.serve_forever, daemon=True).start()
URL = os.environ.get('ROTA_TEST_URL', f'http://127.0.0.1:{server.server_port}')
EDGE = os.environ.get('EDGE_PATH', r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe')

def percentile(values, p):
    return sorted(values)[max(0, min(len(values)-1, int((len(values)*p+99)//100)-1))]

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=EDGE, headless=True)
    cold, warm, scene_bytes, grades, heaps = [], [], [], [], []
    for round_index in range(5):
        context = browser.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=1,
                                      is_mobile=True, has_touch=True)
        page = context.new_page()
        cdp = context.new_cdp_session(page)
        cdp.send('Network.enable')
        cdp.send('Network.emulateNetworkConditions', {
            'offline': False, 'latency': 150, 'downloadThroughput': 200000, 'uploadThroughput': 200000})
        for samples in [cold, warm]:
            t = time.perf_counter()
            page.goto(URL + '/#inicio')
            page.locator('.study-entry-primary, [data-act="city-demo"]').first.wait_for()
            samples.append(round((time.perf_counter()-t)*1000))
        page.locator('[data-act="city-demo"]').click()
        page.locator('.arena-session').wait_for()
        page.evaluate("""() => Promise.all([...document.querySelectorAll('.arena-session img')]
          .map(i=>i.decode().catch(()=>{})))""")
        scene_bytes.append(page.evaluate("""() => performance.getEntriesByType('resource')
          .filter(r=>['/atlas/','/desktop/','/poses/'].some(p=>r.name.includes(p)))
          .reduce((n,r)=>n+r.transferSize,0)"""))
        for step in range(3):
            page.locator('[data-act="choose"]').first.click()
            page.locator('.arena-feedback').wait_for()
            if page.locator('[data-act="recall"]').count():
                page.locator('[data-act="recall"]').first.click()
            page.locator('[data-act="grade"]').first.wait_for()
            elapsed = page.evaluate("""() => new Promise(resolve=>{
              const start=performance.now(),observer=new MutationObserver(()=>{
                if(document.querySelector('.arena-session')?.dataset.answered==='false'){
                  observer.disconnect();resolve(performance.now()-start);
                }
              });
              observer.observe(document.querySelector('main'),{childList:true,subtree:true});
              document.querySelector('[data-act=grade]').click();
            })""")
            grades.append(round(elapsed,2))
        page.goto(URL + '/#mapa/vale')
        cdp.send('Performance.enable')
        for i in range(10):
            page.goto(URL + ('/#atlas' if i % 2 else '/#mapa/vale'))
            page.locator('.scene-camera').first.wait_for()
            metrics = {m['name']:m['value'] for m in cdp.send('Performance.getMetrics')['metrics']}
            heaps.append(round(metrics.get('JSHeapUsedSize', 0)))
        if round_index == 4:
            page.locator('[data-camera="expand"]').click()
            viewport=page.locator('.camera-viewport')
            box=viewport.bounding_box()
            frames=page.evaluate("""() => {
              window.frameTimes=[];let last=performance.now();
              function tick(t){window.frameTimes.push(t-last);last=t;if(window.frameTimes.length<1500)requestAnimationFrame(tick)}
              requestAnimationFrame(tick);return true;
            }""")
            end=time.monotonic()+20
            i=0
            while time.monotonic()<end:
                page.mouse.move(box['x']+box['width']*(.3+.4*abs((i%40)/20-1)),
                                box['y']+box['height']*.5)
                if i%40==0: page.mouse.down()
                if i%40==39: page.mouse.up()
                i+=1
                page.wait_for_timeout(16)
            page.mouse.up()
            times=page.evaluate('window.frameTimes.slice(1)')
        context.close()
    print(json.dumps({'cold_ms':cold,'warm_ms':warm,'cold_median_ms':statistics.median(cold),
      'warm_median_ms':statistics.median(warm),'scene_transfer_bytes':scene_bytes,
      'cold_p75_ms':percentile(cold,75),'grade_p95_ms':percentile(grades,95),'heap_after_map_switches_bytes':heaps,
      'frame_p95_ms':round(percentile(times,95),2),'browser':browser.version},indent=2))
    browser.close()
server.shutdown()
