# K1729 s1: Levi's phone spots beside the same place in my stills. phonematch.py gives the phone -> dsf2 map
# (X = x * f + ox, Y = (y - y0) * f + oy); each row: phone crop | still crops (each image at its scale to dsf2).
#   python phonesheet.py <out.png> <phone.png> f ox oy y0 halfPhone tile <img@scale>,... "label:x,y" ...
import sys
from PIL import Image, ImageDraw

out, php = sys.argv[1], sys.argv[2]
f, ox, oy, y0 = map(float, sys.argv[3:7])
hp, T = int(sys.argv[7]), int(sys.argv[8])
ims = []
for s in sys.argv[9].split(","):
    p, _, sc = s.partition("@")
    ims.append((Image.open(p).convert("RGB"), float(sc or 1)))
ph = Image.open(php).convert("RGB")
pts = []
for a in sys.argv[10:]:
    lab, _, xy = a.rpartition(":")
    pts.append((lab, *map(int, xy.split(","))))
G, LH = 6, 16
S = Image.new("RGB", ((len(ims) + 1) * (T + G), len(pts) * (T + LH + G)), (255, 0, 255))
d = ImageDraw.Draw(S)
for r, (lab, x, y) in enumerate(pts):
    oyr = r * (T + LH + G)
    X2, Y2 = x * f + ox, (y - y0) * f + oy
    d.rectangle((0, oyr, S.width, oyr + LH - 1), fill=(255, 255, 255))
    d.text((3, oyr + 2), f"{lab} phone {x},{y} -> dsf2 {X2:.0f},{Y2:.0f}", fill=(200, 0, 0))
    S.paste(ph.crop((x - hp, y - hp, x + hp, y + hp)).resize((T, T), Image.LANCZOS), (0, oyr + LH))
    h2 = hp * f
    for c, (im, sc) in enumerate(ims):
        cx, cy, h = X2 * sc, Y2 * sc, max(1, round(h2 * sc))
        cr = im.crop((round(cx - h), round(cy - h), round(cx + h), round(cy + h))).resize((T, T), Image.LANCZOS)
        S.paste(cr, ((c + 1) * (T + G), oyr + LH))
S.save(out); print(out, S.size)
