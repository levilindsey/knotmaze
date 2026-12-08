# K1729 s1: Levi's phone spots beside the same places in pinch-zoomed stills (cap.mjs ZOOM, anchor p, zoom Z, dsf D).
# Phone px -> dsf2 px by phonematch.py's map (X = x f + ox, Y = (y - y0) f + oy); dsf2 -> CSS at zoom 1 (/2); -> the
# zoomed shot's CSS (p + (c - p) Z); -> its device px (* D). Each row: phone crop | each zoomed still's crop.
#   python zsheet.py <out.png> <phone.png> f ox oy y0 px py Z D halfPhone tile <img>,... "label:x,y" ...
import sys
from PIL import Image, ImageDraw

out, php = sys.argv[1], sys.argv[2]
f, ox, oy, y0, px, py, Z, D = map(float, sys.argv[3:11])
hp, T = int(sys.argv[11]), int(sys.argv[12])
ims = [Image.open(p).convert("RGB") for p in sys.argv[13].split(",")]
ph = Image.open(php).convert("RGB")
pts = []
for a in sys.argv[14:]:
    lab, _, xy = a.rpartition(":")
    pts.append((lab, *map(int, xy.split(","))))
G, LH = 6, 16
S = Image.new("RGB", ((len(ims) + 1) * (T + G), len(pts) * (T + LH + G)), (255, 0, 255))
d = ImageDraw.Draw(S)
PHONE_ZOOM = 7.6  # phonematch.py's best zoom for levi_phone.png (dsf 2.625)
for r, (lab, x, y) in enumerate(pts):
    oyr = r * (T + LH + G)
    cx, cy = (x * f + ox) / 2, ((y - y0) * f + oy) / 2
    zx, zy = (px + (cx - px) * Z) * D, (py + (cy - py) * Z) * D
    d.rectangle((0, oyr, S.width, oyr + LH - 1), fill=(255, 255, 255))
    d.text((3, oyr + 2), f"{lab} phone {x},{y} -> zoomed {zx:.0f},{zy:.0f}", fill=(200, 0, 0))
    S.paste(ph.crop((x - hp, y - hp, x + hp, y + hp)).resize((T, T), Image.LANCZOS), (0, oyr + LH))
    h = hp * (Z / PHONE_ZOOM) * (D / 2.625)
    for c, im in enumerate(ims):
        cr = im.crop((round(zx - h), round(zy - h), round(zx + h), round(zy + h))).resize((T, T), Image.LANCZOS)
        S.paste(cr, ((c + 1) * (T + G), oyr + LH))
S.save(out); print(out, S.size)
