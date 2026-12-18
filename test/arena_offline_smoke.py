"""Retoma uma resposta pendente em uma sessão offline do Aurora."""
import os

from playwright.sync_api import sync_playwright

url = os.environ.get('ROTA_TEST_URL', 'http://127.0.0.1:8765')

with sync_playwright() as playwright:
    browser = playwright.chromium.launch(headless=True)
    context = browser.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True)
    page = context.new_page()
    page.goto(url + '/#inicio')
    page.wait_for_function('!!navigator.serviceWorker.controller')
    page.get_by_role('button', name='Experimentar baralho').tap()
    page.wait_for_function("location.hash === '#atlas/estudo'")
    for sprite in page.locator('.ax-fight-hero, .study-enemy-art img').all():
        sprite.evaluate('image => image.decode()')
    page.locator('.arena-choice').first.tap()
    page.locator('.arena-feedback').wait_for()
    question = page.locator('#question').inner_text().strip()
    context.set_offline(True)
    page.reload(wait_until='domcontentloaded')
    page.locator('.arena-feedback').wait_for()
    assert page.locator('#question').inner_text().strip() == question
    assert page.locator('.ax-fight-hero').get_attribute('src').startswith(('./atlas/', './poses/'))
    page.locator('[data-act="grade"]').first.tap()
    page.wait_for_function('(previous) => document.querySelector("#question")?.textContent.trim() !== previous',
                           arg=question)
    browser.close()
    print('Sessão e resposta pendente retomadas e avaliadas offline.')
