#!/usr/bin/env python3
"""Copy images into dest, compressing any file over 1 MB (or very large pixel size).

Keeps the slot name (stem). JPEG stays JPEG; PNG/WebP over the limit become WebP.
Usage:
  python3 scripts/compress_image.py SRC_DIR DEST_DIR
"""
from __future__ import annotations

import shutil
import sys
from pathlib import Path

from PIL import Image

MAX_BYTES = 1_000_000
MAX_EDGE = 2400
EXTS = {".png", ".jpg", ".jpeg", ".webp", ".gif"}


def _resize(im: Image.Image, max_edge: int = MAX_EDGE) -> Image.Image:
    if max(im.size) <= max_edge:
        return im
    r = max_edge / max(im.size)
    return im.resize((int(im.size[0] * r), int(im.size[1] * r)), Image.Resampling.LANCZOS)


def compress_file(src: Path, dest_dir: Path, stem: str | None = None) -> Path:
    dest_dir.mkdir(parents=True, exist_ok=True)
    stem = stem or src.stem
    suffix = src.suffix.lower()
    if suffix == ".img":
        suffix = ".jpg"

    im = Image.open(src)
    small_enough = src.stat().st_size <= MAX_BYTES and max(im.size) <= 3200
    if small_enough and suffix in {".jpg", ".jpeg", ".png", ".webp", ".gif"}:
        out_suffix = ".jpg" if suffix == ".jpeg" else suffix
        dest = dest_dir / f"{stem}{out_suffix}"
        if src.resolve() != dest.resolve():
            shutil.copyfile(src, dest)
        return dest

    if suffix in {".jpg", ".jpeg"}:
        im2 = _resize(im.convert("RGB"))
        dest = dest_dir / f"{stem}.jpg"
        im2.save(dest, format="JPEG", quality=85, optimize=True, progressive=True)
        return dest

    if im.mode == "P":
        im = im.convert("RGBA")
    im2 = _resize(im)
    dest = dest_dir / f"{stem}.webp"
    im2.save(dest, format="WEBP", quality=88, method=6)
    if dest.stat().st_size > MAX_BYTES:
        im2.save(dest, format="WEBP", quality=80, method=6)
    return dest


def compress_dir(src_dir: Path, dest_dir: Path) -> list[Path]:
    dest_dir.mkdir(parents=True, exist_ok=True)
    written = []
    for src in sorted(src_dir.iterdir()):
        if not src.is_file() or src.suffix.lower() not in EXTS | {".img"}:
            continue
        out = compress_file(src, dest_dir)
        written.append(out)
        src_kb = src.stat().st_size / 1024
        dst_kb = out.stat().st_size / 1024
        flag = "compressed" if out.name != src.name or dst_kb < src_kb * 0.95 or src.stat().st_size > MAX_BYTES else "copied"
        print(f"  {flag:11} {src.name} {src_kb:.0f}KB -> {out.name} {dst_kb:.0f}KB")
    return written


if __name__ == "__main__":
    if len(sys.argv) != 3:
        sys.exit("usage: compress_image.py SRC_DIR DEST_DIR")
    compress_dir(Path(sys.argv[1]), Path(sys.argv[2]))
