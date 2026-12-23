"""Extrae las fotos reales del catálogo PDF a public/img/productos/ en WebP.

Uso:  python scripts/extract-catalog.py "CATALOGO_DICIEMBRE (1).pdf"
Requiere: pip install pymupdf pillow

Cada página del PDF es un único JPEG incrustado (983×1390). Se extrae el JPEG
original (sin re-rasterizar), se recortan SOLO franjas vacías uniformes
(blanco o negro puro) en los bordes y se guarda como WebP calidad 80.
No se reescala: 983 px ya está por debajo del máximo de 1200 px.
"""
from __future__ import annotations

import io
import sys
from pathlib import Path

import pymupdf
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public" / "img" / "productos"
QUALITY = 80
MAX_SIDE = 1200
PAD = 4  # píxeles de franja que se conservan tras el recorte

# página (1-based) -> (ruta relativa, lados que se pueden recortar)
ALL = "tblr"
PAGES: dict[int, tuple[str, str]] = {}


def add(page: int, path: str, sides: str = ALL) -> None:
    PAGES[page] = (path, sides)


W32 = [28, 30, 32, 33, 34, 36, 38, 40]
W30 = [28, 30, 32, 33, 34, 36, 38]

# Caballero · Largo 32: foto de modelo + 8 tallas por modelo
for model, start in [("501", 2), ("511", 11), ("514", 20), ("505", 29), ("527", 38)]:
    add(start, f"caballero-l32/{model}-modelo.webp")
    for i, w in enumerate(W32):
        add(start + 1 + i, f"caballero-l32/{model}-{w}x32.webp")

# 512: modelo + galería de 3 fotos (págs. 48-50)
add(47, "caballero-l32/512-modelo.webp")
for i, p in enumerate([48, 49, 50], 1):
    add(p, f"caballero-l32/512-{i}.webp")

# Caballero · Largo 30 (portada en pág. 51)
for model, start in [("501", 52), ("514", 59), ("505", 66)]:
    for i, w in enumerate(W30):
        add(start + i, f"caballero-l30/{model}-{w}x30.webp")

# Tallas extra (portada en pág. 73)
for i, w in enumerate([44, 46, 48, 50]):
    add(74 + i, f"tallas-extra/514-{w}x32.webp")

# Dama (portada en pág. 78)
add(79, "dama/721-modelo.webp")
for i, t in enumerate([3, 5, 7, 9, 15, 17]):
    add(80 + i, f"dama/721-t{t}.webp")
add(86, "dama/515-modelo.webp")
for i, t in enumerate([5, 7, 9, 11, 13, 15, 17]):
    add(87 + i, f"dama/515-t{t}.webp")

# American Eagle (portada en pág. 94)
add(95, "ae/ae-modelo.webp")
for i, t in enumerate([28, 30, 32, 34, 36, 38, 40]):
    # T.38 y T.40: solo franjas blancas superior e inferior
    add(96 + i, f"ae/ae-t{t}.webp", "tb" if t in (38, 40) else ALL)


def _empty(pixels: list[tuple[int, int, int]]) -> str | None:
    """'w' si la línea es ≥99.5 % blanco puro, 'k' si es negro puro, None si tiene foto."""
    n = len(pixels)
    if sum(1 for r, g, b in pixels if r >= 245 and g >= 245 and b >= 245) >= n * 0.995:
        return "w"
    if sum(1 for r, g, b in pixels if r <= 10 and g <= 10 and b <= 10) >= n * 0.995:
        return "k"
    return None


def trim_empty_bands(im: Image.Image, sides: str) -> Image.Image:
    small = im.copy()
    small.thumbnail((400, 400))
    sx, sy = im.width / small.width, im.height / small.height
    w, h = small.size
    px = small.load()
    row = lambda y: [px[x, y] for x in range(w)]
    col = lambda x: [px[x, y] for y in range(h)]
    top, bottom, left, right = 0, h, 0, w
    kind = {"t": None, "b": None, "l": None, "r": None}
    if "t" in sides:
        while top < h - 1 and (k := _empty(row(top))):
            top, kind["t"] = top + 1, k
    if "b" in sides:
        while bottom > top + 1 and (k := _empty(row(bottom - 1))):
            bottom, kind["b"] = bottom - 1, k
    if "l" in sides:
        while left < w - 1 and (k := _empty(col(left))):
            left, kind["l"] = left + 1, k
    if "r" in sides:
        while right > left + 1 and (k := _empty(col(right - 1))):
            right, kind["r"] = right - 1, k
    # Franja blanca: se conserva un margen de PAD px. Franja negra (letterbox):
    # se entra 2 px en la foto para no dejar la línea de ruido JPEG.
    pad = {s: (PAD if k == "w" else -2) for s, k in kind.items()}
    box = (
        max(0, int(left * sx) - pad["l"]) if left else 0,
        max(0, int(top * sy) - pad["t"]) if top else 0,
        min(im.width, int(right * sx) + pad["r"]) if right < w else im.width,
        min(im.height, int(bottom * sy) + pad["b"]) if bottom < h else im.height,
    )
    return im.crop(box)


def main(pdf_path: str) -> None:
    doc = pymupdf.open(pdf_path)
    if doc.page_count != 102:
        sys.exit(f"Se esperaban 102 páginas y el PDF tiene {doc.page_count}.")
    total = 0
    for page, (rel, sides) in sorted(PAGES.items()):
        xref = doc[page - 1].get_images()[0][0]
        raw = doc.extract_image(xref)["image"]
        im = Image.open(io.BytesIO(raw)).convert("RGB")
        im = trim_empty_bands(im, sides)
        if max(im.size) > MAX_SIDE:
            im.thumbnail((MAX_SIDE, MAX_SIDE), Image.LANCZOS)
        dest = OUT / rel
        dest.parent.mkdir(parents=True, exist_ok=True)
        im.save(dest, "WEBP", quality=QUALITY, method=6)
        size = dest.stat().st_size
        total += size
        print(f"p{page:3d} -> {rel:34s} {im.width}x{im.height}  {size // 1024} KB")
    print(f"\n{len(PAGES)} imágenes · {total / 1024 / 1024:.1f} MB en {OUT.relative_to(ROOT)}")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    main(sys.argv[1])
