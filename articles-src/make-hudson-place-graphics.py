# Graphics for the Hudson Place Residences article (red palette): cover (skyline render), developer renders, an OSM map with the real site
# shape and 500m / 1km rings, the stock dot grid and the key-dates timeline.
# Usage: python3 -I make-hudson-place-graphics.py <srcdir> <outdir>
#   srcdir: skyline.jpg lap.jpg aerial.jpg (developer renders, "Artist's Impression")   outdir: articles-src/img
# Stock figures (STOCK below) come from the developer's stock screen supplied by tj on 29 Dec 2026; change them there and re-run.
import sys, math, io, urllib.request
from PIL import Image, ImageDraw, ImageFont
Image.MAX_IMAGE_PIXELS = None
src, out = sys.argv[1:3]
F = lambda n, w="Bold": ImageFont.truetype(f"/usr/share/fonts/opentype/inter/Inter-{w}.otf", n)
RED, RASP, PINK, GOLD, CREAM, INK, WINE = "#E43D12", "#D6536D", "#FFA2B6", "#EFB11D", "#EBE9E1", "#2a1a1d", "#7a4a52"
SLUG = "hudson-place-residences"
ASOF = "29 December 2026"
# (label, total homes, sold, reserved, available). 4BR premium = 1,152 sq ft (floor plans D1a, D1b); suite + flexi = 1,432 sq ft (D2a, D2b).
STOCK = [("2-BED", 183, 162, 0, 21), ("3-BED", 71, 69, 0, 2), ("4-BED|1,152 sq ft", 26, 26, 0, 0), ("4-BED|1,432 sq ft", 42, 5, 0, 37), ("PENTHOUSE", 5, 2, 0, 3)]
TOTAL = sum(s[1] for s in STOCK); LEFT = sum(s[4] for s in STOCK); SOLD = sum(s[2] for s in STOCK)
assert (TOTAL, LEFT, SOLD) == (327, 63, 264), (TOTAL, LEFT, SOLD)

# 1. cover 1440x810: dusk render (tower and skyline) with a signpost
a = Image.open(f"{src}/skyline.jpg").convert("RGB")
a = a.crop((0, 0, a.width, int(a.height * 0.925)))  # drop the render's own caption strip, which the crop would cut in half
cw, ch = 1440, 810
s = max(cw / a.width, ch / a.height); a = a.resize((int(a.width * s) + 1, int(a.height * s) + 1), Image.LANCZOS)
cover = a.crop((0, 0, cw, ch)).convert("RGBA")
sh = Image.new("RGBA", cover.size, (0, 0, 0, 0)); sd = ImageDraw.Draw(sh)
for i in range(300):
    sd.rectangle([0, ch - i, cw, ch - i], fill=(42, 26, 29, int(170 * (1 - i / 300))))
cover = Image.alpha_composite(cover, sh)
d = ImageDraw.Draw(cover)
d.rounded_rectangle([46, 40, 700, 128], radius=14, fill=RED)
d.text((72, 58), "HUDSON PLACE RESIDENCES", font=F(40, "ExtraBold"), fill="white")
px0 = 1000
d.rectangle([px0 + 150, 440, px0 + 168, 790], fill="#3b2a2d")
def board(y, text, col, tcol="white", w=520):
    x1 = px0 + 159 - w // 2 + 20
    pts = [(x1, y), (x1 + w - 34, y), (x1 + w, y + 29), (x1 + w - 34, y + 58), (x1, y + 58)]
    d.polygon(pts, fill=col)
    d.text((x1 + 18, y + 14), text, font=F(24, "ExtraBold"), fill=tcol)
board(450, "63 OF 327 HOMES LEFT", RED)
board(520, "37 ARE ONE 4-BEDROOM", GOLD, INK)
board(590, "5 OF THOSE 42 SOLD", RASP)
d.text((46, 760), "Artist's impression from the developer. For illustration only; the completed project may differ.", font=F(15, "Regular"), fill="#f3ece4")
cover.convert("RGB").save(f"{out}/{SLUG}-cover.jpg", quality=86)

# 2. developer renders, kept whole
for name, fn, width in (("lap-pool", "lap", 1600), ("aerial", "aerial", 1500)):
    im = Image.open(f"{src}/{fn}.jpg").convert("RGB"); im = im.resize((width, int(im.height * width / im.width)), Image.LANCZOS)
    im.save(f"{out}/{SLUG}-{name}.jpg", quality=82)

# 3. OSM map with the real site shape (lot as drawn on OneMap, tj's screenshot, traced on OSM zoom 18)
Z18 = (52902656, 33313024)  # pixel origin of the zoom-18 tile block used for tracing
poly18 = [(572, 213), (712, 288), (655, 425), (630, 432), (515, 322)]
def px(lat, lon, z):
    n = 256 * 2 ** z; return (lon + 180) / 360 * n, (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * n
def unpx(x, y, z):
    n = 256 * 2 ** z; return math.degrees(math.atan(math.sinh(math.pi * (1 - 2 * y / n)))), x / n * 360 - 180
poly_ll = [unpx(Z18[0] + x, Z18[1] + y, 18) for x, y in poly18]
LAT = sum(p[0] for p in poly_ll) / len(poly_ll); LON = sum(p[1] for p in poly_ll) / len(poly_ll)
MRT = unpx(52901120 + 665, 33311744 + 425, 18)          # one-north MRT, as marked on OSM
NTP = unpx(26451712 + 335, 16655872 + 170, 17)          # New Town Primary School, as marked on OSM
FMP = unpx(52901120 + 190, 33311744 + 345, 18)          # Fairfield Methodist Primary (bus stop opposite the school on OSM)
BLO = unpx(Z18[0] + 600, Z18[1] + 100, 18)              # Bloomsbury Residences
Z, W, H, K = 16, 1300, 900, 2
cx, cy = px(LAT, LON, Z); x0, y0 = cx - W / 2 - 40, cy - H / 2 + 10
canvas = Image.new("RGB", (W, H), "#ddd")
for tx in range(int(x0 // 256), int((x0 + W) // 256) + 1):
    for ty in range(int(y0 // 256), int((y0 + H) // 256) + 1):
        rq = urllib.request.Request(f"https://tile.openstreetmap.org/{Z}/{tx}/{ty}.png", headers={"User-Agent": "newlaunch-article-maps/1.0"})
        canvas.paste(Image.open(io.BytesIO(urllib.request.urlopen(rq, timeout=30).read())).convert("RGB"), (int(tx * 256 - x0), int(ty * 256 - y0)))
big = canvas.resize((W * K, H * K), Image.LANCZOS).convert("RGBA")
ov = Image.new("RGBA", big.size, (0, 0, 0, 0)); d = ImageDraw.Draw(ov)
mpp = 156543.03392 * math.cos(math.radians(LAT)) / 2 ** Z
def P(lat, lon): x, y = px(lat, lon, Z); return ((x - x0) * K, (y - y0) * K)
sx, sy = P(LAT, LON)
def dist(a, b):
    R = 6371000; p = math.pi / 180
    x = math.sin((b[0] - a[0]) * p / 2) ** 2 + math.cos(a[0] * p) * math.cos(b[0] * p) * math.sin((b[1] - a[1]) * p / 2) ** 2
    return 2 * R * math.asin(x ** .5)
for m, col in ((500, GOLD), (1000, RED)):
    r = m / mpp * K
    d.ellipse([sx - r, sy - r, sx + r, sy + r], outline=col, width=5 * K)
    lab = f"{m // 1000}km" if m >= 1000 else f"{m}m"
    lx, ly = sx + r * 0.62, sy + r * 0.80
    d.rounded_rectangle([lx - 5 * K, ly - 3 * K, lx + d.textlength(lab, font=F(15 * K)) + 5 * K, ly + 21 * K], radius=6 * K, fill=(255, 255, 255, 235))
    d.text((lx, ly), lab, font=F(15 * K), fill=col if m != 500 else "#9a6a00")
poly = [P(*p) for p in poly_ll]
d.polygon(poly, fill=(228, 61, 18, 175), outline="#8f2308")
d.line(poly + [poly[0]], fill="white", width=2 * K)
def tag(x, y, text, col, dx, dy, size=15, dark=False):
    f = F(size * K); fw = d.textlength(text, font=f)
    bx, by = x + dx * K, y + dy * K
    d.rounded_rectangle([bx - 7 * K, by - 3 * K, bx + fw + 7 * K, by + (size + 9) * K], radius=7 * K, fill=col if dark else (255, 255, 255, 238))
    d.text((bx, by), text, font=f, fill="white" if dark else "black")
def dot(ll, col, r=9):
    x, y = P(*ll); d.ellipse([(x - r * K), (y - r * K), (x + r * K), (y + r * K)], fill=col, outline="white", width=3 * K); return x, y
site = (LAT, LON)
x, y = dot(MRT, INK); tag(x, y, f"one-north MRT, about {round(dist(site, MRT), -1):.0f}m", INK, 16, -8)
x, y = dot(NTP, GOLD); tag(x, y, f"New Town Primary, about {round(dist(site, NTP), -1):.0f}m", "#9a6a00", 14, -22, 14)
x, y = dot(FMP, GOLD); tag(x, y, f"Fairfield Methodist Primary, about {round(dist(site, FMP), -1):.0f}m", "#9a6a00", -6, -44, 14)
x, y = dot(BLO, RASP, 8); tag(x, y, "Bloomsbury Residences, same developers", RASP, -330, -34, 14)
d.line([(sx, sy), (sx + 60 * K, sy + 70 * K)], fill=RED, width=3 * K)
tag(sx, sy, "Hudson Place Residences", RED, 60, 70, 18, dark=True)
d.rounded_rectangle([0, (H - 26) * K, 340 * K, H * K], fill=(255, 255, 255, 225))
d.text((8 * K, (H - 22) * K), "Map data © OpenStreetMap contributors", font=F(13 * K, "Medium"), fill="#333")
big = Image.alpha_composite(big, ov).convert("RGB").resize((W, H), Image.LANCZOS)
big.save(f"{out}/{SLUG}-map.jpg", quality=86)
print("site", round(LAT, 5), round(LON, 5), "to MRT", round(dist(site, MRT)), "NTP", round(dist(site, NTP)), "FMP", round(dist(site, FMP)),
      "nearest corner to MRT", round(min(dist(p, MRT) for p in poly_ll)), "to NTP", round(min(dist(p, NTP) for p in poly_ll)))

# 4. stock dot grid: one dot per home
Wd, Hd, KD = 1440, 820, 2
g = Image.new("RGB", (Wd * KD, Hd * KD), INK); dd = ImageDraw.Draw(g)
FK = lambda n, w="Bold": ImageFont.truetype(f"/usr/share/fonts/opentype/inter/Inter-{w}.otf", n * KD)
dd.text((60 * KD, 36 * KD), "HOMES STILL AVAILABLE AT HUDSON PLACE RESIDENCES", font=FK(22), fill=GOLD)
dd.text((60 * KD, 74 * KD), f"{LEFT} of {TOTAL}", font=FK(92, "ExtraBold"), fill=CREAM)
dd.text((560 * KD, 98 * KD), f"as at {ASOF},", font=FK(34, "SemiBold"), fill=CREAM)
dd.text((560 * KD, 146 * KD), "37 of them are one 1,432 sq ft 4-bedroom", font=FK(34, "SemiBold"), fill=GOLD)
rows, step, r, gap = 12, 24, 9, 46
cols = [math.ceil(s[1] / rows) for s in STOCK]
total_w = sum(c * step for c in cols) + gap * (len(STOCK) - 1)
x = (Wd - total_w) // 2 + 2; y0g = 330
for (name, total, sold, res, left), nc in zip(STOCK, cols):
    nm, _, sub = name.partition("|")
    dd.text((x * KD, (y0g - 84) * KD), nm, font=FK(15), fill="#DEDBD6")
    if sub: dd.text((x * KD, (y0g - 64) * KD), sub, font=FK(14, "Medium"), fill="#DEDBD6")
    dd.text((x * KD, (y0g - 40) * KD), f"{left} of {total}", font=FK(18, "Medium"), fill=GOLD if left else "#b79aa0")
    for i in range(total):
        col_i, row_i = i // rows, i % rows
        ccx, ccy = x + col_i * step + step // 2, y0g + row_i * step + step // 2
        box = [(ccx - r) * KD, (ccy - r) * KD, (ccx + r) * KD, (ccy + r) * KD]
        if i < sold: dd.ellipse(box, fill="#5a3a40")
        elif i < sold + res: dd.ellipse(box, outline=PINK, width=3 * KD, fill=INK)
        else: dd.ellipse(box, fill=GOLD)
    x += nc * step + gap
dd.text((60 * KD, 790 * KD), "One dot is one home (the shop space is left out). Bright = available, dim = sold. The 1,152 sq ft 4-bedroom is sold out.", font=FK(17, "Medium"), fill=GOLD)
g.resize((Wd, Hd), Image.LANCZOS).save(f"{out}/{SLUG}-stock.jpg", quality=86)

# 5. timeline
Wt, Ht, KT = 1440, 640, 2
c = Image.new("RGB", (Wt * KT, Ht * KT), CREAM); cd = ImageDraw.Draw(c)
FT = lambda n, w="Bold": ImageFont.truetype(f"/usr/share/fonts/opentype/inter/Inter-{w}.otf", n * KT)
xa, xb, yy = 90, 1350, 340
ya, yb = 2025, 2030.4
X = lambda yr: xa + (yr - ya) / (yb - ya) * (xb - xa)
cd.text((60 * KT, 28 * KT), "HUDSON PLACE RESIDENCES: KEY DATES", font=FT(26), fill=RED)
cd.rectangle([xa * KT, (yy - 5) * KT, xb * KT, (yy + 5) * KT], fill="#d9d2c6")
for yr in range(2025, 2031):
    cd.rectangle([X(yr) * KT - KT, (yy - 12) * KT, X(yr) * KT + KT, (yy + 12) * KT], fill="#8f7f7a")
    cd.text((X(yr) * KT - 22 * KT, (yy + 18) * KT), str(yr), font=FT(22, "Medium"), fill="black")
def mark(yr, label, sub, up, lvl=0, col=RED, solid=True):
    xx = X(yr); rr = 13
    cd.ellipse([(xx - rr) * KT, (yy - rr) * KT, (xx + rr) * KT, (yy + rr) * KT], fill=col if solid else CREAM, outline=col, width=5 * KT // 2)
    ty = (yy - 185 - 90 * lvl) if up else (yy + 70 + 90 * lvl)
    cd.line([(xx * KT, (yy - rr if up else yy + rr) * KT), (xx * KT, (ty + (68 if up else 0)) * KT)], fill=col, width=2 * KT)
    lw = max(cd.textlength(label, font=FT(28)), cd.textlength(sub, font=FT(20, "Medium"))) / KT
    lx = min(max(xx - lw / 2, 20), Wt - lw - 20)
    cd.text((lx * KT, ty * KT), label, font=FT(28), fill="black"); cd.text((lx * KT, (ty + 36) * KT), sub, font=FT(20, "Medium"), fill="black")
mark(2025.17, "4 Mar 2025", "3 bids, top S$1,037 psf ppr", True, 0)
mark(2026.37, "16 to 17 May 2026", "Launch: 201 of 327 sold, S$2,458 psf", False, 0)
mark(2026.99, "29 Dec 2026", "264 homes sold, 63 available", True, 0, "#9a6a00")
mark(2029.75, "Q3 2029 (expected)", "TOP; legal completion to be confirmed", False, 0, WINE, False)
cd.text((60 * KT, 600 * KT), "Sources: URA tender result and EdgeProp; EdgeProp launch report; developer's stock screen; expected TOP from EdgeProp.", font=FT(18, "Medium"), fill="black")
c.resize((Wt, Ht), Image.LANCZOS).save(f"{out}/{SLUG}-timeline.jpg", quality=86)
print("ok")
