# K1656 s1: decodes a p_dC.json capture (see mk_pdc.py). First checks the q3 calibration ramps against gl_FragCoord
# (prints the fit), then prints, for each 2x2 block in a box, the decoded terms at the block.
#   python dcd.py <capDir> <x0> <y0> <x1> <y1> [step]
import os, sys
import numpy as np
from PIL import Image
D = sys.argv[1]; x0, y0, x1, y1 = map(int, sys.argv[2:6]); st = int(sys.argv[6]) if len(sys.argv) > 6 else 2
A = np.asarray(Image.open(os.path.join(D, 'gf_b2.png')).convert('RGB')).astype(float) / 255.0
H = A.shape[0]
def q(x, y): return (x % 2) + 2 * ((H - 1 - y) % 2)
# calibration: every q3 pixel in the box that is labelled (not paper-like): compare R with fract((x+0.5)/200)
xs, ys, pr, ob = [], [], [], []
for y in range(y0, y1):
    for x in range(x0, x1):
        if q(x, y) != 3: continue
        e = ((x + 0.5) / 200.0) % 1.0; e2 = ((H - 1 - y + 0.5) / 200.0) % 1.0
        pr.append((e, e2)); ob.append(A[y, x, :2])
pr, ob = np.array(pr), np.array(ob)
if len(pr):
    err = np.abs(pr - ob); good = (err < 0.02).all(1)
    print('calibration: q3 px %d, within 0.02 of the ramps %d (%.0f%%); median |err| R %.4f G %.4f' % (len(pr), good.sum(), 100 * good.mean(), np.median(err[:, 0]), np.median(err[:, 1])))
def blk(x, y):
    # the 2x2 block holding (x, y): fetch each q's pixel
    bx, by = x - x % 2, y - y % 2; v = {}
    for yy in (by, by + 1):
        for xx in (bx, bx + 1): v[q(xx, yy)] = A[yy, xx]
    return v
SRC = {0: '-', 1: 'ord', 2: 'slot', 3: 'inh', 4: 'slotF', 5: 'inhF'}
print('  x    y | lab kind | lkg   cut   wm     src   iF | dist  vtx   ink0')
for y in range(y0 - y0 % 2, y1, st):
    for x in range(x0 - x0 % 2, x1, st):
        v = blk(x, y)
        if v[1][1] == 0 and v[1][0] == 0 and v[0].sum() == 0: continue
        lab = int(round(v[1][0] * 128)); kd = v[1][1]; kind = 'C' if kd > 0.75 else ('P' if kd > 0.25 else '?')
        s16 = int(round(v[0][2] * 16)); iF = s16 >= 8; src = SRC.get(s16 % 8, str(s16 % 8))
        wm = v[0][1] * 1.3 - 0.3
        print('%4d %4d | %3d  %s   | %.2f  %.2f  %s  %-5s %d | %.2f  %4.1f  %.2f' % (x, y, lab, kind, v[0][0], v[1][2], ('%5.2f' % wm) if v[0][1] > 0.005 else '  -  ', src, iF, v[2][0] * 0.8, v[2][1] * 64, v[2][2]))
