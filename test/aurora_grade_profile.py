"""Sonda adicional de gravação após um p95 elevado no ensaio de câmera."""
import json
from aurora_performance import BASE, EDGE, ROOT, Server, baseline_html, percentile
from threading import Thread
from playwright.sync_api import sync_playwright

servers={'base':Server(baseline_html(BASE)),'corrigida':Server((ROOT/'dist/index.html').read_bytes())}
for server in servers.values():
    Thread(target=server.serve_forever,daemon=True).start()
try:
    result={}
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=EDGE,headless=True)
        for name,server in servers.items():
            samples=[]
            for _ in range(5):
                context=browser.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,
                                            service_workers='block')
                page=context.new_page()
                page.goto(f'http://127.0.0.1:{server.server_port}/#inicio')
                page.locator('[data-act="city-demo"]').click()
                page.locator('.arena-session').wait_for()
                page.evaluate("""() => {
                  window.longTasks=[];
                  new PerformanceObserver(list=>window.longTasks.push(...list.getEntries().map(
                    e=>({start:e.startTime,duration:e.duration})))).observe({type:'longtask',buffered:true});
                }""")
                for _ in range(8):
                    page.locator('[data-act="choose"]').first.click()
                    page.locator('.arena-feedback').wait_for()
                    if page.locator('[data-act="recall"]').count():
                        page.locator('[data-act="recall"]').first.click()
                    page.locator('[data-act="grade"]').first.wait_for()
                    sample=page.evaluate("""() => new Promise(resolve=>{
                      const start=performance.now(),obs=new MutationObserver(()=>{
                        if(document.querySelector('.arena-session')?.dataset.answered==='false'){
                          obs.disconnect();resolve({start,elapsed:performance.now()-start});
                        }
                      });
                      obs.observe(document.querySelector('main'),{childList:true,subtree:true});
                      document.querySelector('[data-act=grade]').click();
                    })""")
                    page.wait_for_timeout(100)
                    sample['long_tasks']=page.evaluate('(start)=>window.longTasks.filter(t=>t.start>=start-1)',sample['start'])
                    samples.append(sample)
                context.close()
            elapsed=[s['elapsed'] for s in samples]
            result[name]={'p75_ms':round(percentile(elapsed,75),2),'p95_ms':round(percentile(elapsed,95),2),'samples':samples}
        browser.close()
    path=ROOT/'docs/rpg/upgrade/evidencias/residual-gravacao.json'
    path.write_text(json.dumps(result,indent=2)+'\n',encoding='utf8')
    print(json.dumps({k:{x:v[x] for x in ['p75_ms','p95_ms']} for k,v in result.items()}))
finally:
    for server in servers.values():
        server.shutdown()
