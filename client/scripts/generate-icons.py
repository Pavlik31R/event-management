"""Генерує іконки PWA та зображення для Open Graph у public/ (потрібен Pillow: pip install pillow).

    python3 scripts/generate-icons.py
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

OUT = Path(__file__).resolve().parent.parent / "public"
BLUE, DARK, WHITE = (37, 99, 235), (30, 64, 175), (255, 255, 255)
FONT = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
SCALE = 4  # малюємо у 4 рази більше й зменшуємо: гладкі краї


def calendar_glyph(draw: ImageDraw.ImageDraw, size: int, padding: float):
    """Біла «сторінка календаря» з кільцями та сіткою днів. padding — частка розміру навколо знака."""
    p = size * padding
    box = (p, p * 1.15, size - p, size - p)
    w, h = box[2] - box[0], box[3] - box[1]
    r = w * 0.12
    draw.rounded_rectangle(box, radius=r, fill=WHITE)
    draw.rounded_rectangle((box[0], box[1], box[2], box[1] + h * 0.26), radius=r, fill=DARK)
    draw.rectangle((box[0], box[1] + h * 0.15, box[2], box[1] + h * 0.26), fill=DARK)
    for fx in (0.28, 0.72):  # кільця
        cx = box[0] + w * fx
        draw.rounded_rectangle((cx - w * 0.035, box[1] - h * 0.09, cx + w * 0.035, box[1] + h * 0.14), radius=w * 0.035, fill=WHITE)
    cell = w * 0.13
    for row in range(3):
        for col in range(4):
            x = box[0] + w * (0.13 + col * 0.215)
            y = box[1] + h * (0.40 + row * 0.19)
            color = BLUE if (row, col) != (1, 2) else (245, 158, 11)  # виділений день
            draw.rounded_rectangle((x, y, x + cell, y + cell * 0.85), radius=cell * 0.2, fill=color)


def icon(size: int, *, rounded: bool, padding: float) -> Image.Image:
    big = size * SCALE
    image = Image.new("RGBA", (big, big), (0, 0, 0, 0))
    draw = ImageDraw.Draw(image)
    if rounded:
        draw.rounded_rectangle((0, 0, big, big), radius=big * 0.22, fill=BLUE)
    else:
        draw.rectangle((0, 0, big, big), fill=BLUE)  # maskable: фон на всю площу, знак у «безпечній зоні»
    calendar_glyph(draw, big, padding)
    return image.resize((size, size), Image.LANCZOS)


def og_image():
    width, height = 1200, 630
    image = Image.new("RGB", (width, height), BLUE)
    draw = ImageDraw.Draw(image)
    glyph = icon(300, rounded=False, padding=0.12)
    mask = Image.new("L", (300, 300), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, 300, 300), radius=60, fill=255)
    image.paste(glyph.convert("RGB"), (90, 165), mask)
    title, sub = ImageFont.truetype(FONT, 96), ImageFont.truetype(FONT, 40)
    draw.text((450, 215), "Events", font=title, fill=WHITE)
    draw.text((450, 340), "Система управління подіями:", font=sub, fill=(219, 234, 254))
    draw.text((450, 395), "реєстрація та сповіщення", font=sub, fill=(219, 234, 254))
    draw.text((450, 450), "в реальному часі", font=sub, fill=(219, 234, 254))
    image.save(OUT / "og-image.png", optimize=True)


if __name__ == "__main__":
    icon(192, rounded=True, padding=0.2).save(OUT / "pwa-192x192.png", optimize=True)
    icon(512, rounded=True, padding=0.2).save(OUT / "pwa-512x512.png", optimize=True)
    icon(512, rounded=False, padding=0.3).save(OUT / "pwa-maskable-512x512.png", optimize=True)
    icon(180, rounded=False, padding=0.2).convert("RGB").save(OUT / "apple-touch-icon.png", optimize=True)
    og_image()
    print("Готово:", ", ".join(sorted(p.name for p in OUT.glob("*.png"))))
