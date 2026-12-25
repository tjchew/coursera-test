# Graphics for the One Marina Gardens article (red palette, 25 Dec 2026): cover, aerial, pool, MRT concourse and site plan
# (developer renders and plan, kept as supplied with the "Artist's Impression" label), an OSM map with the site shape and
# 500m / 1km / 2km rings, the stock dot grid, and the key-dates timeline.
# Usage: python3 -I make-one-marina-gardens-graphics.py <srcdir> <outdir>
#   srcdir: towers.jpg, aerial.jpg, pool.jpg, mrt.jpg, siteplan.jpg, sch.csv, mrt.json   outdir: articles-src/img
import sys, math, io, json, csv, urllib.request
from PIL import Image, ImageDraw, ImageFont
Image.MAX_IMAGE_PIXELS = None
src, out = sys.argv[1:3]
F = lambda n, w="Bold": ImageFont.truetype(f"/usr/share/fonts/opentype/inter/Inter-{w}.otf", n)
RED, RASP, PINK, GOLD, CREAM, INK, WINE = "#E43D12", "#D6536D", "#FFA2B6", "#EFB11D", "#EBE9E1", "#2a1a1d", "#7a4a52"
SLUG = "one-marina-gardens"

# 1. cover 1440x810 (16:9, as the page shows it), bottom-aligned so the "Artist's Impression" label stays in
im = Image.open(f"{src}/towers.jpg").convert("RGB"); w, h = im.size
ch = int(w * 810 / 1440)
im.crop((0, h - ch, w, h)).resize((1440, 810), Image.LANCZOS).save(f"{out}/{SLUG}-cover.jpg", quality=84)

# 2. developer renders, label kept
for name, width in (("aerial", 1800), ("pool", 1200), ("mrt", 1500)):
    a = Image.open(f"{src}/{name}.jpg").convert("RGB"); a = a.resize((width, int(a.height * width / a.width)), Image.LANCZOS)
    a.save(f"{out}/{SLUG}-{name}.jpg", quality=84)

# 3. site plan from the developer's brochure, the whole plan with north arrow and scale bar
s = Image.open(f"{src}/siteplan.jpg").convert("RGB"); W0, H0 = s.size
s = s.crop((0, int(H0 * 0.015), int(W0 * 0.975), int(H0 * 0.985)))
s = s.resize((1250, int(s.height * 1250 / s.width)), Image.LANCZOS); s.save(f"{out}/{SLUG}-site-plan.jpg", quality=86)

# 4. OSM map, zoom 15, site shape, rings, MRT stations, older Marina Bay condos, the nearest primary school
Z, W, H, K = 15, 1300, 900, 2
# site centre read off the OSM footprint (zoom-17 pixel 548,522 of a view centred on 1.2760, 103.8640); approximate
def px(lat, lon, z):
    n = 256 * 2 ** z; return (lon + 180) / 360 * n, (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * n
def unpx(x, y, z):
    n = 256 * 2 ** z; lon = x / n * 360 - 180; lat = math.degrees(math.atan(math.sinh(math.pi * (1 - 2 * y / n)))); return lat, lon
c17 = px(1.2760, 103.8640, 17); LAT, LON = unpx(c17[0] + (548 - 650), c17[1] + (522 - 500), 17)
cx, cy = px(LAT, LON, Z); x0, y0 = cx - W / 2, cy - H / 2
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
for m, col in ((500, GOLD), (1000, RASP), (2000, WINE)):
    r = m / mpp * K
    for i in range(0, 160, 2):
        d.arc([sx - r, sy - r, sx + r, sy + r], i / 160 * 360, (i + 1) / 160 * 360, fill=col, width=3 * K)
    lab = f"{m // 1000}km" if m >= 1000 else f"{m}m"
    lx, ly = sx + r * 0.62, sy - r * 0.78
    d.rounded_rectangle([lx - 5 * K, ly - 3 * K, lx + d.textlength(lab, font=F(15 * K)) + 5 * K, ly + 21 * K], radius=6 * K, fill=(255, 255, 255, 235))
    d.text((lx, ly), lab, font=F(15 * K), fill=col if m != 500 else "#9a6a00")
# site shape: 136m x 91m, long side along Marina Boulevard (bearing 129 degrees), from the 12,245 sqm site area and the plan's scale bar
def corner(du, dv):
    e = du * math.sin(math.radians(129)) + dv * math.sin(math.radians(39)); n = du * math.cos(math.radians(129)) + dv * math.cos(math.radians(39))
    return (sx + e / mpp * K, sy - n / mpp * K)
poly = [corner(-68, -45.5), corner(68, -45.5), corner(68, 45.5), corner(-68, 45.5)]
d.polygon(poly, fill=(228, 61, 18, 175), outline="#8f2308")
d.line(poly + [poly[0]], fill="white", width=2 * K)
mrt = {m["name"]: (m["lat"], m["lng"]) for m in json.load(open(f"{src}/mrt.json"))}
sch = {r["address"]: (float(r["LATITUDE"]), float(r["LONGITUDE"])) for r in csv.DictReader(open(f"{src}/sch.csv"))}
older = {"Marina One Residences": (1.2770, 103.8535), "Marina Bay Residences": (1.2797, 103.8552), "The Sail @ Marina Bay": (1.2810, 103.8527)}
def tag(x, y, text, col, dx, dy, size=15, dark=False):
    f = F(size * K); fw = d.textlength(text, font=f)
    bx, by = x + dx * K, y + dy * K
    d.rounded_rectangle([bx - 7 * K, by - 3 * K, bx + fw + 7 * K, by + (size + 9) * K], radius=7 * K, fill=col if dark else (255, 255, 255, 238))
    d.text((bx, by), text, font=f, fill="white" if dark else col)
def dot(ll, col, r=9, hollow=False):
    x, y = P(*ll)
    if hollow: d.ellipse([(x - r * K), (y - r * K), (x + r * K), (y + r * K)], fill="white", outline=col, width=4 * K)
    else: d.ellipse([(x - r * K), (y - r * K), (x + r * K), (y + r * K)], fill=col, outline="white", width=3 * K)
    return x, y
site = (LAT, LON)
ms = mrt["MARINA SOUTH MRT STATION"]; gb = mrt["GARDENS BY THE BAY MRT STATION"]
x, y = dot(ms, WINE, hollow=True); tag(x, y, f"Marina South MRT, not open, about {round(dist(site, ms), -1):.0f}m", WINE, -150, 22)
x, y = dot(gb, INK); tag(x, y, f"Gardens by the Bay MRT, about {round(dist(site, gb), -1):.0f}m", INK, 14, -8)
for (n, ll), (dx, dy) in zip(older.items(), ((-250, 22), (-120, -46), (-110, -52))):
    x, y = dot(ll, RASP, 8); tag(x, y, f"{n}, about {dist(site, ll) / 1000:.1f}km", RASP, dx, dy, 14)
cp = sch["Cantonment Primary School"]; cpx, cpy = P(*cp)
x, y = dot(cp, GOLD, 9)
tag(x, y, f"Nearest primary school: Cantonment Primary, about {dist(site, cp) / 1000:.1f}km", "#9a6a00", 12, 14, 15)
d.line([(sx, sy), (sx + 60 * K, sy + 108 * K)], fill=RED, width=3 * K)
tag(sx, sy, "One Marina Gardens (position approximate)", RED, 60, 95, 16, dark=True)
d.rounded_rectangle([0, (H - 26) * K, 340 * K, H * K], fill=(255, 255, 255, 225))
d.text((8 * K, (H - 22) * K), "Map data © OpenStreetMap contributors", font=F(13 * K, "Medium"), fill="#333")
big = Image.alpha_composite(big, ov).convert("RGB").resize((W, H), Image.LANCZOS)
big.save(f"{out}/{SLUG}-map.jpg", quality=86)
print("site", round(LAT, 5), round(LON, 5), "to MS", dist(site, ms), "to GBTB", dist(site, gb), "to Cantonment", dist(site, cp))
for n, ll in older.items(): print(n, round(dist(site, ll)))

# 5. stock dot grid: one dot per home, 25 Dec 2026 (developer stock list)
Wd, Hd, K = 1440, 820, 2
g = Image.new("RGB", (Wd * K, Hd * K), INK); dd = ImageDraw.Draw(g)
FK = lambda n, w="Bold": ImageFont.truetype(f"/usr/share/fonts/opentype/inter/Inter-{w}.otf", n * K)
dd.text((60 * K, 36 * K), "HOMES STILL AVAILABLE AT ONE MARINA GARDENS", font=FK(22), fill=GOLD)
dd.text((60 * K, 74 * K), "235 of 937", font=FK(92, "ExtraBold"), fill=CREAM)
dd.text((640 * K, 98 * K), "as at 25 December 2026,", font=FK(34, "SemiBold"), fill=CREAM)
dd.text((640 * K, 146 * K), "every 1-bedroom is sold", font=FK(34, "SemiBold"), fill=GOLD)
# (label, total, available, rows)
groups = [("1-BEDROOM", 240, 0), ("2-BEDROOM", 418, 130), ("3-BEDROOM", 99, 33), ("3BR DK", 29, 14), ("3BR PREMIUM", 111, 50), ("4BR PREM.", 40, 8)]
rows, step, r, gap = 20, 21, 8, 42
cols = [math.ceil(t / rows) for _, t, _ in groups]
total_w = sum(c * step for c in cols) + gap * (len(groups) - 1)
x = (Wd - total_w) // 2 + 2; y0 = 300
for (name, total, left), nc in zip(groups, cols):
    dd.text((x * K, (y0 - 62) * K), name, font=FK(15), fill="#DEDBD6")
    dd.text((x * K, (y0 - 40) * K), f"{left} of {total}", font=FK(17, "Medium"), fill=GOLD if left else "#b79aa0")
    for i in range(total):
        col_i, row_i = i // rows, i % rows
        ccx, ccy = x + col_i * step + step // 2, y0 + row_i * step + step // 2
        avail = i >= total - left
        box = [(ccx - r) * K, (ccy - r) * K, (ccx + r) * K, (ccy + r) * K]
        dd.ellipse(box, fill=GOLD if avail else "#5a3a40")
    x += nc * step + gap
dd.text((60 * K, 780 * K), "One dot is one home. Bright = available, dim = sold. DK = dual key. Stock list from the developer's sales system; none reserved.", font=FK(18, "Medium"), fill=GOLD)
g.resize((Wd, Hd), Image.LANCZOS).save(f"{out}/{SLUG}-stock.jpg", quality=86)

# 6. timeline: land tender, lease start, launch, next-door award, today, vacant possession, legal completion
Wt, Ht, K = 1440, 610, 2
c = Image.new("RGB", (Wt * K, Ht * K), CREAM); cd = ImageDraw.Draw(c)
FK = lambda n, w="Bold": ImageFont.truetype(f"/usr/share/fonts/opentype/inter/Inter-{w}.otf", n * K)
xa, xb, y = 90, 1350, 335
ya, yb = 2023, 2032.6
X = lambda yr: xa + (yr - ya) / (yb - ya) * (xb - xa)
cd.text((60 * K, 28 * K), "ONE MARINA GARDENS: KEY DATES", font=FK(22), fill=RED)
cd.rectangle([xa * K, (y - 5) * K, xb * K, (y + 5) * K], fill="#d9d2c6")
for yr in range(2023, 2033):
    cd.rectangle([X(yr) * K - K, (y - 12) * K, X(yr) * K + K, (y + 12) * K], fill="#8f7f7a")
    cd.text((X(yr) * K - 22 * K, (y + 18) * K), str(yr), font=FK(18, "Medium"), fill=WINE)
def mark(yr, label, sub, up, lvl=0, col=RED, solid=True):
    xx = X(yr); rr = 13
    cd.ellipse([(xx - rr) * K, (y - rr) * K, (xx + rr) * K, (y + rr) * K], fill=col if solid else CREAM, outline=col, width=5 * K // 2)
    ty = (y - 175 - 78 * lvl) if up else (y + 62 + 78 * lvl)
    cd.line([(xx * K, (y - rr if up else y + rr) * K), (xx * K, (ty + (62 if up else 0)) * K)], fill=col, width=2 * K)
    lw = max(cd.textlength(label, font=FK(21)), cd.textlength(sub, font=FK(16, "Medium"))) / K
    lx = min(max(xx - lw / 2, 20), Wt - lw - 20)
    cd.text((lx * K, ty * K), label, font=FK(21), fill=col); cd.text((lx * K, (ty + 28) * K), sub, font=FK(16, "Medium"), fill="#333")
mark(2023.49, "27 Jun 2023", "Tender closes: 4 bids, top S$1,402 psf ppr", True, 1)
mark(2023.77, "9 Oct 2023", "99-year lease starts", False, 0)
mark(2025.28, "12-13 Apr 2025", "Launch weekend, 353 of 937 sold", True, 0)
mark(2026.82, "26 Oct 2026", "Next-door site awarded at S$1,243 psf ppr", False, 1, WINE)
mark(2026.98, "25 Dec 2026", "702 sold, 235 available", True, 1, "#9a6a00")
mark(2029.33, "30 Apr 2029", "Latest vacant possession", True, 0, RASP)
mark(2032.33, "30 Apr 2032", "Latest legal completion", False, 0, WINE)
cd.text((60 * K, 572 * K), "Sources: URA tender results via EdgeProp; developer's e-brochure; EdgeProp; developer's stock list. Contract dates are the latest dates, not a completion forecast.", font=FK(15, "Medium"), fill="#555")
c.resize((Wt, Ht), Image.LANCZOS).save(f"{out}/{SLUG}-timeline.jpg", quality=86)
print("ok")
