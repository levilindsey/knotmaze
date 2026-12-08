# K1646 s1: capture crop beside mirror ink renders (mirimg.mts .bin files), xS nearest.
#   python mirpng.py <out.png> <capture.png> x0 y0 w h scale <a.bin> [<b.bin> ...]
import sys
import numpy as np
from PIL import Image
o, cap = sys.argv[1], sys.argv[2]
x0, y0, w, h, s = map(int, sys.argv[3:8])
ims = [Image.open(cap).convert("RGB").crop((x0, y0, x0 + w, y0 + h))]
for b in sys.argv[8:]:
    a = np.fromfile(b, dtype=np.float32).reshape(h, w)
    g = (245 - a * 140).clip(0, 255).astype(np.uint8)
    ims.append(Image.fromarray(np.stack([g, g, g], -1)))
ims = [i.resize((w * s, h * s), Image.NEAREST) for i in ims]
W = sum(i.width for i in ims) + 8 * (len(ims) - 1)
out = Image.new("RGB", (W, h * s), (255, 0, 255)); x = 0
for i in ims: out.paste(i, (x, 0)); x += i.width + 8
out.save(o)
