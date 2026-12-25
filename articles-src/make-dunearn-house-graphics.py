# Graphics for the Dunearn House article: cover and pool (developer renders), Turf City plan and site plan (cropped from the developer's e-brochure),
# stock dot grid (24 Dec 2026), timeline. Inputs are tj's uploads and two brochure pages rendered to PNG.
# Usage: python3 -I make-dunearn-house-graphics.py <dusk.jpg> <lap-pool.jpg> <turf-plan.png> <site-plan.png> <pool-deck.jpg>
import sys
from PIL import Image, ImageDraw, ImageFont
Image.MAX_IMAGE_PIXELS = None
dusk, pool, turf, site, pool2 = sys.argv[1:6]
F = lambda n, w="Bold": ImageFont.truetype(f"/usr/share/fonts/opentype/inter/Inter-{w}.otf", n)
GREEN, OLIVE, SAND, PAPER = "#2F4838", "#837538", "#CFC59A", "#F6F4F0"

# 1. cover: 1440x675 crop of the dusk render (keeps the "Artist's Impression" tag at bottom right)
im = Image.open(dusk).convert("RGB"); w, h = im.size
ch = int(w * 675 / 1440); top = max(0, int(h * 0.12)); top = min(top, h - ch)
im.crop((0, top, w, top + ch)).resize((1440, 675), Image.LANCZOS).save("img/dunearn-house-cover.jpg", quality=84)

# 2. pool render, 1200 wide
p = Image.open(pool).convert("RGB"); p = p.resize((1200, int(p.height * 1200 / p.width)), Image.LANCZOS)
p.save("img/dunearn-house-pool.jpg", quality=84)
p2 = Image.open(pool2).convert("RGB"); p2 = p2.resize((1200, int(p2.height * 1200 / p2.width)), Image.LANCZOS)
p2.save("img/dunearn-house-pool-deck.jpg", quality=84)

# 3. Turf City plan from the brochure: plan only (legend and body text cropped or masked)
t = Image.open(turf).convert("RGB")
d = ImageDraw.Draw(t)
paper = t.getpixel((60, 800))
d.rectangle([0, 836, 318, 955], fill=paper)
t = t.crop((0, 80, 735, 955)); t = t.resize((1470, 1750), Image.LANCZOS)
t.save("img/dunearn-house-turf-city.jpg", quality=86)

# 4. site plan from the brochure (the real plot outline, whole plot incl. tennis court and the left road), north up.
# The brochure's text at top left is painted over with a copy of the empty grass just below it.
s = Image.open(site).convert("RGB")
patch = s.crop((0, 132, 340, 262)); s.paste(patch, (0, 0))
s = s.crop((0, 0, 1035, 920))
s = s.resize((1553, 1380), Image.LANCZOS)
s.save("img/dunearn-house-site-plan.jpg", quality=86)

# 5. stock dot grid, 24 Dec 2026 (one dot per home)
W, H, K = 1440, 800, 2
g = Image.new("RGB", (W * K, H * K), GREEN); dd = ImageDraw.Draw(g)
FK = lambda n, w="Bold": ImageFont.truetype(f"/usr/share/fonts/opentype/inter/Inter-{w}.otf", n * K)
dd.text((60 * K, 40 * K), "HOMES STILL AVAILABLE AT DUNEARN HOUSE", font=FK(22), fill=SAND)
dd.text((60 * K, 80 * K), "105 of 380", font=FK(92, "ExtraBold"), fill=PAPER)
dd.text((560 * K, 100 * K), "as at 24 December 2026,", font=FK(34, "SemiBold"), fill=PAPER)
dd.text((560 * K, 148 * K), "none of them 3-bedders", font=FK(34, "SemiBold"), fill=SAND)
groups = [("2-BEDROOM", 176, 50, 14, SAND), ("3-BEDROOM", 96, 0, 8, "#9DB5AB"), ("4-BEDROOM", 108, 55, 9, "#9B8E5C")]
step, r, gap = 30, 11, 60
total_w = sum(c * step for _, _, _, c, _ in groups) + gap * (len(groups) - 1)
x = (W - total_w) // 2 + 4
y0 = 300
for name, total, left, cols, col in groups:
    dd.text((x * K, (y0 - 62) * K), name, font=FK(20), fill="#DEDBD6")
    dd.text((x * K, (y0 - 36) * K), f"{left} left of {total}", font=FK(17, "Medium"), fill=col if left else "#8FA597")
    for i in range(total):
        cx, cy = x + (i % cols) * step + step // 2, y0 + (i // cols) * step + step // 2
        dd.ellipse([(cx - r) * K, (cy - r) * K, (cx + r) * K, (cy + r) * K], fill=col if i >= total - left else "#456554")
    x += cols * step + gap
dd.text((60 * K, 755 * K), "One dot is one home. Bright = available, dim = sold. All 55 four-bedders left are in Block 762.", font=FK(20, "Medium"), fill=SAND)
g.resize((W, H), Image.LANCZOS).save("img/dunearn-house-stock.jpg", quality=86)

# 6. timeline: land, launch, next-door launch, move-in, Turf City MRT
W, H, K = 1440, 560, 2
c = Image.new("RGB", (W * K, H * K), PAPER); cd = ImageDraw.Draw(c)
FK = lambda n, w="Bold": ImageFont.truetype(f"/usr/share/fonts/opentype/inter/Inter-{w}.otf", n * K)
x0, x1, y = 80, 1360, 250
y0yr, y1yr = 2025, 2034
X = lambda yr: x0 + (yr - y0yr) / (y1yr - y0yr) * (x1 - x0)
cd.text((60 * K, 28 * K), "DUNEARN HOUSE AND TURF CITY: KEY DATES", font=FK(22), fill=OLIVE)
cd.rectangle([x0 * K, (y - 5) * K, x1 * K, (y + 5) * K], fill="#DEDBD6")
for yr in range(y0yr, y1yr + 1):
    cd.rectangle([X(yr) * K - K, (y - 12) * K, X(yr) * K + K, (y + 12) * K], fill="#8A8273")
    cd.text((X(yr) * K - 22 * K, (y + 18) * K), str(yr), font=FK(18, "Medium"), fill="#4A615B")
def mark(yr, label, sub, up, solid=True, col=GREEN):
    xx = X(yr); cy = y
    r = 13
    cd.ellipse([(xx - r) * K, (cy - r) * K, (xx + r) * K, (cy + r) * K], fill=col if solid else PAPER, outline=col, width=5 * K // 2)
    ty = y - 160 if up else y + 70
    cd.line([(xx * K, (cy - r if up else cy + r) * K), (xx * K, (ty + (110 if up else 0)) * K)], fill=col, width=2 * K)
    lw = max(cd.textlength(label, font=FK(22)), cd.textlength(sub, font=FK(17, "Medium"))) / K
    lx = min(max(xx - lw / 2, 20), W - lw - 20)
    cd.text((lx * K, ty * K), label, font=FK(22), fill=col)
    cd.text((lx * K, (ty + 30) * K), sub, font=FK(17, "Medium"), fill="#333")
mark(2025.49, "Jun 2025", "Land tender closes, 9 bids", True)
mark(2026.57, "Jul 2026", "Launch, 212 of 380 sold", False)
mark(2027.75, "2H 2027", "Next-door site (about 330 homes)", True, solid=False, col=OLIVE)
mark(2030.99, "31 Dec 2030", "Latest vacant possession", False)
mark(2032.5, "2032", "Turf City MRT expected", True, col="#4A615B")
cd.text((X(2027.75) * K - 140 * K, (y - 96) * K), "expected, not confirmed", font=FK(16, "Medium"), fill=OLIVE)
# build-out bar
by = 470
cd.rounded_rectangle([X(2025) * K, by * K, x1 * K, (by + 34) * K], radius=17 * K, fill=SAND)
cd.text(((X(2025) + 20) * K, (by + 6) * K), "Turf City: up to 20,000 homes, built over about 20 to 30 years from 2024 (URA)", font=FK(18), fill=GREEN)
cd.text((60 * K, 520 * K), "Sources: developer's e-brochure; URA; EdgeProp. Hollow marker = expected, not confirmed.", font=FK(16, "Medium"), fill="#555")
c.resize((W, H), Image.LANCZOS).save("img/dunearn-house-timeline.jpg", quality=86)
print("ok")
