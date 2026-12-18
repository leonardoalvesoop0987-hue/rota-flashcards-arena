"""Verifica imagens e fallback da arena do Aurora no build normal."""
import argparse
import os
from pathlib import Path

from playwright.sync_api import sync_playwright

parser = argparse.ArgumentParser()
parser.add_argument('--url', default=os.environ.get('ROTA_TEST_URL', 'http://127.0.0.1:8765'))
parser.add_argument('--evidence', type=Path)
args = parser.parse_args()

with sync_playwright() as playwright:
    browser = playwright.chromium.launch(headless=True)
    for fault in (None, '404', 'invalid'):
        context = browser.new_context(viewport={'width': 390, 'height': 844},
                                      service_workers='block', is_mobile=True, has_touch=True)
        page = context.new_page()
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))

        def fail_guard(route):
            route.fulfill(status=404 if fault == '404' else 200,
                          content_type='image/webp', body=b'invalid image')

        if fault:
            page.route('**/atlas/rota-fight-guard.webp*', fail_guard)
            page.route('**/poses/rota-*-guard.webp*', fail_guard)
        page.goto(args.url + '/#inicio')
        page.get_by_role('button', name='Experimentar baralho').tap()
        hero = page.locator('.ax-fight-hero')
        foe = page.locator('.study-enemy-art img')
        if fault:
            page.locator('.ax-fight-hero[data-sprite-neutral="true"]').wait_for()
            page.locator('.ax-art-warning').wait_for()
        else:
            assert hero.get_attribute('src').startswith(('./atlas/', './poses/'))
        for image in [hero, foe]:
            image.evaluate('(img) => img.decode()')
            assert image.evaluate('(img) => img.naturalWidth > 0')
        page.locator('.arena-choice').first.tap()
        page.locator('.arena-feedback').wait_for()
        page.locator('[data-act="grade"]').first.tap()
        page.wait_for_function("document.querySelector('#save-status').hidden")
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        assert not errors, errors
        if args.evidence:
            args.evidence.mkdir(parents=True, exist_ok=True)
            page.screenshot(path=str(args.evidence / f'arena-aurora-{fault or "normal"}.png'))
        context.close()
    browser.close()
