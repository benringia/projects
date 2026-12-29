"""Make the scenes' screens in img/scenes/ from captures of the live pages.

Usage: python tools/make-scenes.py <captures dir> <repo root>
Needs Pillow. Each scene reads <name>-desk.png and <name>-phone.png (full-page captures, see CLAUDE.md,
"Scene pictures and clips"), and <name>-desk-2.png and <name>-phone-2.png for a second view. It writes:
- stills, the top of the page in the screen's shape: <name>-desk.webp (800 x 505), <name>-desk-400.webp
  (400 x 253), <name>-phone.webp (300 x 649), <name>-phone-150.webp (150 x 325);
- tours, the whole page: <name>-desk-tour.webp (800 wide) and <name>-phone-tour.webp (300 wide), 256 KB at most;
- second views: <name>-desk-2.webp (800 x 505) and <name>-phone-2.webp (300 x 649).
"""
import sys
from io import BytesIO
from pathlib import Path

from PIL import Image

# scene name, what plays when someone points at it: "tour" (the tall screenshots), "views" (a second view),
# "clip" (recordings, made by tools/make-clips.py; this tool makes only their stills)
SCENES = [
    ("kyc", "tour"),
    ("foofash", "tour"),
    ("ilivfit", "tour"),
    ("testemp", "tour"),
    ("kiln-and-tide", "tour"),
    ("one-more-pack-email", "tour"),
    ("fish", "views"),
    ("inbox-triage", "views"),
    ("landing", "clip"),
]
SHAPES = {"desk": (1425, 900), "phone": (390, 844)}  # each screen's width to height
STILLS = {"desk": [("", 800, 505, 40), ("-400", 400, 253, 14)], "phone": [("", 300, 649, 20), ("-150", 150, 325, 8)]}
TOUR_WIDTH = {"desk": 800, "phone": 300}
TOUR_LIMIT = 256
WEBP_MAX = 16383
KB = 1024


def top_box(image, shape):
    """The largest box of the screen's shape at the top of the capture, centred across."""
    ratio_w, ratio_h = shape
    width = min(image.width, round(image.height * ratio_w / ratio_h))
    height = round(width * ratio_h / ratio_w)
    left = (image.width - width) // 2
    return image.crop((left, 0, left + width, height))


def fit(image, limit_kb, start, path):
    """Save as WebP, lowering the quality by 5 until the file weighs limit_kb or less."""
    for quality in range(start, 29, -5):
        buffer = BytesIO()
        image.save(buffer, "WEBP", quality=quality, method=6)
        if buffer.tell() <= limit_kb * KB:
            path.write_bytes(buffer.getvalue())
            print(f"{path.name}: quality {quality}, {buffer.tell()} bytes")
            return
    sys.exit(f"{path.name} does not fit in {limit_kb} KB at quality 30")


def main(captures, root):
    captures, out = Path(captures), Path(root) / "img" / "scenes"
    out.mkdir(parents=True, exist_ok=True)
    for name, live in SCENES:
        for screen, shape in SHAPES.items():
            capture = Image.open(captures / f"{name}-{screen}.png").convert("RGB")
            still = top_box(capture, shape)
            for suffix, width, height, limit in STILLS[screen]:
                fit(still.resize((width, height), Image.LANCZOS), limit, 80, out / f"{name}-{screen}{suffix}.webp")
            if live == "tour":
                width = TOUR_WIDTH[screen]
                tour = capture.resize((width, round(capture.height * width / capture.width)), Image.LANCZOS)
                tour = tour.crop((0, 0, width, min(tour.height, WEBP_MAX)))
                fit(tour, TOUR_LIMIT, 75, out / f"{name}-{screen}-tour.webp")
            if live == "views":
                view = top_box(Image.open(captures / f"{name}-{screen}-2.png").convert("RGB"), shape)
                _, width, height, limit = STILLS[screen][0]
                fit(view.resize((width, height), Image.LANCZOS), limit, 80, out / f"{name}-{screen}-2.webp")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
