"""Recorta folhas RGBA por componentes alfa e normaliza a escala dos sprites."""
import argparse
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi

parser = argparse.ArgumentParser()
parser.add_argument("source", type=Path)
parser.add_argument("prefix")
parser.add_argument("--villain", action="store_true")
parser.add_argument("--clean", action="store_true")
parser.add_argument("--preview", type=Path)
args = parser.parse_args()
im = Image.open(args.source).convert("RGBA")
rgba = np.asarray(im)
alpha = rgba[:, :, 3]
labels, count = ndi.label(alpha > 18, structure=np.ones((3, 3)))
sizes = np.bincount(labels.ravel())
if not count:
    raise SystemExit("Imagem sem componentes alfa.")
if args.clean:
    keep = labels == int(np.argmax(sizes[1:]) + 1)
    keep = ndi.binary_dilation(keep, iterations=2)
    out = rgba.copy()
    out[:, :, 3] = np.where(keep, alpha, 0)
    Image.fromarray(out).save(args.source, "WEBP", quality=90, method=6)
    raise SystemExit()
names = ["guard", "attack", "hit", "laugh", "fall"] if args.villain else [
    "guard", "punch", "kick", "special", "hit", "win"]
masks = [np.zeros_like(alpha, dtype=bool) for _ in names]
h, w = alpha.shape
for index, bounds in enumerate(ndi.find_objects(labels), 1):
    if bounds is None or sizes[index] < 18:
        continue
    local = labels[bounds] == index
    ys, xs = np.nonzero(local)
    x = (xs.mean() + bounds[1].start) / w
    y = (ys.mean() + bounds[0].start) / h
    col, row = min(2, int(x * 3)), min(1, int(y * 2))
    cell = row * 3 + col
    if cell >= len(names):
        continue
    masks[cell][bounds] |= local
sprites = []
for mask in masks:
    mask = ndi.binary_dilation(mask, iterations=2)
    pixels = rgba.copy()
    pixels[:, :, 3] = np.where(mask, alpha, 0)
    sprite = Image.fromarray(pixels)
    box = sprite.getbbox()
    sprites.append(sprite.crop(box) if box else None)
if sum(sprite is None for sprite in sprites) > 1:
    raise SystemExit("Mais de uma pose ausente, possível junção entre células.")
if not sprites[0]:
    raise SystemExit("Guarda ausente.")
# Uma escala comum preserva as proporções entre as poses.
scale = min(560 / max(s.width for s in sprites if s),
            560 / max(s.height for s in sprites if s))
dest = Path("assets/poses")
dest.mkdir(parents=True, exist_ok=True)
thumb = Image.new("RGB", (900, 600), "#302744")
for i, (name, sprite) in enumerate(zip(names, sprites)):
    if sprite is None:
        sprite = sprites[0].copy()
        print(f"{name}: usada guarda")
    sprite = sprite.resize((max(1, round(sprite.width * scale)),
                            max(1, round(sprite.height * scale))), Image.Resampling.LANCZOS)
    canvas = Image.new("RGBA", (600, 600))
    canvas.alpha_composite(sprite, ((600 - sprite.width) // 2, 580 - sprite.height))
    canvas.save(dest / f"{args.prefix}-{name}.webp", "WEBP", quality=88, method=6)
    small = canvas.resize((300, 300), Image.Resampling.LANCZOS)
    thumb.paste(small, ((i % 3) * 300, (i // 3) * 300), small)
if args.preview:
    thumb.save(args.preview)
