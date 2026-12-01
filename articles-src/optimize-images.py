#!/usr/bin/env python3
"""Shrinks the JPEGs that build.mjs copies into articles/img/ (the live copies only; articles-src/img/ is left as is).
Resizes anything wider than 1,400px (2x the 720px article column) and re-saves at quality 78, progressive.
A file is only replaced when the result is at least 5% smaller. Same input always gives the same output.
Needs Pillow (pip install pillow). build.mjs runs it automatically and skips it with a warning if Pillow is missing."""
import io, os, sys
from PIL import Image

MAX_W, QUALITY = 1400, 78
before = after = 0
for folder in sys.argv[1:]:
    for name in sorted(os.listdir(folder)):
        if not name.lower().endswith((".jpg", ".jpeg")):
            continue
        path = os.path.join(folder, name)
        raw = open(path, "rb").read()
        im = Image.open(io.BytesIO(raw)); im.load()
        if im.mode != "RGB":
            im = im.convert("RGB")
        if im.width > MAX_W:
            im = im.resize((MAX_W, round(im.height * MAX_W / im.width)), Image.LANCZOS)
        buf = io.BytesIO(); im.save(buf, "JPEG", quality=QUALITY, optimize=True, progressive=True)
        out = buf.getvalue()
        before += len(raw)
        if len(out) < len(raw) * 0.95:
            open(path, "wb").write(out); after += len(out)
        else:
            after += len(raw)
        if len(min(out, raw, key=len)) > 300_000:
            print(f"  warning: {name} is still over 300 KB", file=sys.stderr)
print(f"images: {before // 1024} KB -> {after // 1024} KB")
