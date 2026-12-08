# K1729 s1: scan.mts strips -> a grey PNG of the mirror's ink (white paper, black ink) on a canvas of the
# strips' full device size, so ends.py / crop.py coordinates match the scan's.
#   python inkpng.py <out.png> <strip.bin>...
import sys
import numpy as np
from PIL import Image

out = sys.argv[1]
S = []
for f in sys.argv[2:]:
    b = open(f, "rb").read()
    x0, y0, w, h, _ = (int(v) for v in np.frombuffer(b[:20], np.int32))
    S.append((x0, y0, w, h, np.frombuffer(b[36:36 + 4 * w * h], np.float32).reshape(h, w)))
Wd = max(s[0] + s[2] for s in S); Hd = max(s[1] + s[3] for s in S)
im = np.full((Hd, Wd), 255, np.uint8)
for x0, y0, w, h, ink in S:
    im[y0:y0 + h, x0:x0 + w] = (255 * (1 - np.clip(ink, 0, 1))).astype(np.uint8)
Image.fromarray(im).save(out); print(out, im.shape)
