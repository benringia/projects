"""Make img/ from the mockup's pictures.

Usage: python tools/make-images.py <mockup img dir> <repo img dir>
Needs Pillow. Copies each picture under its site name, re-encodes the game cover
to 50 KB or less, and writes the small copies (640 px wide, the fish 480 x 480, 40 KB or less).
"""
import shutil
import sys
from io import BytesIO
from pathlib import Path

from PIL import Image

# mockup name, site name, small copy wanted
PICTURES = [
    ("one-more-pack-page-m", "landing", True),
    ("kiln-and-tide-email-m", "kiln-and-tide", True),
    ("one-more-pack-email-m", "one-more-pack-email", False),
    ("foofash-shots-m", "foofash", True),
    ("Shopify-m", "ben-dev-store", False),
    ("Testemp-m", "testemp", False),
    ("one-more-pack-m", "one-more-pack", True),
    ("ai-logo-m", "fish", True),
    ("ilvfit-logo-m", "ilivfit", False),
]
COVER_LIMIT = 50 * 1024
SMALL_LIMIT = 40 * 1024


def encode(image, quality):
    buffer = BytesIO()
    image.save(buffer, "WEBP", quality=quality, method=6)
    return buffer.getvalue()


def shrink_cover(source):
    image = Image.open(source)
    quality = 80
    while True:
        picture = image
        if quality < 55 and image.width > 1000:
            picture = image.resize((1000, round(image.height * 1000 / image.width)), Image.LANCZOS)
        data = encode(picture, quality)
        if len(data) <= COVER_LIMIT or quality <= 5:
            return data, quality
        quality -= 5


def main(source_dir, target_dir):
    source_dir, target_dir = Path(source_dir), Path(target_dir)
    target_dir.mkdir(parents=True, exist_ok=True)
    for old, new, small in PICTURES:
        source = source_dir / f"{old}.webp"
        target = target_dir / f"{new}.webp"
        if new == "one-more-pack":
            data, quality = shrink_cover(source)
            target.write_bytes(data)
            print(f"{new}: quality {quality}, {len(data)} bytes")
        else:
            shutil.copyfile(source, target)
        if not small:
            continue
        image = Image.open(target)
        width, height = (480, 480) if new == "fish" else (640, round(image.height * 640 / image.width))
        small_image = image.resize((width, height), Image.LANCZOS)
        quality = 80
        data = encode(small_image, quality)
        while len(data) > SMALL_LIMIT and quality > 5:
            quality -= 5
            data = encode(small_image, quality)
        (target_dir / f"{new}-s.webp").write_bytes(data)
        print(f"{new}-s: quality {quality}, {len(data)} bytes")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
