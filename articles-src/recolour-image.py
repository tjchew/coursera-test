#!/usr/bin/env python3
"""Recolour a flat infographic (cover, timeline, calendar, schematic) from the old pink/violet/orange palette to the site's
olive, slate and deep green. Colour only: every pixel keeps its position, so figures and labels are untouched.
Greys, whites and photos' neutral areas are left alone. Do NOT run it on photos, maps or developer renders.
Usage: python3 articles-src/recolour-image.py in.jpg out.jpg [--keep-cream] [--graphics-only] [--red-warning]
--graphics-only: for text and charts laid over a PHOTO; only the bright pink, orange and violet graphic pixels change and the photo keeps its colours."""
import sys, numpy as np
from PIL import Image
src, dst = sys.argv[1], sys.argv[2]
keep_cream = "--keep-cream" in sys.argv
graphics_only = "--graphics-only" in sys.argv
red_warning = "--red-warning" in sys.argv
im = Image.open(src).convert("RGB")
rgb = np.asarray(im, dtype=np.float32) / 255
mx, mn = rgb.max(2), rgb.min(2); d = mx - mn
r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
h = np.zeros_like(mx)
m = d > 1e-6
rc = np.where(m & (mx == r), ((g - b) / np.where(m, d, 1)) % 6, 0)
gc = np.where(m & (mx == g) & (mx != r), (b - r) / np.where(m, d, 1) + 2, 0)
bc = np.where(m & (mx == b) & (mx != r) & (mx != g), (r - g) / np.where(m, d, 1) + 4, 0)
h = (rc + gc + bc) * 60 % 360
s = np.where(mx > 0, d / np.where(mx > 0, mx, 1), 0); v = mx
def interp(x, xs, ys): return np.interp(x, xs, ys)
# hue anchors (old hue -> new hue, saturation scale), wrapping at 360
H = [0, 15, 30, 50, 70, 100, 150, 190, 215, 250, 275, 310, 335, 360]
NH = [50, 48, 46, 50, 70, 110, 135, 196, 198, 176, 176, 55, 50, 50]   # greens/blues -> deep green and slate, pinks -> olive
SS = [.8, .75, .7, .65, .6, .55, .6, .62, .62, .6, .6, .75, .8, .8]
VS = [.62, .66, .72, .78, .8, .7, .58, .9, .9, .66, .66, .62, .62, .62]   # darker values so the olive and slate read as olive and slate
nh = interp(h, H, NH); ss = interp(h, H, SS); vs = interp(h, H, VS)
# dark violet/navy backgrounds -> deep green, lighter violet/blue accents -> slate
dark = np.clip((0.55 - v) / 0.25, 0, 1) * ((h > 190) & (h < 320))
nh = nh * (1 - dark) + 140 * dark
ns = np.where(s < 0.10, s, np.minimum(1, s * ss))      # greys and whites stay as they are
if not keep_cream:
    cream = (s < 0.16) & (s >= 0.02) & (v > 0.9)   # old cream or pale blue page tint -> the new warm grey-white
    ns = np.where(cream, np.minimum(s, 0.06), ns); nh = np.where(cream, 48, nh)
strong = np.clip((s - 0.18) / 0.25, 0, 1)   # only clearly coloured pixels get darker; tints and greys keep their lightness
nv = np.where(s < 0.10, v, v * (1 - strong * (1 - vs) * (1 - dark)))
if red_warning:   # red that means "warning" (a must-not box, a not-allowed line) stays red, in a muted brick red
    red = ((h >= 335) | (h <= 15)) & (s > 0.08)
    nh = np.where(red, 8, nh); ns = np.where(red, np.where(s > 0.3, np.minimum(1, s * 0.8), s), ns)
    nv = np.where(red & (s > 0.3), v * 0.72, nv)
# back to RGB
hh = nh / 60; c = nv * ns; x = c * (1 - np.abs(hh % 2 - 1)); m0 = nv - c
z = np.zeros_like(c); i = hh.astype(int) % 6
R = np.choose(i, [c, x, z, z, x, c]); G = np.choose(i, [x, c, c, x, z, z]); B = np.choose(i, [z, z, x, c, c, x])
out = np.stack([R + m0, G + m0, B + m0], 2)
if graphics_only:
    warm = ((h >= 250) | (h <= 35)) & (s > 0.2) & (v > 0.6)
    w = np.clip((s - 0.2) / 0.1, 0, 1) * np.clip((v - 0.6) / 0.12, 0, 1) * warm
    out = out * w[..., None] + rgb * (1 - w[..., None])
Image.fromarray((np.clip(out, 0, 1) * 255).astype(np.uint8)).save(dst, quality=92, subsampling=0)
