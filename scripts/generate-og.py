"""Генератор app/opengraph-image.png (1200x630) — превью для соцсетей и поиска.

Запуск: python3 scripts/generate-og.py
Шрифт: assets/fonts/Manrope-wght.ttf (Manrope, SIL OFL, скачан из google/fonts).
"""
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
FONT = ROOT / "assets" / "fonts" / "Manrope-wght.ttf"
OUT = ROOT / "app" / "opengraph-image.png"

W, H = 1200, 630
INK = (28, 25, 23)
BODY = (87, 83, 78)
BRAND = (246, 130, 31)
TOP_TINT = (254, 240, 226)


def weight(size: int, wght: int) -> ImageFont.FreeTypeFont:
    font = ImageFont.truetype(str(FONT), size)
    font.set_variation_by_axes([wght])
    return font


def tracked(draw: ImageDraw.ImageDraw, xy, text: str, font, fill, tracking: int) -> int:
    """Рисует текст с межбуквенным интервалом; возвращает итоговую ширину."""
    x, y = xy
    for ch in text:
        draw.text((x, y), ch, font=font, fill=fill)
        x += draw.textlength(ch, font=font) + tracking
    return int(x - xy[0])


def cloud_tile(size: int = 92) -> Image.Image:
    """Скруглённая плитка с градиентом и белым облаком — как app/icon.svg."""
    scale = 4
    s = size * scale
    tile = Image.new("RGBA", (s, s), (0, 0, 0, 0))

    grad = Image.new("RGB", (1, s))
    for y in range(s):
        t = y / (s - 1)
        grad.putpixel(
            (0, y),
            tuple(round(a + (b - a) * t) for a, b in zip((251, 146, 60), (239, 118, 17))),
        )
    grad = grad.resize((s, s))

    mask = Image.new("L", (s, s), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, s - 1, s - 1), radius=int(s * 0.23), fill=255)
    tile.paste(grad, (0, 0), mask)

    d = ImageDraw.Draw(tile)
    cx, cy, r = s / 2, s * 0.55, s * 0.155
    for dx, dy, k in ((-1.15, 0.12, 0.78), (0, 0, 1), (1.1, 0.2, 0.72)):
        rad = r * k
        d.ellipse(
            (cx + dx * r - rad, cy + dy * r - rad, cx + dx * r + rad, cy + dy * r + rad),
            fill=(255, 255, 255, 255),
        )
    d.rounded_rectangle(
        (cx - 2.1 * r, cy + 0.15 * r, cx + 1.85 * r, cy + r * 0.95),
        radius=int(r * 0.4),
        fill=(255, 255, 255, 255),
    )

    return tile.resize((size, size), Image.LANCZOS)


def main() -> None:
    img = Image.new("RGB", (W, H), (255, 255, 255))
    d = ImageDraw.Draw(img)

    # Тёплое свечение сверху — как --page-glow на сайте.
    glow_h = 430
    for y in range(glow_h):
        t = (y / glow_h) ** 2
        color = tuple(round(a + (b - a) * t) for a, b in zip(TOP_TINT, (255, 255, 255)))
        d.line([(0, y), (W, y)], fill=color)

    pad = 80
    img.paste(cloud_tile(92), (pad, 76), cloud_tile(92))
    tracked(d, (pad + 120, 108), "WARP CONFIG RU", weight(24, 700), BRAND, 4)

    title = weight(78, 800)
    d.text((pad, 214), "Конфиги Cloudflare WARP", font=title, fill=INK)
    d.text((pad, 318), "AmneziaWG, Clash или Xray:", font=weight(36, 500), fill=BODY)
    d.text((pad, 368), "готовый файл за пару секунд.", font=weight(36, 500), fill=BODY)

    # Три чипа с форматами.
    x = pad
    chip_font = weight(24, 700)
    for label in ("AmneziaWG", "Clash", "Xray"):
        w = int(d.textlength(label, font=chip_font)) + 44
        d.rounded_rectangle((x, 470, x + w, 522), radius=26, fill=(255, 247, 237), outline=(246, 212, 175), width=2)
        d.text((x + 22, 484), label, font=chip_font, fill=(180, 83, 9))
        x += w + 14

    d.text((pad, 552), "Бесплатно, без своих серверов. Свежие ключи при каждой генерации.", font=weight(24, 500), fill=(120, 113, 108))

    img.save(OUT, "PNG", optimize=True)
    print(f"ok: {OUT} {img.size}")


if __name__ == "__main__":
    main()
