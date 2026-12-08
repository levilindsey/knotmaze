# K1646 s2: capture px as digits 0-9 (0 = black ink, 9 = paper) over a box.  python asc.py <png> x0 y0 w h
import sys
from PIL import Image
p, x0, y0, w, h = sys.argv[1], *map(int, sys.argv[2:6])
im = Image.open(p).convert("L").crop((x0, y0, x0 + w, y0 + h)); px = im.load()
lo, hi = 20, 245
print("x from", x0)
for y in range(h):
    print(f"{y0 + y:5d} " + "".join(str(min(9, max(0, int((px[x, y] - lo) * 10 / (hi - lo + 1)))) ) for x in range(w)))
