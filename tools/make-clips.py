"""Make the clips in video/ that play when someone points at a picture.

Usage: python tools/make-clips.py <captures dir> <repo root>
Needs imageio-ffmpeg (its ffmpeg has libx264). Cuts each source, drops its sound and metadata, scales it to the
screen's size at 30 fps and saves an H.264 MP4 that can start playing before it has all loaded (+faststart).
The CRF starts at 23 and goes up by 2 until the clip weighs 1 MiB or less.
"""
import subprocess
import sys
from pathlib import Path

import imageio_ffmpeg

# source in the captures folder, clip name, start (s), length (s), width, height.
# The game clip loops: it starts at 4.4 s, once the pack opening's letterbox bars have slid away, and stops at 9.4 s,
# before the trailer cuts from the fight to the Open 10 grid.
CLIPS = [
    ("landing-desk.mp4", "landing-desk", 0.0, 8.9, 800, 506),
    ("landing-phone.mp4", "landing-phone", 0.0, 8.9, 300, 650),
    ("one-more-pack-trailer.mp4", "one-more-pack", 4.4, 5.0, 960, 540),
]
LIMIT = 1024 * 1024
FIRST_CRF, LAST_CRF = 23, 35


def encode(source, out, start, length, width, height, crf):
    subprocess.run([
        imageio_ffmpeg.get_ffmpeg_exe(), "-y", "-loglevel", "error", "-ss", str(start), "-t", str(length),
        "-i", str(source), "-an", "-map_metadata", "-1", "-vf", f"scale={width}:{height}:flags=lanczos,setsar=1,fps=30",
        "-c:v", "libx264", "-preset", "slow", "-profile:v", "high", "-pix_fmt", "yuv420p", "-crf", str(crf),
        "-movflags", "+faststart", str(out),
    ], check=True)
    return out.stat().st_size


def main(captures, root):
    captures, out_dir = Path(captures), Path(root) / "video"
    out_dir.mkdir(parents=True, exist_ok=True)
    for source, name, start, length, width, height in CLIPS:
        out = out_dir / f"{name}.mp4"
        for crf in range(FIRST_CRF, LAST_CRF + 1, 2):
            size = encode(captures / source, out, start, length, width, height, crf)
            if size <= LIMIT:
                print(f"{name}: crf {crf}, {size} bytes")
                break
        else:
            out.unlink()
            sys.exit(f"{name} does not fit in 1 MiB at CRF {LAST_CRF}")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
