# K1604 s9: compare the mirror's cut (gapmir.mts --win: g >= 0.5 where ink0 >= 0.5) with a capture's cut
# (ink in the no-gap capture ng, paper in the capture under test).
#   python cmpcut.py <win.json> <ng gf_b2.png> <test gf_b2.png> [--map]
# Map: '#' ink in both captures, 'B' cut by both, 'M' cut by the mirror only, 'C' cut by the capture only, '.' paper.
# The mirror's stroke is about 0.75 px wider at D = W (band2's ramp is not mirrored), so the cut sets are compared only
# where the no-gap capture inks (capture < 128) and the mirror's uncut ink is >= 0.5.
import sys, json
import numpy as np
from PIL import Image
w = json.load(open(sys.argv[1]))
cx, cy, hf = w['cx'], w['cy'], w['hf']; W = 2 * hf + 1
def crop(p): return np.asarray(Image.open(p).convert('L')).astype(np.float32)[cy - hf:cy + hf + 1, cx - hf:cx + hf + 1]
ng, te = crop(sys.argv[2]), crop(sys.argv[3])
ink0 = np.array(w['ink0'], np.float32).reshape(W, W); g = np.array(w['g'], np.float32).reshape(W, W)
base = (ng < 128) & (ink0 >= 0.5)
cC = base & (te > 160); cM = base & (g >= 0.5)
print('window %d,%d half %d mode %s: base %d, capture cut %d, mirror cut %d, both %d, mirror only %d, capture only %d' % (
    cx, cy, hf, w.get('mode'), base.sum(), cC.sum(), cM.sum(), (cC & cM).sum(), (cM & ~cC).sum(), (cC & ~cM).sum()))
if '--map' in sys.argv:
    for y in range(W):
        print(''.join('B' if cC[y, x] and cM[y, x] else 'M' if cM[y, x] else 'C' if cC[y, x] else '#' if base[y, x] else '.' for x in range(W)))
