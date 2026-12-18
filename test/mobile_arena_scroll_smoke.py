"""Reproduz o cartão com tabela e verifica a rolagem por toque até a avaliação."""
import os
from playwright.sync_api import sync_playwright

base = os.environ.get('ROTA_TEST_URL', 'http://127.0.0.1:8765')
screenshots = os.environ.get('ROTA_MAP_SCREENSHOTS')

with sync_playwright() as playwright:
    browser = playwright.chromium.launch(headless=True)
    for width, height, atlas in [(360, 640, False), (390, 800, True),
                                 (430, 932, True), (800, 390, True)]:
        context = browser.new_context(viewport={'width': width, 'height': height},
                                      is_mobile=True, has_touch=True, service_workers='block')
        page = context.new_page()
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto(base + '/#inicio', wait_until='networkidle')
        page.get_by_role('button', name='Experimentar baralho').click()
        page.get_by_role('button', name='Importar', exact=True).click()
        if atlas:
            page.goto(base + '/#atlas/ajustes')
            page.locator('#rpg-universe').select_option('fiscal')
            page.wait_for_function('document.querySelector("#save-status").hidden')
            page.goto(base + '/#atlas/baralho/rota-contabilidade-publica-consolidado-30-v1')
        page.get_by_role('button', name='Estudar', exact=True).first.click()
        page.locator('.arena-choice').nth(2).click()
        page.locator('[data-act="grade"]').first.click()
        page.locator('#question').get_by_text('No Manual de Contabilidade', exact=False).wait_for()
        page.get_by_role('button', name='Revelar resposta', exact=True).click()
        page.locator('.arena-feedback .answer-table').wait_for()
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        if screenshots and width == 390:
            page.screenshot(path=os.path.join(screenshots, 'arena-scroll-depois.png'))
        page.wait_for_timeout(350)
        start = page.evaluate('window.scrollY')
        scrollable = page.evaluate('document.documentElement.scrollHeight > innerHeight + 20')
        cdp = context.new_cdp_session(page)
        if scrollable and start < page.evaluate('document.documentElement.scrollHeight - innerHeight - 20'):
            for x in [width // 3, width // 2, 12]:
                y = int(height * .72)
                cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': x, 'y': y}]})
                for step in range(1, 13):
                    cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove',
                                                          'touchPoints': [{'x': x, 'y': y - step * 15}]})
                    page.wait_for_timeout(20)
                cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
                page.wait_for_timeout(300)
                if page.evaluate('window.scrollY') > start + 20:
                    break
            page.wait_for_function('(start) => window.scrollY > start + 20', arg=start, timeout=5000)
        recall = page.locator('[data-act="recall"]').first
        recall.scroll_into_view_if_needed()
        recall.tap()
        grade = page.locator('[data-act="grade"]').first
        grade.scroll_into_view_if_needed()
        box = grade.bounding_box()
        assert box and 0 <= box['y'] and box['y'] + box['height'] <= height + 1
        grade.tap()
        page.wait_for_function("""() => {
          const q=document.querySelector('#question');
          return q && !q.textContent.includes('No Manual de Contabilidade Aplicada');
        }""", timeout=10000)
        assert 0 <= page.locator('#question').bounding_box()['y'] < height
        assert not errors, errors
        context.close()
    browser.close()
print('Rolagem por toque e avaliação verificadas em quatro telas.')
