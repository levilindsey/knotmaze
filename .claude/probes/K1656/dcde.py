import os, sys
import numpy as np
from PIL import Image
D = sys.argv[1]; x0, y0, x1, y1 = map(int, sys.argv[2:6]); st = int(sys.argv[6]) if len(sys.argv) > 6 else 2
A = np.asarray(Image.open(os.path.join(D, 'gf_b2.png')).convert('RGB')).astype(float) / 255.0
H = A.shape[0]
def q(x, y): return (x % 2) + 2 * ((H - 1 - y) % 2)
def blk(x, y):
    bx, by = x - x % 2, y - y % 2; v = {}
    for yy in (by, by + 1):
        for xx in (bx, bx + 1): v[q(xx, yy)] = A[yy, xx]
    return v
print('  x    y | lab kind | lkg   iN  maxW  | gateM  nJ | O    | ink0')
for y in range(y0 - y0 % 2, y1, st):
    for x in range(x0 - x0 % 2, x1, st):
        v = blk(x, y)
        if v[1][1] == 0 and v[1][0] == 0 and v[0].sum() == 0: continue
        lab = int(round(v[1][0] * 128)); kd = v[1][1]; kind = 'C' if kd > 0.75 else ('P' if kd > 0.25 else '?')
        if lab != int(sys.argv[7]) if len(sys.argv) > 7 else False: continue
        print('%4d %4d | %3d  %s   | %.2f  %d  %5.2f | %5.2f  %d | %3d | %.2f' % (x, y, lab, kind, v[0][0], round(v[0][1] * 4), v[0][2] * 1.3 - 0.3, v[1][2] - 0.5, round(v[2][1] * 4), round(v[2][0] * 128), v[2][2]))
