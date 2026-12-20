#!/usr/bin/env python3
"""Build docs/fa/screenshots/demo.gif from the sanitized demo screenshots.

Requires Pillow with libraqm (for Persian shaping) and the Vazirmatn font.
Run from the repository root: python3 scripts/fa/make-demo-gif.py
"""
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[2]
SCREENSHOTS = ROOT / "docs" / "fa" / "screenshots"
OUTPUT = SCREENSHOTS / "demo.gif"

WIDTH, HEIGHT = 920, 640
BG_TOP = (11, 18, 32)
BG_BOTTOM = (18, 30, 52)
TEXT = (232, 238, 247)
MUTED = (151, 170, 198)
ACCENT = (56, 189, 248)

VAZIR_BOLD = "/usr/share/fonts/truetype/vazirmatn/Vazirmatn-SemiBold.ttf"
VAZIR_REGULAR = "/usr/share/fonts/truetype/vazirmatn/Vazirmatn-Regular.ttf"
LATIN_REGULAR = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
LATIN_BOLD = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"


def font(path: str, size: int) -> ImageFont.FreeTypeFont:
    try:
        return ImageFont.truetype(path, size)
    except OSError:
        return ImageFont.load_default()


def vertical_gradient(top, bottom, width, height):
    image = Image.new("RGB", (width, height), top)
    draw = ImageDraw.Draw(image)
    for y in range(height):
        t = y / max(1, height - 1)
        color = tuple(round(top[i] + (bottom[i] - top[i]) * t) for i in range(3))
        draw.line([(0, y), (width, y)], fill=color)
    return image


def rounded_mask(image: Image.Image, radius: int) -> Image.Image:
    mask = Image.new("L", image.size, 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, image.width - 1, image.height - 1], radius=radius, fill=255)
    return mask


def fit_image(image: Image.Image, box_w: int, box_h: int) -> Image.Image:
    scale = min(box_w / image.width, box_h / image.height)
    size = (max(1, round(image.width * scale)), max(1, round(image.height * scale)))
    return image.resize(size, Image.Resampling.LANCZOS)


def draw_header(draw: ImageDraw.ImageDraw) -> None:
    title_font = font(VAZIR_BOLD, 27)
    sub_font = font(LATIN_REGULAR, 13)
    draw.text((WIDTH - 34, 20), "ZCode فارسی — نسخه راست‌چین", font=title_font, fill=TEXT, anchor="ra", direction="rtl", language="fa")
    draw.text((34, 34), "Persian RTL fork of ZCode  ·  smart bidi  ·  self-updating", font=sub_font, fill=MUTED)
    draw.line([(34, 78), (WIDTH - 34, 78)], fill=(32, 48, 74), width=1)
    draw.rectangle([WIDTH - 80, 78 - 2, WIDTH - 34, 78 + 2], fill=ACCENT)


def draw_footer(draw: ImageDraw.ImageDraw, caption: str, step: int, total: int) -> None:
    caption_font = font(LATIN_BOLD, 15)
    link_font = font(LATIN_REGULAR, 13)
    draw.text((34, HEIGHT - 46), caption, font=caption_font, fill=TEXT)
    draw.text((WIDTH - 34, HEIGHT - 45), "github.com/sardari-dev/ZCode", font=link_font, fill=MUTED, anchor="ra")
    # Progress dots
    for index in range(total):
        cx = 34 + index * 16
        cy = HEIGHT - 20
        fill = ACCENT if index == step else (52, 74, 108)
        draw.ellipse([cx - 4, cy - 4, cx + 4, cy + 4], fill=fill)


def build_slide(image: Image.Image, caption: str, step: int, total: int, crop=None) -> Image.Image:
    canvas = vertical_gradient(BG_TOP, BG_BOTTOM, WIDTH, HEIGHT).convert("RGB")
    draw = ImageDraw.Draw(canvas)
    draw_header(draw)

    source = image.crop(crop) if crop else image
    box_w, box_h = WIDTH - 68, HEIGHT - 78 - 86
    fitted = fit_image(source, box_w, box_h)
    x = (WIDTH - fitted.width) // 2
    y = 96 + (box_h - fitted.height) // 2
    shadow = Image.new("RGBA", (fitted.width + 24, fitted.height + 24), (0, 0, 0, 0))
    ImageDraw.Draw(shadow).rounded_rectangle([8, 10, fitted.width + 16, fitted.height + 18], radius=18, fill=(0, 0, 0, 120))
    canvas.paste(shadow, (x - 12, y - 8), shadow)
    canvas.paste(fitted, (x, y), rounded_mask(fitted, 12))

    draw = ImageDraw.Draw(canvas)
    draw_footer(draw, caption, step, total)
    return canvas


def blend(a: Image.Image, b: Image.Image, alpha: float) -> Image.Image:
    return Image.blend(a, b, alpha)


def main() -> None:
    demo = Image.open(SCREENSHOTS / "demo-chat.png").convert("RGB")
    update = Image.open(SCREENSHOTS / "update-button.png").convert("RGB")

    slides = [
        build_slide(
            demo,
            "Smart RTL chat: Persian right, English left, mixed lines stay RTL",
            0,
            3,
        ),
        build_slide(
            demo,
            "RTL tables and isolated Persian comments inside LTR code",
            1,
            3,
            crop=(600, 132, 1560, 596),
        ),
        build_slide(
            update,
            "Built-in auto-update from the fork's own GitHub Releases feed",
            2,
            3,
        ),
    ]

    frames = []
    hold = 18
    fade = 6
    for index, slide in enumerate(slides):
        frames.extend([slide] * hold)
        next_slide = slides[(index + 1) % len(slides)]
        for step in range(1, fade + 1):
            frames.append(blend(slide, next_slide, step / (fade + 1)))

    # Reduce to a small adaptive palette for a compact, README-friendly GIF.
    paletted = [frame.convert("P", palette=Image.Palette.ADAPTIVE, colors=128) for frame in frames]
    paletted[0].save(
        OUTPUT,
        save_all=True,
        append_images=paletted[1:],
        duration=80,
        loop=0,
        optimize=True,
        disposal=2,
    )
    print(f"Wrote {OUTPUT} ({OUTPUT.stat().st_size / 1024:.0f} KiB, {len(frames)} frames)")


if __name__ == "__main__":
    main()
