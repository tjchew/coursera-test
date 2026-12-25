# Cover for the Lentor Gardens Residences article: one dot per home, by unit type, sold vs still listed (3 Dec 2026).
from PIL import Image, ImageDraw, ImageFont
W, H, S = 1440, 675, 2
im = Image.new("RGB", (W * S, H * S), "#13294b")
d = ImageDraw.Draw(im)
F = lambda n, w="Bold": ImageFont.truetype(f"/usr/share/fonts/opentype/inter/Inter-{w}.otf", n * S)
d.text((70 * S, 90 * S), "LENTOR GARDENS RESIDENCES", font=F(24), fill="#8fb4ea")
d.text((70 * S, 140 * S), "152 of 499", font=F(104, "ExtraBold"), fill="#ffffff")
d.text((70 * S, 262 * S), "homes still listed,", font=F(44, "SemiBold"), fill="#ffffff")
d.text((70 * S, 316 * S), "129 of them 2-bedders", font=F(44, "SemiBold"), fill="#ffb347")
d.text((70 * S, 560 * S), "Stock as at 3 December 2026. One dot is one home. The 3 terraces are not shown.", font=F(22, "Medium"), fill="#8fb4ea")
groups = [("2-BEDROOM", 252, 129, 18, "#ffb347"), ("3-BEDROOM", 139, 8, 10, "#4fd1c5"), ("4-BEDROOM", 105, 15, 8, "#ff7ab6")]
x0, y0, step, r = 655, 170, 18, 6
x = x0
for name, total, left, cols, col in groups:
    d.text((x * S, (y0 - 44) * S), name, font=F(18), fill="#d6e4f7")
    d.text((x * S, (y0 - 22) * S), f"{left} left", font=F(16, "Medium"), fill=col)
    for i in range(total):
        cx, cy = x + (i % cols) * step + r, y0 + (i // cols) * step + r + 6
        sold = i < total - left
        box = [(cx - r) * S, (cy - r) * S, (cx + r) * S, (cy + r) * S]
        if sold: d.ellipse(box, fill="#2c4a7c")
        else: d.ellipse(box, fill=col)
    x += cols * step + 24
im = im.resize((W, H), Image.LANCZOS)
im.save("img/lentor-gardens-residences-cover.jpg", quality=86)
