# K1604 s11: the pixels a place's port capture lightened against master, and the flagged-arc vertices and inherited
# entries nearest them.   python why11.py <S> <maze> <cx> <cy> [R=60] [thr=60]
import json, sys, numpy as np
from PIL import Image
S, M, cx, cy = sys.argv[1], sys.argv[2], float(sys.argv[3]), float(sys.argv[4]); R = float(sys.argv[5]) if len(sys.argv) > 5 else 60; TH = float(sys.argv[6]) if len(sys.argv) > 6 else 60
root = S + ('/out5ad' if M in ('A_5', 'A_a', 'A_d') else '/out')
g = lambda t: np.asarray(Image.open('%s/%s/%s/gf_b2.png' % (root, t, M)).convert('L')).astype(int)
ma, po = g('master'), g('port')
y0, y1, x0, x1 = int(cy - R), int(cy + R), int(cx - R), int(cx + R)
d = po[y0:y1, x0:x1] - ma[y0:y1, x0:x1]
ys, xs = np.nonzero(d > TH); print('lightened >%d: %d px; darkened: %d px' % (TH, len(xs), int((d < -TH).sum())))
P = [(x + x0, y + y0, int(ma[y + y0, x + x0]), int(po[y + y0, x + x0])) for y, x in zip(ys, xs)]
print(' px (x, y, master, port):', P[:12])
D = json.load(open(S + '/out/dump_%s.json' % M)); A = D['toDevA']
ent = {}
for E, k, o, r, wm, nk, scan, sx in D['ent']: ent.setdefault((E, k), []).append((o, r, wm, nk, round(sx, 3)))
best = []
for (E, k0), pl in zip(D['arcE'], D['arcs']):
    for i, (x, y) in enumerate(pl):
        X, Y = x * A[0] + A[4], y * A[3] + A[5]
        for px, py, _, _ in P[:40]: best.append((np.hypot(X - px, Y - py), E, k0 + i, round(X), round(Y)))
best.sort(); seen = set()
for dd, E, k, X, Y in best:
    if (E, k) in seen: continue
    seen.add((E, k)); print(' %.1f px  E %d k %d at (%d, %d)  entries (o, right, wm, nk, sx):' % (dd, E, k, X, Y), ent.get((E, k)))
    if len(seen) >= 6: break