# K1713 s1 follow-up: mid.mjs's two shots of one frozen state. Prints the px that differ (> 1 level) between A and B,
# their bbox, and writes out/mid_<tag>_crop.png: A | B | diff mask, cropped around the bbox (pad 40, at least 160 px).
#   python middiff.py <tag>
import os, sys
import numpy as np
from PIL import Image
here = os.path.dirname(os.path.abspath(__file__)); O = os.path.join(here, 'out')
tag = sys.argv[1]
A = np.asarray(Image.open(os.path.join(O, f'mid_{tag}_A.png')).convert('RGB')).astype(int)
B = np.asarray(Image.open(os.path.join(O, f'mid_{tag}_B.png')).convert('RGB')).astype(int)
m = np.abs(A - B).max(axis=2) > 1
n = int(m.sum())
print(f'{tag}: {n} px differ (>1 level) of {m.size}')
if n:
    ys, xs = np.nonzero(m)
    y0, y1, x0, x1 = ys.min(), ys.max(), xs.min(), xs.max()
    print(f'bbox x {x0}-{x1} y {y0}-{y1}')
    cx, cy = (x0 + x1) // 2, (y0 + y1) // 2
    h = max(80, (max(x1 - x0, y1 - y0) // 2) + 40)
    X0, X1 = max(0, cx - h), min(A.shape[1], cx + h); Y0, Y1 = max(0, cy - h), min(A.shape[0], cy + h)
    d = np.zeros_like(A); d[m] = [255, 0, 255]
    row = np.concatenate([A[Y0:Y1, X0:X1], B[Y0:Y1, X0:X1], d[Y0:Y1, X0:X1]], axis=1).astype(np.uint8)
    im = Image.fromarray(row)
    s = max(1, 600 // max(1, Y1 - Y0))
    im = im.resize((im.width * s, im.height * s), Image.NEAREST)
    im.save(os.path.join(O, f'mid_{tag}_crop.png'))
