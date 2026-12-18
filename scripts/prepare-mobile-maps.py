"""Prepare portrait map assets from the generated world and four-panel sheets.

Run from the repository root with the generated PNG paths as shown by --help.
The original generated files are left untouched.
"""
import argparse
import hashlib
import json
from pathlib import Path

from PIL import Image


def prepare(world_fiscal, world_operacao, sheet_fiscal, sheet_mixed, sheet_operacao):
    root = Path(__file__).resolve().parents[1] / 'assets' / 'universes'
    manifests = {pack: json.loads((root / pack / 'manifest.json').read_text(encoding='utf8'))
                 for pack in ('fiscal', 'operacao')}

    def save(pack, path, image, origin, source=None, box=None, quality=88):
        target = root / pack / path
        target.parent.mkdir(parents=True, exist_ok=True)
        image.convert('RGB').save(target, 'WEBP', quality=quality, method=6)
        data = target.read_bytes()
        entry = {'path': path, 'sha256': hashlib.sha256(data).hexdigest(), 'bytes': len(data),
                 'width': image.width, 'height': image.height, 'anchor': None, 'origin': origin}
        if source:
            entry['source'] = {'path': source, 'box': list(box)}
        assets = manifests[pack]['assets']
        assets[:] = [a for a in assets if a['path'] != path]
        assets.append(entry)

    def source(pack, name, file):
        image = Image.open(file).convert('RGB')
        path = 'sources/' + name + '.webp'
        save(pack, path, image, 'Geração de imagem para mapas móveis', quality=95)
        return Image.open(root / pack / path).convert('RGB'), path

    for pack, file in [('fiscal', world_fiscal), ('operacao', world_operacao)]:
        image, path = source(pack, pack + '-mobile-world', file)
        save(pack, 'maps/world-mobile.webp', image, 'Mapa central vertical', path,
             (0, 0, image.width, image.height))

    groups = [(sheet_fiscal, [('fiscal', n) for n in range(4)]),
              (sheet_mixed, [('fiscal', 4), ('fiscal', 5), ('operacao', 0), ('operacao', 1)]),
              (sheet_operacao, [('operacao', n) for n in range(2, 6)])]
    for number, (file, targets) in enumerate(groups):
        for pack in dict.fromkeys(pack for pack, _ in targets):
            image, path = source(pack, pack + '-mobile-sheet-' + str(number), file)
            for i, (target_pack, n) in enumerate(targets):
                if target_pack != pack:
                    continue
                x, y = i % 2, i // 2
                box = (x * image.width // 2, y * image.height // 2,
                       (x + 1) * image.width // 2, (y + 1) * image.height // 2)
                save(pack, f'maps/scene-{n}-map-mobile.webp', image.crop(box),
                     'Mapa territorial vertical', path, box)
    for pack, manifest in manifests.items():
        (root / pack / 'manifest.json').write_text(
            json.dumps(manifest, ensure_ascii=False, indent=2) + '\n', encoding='utf8')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    for name in ('world_fiscal', 'world_operacao', 'sheet_fiscal', 'sheet_mixed', 'sheet_operacao'):
        parser.add_argument(name, type=Path)
    prepare(**vars(parser.parse_args()))
