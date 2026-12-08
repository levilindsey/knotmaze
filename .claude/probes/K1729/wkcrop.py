# K1729 s1: the mirror's ink around given points coloured by which border term won the pixel (scan.mts's wk):
# 1 side red, 2 fillet arc green, 3 cap blue, 4 tangent disc cyan, 5 pass arc magenta, 6 vertex cap orange,
# 7 cutJoin purple; ink strength = colour strength over white.
#   python wkcrop.py <out.png> <half> <zoom> "label:x,y" ... -- <strip.bin>...
import sys
import numpy as np
from PIL import Image, ImageDraw

out, half, z = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
k = sys.argv.index("--")
pts = [(a.rpartition(":")[0], *map(int, a.rpartition(":")[2].split(","))) for a in sys.argv[4:k]]
S = []
for f in sys.argv[k + 1:]:
    b = open(f, "rb").read()
    x0, y0, w, h, _ = (int(v) for v in np.frombuffer(b[:20], np.int32))
    n = w * h
    ink = np.frombuffer(b[36:36 + 4 * n], np.float32).reshape(h, w)
    wk = np.frombuffer(b[36 + 8 * n:36 + 9 * n], np.uint8).reshape(h, w)
    S.append((x0, y0, w, h, ink, wk))
Wd = max(s[0] + s[2] for s in S); Hd = max(s[1] + s[3] for s in S)
INK = np.zeros((Hd, Wd), np.float32); WK = np.zeros((Hd, Wd), np.uint8)
for x0, y0, w, h, ink, wk in S:
    INK[y0:y0 + h, x0:x0 + w] = ink; WK[y0:y0 + h, x0:x0 + w] = wk
PAL = np.array([[0, 0, 0], [220, 30, 30], [30, 170, 30], [40, 60, 230], [0, 190, 210], [210, 0, 200],
                [255, 140, 0], [120, 40, 160]] + [[0, 0, 0]] * 248, np.float32)
T = 2 * half * z; LH = 16
Sh = Image.new("RGB", (len(pts) * (T + 6), T + LH), (255, 0, 255)); d = ImageDraw.Draw(Sh)
for i, (lab, x, y) in enumerate(pts):
    a = np.clip(INK[y - half:y + half, x - half:x + half], 0, 1)[..., None]
    c = PAL[WK[y - half:y + half, x - half:x + half]]
    im = (255 * (1 - a) + c * a).astype(np.uint8)
    Sh.paste(Image.fromarray(im).resize((T, T), Image.NEAREST), (i * (T + 6), LH))
    d.rectangle((i * (T + 6), 0, i * (T + 6) + T, LH - 1), fill=(255, 255, 255))
    d.text((i * (T + 6) + 3, 2), f"{lab} @{x},{y}", fill=(200, 0, 0))
Sh.save(out); print(out, Sh.size)
