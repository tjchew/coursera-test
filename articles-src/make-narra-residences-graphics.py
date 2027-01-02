# Graphics for the Narra Residences article (red palette, 25 Dec 2026): cover (aerial.jpg), developer renders, the brochure site plan,
# an OSM map with the real site shape and 500m / 1km / 2km rings, the stock dot grid and the key-dates timeline.
# Usage: python3 -I make-narra-residences-graphics.py <srcdir> <outdir>
#   srcdir: aerial.jpg lap.jpg canyon.jpg bbq.jpg shops.jpg club.jpg tower.jpg siteplan-21.png sch.csv mrt.json   outdir: articles-src/img
# Stock figures (STOCK below) come from the developer's stock screen of 25 Dec 2026; change them there and re-run.
import sys, math, io, json, csv, urllib.request
from PIL import Image, ImageDraw, ImageFont, ImageFilter
Image.MAX_IMAGE_PIXELS = None
src, out = sys.argv[1:3]
F = lambda n, w="Bold": ImageFont.truetype(f"/usr/share/fonts/opentype/inter/Inter-{w}.otf", n)
RED, RASP, PINK, GOLD, CREAM, INK, WINE = "#E43D12", "#D6536D", "#FFA2B6", "#EFB11D", "#EBE9E1", "#2a1a1d", "#7a4a52"
SLUG = "narra-residences"
ASOF = "25 December 2026"
# (label, total homes, sold, reserved, available) by bedroom count; the 4 shops are left out. 2 reserved homes are both 2-bedroom.
STOCK = [("1-BED", 3, 3, 0, 0), ("2-BED", 265, 127, 2, 136), ("3-BED", 185, 99, 0, 86), ("4-BED", 61, 13, 0, 48), ("5-BED", 26, 0, 0, 26)]
TOTAL = sum(s[1] for s in STOCK); LEFT = sum(s[4] for s in STOCK); SOLD = sum(s[2] for s in STOCK); RES = sum(s[3] for s in STOCK)
assert (TOTAL, LEFT, SOLD, RES) == (540, 296, 242, 2), (TOTAL, LEFT, SOLD, RES)

# 1. cover 1440x810: aerial render with a trail signpost
a = Image.open(f"{src}/aerial.jpg").convert("RGB")
cw, ch = 1440, 810
s = max(cw / a.width, ch / a.height); a = a.resize((int(a.width * s) + 1, int(a.height * s) + 1), Image.LANCZOS)
cover = a.crop((0, 0, cw, ch)).convert("RGBA")
sh = Image.new("RGBA", cover.size, (0, 0, 0, 0)); sd = ImageDraw.Draw(sh)
for i in range(300):
    sd.rectangle([0, ch - i, cw, ch - i], fill=(42, 26, 29, int(190 * (1 - i / 300))))
cover = Image.alpha_composite(cover, sh)
d = ImageDraw.Draw(cover)
d.rounded_rectangle([46, 40, 560, 128], radius=14, fill=RED)
d.text((72, 58), "NARRA RESIDENCES", font=F(40, "ExtraBold"), fill="white")
d.text((72, 104), "", font=F(10), fill="white")
# post and three arrow boards
px0 = 1130
d.rectangle([px0 + 100, 520, px0 + 118, 790], fill="#3b2a2d")
def board(y, text, col, tcol="white", w=470):
    x1 = px0 + 109 - w // 2 + 40
    pts = [(x1, y), (x1 + w - 34, y), (x1 + w, y + 29), (x1 + w - 34, y + 58), (x1, y + 58)]
    d.polygon(pts, fill=col)
    d.text((x1 + 18, y + 14), text, font=F(24, "ExtraBold"), fill=tcol)
board(470, "NATURE PARK  3 min by bike", GOLD, INK)
board(540, "HILLVIEW MRT  about 1km", RASP)
board(610, "296 HOMES LEFT", RED)
d.text((46, 760), "Artist's impression from the developer. For illustration only; the completed project may differ.", font=F(15, "Regular"), fill="#f3ece4")
cover.convert("RGB").save(f"{out}/{SLUG}-cover.jpg", quality=86)

# 2. developer renders, kept whole
for name, fn, width in (("lap-pool", "lap", 1600), ("canyon-pool", "canyon", 1500), ("bbq", "bbq", 1500), ("shops", "shops", 1500)):
    im = Image.open(f"{src}/{fn}.jpg").convert("RGB"); im = im.resize((width, int(im.height * width / im.width)), Image.LANCZOS)
    im.save(f"{out}/{SLUG}-{name}.jpg", quality=82)

# 3. site plan and legend from the developer's brochure
sp = Image.open(f"{src}/siteplan-21.png").convert("RGB"); sp = sp.resize((1500, int(sp.height * 1500 / sp.width)), Image.LANCZOS)
sp.save(f"{out}/{SLUG}-site-plan.jpg", quality=84)

# 4. OSM map with the real site shape. Site outline: lot boundary as drawn on OneMap (tj's screenshot), traced on OSM zoom 18.
Z18 = (52898906.875, 33298985.784)  # pixel origin of the zoom-18 view used for tracing
poly18 = [(398, 207), (582, 207), (610, 232), (612, 545), (428, 548), (428, 400), (448, 382), (448, 300), (398, 300)]
def px(lat, lon, z):
    n = 256 * 2 ** z; return (lon + 180) / 360 * n, (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * n
def unpx(x, y, z):
    n = 256 * 2 ** z; return math.degrees(math.atan(math.sinh(math.pi * (1 - 2 * y / n)))), x / n * 360 - 180
poly_ll = [unpx(Z18[0] + x, Z18[1] + y, 18) for x, y in poly18]
LAT, LON = unpx(Z18[0] + 516.5, Z18[1] + 373.4, 18)
MALL = unpx(Z18[0] + 585, Z18[1] + 650, 18)
Z, W, H, K = 16, 1300, 900, 2
cx, cy = px(LAT, LON, Z); x0, y0 = cx - W / 2 + 40, cy - H / 2 - 20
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
poly = [P(*p) for p in poly_ll]
d.polygon(poly, fill=(228, 61, 18, 175), outline="#8f2308")
d.line(poly + [poly[0]], fill="white", width=2 * K)
mrt = {m["name"]: (m["lat"], m["lng"]) for m in json.load(open(f"{src}/mrt.json"))}
sch = {r["address"]: (float(r["LATITUDE"]), float(r["LONGITUDE"])) for r in csv.DictReader(open(f"{src}/sch.csv"))}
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
hv = mrt["HILLVIEW MRT STATION"]; cs = mrt["CASHEW MRT STATION"]
x, y = dot(hv, INK); tag(x, y, f"Hillview MRT, about {round(dist(site, hv), -1):.0f}m", INK, 16, -6)
x, y = dot(cs, INK); tag(x, y, f"Cashew MRT, about {round(dist(site, cs), -1):.0f}m", INK, 16, -22)
chij = sch["CHIJ Our Lady Queen of Peace"]; bp = sch["Bukit Panjang Primary School"]
x, y = dot(chij, GOLD); tag(x, y, f"CHIJ Our Lady Queen of Peace, about {round(dist(site, chij), -1):.0f}m", "#9a6a00", 18, 10, 14)
x, y = dot(bp, GOLD); tag(x, y, f"Bukit Panjang Primary, about {round(dist(site, bp), -1):.0f}m", "#9a6a00", -150, -48, 14)
x, y = dot(MALL, RASP, 8); tag(x, y, "Dairy Farm Mall, across the road", RASP, -60, 30, 14)
d.line([(sx, sy), (sx + 70 * K, sy - 60 * K)], fill=RED, width=3 * K)
tag(sx, sy, "Narra Residences", RED, 70, -78, 18, dark=True)
d.rounded_rectangle([0, (H - 26) * K, 340 * K, H * K], fill=(255, 255, 255, 225))
d.text((8 * K, (H - 22) * K), "Map data © OpenStreetMap contributors", font=F(13 * K, "Medium"), fill="#333")
big = Image.alpha_composite(big, ov).convert("RGB").resize((W, H), Image.LANCZOS)
big.save(f"{out}/{SLUG}-map.jpg", quality=86)
print("site", round(LAT, 5), round(LON, 5), "to Hillview", dist(site, hv), "Cashew", dist(site, cs), "CHIJ", dist(site, chij), "BPP", dist(site, bp), "mall", dist(site, MALL))

# 5. stock dot grid: one dot per home
Wd, Hd, KD = 1440, 820, 2
g = Image.new("RGB", (Wd * KD, Hd * KD), INK); dd = ImageDraw.Draw(g)
FK = lambda n, w="Bold": ImageFont.truetype(f"/usr/share/fonts/opentype/inter/Inter-{w}.otf", n * KD)
dd.text((60 * KD, 36 * KD), "HOMES STILL AVAILABLE AT NARRA RESIDENCES", font=FK(22), fill=GOLD)
dd.text((60 * KD, 74 * KD), f"{LEFT} of {TOTAL}", font=FK(92, "ExtraBold"), fill=CREAM)
dd.text((640 * KD, 98 * KD), f"as at {ASOF},", font=FK(34, "SemiBold"), fill=CREAM)
dd.text((640 * KD, 146 * KD), "52 largest homes: 1 sold", font=FK(34, "SemiBold"), fill=GOLD)
rows, step, r, gap = 20, 24, 9, 60
cols = [math.ceil(s[1] / rows) for s in STOCK]
total_w = sum(c * step for c in cols) + gap * (len(STOCK) - 1)
x = (Wd - total_w) // 2 + 2; y0g = 290
for (name, total, sold, res, left), nc in zip(STOCK, cols):
    dd.text((x * KD, (y0g - 64) * KD), name, font=FK(16), fill="#DEDBD6")
    dd.text((x * KD, (y0g - 40) * KD), f"{left} of {total}", font=FK(18, "Medium"), fill=GOLD if left else "#b79aa0")
    for i in range(total):
        col_i, row_i = i // rows, i % rows
        ccx, ccy = x + col_i * step + step // 2, y0g + row_i * step + step // 2
        box = [(ccx - r) * KD, (ccy - r) * KD, (ccx + r) * KD, (ccy + r) * KD]
        if i < sold: dd.ellipse(box, fill="#5a3a40")
        elif i < sold + res: dd.ellipse(box, outline=PINK, width=3 * KD, fill=INK)
        else: dd.ellipse(box, fill=GOLD)
    x += nc * step + gap
dd.text((60 * KD, 790 * KD), "One dot is one home (the 4 shops are left out). Bright = available, dim = sold, ring = reserved. 5-bedroom homes have a private lift.", font=FK(17, "Medium"), fill=GOLD)
g.resize((Wd, Hd), Image.LANCZOS).save(f"{out}/{SLUG}-stock.jpg", quality=86)

# 6. timeline
Wt, Ht, KT = 1440, 640, 2
c = Image.new("RGB", (Wt * KT, Ht * KT), CREAM); cd = ImageDraw.Draw(c)
FT = lambda n, w="Bold": ImageFont.truetype(f"/usr/share/fonts/opentype/inter/Inter-{w}.otf", n * KT)
xa, xb, yy = 90, 1350, 340
ya, yb = 2025, 2033.6
X = lambda yr: xa + (yr - ya) / (yb - ya) * (xb - xa)
cd.text((60 * KT, 28 * KT), "NARRA RESIDENCES: KEY DATES", font=FT(22), fill=RED)
cd.rectangle([xa * KT, (yy - 5) * KT, xb * KT, (yy + 5) * KT], fill="#d9d2c6")
for yr in range(2025, 2034):
    cd.rectangle([X(yr) * KT - KT, (yy - 12) * KT, X(yr) * KT + KT, (yy + 12) * KT], fill="#8f7f7a")
    cd.text((X(yr) * KT - 22 * KT, (yy + 18) * KT), str(yr), font=FT(18, "Medium"), fill=WINE)
def mark(yr, label, sub, up, lvl=0, col=RED, solid=True):
    xx = X(yr); rr = 13
    cd.ellipse([(xx - rr) * KT, (yy - rr) * KT, (xx + rr) * KT, (yy + rr) * KT], fill=col if solid else CREAM, outline=col, width=5 * KT // 2)
    ty = (yy - 175 - 78 * lvl) if up else (yy + 62 + 78 * lvl)
    cd.line([(xx * KT, (yy - rr if up else yy + rr) * KT), (xx * KT, (ty + (62 if up else 0)) * KT)], fill=col, width=2 * KT)
    lw = max(cd.textlength(label, font=FT(21)), cd.textlength(sub, font=FT(16, "Medium"))) / KT
    lx = min(max(xx - lw / 2, 20), Wt - lw - 20)
    cd.text((lx * KT, ty * KT), label, font=FT(21), fill=col); cd.text((lx * KT, (ty + 28) * KT), sub, font=FT(16, "Medium"), fill="#333")
mark(2025.04, "14 Jan 2025", "2 bids, top S$1,020 psf ppr", True, 1)
mark(2025.50, "1 Jul 2025", "99-year lease starts", False, 0)
mark(2026.08, "31 Jan 2026", "135 of 544 sold by 1 Feb", True, 0)
mark(2026.06, "22 Jan 2026", "Next plot's tender: S$962 psf ppr", False, 1, WINE)
mark(2026.98, "25 Dec 2026", "242 homes sold, 296 available", False, 0, "#9a6a00")
mark(2027.5, "Mid-2027 (est.)", "Next plot's preview", True, 0, RASP, False)
mark(2030.05, "20 Jan 2030", "Latest vacant possession", True, 0, RASP)
mark(2033.05, "20 Jan 2033", "Latest legal completion", False, 0, WINE)
cd.text((60 * KT, 600 * KT), "Sources: EdgeProp and URA tender results; developer's e-brochure; developer's stock screen. Contract dates are the latest dates, not a completion forecast.", font=FT(15, "Medium"), fill="#555")
c.resize((Wt, Ht), Image.LANCZOS).save(f"{out}/{SLUG}-timeline.jpg", quality=86)
print("ok")
