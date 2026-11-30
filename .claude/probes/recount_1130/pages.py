# K1632 s1: a page of rows laid out  master | stage 1  at medium x3 and close x8, cut from two captures' gf_b2.png
# (rp=gf, gfh=1, the border look). rows.json: [{"label": "...", "a": <master cap dir>, "b": <stage cap dir>,
# "x": <device x>, "y": <device y>, "read": "<one line>"}]. Medium = 120 px square x3, close = 44 px square x8.
#   python -I pages.py <rows.json> <out.png> [title]
import sys, json
from PIL import Image, ImageDraw, ImageFont
rows = json.load(open(sys.argv[1], encoding="utf-8")); out = sys.argv[2]
title = sys.argv[3] if len(sys.argv) > 3 else ""
MR, MS, CR, CS, GAP = 60, 3, 22, 8, 12
try: font = ImageFont.truetype("C:/Windows/Fonts/segoeui.ttf", 20); small = ImageFont.truetype("C:/Windows/Fonts/segoeui.ttf", 16)
except Exception: font = small = ImageFont.load_default()
tile_m = 2 * MR * MS; tile_c = 2 * CR * CS
W = 2 * tile_m + 2 * tile_c + 5 * GAP + 2 * GAP
HDR = 34; LAB = 30
H = 50 + len(rows) * (HDR + max(tile_m, tile_c) + LAB + GAP)
page = Image.new("RGB", (W, H), (255, 255, 255)); d = ImageDraw.Draw(page)
d.text((GAP, 10), title, fill=(0, 0, 0), font=font)
cache = {}
def img(p):
    if p not in cache: cache[p] = Image.open(p + "/gf_b2.png").convert("RGB")
    return cache[p]
def cut(p, x, y, r, s):
    im = img(p).crop((int(x) - r, int(y) - r, int(x) + r, int(y) + r))
    im = im.resize((2 * r * s, 2 * r * s), Image.NEAREST)
    dd = ImageDraw.Draw(im); c = r * s
    return im
y0 = 50
for i, R in enumerate(rows):
    d.text((GAP, y0), f"{i + 1}. {R['label']}   ({R['x']:.0f}, {R['y']:.0f})", fill=(0, 0, 0), font=font)
    if R.get("read"): d.text((GAP, y0 + HDR + max(tile_m, tile_c) + 4), R["read"], fill=(40, 40, 120), font=small)
    x = GAP; yt = y0 + HDR
    na, nb = R.get("na", "master"), R.get("nb", "stage 1")
    for (p, r, s, name) in ((R["a"], MR, MS, na + " x3"), (R["b"], MR, MS, nb + " x3"), (R["a"], CR, CS, na + " x8"), (R["b"], CR, CS, nb + " x8")):
        t = cut(p, R["x"], R["y"], r, s); page.paste(t, (x, yt))
        d.rectangle((x - 1, yt - 1, x + t.width, yt + t.height), outline=(160, 160, 160))
        d.text((x + 4, yt + 2), name, fill=(200, 0, 0), font=small)
        x += t.width + (2 * GAP if name == nb + " x3" else GAP)
    y0 += HDR + max(tile_m, tile_c) + LAB + GAP
page.save(out)
print(f"page {out} {W}x{H} rows {len(rows)}")
