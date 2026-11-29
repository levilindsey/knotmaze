# K1604 s14: a place's pixels as digits (0 = paper .. 9 = ink) for two captures, plus where they differ.
#   python lum14.py <capA gf_b2.png> <capB gf_b2.png> <cx> <cy> [--h 20] [--centroid]
# --centroid: centre on the changed pixels within 60 px of (cx, cy) (sheet11's close crop centre).
import sys
import numpy as np
from PIL import Image
a = sys.argv[1:]; opt = lambda n, d: a[a.index(n) + 1] if n in a else d
A = np.asarray(Image.open(a[0]).convert('L')).astype(np.float32)
B = np.asarray(Image.open(a[1]).convert('L')).astype(np.float32)
cx, cy = int(float(a[2])), int(float(a[3])); h = int(opt('--h', '20'))
if '--centroid' in a:
    D = np.abs(A - B)[cy - 60:cy + 60, cx - 60:cx + 60] > 2
    ys, xs = np.nonzero(D)
    if len(xs): cx, cy = cx - 60 + int(xs.mean()), cy - 60 + int(ys.mean())
print('centre', cx, cy)
pap = np.percentile(A[cy - 60:cy + 60, cx - 60:cx + 60], 90); ink = np.percentile(A[cy - 60:cy + 60, cx - 60:cx + 60], 3)
def dig(v): return str(int(np.clip((pap - v) / max(pap - ink, 1) * 9.0 + 0.5, 0, 9)))
for name, I in (('A', A), ('B', B)):
    print(name, 'x from', cx - h)
    for y in range(cy - h, cy + h):
        row = ''.join(dig(I[y, x]) for x in range(cx - h, cx + h))
        mk = ''.join('*' if abs(A[y, x] - B[y, x]) > 2 else '.' for x in range(cx - h, cx + h)) if name == 'B' else ''
        print('%5d %s  %s' % (y, row.replace('0', ' '), mk))
