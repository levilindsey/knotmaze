# K1688 s2: side-by-side xN crops of several shots: python crop.py <out.png> <x0> <y0> <w> <h> <scale> <png>...
import sys
from PIL import Image
o, x0, y0, w, h, s = sys.argv[1], *map(int, sys.argv[2:7])
ims = [Image.open(p).convert("RGB").crop((x0, y0, x0 + w, y0 + h)).resize((w * s, h * s), Image.NEAREST) for p in sys.argv[7:]]
W = sum(i.width for i in ims) + 8 * (len(ims) - 1)
out = Image.new("RGB", (W, h * s), (255, 0, 255)); x = 0
for i in ims: out.paste(i, (x, 0)); x += i.width + 8
out.save(o)
