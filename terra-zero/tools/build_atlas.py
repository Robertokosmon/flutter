"""Recorta as folhas 4x4 de art/ e gera src/assets/atlas.{png,json}.

Uso: pip install pillow numpy scipy && python tools/build_atlas.py
"""
import json
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = Path(__file__).resolve().parent.parent
SCALE = 0.6
ROWS = ["walk", "attack", "turn", "spin"]

# Ponto de apoio (entre os pés, no chão) medido à mão, em pixels do recorte original.
ANCHORS = {
    "blue": [
        [(123, 230), (119, 230), (123, 230), (119, 230)],
        [(122, 230), (112, 240), (100, 232), (119, 232)],
        [(123, 230), (110, 242), (105, 232), (116, 236)],
        [(142, 228), (100, 240), (105, 235), (123, 232)],
    ],
    "red": [
        [(123, 255), (118, 255), (120, 257), (122, 253)],
        [(122, 255), (115, 255), (102, 247), (122, 253)],
        [(122, 252), (100, 258), (95, 248), (115, 254)],
        [(135, 260), (100, 255), (110, 260), (123, 258)],
    ],
}
# Iguala a altura visual das duas facções (o recorte vermelho é ~9% mais alto).
FACTION_SCALE = {"blue": 1.0, "red": 0.92}
SOURCES = {"blue": "azul.png", "red": "vermelho.png"}


def slice_sheet(path):
    pixels = np.array(Image.open(path).convert("RGBA"))
    labels, count = ndimage.label(pixels[:, :, 3] > 64)
    if count != 16:
        raise SystemExit(f"{path.name}: esperava 16 figuras, achei {count}")
    boxes = ndimage.find_objects(labels)
    order = sorted(range(16), key=lambda i: boxes[i][0].start + boxes[i][0].stop)
    rows = []
    for r in range(4):
        row = sorted(order[r * 4 : r * 4 + 4], key=lambda i: boxes[i][1].start)
        frames = []
        for i in row:
            ys, xs = boxes[i]
            # inclui o contorno semitransparente, mas nada das figuras vizinhas
            own = ndimage.binary_dilation(labels[ys.start - 2 : ys.stop + 2, xs.start - 2 : xs.stop + 2] == i + 1, iterations=2)
            crop = pixels[ys.start - 2 : ys.stop + 2, xs.start - 2 : xs.stop + 2].copy()
            crop[~own] = 0
            crop[crop[:, :, 3] == 0] = 0
            frames.append(Image.fromarray(crop))
        rows.append(frames)
    return rows


def main():
    cell, pad = 190, 4
    atlas = Image.new("RGBA", (8 * cell, 4 * cell))
    meta = {}
    index = 0
    for faction, source in SOURCES.items():
        sheet = slice_sheet(ROOT / "art" / source)
        scale = SCALE * FACTION_SCALE[faction]
        for r, name in enumerate(ROWS):
            for k, frame in enumerate(sheet[r]):
                size = (round(frame.width * scale), round(frame.height * scale))
                if max(size) > cell - pad * 2:
                    raise SystemExit(f"frame {faction}/{name}{k} não cabe na célula: {size}")
                small = frame.convert("RGBa").resize(size, Image.LANCZOS).convert("RGBA")
                x, y = (index % 8) * cell + pad, (index // 8) * cell + pad
                atlas.paste(small, (x, y))
                ax, ay = ANCHORS[faction][r][k]
                meta[f"{faction}/{name}{k}"] = {
                    "x": x, "y": y, "w": size[0], "h": size[1],
                    "ax": round((ax + 2) * scale / size[0], 4),
                    "ay": round((ay + 2) * scale / size[1], 4),
                }
                index += 1
    out = ROOT / "src" / "assets"
    atlas.save(out / "atlas.png", optimize=True)
    (out / "atlas.json").write_text(json.dumps(meta, indent=1))
    print(f"{index} frames -> {out / 'atlas.png'}")


if __name__ == "__main__":
    main()
