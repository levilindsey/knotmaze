# K1604 s16: where variant b differs from variant a (out/s16 vs out/s16b), clustered; each cluster's pixels against master (m16b)
import os
import numpy as np
from PIL import Image
O = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'out')
L = lambda t, m: np.asarray(Image.open(os.path.join(O, t, m, 'gf_b2.png')).convert('RGB')).astype(int)
for m in ('A_3', 'A_4', 'A_6'):
    a, b, M = L('s16', m), L('s16b', m), L('m16b', m); d = np.abs(a - b).max(2); ys, xs = np.nonzero(d > 2); cl = []
    for x, y in zip(xs, ys):
        for c in cl:
            if abs(c[0] - x) < 40 and abs(c[1] - y) < 40: c[2].append((x, y)); break
        else: cl.append([x, y, [(x, y)]])
    for c in cl:
        Q = np.array(c[2]); bm = int((np.abs(b - M).max(2)[Q[:, 1], Q[:, 0]] > 2).sum())
        print(m, int(Q[:, 0].mean()), int(Q[:, 1].mean()), 'n', len(Q), 'max', int(d[Q[:, 1], Q[:, 0]].max()), 'b-vs-master there', bm)
