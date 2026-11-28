# K1604 s9: the place lists for the pages. out/places9_rows.json (stage 8's nine rows of Levi's, copied),
# out/places9_flecks.json (stage 8's nine pW fleck places), out/places9_diff.json (the 12 places where the exact rule
# differs most from master: largest changed-pixel clusters, |ex - m0| > 40 grey, merged within 50 px, none within 60 px
# of the other two lists).   python mkplaces.py <s8 places_rows.json> [--ex ex]
import sys, json, os
import numpy as np
from PIL import Image
here = os.path.dirname(os.path.abspath(__file__)); O = os.path.join(here, 'out')
a = sys.argv[1:]; EX = a[a.index('--ex') + 1] if '--ex' in a else 'ex'
rows = json.load(open(a[0])); json.dump(rows, open(os.path.join(O, 'places9_rows.json'), 'w'), indent=1)
def xdev(m, xi):
    sc = json.load(open(os.path.join(O, 'm0', m, 'scene_gf.json'))); A = json.load(open(os.path.join(O, 'm0', m, 'sites_gf.json')))['toDevA']
    x = sc['crossings'][xi]; ov = x['a'] if x['over'] == 'a' else x['b']
    c = [c for c in sc['chains'] if c['id'] == ov['chain']][0]; P = np.array(c['pts']).reshape(-1, 2)
    s = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(P, axis=0).T))]); k = int(np.clip(np.searchsorted(s, ov['s']) - 1, 0, len(P) - 2))
    return P[k, 0] * A[0] + A[4], P[k, 1] * A[3] + A[5]
def gray(tag, m): return np.asarray(Image.open(os.path.join(O, tag, m, 'gf_b2.png')).convert('L')).astype(np.float32)
def pw_centre(m, xi):
    cx, cy = xdev(m, xi); g0, g1 = gray('m0', m), gray('pw', m); x0, y0 = int(cx) - 45, int(cy) - 45
    d = np.abs(g1[y0:y0 + 90, x0:x0 + 90] - g0[y0:y0 + 90, x0:x0 + 90]) > 40
    if not d.any(): return cx, cy
    ys, xs = np.nonzero(d); return xs.mean() + x0, ys.mean() + y0
fl = [('A_4', 317, (928, 600), 'fleck'), ('A_4', 359, (962, 598), 'fleck'), ('A_4', 291, (1505, 472), 'fleck'),
      ('A_4', 46, None, 'fleck'), ('A_4', 52, None, 'fleck'), ('A_3', 209, (1375.3, 230.7), 'fleck'),
      ('A_4', 308, (1448.3, 462.3), 'notch'), ('A_3', 103, (1338.4, 197.9), 'notch'), ('A_6', 42, (1595, 453), 'wedge')]
flecks = []
for k, (m, xi, p, kind) in enumerate(fl):
    x, y = p if p else pw_centre(m, xi)
    flecks.append({'m': m, 'x': float(x), 'y': float(y), 'head': 'pW %s %d.  %s x%d' % (kind, k + 1, m, xi)})
json.dump(flecks, open(os.path.join(O, 'places9_flecks.json'), 'w'), indent=1)
taken = [(p['m'], p['x'], p['y']) for p in rows + flecks]
cl = []
for m in ('A_3', 'A_4', 'A_6'):
    g0 = gray('m0', m); d = np.zeros(g0.shape, bool)
    for t in EX.split(','): d |= np.abs(gray(t, m) - g0) > 40
    ys, xs = np.nonzero(d)
    # greedy clusters: 50 px cells
    cells = {}
    for x, y in zip(xs, ys): cells.setdefault((x // 50, y // 50), []).append((x, y))
    for key, pts in cells.items():
        q = np.array(pts); cl.append((len(q), m, float(q[:, 0].mean()), float(q[:, 1].mean())))
cl.sort(reverse=True); out = []
for n, m, x, y in cl:
    if any(mm == m and (x - xx) ** 2 + (y - yy) ** 2 < 60 ** 2 for mm, xx, yy in taken): continue
    sc = json.load(open(os.path.join(O, 'm0', m, 'scene_gf.json')))
    best = min(range(len(sc['crossings'])), key=lambda i: sum((v - w) ** 2 for v, w in zip(xdev(m, i), (x, y))))
    out.append({'m': m, 'x': x, 'y': y, 'head': 'exact differs %d.  %s near x%d (%d px changed)' % (len(out) + 1, m, best, n)})
    taken.append((m, x, y))
    if len(out) == 12: break
json.dump(out, open(os.path.join(O, 'places9_diff.json'), 'w'), indent=1)
for p in flecks + out: print(p['head'], round(p['x']), round(p['y']))
