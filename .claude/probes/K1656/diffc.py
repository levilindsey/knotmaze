# K1656 s1: pixels changed between two captures (max channel diff > thr), grouped into 32 px cells; lists the cells.
#   python diffc.py <a.png> <b.png> [thr] [maxCells]
import sys, numpy as np
from PIL import Image
a = np.asarray(Image.open(sys.argv[1]).convert('RGB')).astype(int); b = np.asarray(Image.open(sys.argv[2]).convert('RGB')).astype(int)
thr = int(sys.argv[3]) if len(sys.argv) > 3 else 8; mx = int(sys.argv[4]) if len(sys.argv) > 4 else 40
d = np.abs(a - b).max(2); m = d > thr
print('changed px (> %d): %d   any: %d' % (thr, int(m.sum()), int((d > 0).sum())))
H, W = m.shape; C = 32; h2, w2 = (H + C - 1) // C, (W + C - 1) // C
pm = np.zeros((h2 * C, w2 * C), bool); pm[:H, :W] = m; pd = np.zeros((h2 * C, w2 * C), int); pd[:H, :W] = d
cnt = pm.reshape(h2, C, w2, C).sum((1, 3)); dm = (pd * pm).reshape(h2, C, w2, C).max((1, 3))
ys, xs = np.nonzero(cnt); o = np.argsort(-cnt[ys, xs])
print('cells:', len(ys))
for i in o[:mx]: print('  cell (%d,%d) n %d max %d' % (xs[i] * C + C // 2, ys[i] * C + C // 2, cnt[ys[i], xs[i]], dm[ys[i], xs[i]]))
