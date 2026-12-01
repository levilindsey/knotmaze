# K1657 s2: decode the d4a / d4b corner readouts (mk_d4.py) over a box, next to the border capture's pixel.
#   python dcd4.py <maze> x0 y0 x1 y1 [border tag=s1]
# Per pixel: '.' = not a corner label; else d4a 'g/L/O' (cut now, label arm's cut without the other-arm rule, other arm's
# cut at its projection, x100) and d4b 'w/flags' (other arm's weight x100, flags 1 label flagged, 2 other flagged,
# 4 label is A, 8 other arm is a named inherited over) and the border capture's grey.
import sys, os
import numpy as np
from PIL import Image
O = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'out')
mz = sys.argv[1]; x0, y0, x1, y1 = map(int, sys.argv[2:6]); bt = sys.argv[6] if len(sys.argv) > 6 else 's1'
def ld(t):
    f = os.path.join(O, t, mz, 'gf_b2.png')
    return np.asarray(Image.open(f).convert('RGBA')).astype(int) if os.path.exists(f) else None
A, B, Bo = ld('d4a'), ld('d4b'), ld(bt)
def paper(v): return v[0] > 222 and 4 <= v[0] - v[1] <= 9 and 4 <= v[1] - v[2] <= 10
for y in range(y0, y1 + 1):
    row = []
    for x in range(x0, x1 + 1):
        g = '' if Bo is None else '%3d' % Bo[y, x, 0]
        if A is None or paper(A[y, x]):
            row.append('%-22s' % ('.' + g)); continue
        a = A[y, x]; s = '%d/%d/%d' % (round(a[0] / 2.55), round(a[1] / 2.55), round(a[2] / 2.55))
        if B is not None: s += ' %d/%d' % (round(B[y, x, 0] / 2.55), B[y, x, 1])
        row.append('%-22s' % (s + ' ' + g))
    print('%4d ' % y + ''.join(row))
