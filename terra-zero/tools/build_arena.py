"""Gera src/assets/arena/ a partir de art/chao.png e das folhas de objetos.

Uso: pip install pillow numpy scipy && python tools/build_arena.py
"""
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "src" / "assets" / "arena"
# Ordem de leitura na folha e largura final do arquivo em pixels.
PROPS = [("fountain", 350), ("bandstand", 400), ("wreck", 320), ("rubble", 260), ("palm", 280), ("bench", 200)]

# Folhas em grade 3x2: (nome, largura final em pixels), em ordem de leitura.
SHEETS = {
    "pedras": [("boulder", 220), ("rocks", 200), ("pebbles", 150), ("bricks", 200), ("slab", 260), ("wall", 240)],
    "urbanos": [("bench2", 150), ("brickwall", 240), ("car2", 250), ("bin", 150), ("tin", 220), ("fence", 240)],
    "vegetacao": [("ipe", 320), ("oak", 340), ("palm2", 220), ("tree", 260), ("bush", 170), ("grass", 160)],
}
# A vegetação veio com uma névoa semitransparente em volta: alfa abaixo do 1º valor some.
HAZE = {"vegetacao": (105, 225)}


def cut_sheets():
    for sheet, items in SHEETS.items():
        image = Image.open(ROOT / "art" / f"{sheet}.png").convert("RGBA")
        pixels = np.array(image)
        alpha = pixels[:, :, 3].astype(float)
        low, high = HAZE.get(sheet, (8, 255))
        if sheet in HAZE:
            alpha = np.clip((alpha - low) / (high - low), 0, 1) * 255
        else:
            alpha[alpha < low] = 0
        pixels[:, :, 3] = alpha.astype(np.uint8)
        pixels[alpha == 0] = 0
        cell_w, cell_h = image.width // 3, image.height // 2
        for index, (name, width) in enumerate(items):
            x, y = (index % 3) * cell_w, (index // 3) * cell_h
            cell = Image.fromarray(pixels[y : y + cell_h, x : x + cell_w])
            cell = cell.crop(cell.getchannel("A").point(lambda v: 255 if v > 24 else 0).getbbox())
            size = (width, round(cell.height * width / cell.width))
            cell.convert("RGBa").resize(size, Image.LANCZOS).convert("RGBA").save(OUT / f"{name}.webp", quality=90)
            print(name, size)


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    Image.open(ROOT / "art" / "chao.png").convert("RGB").save(OUT / "ground.jpg", quality=90)

    pixels = np.array(Image.open(ROOT / "art" / "objetos.png").convert("RGBA"))
    labels, count = ndimage.label(pixels[:, :, 3] > 64)
    sizes = ndimage.sum(np.ones(labels.shape), labels, range(1, count + 1))
    big = [i for i in range(count) if sizes[i] > 5000]
    if len(big) != len(PROPS):
        raise SystemExit(f"esperava {len(PROPS)} objetos, achei {len(big)}")
    boxes = ndimage.find_objects(labels)
    big.sort(key=lambda i: (boxes[i][0].start > pixels.shape[0] // 2, boxes[i][1].start))
    for (name, width), i in zip(PROPS, big):
        ys, xs = boxes[i]
        crop = pixels[ys, xs].copy()
        others = np.isin(labels[ys, xs], [j + 1 for j in big if j != i])
        crop[others | (crop[:, :, 3] < 8)] = 0
        image = Image.fromarray(crop)
        size = (width, round(image.height * width / image.width))
        image.convert("RGBa").resize(size, Image.LANCZOS).convert("RGBA").save(OUT / f"{name}.webp", quality=92)
        print(name, size)
    cut_sheets()


if __name__ == "__main__":
    main()
