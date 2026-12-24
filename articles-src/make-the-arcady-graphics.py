# Graphics for The Arcady at Boon Keng article: cover (developer render), site plan (cropped from the developer's e-brochure, in full),
# OSM map with 500m and 1km rings, stock dot grid (24 Dec 2026), timeline. Inputs live in a work folder; outputs go to img/.
# Usage: python3 -I make-the-arcady-graphics.py <srcdir> <outdir>   (srcdir: sunset.jpg, pool.jpg, siteplan-crop.png, aerial.jpg)
import sys, math, io, json, csv, urllib.request
from PIL import Image, ImageDraw, ImageFont
Image.MAX_IMAGE_PIXELS = None
src, out = sys.argv[1:3]
F = lambda n, w="Bold": ImageFont.truetype(f"/usr/share/fonts/opentype/inter/Inter-{w}.otf", n)
GREEN, OLIVE, SAND, PAPER, SLATE = "#2F4838", "#837538", "#CFC59A", "#F6F4F0", "#4A615B"

# 1. cover 1440x675 from the dusk render
im = Image.open(f"{src}/sunset.jpg").convert("RGB"); w, h = im.size
ch = int(w * 675 / 1440); top = 130
im.crop((0, top, w, top + ch)).resize((1440, 675), Image.LANCZOS).save(f"{out}/the-arcady-cover.jpg", quality=84)

# 2. pool (developer renders), aerial (developer panorama), site plan (brochure page, complete)
p = Image.open(f"{src}/pool.jpg").convert("RGB"); p = p.resize((1200, int(p.height * 1200 / p.width)), Image.LANCZOS); p.save(f"{out}/the-arcady-pool.jpg", quality=84)
a = Image.open(f"{src}/aerial.jpg").convert("RGB"); a = a.resize((1800, int(a.height * 1800 / a.width)), Image.LANCZOS); a.save(f"{out}/the-arcady-aerial.jpg", quality=84)
s = Image.open(f"{src}/siteplan-crop.png").convert("RGB"); s = s.resize((1250, int(s.height * 1250 / s.width)), Image.LANCZOS); s.save(f"{out}/the-arcady-site-plan.jpg", quality=86)

# 3. OSM map, zoom 16, 1,300x900, with the site, Boon Keng MRT, Bendemeer Primary, Hong Wen School and 500m / 1km rings
LAT, LON, Z = 1.32283, 103.86383, 16
def px(lat, lon, z=Z):
    n = 256 * 2 ** z
    return (lon + 180) / 360 * n, (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * n
cx, cy = px(LAT, LON); W, H = 1300, 900
x0, y0 = cx - W / 2, cy - H / 2
canvas = Image.new("RGB", (W, H), "#ddd")
for tx in range(int(x0 // 256), int((x0 + W) // 256) + 1):
    for ty in range(int(y0 // 256), int((y0 + H) // 256) + 1):
        rq = urllib.request.Request(f"https://tile.openstreetmap.org/{Z}/{tx}/{ty}.png", headers={"User-Agent": "newlaunch-article-maps/1.0"})
        tile = Image.open(io.BytesIO(urllib.request.urlopen(rq, timeout=30).read())).convert("RGB")
        canvas.paste(tile, (int(tx * 256 - x0), int(ty * 256 - y0)))
K = 2
big = canvas.resize((W * K, H * K), Image.LANCZOS).convert("RGBA")
ov = Image.new("RGBA", big.size, (0, 0, 0, 0)); d = ImageDraw.Draw(ov)
mpp = 156543.03392 * math.cos(math.radians(LAT)) / 2 ** Z
def P(lat, lon): x, y = px(lat, lon); return ((x - x0) * K, (y - y0) * K)
sx, sy = P(LAT, LON)
for m, col, dash in ((500, OLIVE, True), (1000, GREEN, True)):
    r = m / mpp * K
    steps = 120
    for i in range(steps):
        if i % 2 == 0:
            a0, a1 = i / steps * 360, (i + 1) / steps * 360
            d.arc([sx - r, sy - r, sx + r, sy + r], a0, a1, fill=col, width=5 * K // 2)
    d.text((sx + r * 0.707 + 8 * K, sy - r * 0.707 - 26 * K), f"{m // 1000 if m >= 1000 else m}{'km' if m >= 1000 else 'm'}", font=F(15 * K), fill=col)
mrt = [m for m in json.load(open(f"{src}/mrt.json")) if m["name"] == "BOON KENG MRT STATION"][0]
sch = {r["address"]: (float(r["LATITUDE"]), float(r["LONGITUDE"])) for r in csv.DictReader(open(f"{src}/sch.csv"))}
def dist(a, b):
    R = 6371000; p = math.pi / 180
    x = math.sin((b[0] - a[0]) * p / 2) ** 2 + math.cos(a[0] * p) * math.cos(b[0] * p) * math.sin((b[1] - a[1]) * p / 2) ** 2
    return 2 * R * math.asin(x ** .5)
pts = [("Boon Keng MRT", (mrt["lat"], mrt["lng"]), SLATE, (14, 10)),
       ("Bendemeer Primary", sch["Bendemeer Primary School"], OLIVE, (16, 6)),
       ("Hong Wen School", sch["Hong Wen School"], OLIVE, (-228, -40))]
for name, ll, col, off in pts:
    x, y = P(*ll); r = 10 * K
    d.ellipse([x - r, y - r, x + r, y + r], fill=col, outline="white", width=3 * K)
    dm = round(dist((LAT, LON), ll), -1)
    lab = f"{name}, about {int(dm)}m"
    fw = d.textlength(lab, font=F(16 * K)) 
    bx, by = x + off[0] * K, y + off[1] * K
    d.rounded_rectangle([bx - 8 * K, by - 4 * K, bx + fw + 8 * K, by + 26 * K], radius=8 * K, fill=(255, 255, 255, 235))
    d.text((bx, by), lab, font=F(16 * K), fill=col)
r = 16 * K
d.ellipse([sx - r, sy - r, sx + r, sy + r], fill="#B23A2E", outline="white", width=4 * K)
lab = "The Arcady (site, approximate)"; fw = d.textlength(lab, font=F(17 * K))
d.rounded_rectangle([sx - fw / 2 - 10 * K, sy - 62 * K, sx + fw / 2 + 10 * K, sy - 30 * K], radius=8 * K, fill=(47, 72, 56, 240))
d.text((sx - fw / 2, sy - 57 * K), lab, font=F(17 * K), fill="white")
d.rounded_rectangle([0, (H - 26) * K, 330 * K, H * K], fill=(255, 255, 255, 220))
d.text((8 * K, (H - 22) * K), "Map data © OpenStreetMap contributors", font=F(13 * K, "Medium"), fill="#333")
big = Image.alpha_composite(big, ov).convert("RGB").resize((W, H), Image.LANCZOS)
big.save(f"{out}/the-arcady-map.jpg", quality=86)
print("distances", [(n, round(dist((LAT, LON), ll))) for n, ll, _, _ in pts])

# 4. stock dot grid, 24 Dec 2026 (one dot per home): total, available, reserved, not shown on the list
W, H, K = 1440, 640, 2
g = Image.new("RGB", (W * K, H * K), GREEN); dd = ImageDraw.Draw(g)
FK = lambda n, w="Bold": ImageFont.truetype(f"/usr/share/fonts/opentype/inter/Inter-{w}.otf", n * K)
dd.text((60 * K, 40 * K), "HOMES STILL AVAILABLE AT THE ARCADY AT BOON KENG", font=FK(22), fill=SAND)
dd.text((60 * K, 80 * K), "46 of 172", font=FK(92, "ExtraBold"), fill=PAPER)
dd.text((560 * K, 100 * K), "as at 24 December 2026,", font=FK(34, "SemiBold"), fill=PAPER)
dd.text((560 * K, 148 * K), "the cheapest is S$1.986 million", font=FK(34, "SemiBold"), fill=SAND)
# (label, total, available, hollow, columns)
groups = [("1BR+STUDY", 11, 0, 0, 3), ("2-BEDROOM", 38, 0, 0, 6), ("2BR+STUDY", 38, 20, 1, 6), ("3-BEDROOM", 21, 0, 0, 5),
          ("3BR PREMIUM", 31, 16, 1, 6), ("3BR PREM.+STUDY", 21, 8, 1, 5), ("4-BEDROOM", 10, 0, 0, 3), ("PENTHOUSE", 2, 2, 0, 2)]
step, r, gap = 30, 11, 20
total_w = sum(c * step for *_, c in groups) + gap * (len(groups) - 1)
x = (W - total_w) // 2 + 4; y0 = 340
for name, total, left, hollow, cols in groups:
    dd.text((x * K, (y0 - 70) * K), name, font=FK(15), fill="#DEDBD6")
    dd.text((x * K, (y0 - 46) * K), f"{left} of {total}", font=FK(17, "Medium"), fill=SAND if left else "#8FA597")
    for i in range(total):
        ccx, ccy = x + (i % cols) * step + step // 2, y0 + (i // cols) * step + step // 2
        avail = i >= total - left; hol = (not avail) and i < hollow
        if avail: dd.ellipse([(ccx - r) * K, (ccy - r) * K, (ccx + r) * K, (ccy + r) * K], fill=SAND)
        elif hol: dd.ellipse([(ccx - r) * K, (ccy - r) * K, (ccx + r) * K, (ccy + r) * K], outline="#9DB5AB", width=3 * K)
        else: dd.ellipse([(ccx - r) * K, (ccy - r) * K, (ccx + r) * K, (ccy + r) * K], fill="#456554")
    x += cols * step + gap
dd.text((60 * K, 590 * K), "One dot is one home. Bright = available, dim = sold, hollow = reserved or not shown as sold or available on the developer's list (3 homes).", font=FK(18, "Medium"), fill=SAND)
g.resize((W, H), Image.LANCZOS).save(f"{out}/the-arcady-stock.jpg", quality=86)

# 5. timeline: en bloc, launch, today, latest vacant possession, latest legal completion
W, H, K = 1440, 520, 2
c = Image.new("RGB", (W * K, H * K), PAPER); cd = ImageDraw.Draw(c)
FK = lambda n, w="Bold": ImageFont.truetype(f"/usr/share/fonts/opentype/inter/Inter-{w}.otf", n * K)
x0, x1, y = 110, 1330, 260
y0yr, y1yr = 2022, 2032
X = lambda yr: x0 + (yr - y0yr) / (y1yr - y0yr) * (x1 - x0)
cd.text((60 * K, 28 * K), "THE ARCADY AT BOON KENG: KEY DATES", font=FK(22), fill=OLIVE)
cd.rectangle([x0 * K, (y - 5) * K, x1 * K, (y + 5) * K], fill="#DEDBD6")
for yr in range(y0yr, y1yr + 1):
    cd.rectangle([X(yr) * K - K, (y - 12) * K, X(yr) * K + K, (y + 12) * K], fill="#8A8273")
    cd.text((X(yr) * K - 22 * K, (y + 18) * K), str(yr), font=FK(18, "Medium"), fill=SLATE)
def mark(yr, label, sub, up, solid=True, col=GREEN):
    xx = X(yr); r = 13
    cd.ellipse([(xx - r) * K, (y - r) * K, (xx + r) * K, (y + r) * K], fill=col if solid else PAPER, outline=col, width=5 * K // 2)
    ty = y - 160 if up else y + 70
    cd.line([(xx * K, (y - r if up else y + r) * K), (xx * K, (ty + (110 if up else 0)) * K)], fill=col, width=2 * K)
    lw = max(cd.textlength(label, font=FK(22)), cd.textlength(sub, font=FK(17, "Medium"))) / K
    lx = min(max(xx - lw / 2, 20), W - lw - 20)
    cd.text((lx * K, ty * K), label, font=FK(22), fill=col); cd.text((lx * K, (ty + 30) * K), sub, font=FK(17, "Medium"), fill="#333")
mark(2022.56, "Jul 2022", "Euro-Asia Apartments sold", True)
mark(2024.05, "20 Jan 2024", "Launch weekend, 51 of 172 sold", False)
mark(2026.98, "24 Dec 2026", "123 sold, 46 available", True, col=OLIVE)
mark(2028.99, "31 Dec 2028", "Latest vacant possession", False)
mark(2031.99, "31 Dec 2031", "Latest legal completion", True, col=SLATE)
cd.text((60 * K, 480 * K), "Sources: developer's e-brochure (Nov 2023); EdgeProp; developer's stock list. Dates are the contract's latest dates, not a completion forecast.", font=FK(16, "Medium"), fill="#555")
c.resize((W, H), Image.LANCZOS).save(f"{out}/the-arcady-timeline.jpg", quality=86)
print("ok")
