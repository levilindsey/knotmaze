# K1646 s2 follow-up, item 2(b): which places are a tight turn's round end, decided by the scene. The ball is K1572's: a corner
# tables.ts flags kTight (tight.mts -> out/tight_m_f.json "_balls_<maze>": centre = the fillet centre, R = fillet r + W, device px),
# the same flag and geometry lkBall reads. A place is a round end when its box reaches a ball's disc + 6 px and at least half its
# changed px (m vs f, > 8 levels, inside the box) lie in [R - 3, R + 6] px of that ball's centre: the rim and the border stroke
# outside it (r = 0 corners change at R - 3..R + 1.5, filleted ones at R..R + 5). A first band, [R - 3, R + 1.5], missed the filleted
# ones.
#   python rim2.py -> out/tight_items.json, out/tight_no_items.json (sheet2.py lists), out/tight_rim2.json; prints the counts
import json, math, os
from PIL import Image
here = os.path.dirname(os.path.abspath(__file__)); o = os.path.join(here, 'out')
T = json.load(open(os.path.join(o, 'tight_m_f.json'))); C = json.load(open(os.path.join(o, 'cls_m_f.json'))); P = json.load(open(os.path.join(o, 'places_m_f.json')))
IM = {}
def img(t, m):
    if (t, m) not in IM: IM[(t, m)] = Image.open(os.path.join(o, t, m, 'gf_b2.png')).convert('RGB').load()
    return IM[(t, m)]
res = []
for m in [k for k in T if not k.startswith('_')]:
    for i, p in enumerate(P[m]['places']):
        cl = C.get('%s#%d' % (m, i))
        if not cl or cl['class'].startswith('named: spe'): continue
        cand = []
        for B in T['_balls_' + m]:
            cx, cy = B['c']; R = B['R']
            qx = min(max(cx, p['x0']), p['x1']); qy = min(max(cy, p['y0']), p['y1'])
            if math.hypot(qx - cx, qy - cy) <= R + 6: cand.append(B)
        if not cand: continue
        a, b = img('m', m), img('f', m); ch = []
        for y in range(p['y0'], p['y1'] + 1):
            for x in range(p['x0'], p['x1'] + 1):
                u, v = a[x, y], b[x, y]
                if max(abs(u[k] - v[k]) for k in range(3)) > 8: ch.append((x + 0.5, y + 0.5))
        best = None
        for B in cand:
            cx, cy = B['c']; R = B['R']; rim = sum(1 for x, y in ch if R - 3 <= math.hypot(x - cx, y - cy) <= R + 6)
            if not best or rim > best[1]: best = (B, rim)
        B, rim = best; n = len(ch)
        res.append(dict(m=m, i=i, x=p['x'], y=p['y'], k=B['k'], R=round(B['R'], 1), r=round(B['r'], 1), n=n, rim=rim, share=round(rim / max(n, 1), 2),
                        end=rim * 2 >= max(n, 1), lost=cl['lost'], cls=cl['class']))
json.dump(res, open(os.path.join(o, 'tight_rim2.json'), 'w'))
lab = lambda r: '#%d K%d R%.1f r%.1f\nlost %d rim %d/%d%s' % (r['i'], r['k'], r['R'], r['r'], r['lost'], r['rim'], r['n'], '\n' + r['cls'] if r['cls'].startswith('named') else '')
E = [r for r in res if r['end']]; N = [r for r in res if not r['end']]
json.dump([[r['m'], r['x'], r['y'], lab(r)] for r in E], open(os.path.join(o, 'tight_items.json'), 'w'))
json.dump([[r['m'], r['x'], r['y'], lab(r)] for r in N], open(os.path.join(o, 'tight_no_items.json'), 'w'))
cap = [r for r in E if not r['cls'].startswith('named')]
bins = [('1-5', 1, 5), ('6-15', 6, 15), ('16-30', 16, 30), ('over 30', 31, 10 ** 9)]
print('candidates', len(res), 'round ends', len(E), '(cap places', len(cap), '+ named', [r['cls'] for r in E if r['cls'].startswith('named')], ')')
print('rejected named', [r['cls'] for r in N if r['cls'].startswith('named')])
print('cap round ends by lost dark px:', {k: sum(1 for r in cap if lo <= r['lost'] <= hi) for k, lo, hi in bins}, 'lost 0:', sum(1 for r in cap if r['lost'] <= 0),
      'total lost', sum(r['lost'] for r in cap), 'changed px', sum(r['n'] for r in cap))
for r in sorted(E, key=lambda r: (r['m'], r['i'])): print('END ', r['m'], (r['x'], r['y']), 'K%d' % r['k'], 'r', r['r'], 'R', r['R'], 'lost', r['lost'], 'rim %d/%d' % (r['rim'], r['n']), r['cls'] if r['cls'].startswith('named') else '')
for r in sorted(N, key=lambda r: (r['m'], r['i'])): print('near', r['m'], (r['x'], r['y']), 'K%d' % r['k'], 'r', r['r'], 'R', r['R'], 'lost', r['lost'], 'rim %d/%d' % (r['rim'], r['n']), r['cls'] if r['cls'].startswith('named') else '')
