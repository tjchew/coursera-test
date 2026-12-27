"""Cover and map for the freehold vs 99-year article. Run: python3 -I articles-src/make-freehold-graphics.py
Map: OpenStreetMap tiles (c) OpenStreetMap contributors, ODbL. Pins are address points (OSM geocode), not site outlines."""
import io, math, os, time, urllib.request
from PIL import Image, ImageDraw, ImageFont

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "img")
F = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
font = lambda s: ImageFont.truetype(F, s)
WINE, GOLD, PINK, CREAM = (61, 35, 40), (239, 177, 29), (255, 162, 182), (249, 233, 235)

# ---------- cover ----------
W, H = 1600, 900
im = Image.new("RGB", (W, H), WINE); d = ImageDraw.Draw(im)
d.text((90, 100), "FREEHOLD VS 99-YEAR", font=font(34), fill=PINK)
d.text((90, 170), "S$84", font=font(230), fill=GOLD)
d.text((90, 450), "psf is what the word", font=font(54), fill=CREAM)
d.text((90, 520), "\u201cfreehold\u201d costs here", font=font(54), fill=CREAM)
d.text((90, 640), "Royalgreen vs Fourth Avenue Residences,", font=font(30), fill=PINK)
d.text((90, 685), "Bukit Timah, 12 months to Nov 2026", font=font(30), fill=PINK)
# stacked bar of the S$233 psf gap
x0, x1, ytop, ybot = 1010, 1130, 130, 800
total = 233.0; segs = [(84, GOLD, "S$84", "the word freehold"), (110, (249, 214, 138), "S$110", "99 years to freehold"), (39, PINK, "S$39", "lease top-up to 99 years")]
y = ytop
for v, col, big, small in segs:
    h = (ybot - ytop) * v / total
    d.rounded_rectangle([x0, y + 3, x1, y + h - 3], 10, fill=col)
    cy = y + h / 2
    d.text((x1 + 30, cy - 34), big, font=font(44), fill=CREAM)
    d.text((x1 + 30, cy + 14), small, font=font(26), fill=PINK)
    y += h
d.text((x0 - 10, 70), "S$233 psf more than a 99-year", font=font(28), fill=CREAM)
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
d.rounded_rectangle([mid[0] - 80, mid[1] - 45, mid[0] + 80, mid[1] - 5], 10, fill=(255, 255, 255, 240))
d.text((mid[0] - 62, mid[1] - 40), "about 360 m", font=font(26), fill=WINE)
for p, col, l1, l2, dx, dy in ((a, GOLD, "Royalgreen", "Freehold, 2021", -300, 22), (b, PINK, "Fourth Avenue Residences", "99 years from 2018, 2022", 28, -80)):
    d.ellipse([p[0] - 17, p[1] - 17, p[0] + 17, p[1] + 17], fill=col, outline=WINE, width=5)
    w = int(max(font(27).getlength(l1), font(22).getlength(l2))) + 40
    d.rounded_rectangle([p[0] + dx, p[1] + dy, p[0] + dx + w, p[1] + dy + 84], 12, fill=(255, 255, 255, 240))
    d.text((p[0] + dx + 18, p[1] + dy + 8), l1, font=font(27), fill=WINE)
    d.text((p[0] + dx + 18, p[1] + dy + 46), l2, font=font(22), fill=(110, 80, 86))
d.rectangle([0, MH - 34, 520, MH], fill=(255, 255, 255, 220)); d.text((8, MH - 28), "\u00a9 OpenStreetMap contributors", font=font(18), fill=(60, 60, 60))
m.convert("RGB").save(os.path.join(OUT, "freehold-vs-99-year-map.jpg"), quality=86)
print("done")


# ---------- Bala's curve: what the SLA leasehold table says ----------
PTS = [(30, 60.0), (40, 68.5), (50, 74.7), (60, 80.0), (70, 86.0), (80, 91.0), (85, 92.9), (88, 94.0), (89, 94.3), (90, 94.6), (91, 94.8), (92, 95.0), (94, 95.4), (95, 95.6), (99, 96.0)]
im = Image.new("RGB", (1600, 900), (255, 255, 255)); d = ImageDraw.Draw(im)
L, R, T, B = 150, 1480, 230, 730
X = lambda yrs: L + (yrs - 30) / (99 - 30) * (1180 - L) if yrs <= 99 else 1360
Y = lambda pct: B - (pct - 55) / (105 - 55) * (B - T)
INK, GREY, DARKGOLD = (42, 26, 29), (130, 115, 118), (150, 105, 5)
d.text((60, 40), "How the SLA leasehold table values the years left", font=font(40), fill=INK)
d.text((60, 100), "Share of a freehold home's value, by years of lease left", font=font(26), fill=GREY)
for pct in (60, 70, 80, 90, 100):
    d.line([(L, Y(pct)), (R, Y(pct))], fill=(232, 224, 226), width=2); d.text((L - 78, Y(pct) - 15), f"{pct}%", font=font(26), fill=GREY)
for yrs in (30, 40, 50, 60, 70, 80, 90, 99):
    d.text((X(yrs) - 20, B + 14), str(yrs), font=font(26), fill=GREY)
d.text((X(64) - 100, B + 56), "years of lease left", font=font(28), fill=GREY)
d.text((1360 - 55, B + 14), "Freehold", font=font(26), fill=GREY)
d.line([(L, Y(100)), (R, Y(100))], fill=GOLD, width=5)
d.line([(X(y), Y(p)) for y, p in PTS], fill=WINE, width=7, joint="curve")
def dot(x, y, col, r=15): d.ellipse([x - r, y - r, x + r, y + r], fill=col, outline=WINE, width=4)
LT = (249, 214, 138)
dot(X(70), Y(86.0), LT, 11); dot(X(80), Y(91.0), LT, 11)
d.text((X(70) + 16, Y(86.0) + 10), "86.0%", font=font(22), fill=GREY); d.text((X(80) + 16, Y(91.0) + 10), "91.0%", font=font(22), fill=GREY)
dot(X(90), Y(94.6), PINK); dot(X(99), Y(96.0), (255, 220, 228)); dot(1360, Y(100), GOLD, 17); dot(1360, Y(100) - 85, GOLD, 17)
d.line([(1360, Y(100) - 68), (1360, Y(100) - 19)], fill=GOLD, width=4)
# step panel in the empty lower right
rows = [(PINK, "S$2,610", "Fourth Avenue today (90 yrs)"), ((255, 220, 228), "+ S$39", "to a fresh 99 years: S$2,649"), (GOLD, "+ S$110", "to freehold: S$2,759"), (GOLD, "+ S$84", "Royalgreen: S$2,843")]
y0 = 440
for k, (col, big, small) in enumerate(rows):
    y = y0 + k * 66
    d.ellipse([960, y + 8, 986, y + 34], fill=col, outline=WINE, width=3)
    d.text((1005, y), big, font=font(30), fill=DARKGOLD if k == 3 else INK)
    d.text((1200, y + 7), small, font=font(19), fill=GREY)
d.text((60, 852), "Source: Singapore Land Authority leasehold table (Bala\u2019s table). Prices: S$ psf, resale caveats to Nov 2026, same size of home.", font=font(20), fill=GREY)
im.save(os.path.join(OUT, "freehold-vs-99-year-bala.jpg"), quality=90)
print("bala done")
