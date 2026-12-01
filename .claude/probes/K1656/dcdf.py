# K1656 s2: decodes a p_dF.json capture (see mk_pdf.py): per 2x2 block, the label, lkg, the named cut before its ease,
# the O-arc ease (stage 1), the gate margin, the border-arc eases EF / EV, iSx, iTp, ink before the cut.
#   python dcdf.py <capDir> x0 y0 x1 y1 [step] [onlyNamed]
import os, sys
import numpy as np
from PIL import Image
D = sys.argv[1]; x0, y0, x1, y1 = map(int, sys.argv[2:6]); st = int(sys.argv[6]) if len(sys.argv) > 6 else 2
only = len(sys.argv) > 7 and sys.argv[7] == '1'
A = np.asarray(Image.open(os.path.join(D, 'gf_b2.png')).convert('RGB')).astype(float) / 255.0
H = A.shape[0]
def q(x, y): return (x % 2) + 2 * ((H - 1 - y) % 2)
def blk(x, y):
    bx, by = x - x % 2, y - y % 2; v = {}
    for yy in (by, by + 1):
        for xx in (bx, bx + 1): v[q(xx, yy)] = A[yy, xx]
    return v
print('  x    y | lab k | lkg  cI0  | rO   e     | rEF  rEV  | sin  tp | ink0')
for y in range(y0 - y0 % 2, y1, st):
    for x in range(x0 - x0 % 2, x1, st):
        v = blk(x, y)
        if v[1][1] == 0 and v[1][0] == 0 and v[0].sum() == 0: continue
        if only and v[0][1] <= 0: continue
        lab = int(round(v[1][0] * 128)); kd = v[1][1]; kind = 'C' if kd > 0.75 else ('P' if kd > 0.25 else '?')
        print('%4d %4d | %3d %s | %.2f %.2f | %.2f %5.2f | %.2f %.2f | %.2f %.0f | %.2f' % (x, y, lab, kind, v[0][0], v[0][1], v[0][2], v[1][2] - 0.5, v[2][0], v[2][1], v[3][0], v[3][1], v[2][2]))
