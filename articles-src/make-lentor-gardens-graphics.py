# Graphics for the Lentor Gardens Residences article: cover (developer render, cropped), site map (OneMap screenshot with the site outlined, annotated),
# stock dot grid (24 Dec 2026), pool render. Inputs are tj's uploads, passed as arguments.
# Usage: python3 -I make-lentor-gardens-graphics.py <aerial.jpg> <onemap.jpg> <pool.jpg>
import sys
from PIL import Image, ImageDraw, ImageFont
Image.MAX_IMAGE_PIXELS = None
aerial, onemap, pool = sys.argv[1:4]
F = lambda n, w="Bold": ImageFont.truetype(f"/usr/share/fonts/opentype/inter/Inter-{w}.otf", n)

# 1. cover: 1440x675 crop of the aerial render (keeps the "Artist's Impression" tag at bottom right)
im = Image.open(aerial).convert("RGB"); w, h = im.size
ch = int(w * 675 / 1440); top = max(0, int(h * 0.30)); top = min(top, h - ch)
im.crop((0, top, w, top + ch)).resize((1440, 675), Image.LANCZOS).save("img/lentor-gardens-residences-cover.jpg", quality=84)

# 2. pool render, 1200 wide
p = Image.open(pool).convert("RGB"); p = p.resize((1200, int(p.height * 1200 / p.width)), Image.LANCZOS)
p.save("img/lentor-gardens-residences-pool.jpg", quality=84)

# 3. site map from the OneMap screenshot (792x720): crop, scale 2x, annotate
S = 2
m = Image.open(onemap).convert("RGB")
cx0, cy0, cx1, cy1 = 150, 110, 700, 470
m = m.crop((cx0, cy0, cx1, cy1)).resize(((cx1 - cx0) * S, (cy1 - cy0) * S), Image.LANCZOS)
d = ImageDraw.Draw(m)
pt = lambda x, y: ((x - cx0) * S, (y - cy0) * S)
site, mrt = pt(350, 292), pt(600, 276)
n = 40
for i in range(0, n, 2):  # dashed line
    a = (site[0] + (mrt[0] - site[0]) * i / n, site[1] + (mrt[1] - site[1]) * i / n)
    b = (site[0] + (mrt[0] - site[0]) * (i + 1) / n, site[1] + (mrt[1] - site[1]) * (i + 1) / n)
    d.line([a, b], fill="#2F4838", width=5)
d.ellipse([mrt[0] - 16, mrt[1] - 16, mrt[0] + 16, mrt[1] + 16], fill="#837538", outline="#F6F4F0", width=5)
def tag(xy, lines, bg="#2F4838", fg="white", fs=(26, 20)):
    x, y = xy; wmax = max(d.textlength(t, font=F(fs[0] if i == 0 else fs[1], "Bold" if i == 0 else "Medium")) for i, t in enumerate(lines))
    hh = fs[0] + (len(lines) - 1) * (fs[1] + 6) + 20
    d.rounded_rectangle([x, y, x + wmax + 28, y + hh], radius=12, fill=bg)
    yy = y + 10
    for i, t in enumerate(lines):
        d.text((x + 14, yy), t, font=F(fs[0] if i == 0 else fs[1], "Bold" if i == 0 else "Medium"), fill=fg); yy += (fs[0] if i == 0 else fs[1]) + 6
tag((site[0] - 330, site[1] + 120), ["Lentor Gardens Residences", "Site as outlined by OneMap"])
tag((mrt[0] - 150, mrt[1] + 40), ["Lentor MRT (TE5)"], bg="#F6F4F0", fg="#2F4838", fs=(24, 18))
tag(((site[0] + mrt[0]) / 2 - 150, site[1] - 120), ["about 530m in a straight line", "about 6 minutes' walk via Hillock Park"], bg="#F6F4F0", fg="#2F4838", fs=(22, 18))
d.text((14, m.height - 32), "Map: OneMap, Singapore Land Authority. Distance and walking time from published information.", font=F(16, "Medium"), fill="#333")
m.convert("RGB").save("img/lentor-gardens-residences-map.jpg", quality=86)

# 4. stock dot grid, 24 Dec 2026 (one dot per home; the 1 reserved 4-bedder counts as sold). Dots fill the whole image.
W, H, K = 1440, 800, 2
g = Image.new("RGB", (W * K, H * K), "#2F4838"); dd = ImageDraw.Draw(g)
FK = lambda n, w="Bold": ImageFont.truetype(f"/usr/share/fonts/opentype/inter/Inter-{w}.otf", n * K)
dd.text((60 * K, 40 * K), "HOMES STILL AVAILABLE AT LENTOR GARDENS RESIDENCES", font=FK(22), fill="#CFC59A")
dd.text((60 * K, 80 * K), "158 of 499", font=FK(92, "ExtraBold"), fill="#F6F4F0")
dd.text((560 * K, 100 * K), "as at 24 December 2026,", font=FK(34, "SemiBold"), fill="#F6F4F0")
dd.text((560 * K, 148 * K), "130 of them 2-bedders", font=FK(34, "SemiBold"), fill="#CFC59A")
groups = [("2-BEDROOM", 252, 130, 18, "#CFC59A"), ("3-BEDROOM", 139, 8, 10, "#9DB5AB"), ("4-BEDROOM", 105, 17, 8, "#9B8E5C"), ("TERRACE", 3, 3, 3, "#F6F4F0")]
step, r, gap = 30, 11, 30
total_w = sum(c * step for _, _, _, c, _ in groups) + gap * (len(groups) - 1)
x = (W - total_w) // 2 + 4
y0 = 300
for name, total, left, cols, col in groups:
    dd.text((x * K, (y0 - 62) * K), name, font=FK(20), fill="#DEDBD6")
    dd.text((x * K, (y0 - 36) * K), f"{left} left of {total}", font=FK(17, "Medium"), fill=col)
    for i in range(total):
        cx, cy = x + (i % cols) * step + step // 2, y0 + (i // cols) * step + step // 2
        dd.ellipse([(cx - r) * K, (cy - r) * K, (cx + r) * K, (cy + r) * K], fill=col if i >= total - left else "#456554")
    x += cols * step + gap
dd.text((60 * K, 755 * K), "One dot is one home. Bright = available, dim = sold or reserved.", font=FK(20, "Medium"), fill="#CFC59A")
g.resize((W, H), Image.LANCZOS).save("img/lentor-gardens-residences-stock.jpg", quality=86)
