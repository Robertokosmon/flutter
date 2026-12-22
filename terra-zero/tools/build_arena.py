"""Gera src/assets/arena/ a partir de art/chao.png e art/objetos.png.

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


if __name__ == "__main__":
    main()
