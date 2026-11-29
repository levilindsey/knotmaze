# K1604 s14 Done: stage 14's captures against master now, changed px split by distance to the flagged arcs (s11's dumps:
# the end-chain stretches with inherited windows, at the pinned m0 views), and the clusters over 20 px (r 40) off the named
# places (written to out/places14_other.json for sheet14.py).
#   python done14.py <maze...> [--a mnow] [--b s14] [--places out/places14.json] [--json out/done14.json]
import json, sys, os
import numpy as np
from PIL import Image, ImageDraw
here = os.path.dirname(os.path.abspath(__file__)); O = os.path.join(here, 'out')
a = sys.argv[1:]; opt = lambda n, d: a[a.index(n) + 1] if n in a else d
TA, TB = opt('--a', 'mnow'), opt('--b', 's14')
PL = json.load(open(opt('--places', os.path.join(O, 'places14.json')), encoding='utf-8-sig'))
mz = [x for i, x in enumerate(a) if not x.startswith('--') and (i == 0 or not a[i - 1].startswith('--'))]
def load(t, m): return np.asarray(Image.open(os.path.join(O, t, m, 'gf_b2.png')).convert('RGB')).astype(np.int16)
def mask(m, shape, R):
    d = json.load(open(os.path.join(O, 'dump_%s.json' % m))); A = d['toDevA']
    im = Image.new('L', (shape[1], shape[0]), 0); dr = ImageDraw.Draw(im); r = R * abs(A[0])
    for pl in d['arcs']:
        pts = [(x * A[0] + A[4], y * A[3] + A[5]) for x, y in pl]
        if len(pts) > 1: dr.line(pts, fill=255, width=int(2 * r))
        for (x, y) in pts: dr.ellipse([x - r, y - r, x + r, y + r], fill=255)
    return np.asarray(im) > 0
res = []; extra = []
for m in mz:
    B, A = load(TB, m), load(TA, m); near = mask(m, A.shape, 1.5); d = np.abs(B - A).max(2)
    o = {'maze': m, 'near_px': int(near.sum())}
    for t in (0, 2, 6):
        c = d > t; o['>%d on,off' % t] = [int((c & near).sum()), int((c & ~near).sum())]
    ys, xs = np.nonzero(d > 2); cl = []
    for x, y in zip(xs, ys):
        for c in cl:
            if abs(c['cx'] - x) < 40 and abs(c['cy'] - y) < 40: c['p'].append((x, y)); break
        else: cl.append({'cx': x, 'cy': y, 'p': [(x, y)]})
    named = [(P['x'], P['y']) for P in PL if P['m'] == m]
    big = []
    for c in cl:
        P = np.array(c['p']); cx, cy = int(P[:, 0].mean()), int(P[:, 1].mean())
        if len(P) <= 20: continue
        nm = any(abs(cx - x) < 60 and abs(cy - y) < 60 for x, y in named)
        dd = (B.max(2) - A.max(2))[P[:, 1], P[:, 0]]
        big.append({'cx': cx, 'cy': cy, 'n': len(P), 'max': int(d[P[:, 1], P[:, 0]].max()), 'lighter': int((dd > 2).sum()), 'darker': int((dd < -2).sum()), 'named': nm})
        if not nm: extra.append({'m': m, 'x': cx, 'y': cy, 'head': '%s (%d, %d): %d px changed > 2 levels' % (m, cx, cy, len(P))})
    o['clusters>20'] = len(big); o['named'] = sum(b['named'] for b in big); o['big'] = big
    res.append(o)
for o in res:
    print(json.dumps({k: v for k, v in o.items() if k != 'big'}))
    for b in o['big']: print('   ', b)
json.dump(extra, open(os.path.join(O, 'places14_other.json'), 'w'), indent=1); print('other places', len(extra))
if '--json' in a: json.dump(res, open(opt('--json', ''), 'w'), indent=1)
