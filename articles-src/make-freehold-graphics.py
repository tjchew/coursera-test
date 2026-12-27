"""Cover and map for the freehold vs 99-year article. Run: python3 -I articles-src/make-freehold-graphics.py
Map: OpenStreetMap tiles (c) OpenStreetMap contributors, ODbL. Pins are address points (OSM geocode), not site outlines."""
import io, math, os, time, urllib.request
from PIL import Image, ImageDraw, ImageFont

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "img")
F = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
font = lambda s: ImageFont.truetype(F, s)
WINE, GOLD, PINK, CREAM = (61, 35, 40), (239, 177, 29), (255, 162, 182), (249, 233, 235)

# ---------- cover ----------
# Background: Ethan Chan, Unsplash (Bukit Timah Road near Beauty World), img/freehold-bukit-timah-bg.jpg
W, H = 1600, 900
bg = Image.open(os.path.join(OUT, "freehold-bukit-timah-bg.jpg")).convert("RGB")
bg = bg.resize((1600, int(bg.height * 1600 / bg.width)), Image.LANCZOS).crop((0, 60, 1600, 960))
ov = Image.new("RGBA", (W, H))
od = ImageDraw.Draw(ov)
for x in range(W):
    a = int(205 - 150 * x / W)
    od.line([(x, 0), (x, H)], fill=(61, 35, 40, a))
im = Image.alpha_composite(bg.convert("RGBA"), ov).convert("RGB"); d = ImageDraw.Draw(im, "RGBA")
d.text((90, 90), "FREEHOLD VS 99-YEAR, BUKIT TIMAH", font=font(34), fill=PINK)
d.text((90, 150), "S$84", font=font(230), fill=GOLD)
d.text((90, 430), "psf is all the word", font=font(54), fill=CREAM)
d.text((90, 500), "\u201cfreehold\u201d costs here", font=font(54), fill=CREAM)
d.text((90, 590), "That is 3.0% more, on a home that is", font=font(32), fill=PINK)
d.text((90, 636), "8.9% dearer than its 99-year neighbour.", font=font(32), fill=PINK)
d.text((90, 760), "Royalgreen vs Fourth Avenue Residences", font=font(28), fill=CREAM)
d.rounded_rectangle([960, 60, 1540, 840], 24, fill=(61, 35, 40, 175))
x0, x1, ytop, ybot = 1010, 1110, 160, 780
total = 233.0; segs = [(84, GOLD, "S$84", "the word freehold"), (110, (249, 214, 138), "S$110", "99 years to freehold"), (39, PINK, "S$39", "lease top-up to 99 years")]
y = ytop
for v, col, big, small in segs:
    h = (ybot - ytop) * v / total
    d.rounded_rectangle([x0, y + 3, x1, y + h - 3], 10, fill=col)
    cy = y + h / 2
    d.text((x1 + 24, cy - 34), big, font=font(44), fill=CREAM)
    d.text((x1 + 24, cy + 14), small, font=font(24), fill=PINK)
    y += h
d.text((x0, 100), "S$233 psf more than a 99-year", font=font(28), fill=CREAM)
im.save(os.path.join(OUT, "freehold-vs-99-year-cover.jpg"), quality=88)

# ---------- map ----------
Z = 18
def px(lat, lon):
    n = 2 ** Z
    return (lon + 180) / 360 * n * 256, (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * n * 256
RG, FA = (1.3312, 103.7942), (1.3298, 103.7968)
cx, cy = px((RG[0] + FA[0]) / 2, (RG[1] + FA[1]) / 2)
MW, MH = 1600, 900
left, top = cx - MW / 2, cy - MH / 2
tx0, tx1, ty0, ty1 = int(left // 256), int((left + MW) // 256), int(top // 256), int((top + MH) // 256)
canvas = Image.new("RGB", ((tx1 - tx0 + 1) * 256, (ty1 - ty0 + 1) * 256))
for tx in range(tx0, tx1 + 1):
    for ty in range(ty0, ty1 + 1):
        req = urllib.request.Request(f"https://tile.openstreetmap.org/{Z}/{tx}/{ty}.png", headers={"User-Agent": "newlaunch-article-maps/1.0"})
        canvas.paste(Image.open(io.BytesIO(urllib.request.urlopen(req, timeout=30).read())).convert("RGB"), ((tx - tx0) * 256, (ty - ty0) * 256))
        time.sleep(0.25)
ox, oy = left - tx0 * 256, top - ty0 * 256
m = canvas.crop((int(ox), int(oy), int(ox) + MW, int(oy) + MH)).convert("RGBA")
wash = Image.new("RGBA", m.size, (61, 35, 40, 70)); m = Image.alpha_composite(m, wash)
d = ImageDraw.Draw(m)
def at(p): a, b = px(*p); return a - left, b - top
a, b = at(RG), at(FA)
d.line([a, b], fill=(255, 255, 255, 255), width=5)
d.line([a, b], fill=(61, 35, 40, 255), width=2)
mid = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
tw = int(font(26).getlength("about 360 m"))
d.rounded_rectangle([mid[0] - tw / 2 - 20, mid[1] - 48, mid[0] + tw / 2 + 20, mid[1] - 4], 10, fill=(255, 255, 255, 240))
d.text((mid[0] - tw / 2, mid[1] - 42), "about 360 m", font=font(26), fill=WINE)
for p, col, l1, l2, dx, dy in ((a, GOLD, "Royalgreen", "Freehold, 2021", -300, 22), (b, PINK, "Fourth Avenue Residences", "99 years from 2018, 2022", 28, -80)):
    d.ellipse([p[0] - 17, p[1] - 17, p[0] + 17, p[1] + 17], fill=col, outline=WINE, width=5)
    w = int(max(font(27).getlength(l1), font(22).getlength(l2))) + 40
    d.rounded_rectangle([p[0] + dx, p[1] + dy, p[0] + dx + w, p[1] + dy + 84], 12, fill=(255, 255, 255, 240))
    d.text((p[0] + dx + 18, p[1] + dy + 8), l1, font=font(27), fill=WINE)
    d.text((p[0] + dx + 18, p[1] + dy + 46), l2, font=font(22), fill=(110, 80, 86))
d.rectangle([0, MH - 34, 520, MH], fill=(255, 255, 255, 220)); d.text((8, MH - 28), "\u00a9 OpenStreetMap contributors", font=font(18), fill=(60, 60, 60))
m.convert("RGB").save(os.path.join(OUT, "freehold-vs-99-year-map.jpg"), quality=86)
print("done")


# ---------- Bala's curve, drawn like the SLA/CLC chart: years left 99 -> 1 ----------
PTS = [(99, 96.0), (95, 95.6), (90, 94.6), (85, 92.9), (80, 91.0), (75, 88.5), (70, 86.0), (65, 83.0), (60, 80.0), (55, 77.3), (50, 74.7), (45, 71.8), (40, 68.5), (35, 64.6), (30, 60.0), (25, 54.6), (20, 48.0), (15, 40.0), (10, 30.0), (5, 17.1), (1, 3.8)]
im = Image.new("RGB", (1600, 900), (255, 255, 255)); d = ImageDraw.Draw(im)
L, R, T, B = 170, 1500, 215, 740
X = lambda yrs: L + (99 - yrs) / 98 * (R - L)
Y = lambda pct: B - pct / 100 * (B - T)
INK, GREY, DARKGOLD = (42, 26, 29), (130, 115, 118), (150, 105, 5)
d.text((60, 36), "Leasehold value as a share of freehold value", font=font(40), fill=INK)
d.text((60, 92), "SLA leasehold table (Bala\u2019s table), by years of lease left", font=font(26), fill=GREY)
for pct in (0, 20, 40, 60, 80, 100):
    d.line([(L, Y(pct)), (R, Y(pct))], fill=(232, 224, 226), width=2); d.text((L - 82, Y(pct) - 15), f"{pct}%", font=font(26), fill=GREY)
for yrs in (99, 90, 80, 70, 60, 50, 40, 30, 20, 10, 1):
    d.text((X(yrs) - 14, B + 14), str(yrs), font=font(24), fill=GREY)
d.text((X(50) - 90, B + 54), "years of lease left", font=font(26), fill=GREY)
d.line([(L, Y(100)), (R, Y(100))], fill=GOLD, width=5)
d.text((R - 250, Y(100) - 36), "Freehold = 100%", font=font(26), fill=DARKGOLD)
# straight-line comparison, dashed
x1_, y1_, x2_, y2_ = X(99), Y(96.0), X(1), Y(0)
n = 60
for k in range(n):
    if k % 2 == 0:
        d.line([(x1_ + (x2_ - x1_) * k / n, y1_ + (y2_ - y1_) * k / n), (x1_ + (x2_ - x1_) * (k + 1) / n, y1_ + (y2_ - y1_) * (k + 1) / n)], fill=(222, 140, 110), width=3)
d.line([(X(y), Y(p)) for y, p in PTS], fill=WINE, width=8, joint="curve")
def dot(x, y, col, r=11): d.ellipse([x - r, y - r, x + r, y + r], fill=col, outline=WINE, width=4)
for yrs, pct, big, small, dx, dy in ((60, 80.0, "80%", "60 years left", 14, -86), (30, 60.0, "60%", "30 years left", 14, -86), (15, 40.0, "40%", "15 years left", 14, -86)):
    dot(X(yrs), Y(pct), WINE, 9); d.text((X(yrs) + dx, Y(pct) + dy + 4), big, font=font(36), fill=DARKGOLD); d.text((X(yrs) + dx, Y(pct) + dy + 46), small, font=font(20), fill=GREY)
dot(X(99), Y(96.0), (255, 220, 228), 13); dot(X(90), Y(94.6), PINK, 14)
d.text((X(99) + 4, 140), "Fresh 99 years: 96.0%", font=font(22), fill=INK)
d.line([(X(99), 172), (X(99), Y(96.0) - 14)], fill=INK, width=2)
d.text((X(90) + 24, 174), "Fourth Avenue today, 90 years left: 94.6%", font=font(22), fill=INK)
d.line([(X(90), 190), (X(90), Y(94.6) - 15)], fill=INK, width=2)
# zoom panel: the steps in S$ psf
px0, py0, px1, py1 = 150, 462, 720, 730
d.rounded_rectangle([px0, py0, px1, py1], 18, fill=(253, 246, 247), outline=(230, 205, 212), width=3)
d.text((px0 + 24, py0 + 12), "Zoom: from S$2,610 to S$2,843 psf", font=font(24), fill=INK)
vals = [2610, 2649, 2759, 2843]
labs = [("S$2,610", "Fourth Avenue", "today"), ("S$2,649", "fresh 99", "years"), ("S$2,759", "freehold", "title"), ("S$2,843", "Royalgreen", "(freehold)")]
steps = ["+ S$39", "+ S$110", "+ S$84"]
cols = [PINK, (255, 220, 228), GOLD, GOLD]
gx = lambda k: px0 + 85 + k * 133
gy = lambda v: py0 + 112 - (v - 2610) / (2843 - 2610) * 52
pts = [(gx(k), gy(v)) for k, v in enumerate(vals)]
for k in range(3):
    d.line([pts[k], (pts[k + 1][0], pts[k][1])], fill=WINE, width=3); d.line([(pts[k + 1][0], pts[k][1]), pts[k + 1]], fill=WINE, width=3)
    d.text(((pts[k][0] + pts[k + 1][0]) / 2 - 36, pts[k][1] + 10), steps[k], font=font(24), fill=DARKGOLD if k == 2 else INK)
for k, (x, y) in enumerate(pts):
    d.ellipse([x - 13, y - 13, x + 13, y + 13], fill=cols[k], outline=WINE, width=4)
    big, l1, l2 = labs[k]
    w = int(font(24).getlength(big))
    d.text((x - w / 2, py0 + 170), big, font=font(24), fill=DARKGOLD if k == 3 else INK)
    d.text((x - font(17).getlength(l1) / 2, py0 + 204), l1, font=font(17), fill=GREY)
    d.text((x - font(17).getlength(l2) / 2, py0 + 226), l2, font=font(17), fill=GREY)
d.text((60, 856), "Source: SLA leasehold table (Bala\u2019s table). Dashed line: a straight-line fall in value, for comparison.", font=font(18), fill=GREY)
im.save(os.path.join(OUT, "freehold-vs-99-year-bala.jpg"), quality=90)
print("bala done")
