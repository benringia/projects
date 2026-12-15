"""Make the How I work pictures in img/how/ and the More work pictures in img/more/ from captures of the live pages.

Usage: python tools/make-shots.py <captures dir> <repo root>
Needs Pillow. Each SHOTS entry crops its capture from the top to the output's shape, resizes it and saves a WebP.
"""
import sys
from io import BytesIO
from pathlib import Path

from PIL import Image

# capture png name, output path, width, height, most KB
SHOTS = [
    ("foofash-tablet.png", "img/how/foofash-tablet.webp", 540, 420, 30),
    ("petfit.png", "img/more/petfit.webp", 800, 500, 40),
    ("petfit.png", "img/more/petfit-400.webp", 400, 250, 14),
    ("barlow-blinds.png", "img/more/barlow-blinds.webp", 800, 500, 40),
    ("barlow-blinds.png", "img/more/barlow-blinds-400.webp", 400, 250, 14),
    ("byrom-audiology.png", "img/more/byrom-audiology.webp", 800, 500, 40),
    ("byrom-audiology.png", "img/more/byrom-audiology-400.webp", 400, 250, 14),
    ("ldp-transport.png", "img/more/ldp-transport.webp", 800, 500, 40),
    ("ldp-transport.png", "img/more/ldp-transport-400.webp", 400, 250, 14),
    ("hortons-steam-fair.png", "img/more/hortons-steam-fair.webp", 800, 500, 40),
    ("hortons-steam-fair.png", "img/more/hortons-steam-fair-400.webp", 400, 250, 14),
    ("bezza-wear.png", "img/more/bezza-wear.webp", 800, 500, 40),
    ("bezza-wear.png", "img/more/bezza-wear-400.webp", 400, 250, 14),
    ("flappy-plane.png", "img/more/flappy-plane.webp", 800, 500, 40),
    ("flappy-plane.png", "img/more/flappy-plane-400.webp", 400, 250, 14),
]
KB = 1024


def top_box(image, width, height):
    """The largest box of the output's shape at the top of the capture, centred across."""
    box_width = min(image.width, round(image.height * width / height))
    box_height = round(box_width * height / width)
    left = (image.width - box_width) // 2
    return image.crop((left, 0, left + box_width, box_height))


def fit(image, limit_kb, path):
    """Save as WebP, starting at quality 80 and lowering it by 5 until the file weighs limit_kb or less."""
    for quality in range(80, 29, -5):
        buffer = BytesIO()
        image.save(buffer, "WEBP", quality=quality, method=6)
        if buffer.tell() <= limit_kb * KB:
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(buffer.getvalue())
            print(f"{path.name}: quality {quality}, {buffer.tell()} bytes")
            return
    sys.exit(f"{path.name} does not fit in {limit_kb} KB at quality 30")


def main(captures, root):
    for capture, output, width, height, limit in SHOTS:
        image = Image.open(Path(captures) / capture).convert("RGB")
        fit(top_box(image, width, height).resize((width, height), Image.LANCZOS), limit, Path(root) / output)


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
