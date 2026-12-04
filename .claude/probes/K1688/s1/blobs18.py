# K1688 s1: where the gaps are. The pixels variant a changes against today (out/va vs out/b, > 16 levels), grown by
# 12 px so a crossing's two gap halves join, as components: centroid, bbox and size, the ones within R of a point.
#   python blobs18.py <maze> x,y [R=120]
import sys, os
import numpy as np
from PIL import Image, ImageFilter
here = os.path.dirname(os.path.abspath(__file__)); O = os.path.join(here, 'out')
m = sys.argv[1]; px, py = (int(v) for v in sys.argv[2].split(',')); R = int(sys.argv[3]) if len(sys.argv) > 3 else 120
a = np.asarray(Image.open(os.path.join(O, 'b', m, 'gf_b2.png')).convert('RGB')).astype(int)
b = np.asarray(Image.open(os.path.join(O, 'va', m, 'gf_b2.png')).convert('RGB')).astype(int)
mk = (np.abs(a - b).max(axis=2) > 16)
g = np.asarray(Image.fromarray((mk * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(25))) > 0
x0, y0 = px - R, py - R; G = g[y0:py + R, x0:px + R].copy(); M = mk[y0:py + R, x0:px + R]; Hh, Ww = G.shape; seen = np.zeros_like(G)
k = 0
for sy in range(Hh):
    for sx in range(Ww):
        if not G[sy, sx] or seen[sy, sx]: continue
        st = [(sy, sx)]; seen[sy, sx] = True; pts = []
        while st:
            yy, xx = st.pop(); pts.append((yy, xx))
            for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                ny, nx = yy + dy, xx + dx
                if 0 <= ny < Hh and 0 <= nx < Ww and G[ny, nx] and not seen[ny, nx]: seen[ny, nx] = True; st.append((ny, nx))
        P = np.array(pts); inm = M[P[:, 0], P[:, 1]]; Q = P[inm]
        if len(Q) < 40: continue
        k += 1; cy, cx = Q.mean(axis=0)
        print('c%d (%d,%d) bbox x %d-%d y %d-%d px %d' % (k, cx + x0, cy + y0, P[:, 1].min() + x0, P[:, 1].max() + x0, P[:, 0].min() + y0, P[:, 0].max() + y0, len(Q)))
