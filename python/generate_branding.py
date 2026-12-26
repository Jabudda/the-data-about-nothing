"""Create every branding asset from the supplied coffee-cup icon.

Run:  python python/generate_branding.py

Source: ``branding-source/icon-source.webp`` (the 1254 x 1254 artwork supplied
with the project brief). Outputs go to ``public``:

    apple-touch-icon.png      180 x 180, square corners (iOS rounds them itself)
    favicon.png               32 x 32
    favicon.ico               16, 32 and 48 px in one file
    branding/icon-192.png     application icon
    branding/icon-512.png     large application icon
    branding/social-card.png  1200 x 630 sharing graphic
"""
from __future__ import annotations

import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

sys.path.insert(0, str(Path(__file__).resolve().parent))
from tdan import ROOT  # noqa: E402

SOURCE = ROOT / "branding-source" / "icon-source.webp"
PUBLIC = ROOT / "public"
BACKGROUND = (32, 35, 41)       # sampled from the icon's corner
CREAM = (252, 245, 232)
GOLD = (237, 198, 102)
MUTED = (167, 173, 184)
EMERALD = (26, 176, 98)
TAGLINE = "Data is everywhere. Presenting it properly is everything."


def font(size: int, bold: bool = False) -> ImageFont.FreeTypeFont:
    """DejaVu Sans ships with Matplotlib, so this works wherever the examples do."""
    import matplotlib
    name = "DejaVuSans-Bold.ttf" if bold else "DejaVuSans.ttf"
    return ImageFont.truetype(str(Path(matplotlib.get_data_path()) / "fonts" / "ttf" / name), size)


def square(icon: Image.Image, size: int) -> Image.Image:
    return icon.resize((size, size), Image.LANCZOS)


def social_card(icon: Image.Image) -> Image.Image:
    card = Image.new("RGB", (1200, 630), BACKGROUND)
    card.paste(square(icon, 470), (60, 80))
    draw = ImageDraw.Draw(card)
    x = 570
    size = 74
    while draw.textlength("ABOUT NOTHING", font=font(size, True)) > 1200 - x - 50:
        size -= 2                                   # shrink the title until it fits
    draw.text((x, 160), "THE DATA", font=font(size, True), fill=CREAM)
    draw.text((x, 160 + size * 1.25), "ABOUT NOTHING", font=font(size, True), fill=CREAM)
    draw.rectangle((x, 345, x + 96, 351), fill=EMERALD)
    for i, line in enumerate(["Data is everywhere.", "Presenting it properly is everything."]):
        draw.text((x, 378 + i * 44), line, font=font(30), fill=GOLD)
    draw.text((x, 500), "An unofficial educational project. All data is synthetic.",
              font=font(20), fill=MUTED)
    return card


def main():
    icon = Image.open(SOURCE).convert("RGB")
    (PUBLIC / "branding").mkdir(parents=True, exist_ok=True)
    outputs = {
        PUBLIC / "apple-touch-icon.png": square(icon, 180),
        PUBLIC / "favicon.png": square(icon, 32),
        PUBLIC / "branding" / "icon-192.png": square(icon, 192),
        PUBLIC / "branding" / "icon-512.png": square(icon, 512),
        PUBLIC / "branding" / "social-card.png": social_card(icon),
    }
    for path, image in outputs.items():
        image.save(path, optimize=True)
        print(f"{path.relative_to(ROOT)}  {image.size[0]} x {image.size[1]}")
    square(icon, 48).save(PUBLIC / "favicon.ico", sizes=[(16, 16), (32, 32), (48, 48)])
    print("public/favicon.ico  16, 32, 48")


if __name__ == "__main__":
    main()
