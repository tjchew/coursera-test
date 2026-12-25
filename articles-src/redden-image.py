#!/usr/bin/env python3
"""Olive palette -> red palette (25 Dec 2026) for flat graphics: covers, timelines, calendars, schematics.
Colour only: every pixel keeps its position, so figures and labels are untouched. Each pixel is mapped by hue and lightness:
olive gold -> gold #EFB11D, khaki -> pink, deep greens -> ink, teals and slates -> raspberry, pale tints -> cream or pale pink.
Greys, whites and text stay as they are.
Usage: python3 articles-src/redden-image.py in.jpg out.jpg [--overlay]
Do NOT run it on photos or developer renders. --overlay (text and charts over a photo): only strongly coloured pixels move."""
import sys, numpy as np
from PIL import Image
src, dst = sys.argv[1], sys.argv[2]
overlay = "--overlay" in sys.argv
im = np.asarray(Image.open(src).convert("RGB"), np.float32) / 255
H_, W_, _ = im.shape
r, g, b = im[..., 0], im[..., 1], im[..., 2]
mx, mn = im.max(2), im.min(2); d = mx - mn
dd = np.where(d > 1e-6, d, 1)
h = np.where(mx == r, ((g - b) / dd) % 6, np.where(mx == g, (b - r) / dd + 2, (r - g) / dd + 4)) * 60
h = np.where(d > 1e-6, h, 0)
s = np.where(mx > 0, d / np.where(mx > 0, mx, 1), 0); v = mx
sm = lambda x, a, b: np.clip((x - a) / (b - a), 0, 1)
gold = sm(s, .42, .55) * (h >= 25) * (h < 80)                 # olive gold
khaki = (1 - sm(s, .42, .55)) * sm(s, .14, .24) * (h >= 25) * (h < 80)
cream = (1 - sm(s, .14, .24)) * (h >= 25) * (h < 80)
green = (h >= 80) * (h < 215)
dark = 1 - sm(v, .45, .55); mid = sm(v, .45, .55) * (1 - sm(v, .78, .86)); pale = sm(v, .78, .86)
violet = (h >= 215) * (h < 300)
# target hue / saturation / value per class
def hsv2rgb(H, S, V):
    H = (H % 360) / 60; c = V * S; x = c * (1 - np.abs(H % 2 - 1)); m = V - c; i = H.astype(int) % 6
    z = np.zeros_like(c)
    R = np.choose(i, [c, x, z, z, x, c]); G = np.choose(i, [x, c, c, x, z, z]); B = np.choose(i, [z, z, x, c, c, x])
    return np.stack([R + m, G + m, B + m], 2)
out = im.copy(); weight = np.zeros_like(v)
def blend(w, H, S, V):
    global out, weight
    t = hsv2rgb(H, np.clip(S, 0, 1), np.clip(V, 0, 1)); w = w * sm(s, .10, .16)   # greys stay
    out = out * (1 - w[..., None]) + t * w[..., None]
blend(gold, np.full_like(h, 42), s * 1.2, np.minimum(.96, v * 1.25))
blend(khaki * (1 - dark), np.full_like(h, 346), np.full_like(h, .40), np.ones_like(h))
blend(khaki * dark, np.full_like(h, 350), np.full_like(h, .40), np.full_like(h, .48))
blend(cream, np.full_like(h, 35), s * .8, v)
blend(green * dark, np.full_like(h, 350), np.full_like(h, .45), v * .9)
blend(green * mid, np.full_like(h, 349), np.full_like(h, .60), np.full_like(h, .85))
blend(green * pale, np.full_like(h, 346), s * .8, v)
blend(violet, np.full_like(h, 350), np.full_like(h, .40), v * .8)
if overlay:
    k = sm(s, .35, .50)[..., None]; out = im * (1 - k) + out * k
Image.fromarray((np.clip(out, 0, 1) * 255).astype(np.uint8)).save(dst, quality=92, subsampling=0)
