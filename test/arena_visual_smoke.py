"""Verifica a arena e os fallbacks no build local com ROTA_PREVIEW=1."""
import argparse
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

parser = argparse.ArgumentParser()
parser.add_argument('--url', default='http://127.0.0.1:8765')
parser.add_argument('--evidence', type=Path)
args = parser.parse_args()
edge = os.environ.get('EDGE_PATH', r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe')

with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=edge, headless=True)
    for pack, fault in [('operacao', None), ('fiscal', None), ('fiscal', '404'), ('fiscal', 'invalid'), ('fiscal', 'reaction')]:
        context = browser.new_context(viewport={'width': 390, 'height': 800},
                                      service_workers='block', reduced_motion='no-preference')
        page = context.new_page()
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        if fault in ('404', 'invalid'):
            def fail_art(route):
                if 'form-1-guard.webp' in route.request.url:
                    route.fulfill(status=404 if fault == '404' else 200,
                                  content_type='image/webp', body=b'invalid image')
                else:
                    route.continue_()
            page.route('**/universes/fiscal/heroes/**', fail_art)
        if fault == 'reaction':
            page.route('**/universes/fiscal/enemies/enemy-2-hit.webp*',
                       lambda route: route.fulfill(status=404, body='Ausente'))
        page.goto(args.url + '/#atlas/ajustes')
        page.locator('#rpg-universe').select_option(pack)
        if pack == 'operacao':
            page.locator('#rpg-variant-pf').select_option('f')
        page.wait_for_function("document.querySelector('#save-status').hidden")
        page.evaluate("location.hash='teste-atlas'")
        page.get_by_role('button', name='Iniciar simulação').click()
        page.get_by_role('button', name='Arena com Blindado').click()
        hero = page.locator('.ax-fight-hero')
        foe = page.locator('.study-enemy-art img')
        for image in [hero, foe]:
            image.evaluate('(img) => img.decode()')
            assert image.evaluate('(img) => img.naturalWidth > 0')
        assert 'Blindado' in page.locator('.study-enemy-hud').inner_text()
        if fault in ('404', 'invalid'):
            assert hero.get_attribute('data-sprite-neutral') == 'true'
            assert page.locator('.ax-art-warning').is_visible()
        if args.evidence:
            args.evidence.mkdir(parents=True, exist_ok=True)
            page.screenshot(path=str(args.evidence / f'arena-{pack}-{fault or "normal"}.png'))
        if fault == 'reaction':
            page.get_by_role('button', name='Fato gerador').click()
            page.wait_for_timeout(500)
            assert 'enemy-2-guard.webp' in foe.get_attribute('src')
            assert foe.evaluate('(img) => img.naturalWidth > 0')
        else:
            page.locator('.arena-choice').first.click()
        page.locator('.arena-feedback').wait_for()
        page.locator('[data-act="grade"]').first.click()
        page.locator('#question').wait_for()
        for image in [hero, foe]:
            image.evaluate('(img) => img.decode()')
            assert image.evaluate('(img) => img.naturalWidth > 0')
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        assert not errors, errors
        context.close()
    browser.close()
