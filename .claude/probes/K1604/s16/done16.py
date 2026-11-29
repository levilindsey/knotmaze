# K1604 s16 Done: stage 16's captures (out/s16) against master captured beside them (out/m16) and version 1 (stage 14's
# d8312b3a9 capture, ../s14/out/s14), at the named places (places16.py) and off the flagged arcs (../s14/out/dump_*.json:
# the end-chain stretches with inherited windows, at the pinned m0 views); master against master across sessions
# (m16 vs ../s14/out/mnow) is the control. Writes out/done16.json and out/places16_other.json (clusters > 20 px against
# master that no named place covers, for sheet16.py).
#   python done16.py [A_3 A_4 A_6] [--m m16] [--s s16]   (outputs out/done16<suffix>.json, places16_other<suffix>.json; suffix = the s tag past 's16')
import json, sys, os
import numpy as np
from PIL import Image, ImageDraw
here = os.path.dirname(os.path.abspath(__file__)); O = os.path.join(here, 'out'); O14 = os.path.join(here, '..', 's14', 'out')
exec(open(os.path.join(here, 'places16.py'), encoding='utf-8').read())  # P: (group, name, maze, x, y)
av = sys.argv[1:]; opt = lambda n, d: av[av.index(n) + 1] if n in av else d; TM, TS = opt('--m', 'm16'), opt('--s', 's16'); SUF = TS[3:]
mz = [x for i, x in enumerate(av) if x.startswith('A_') and (i == 0 or av[i - 1] not in ('--m', '--s'))] or ['A_3', 'A_4', 'A_6']
SRC = {'m16': os.path.join(O, TM), 's16': os.path.join(O, TS), 'v1': os.path.join(O14, 's14'), 'mnow': os.path.join(O14, 'mnow')}
def load(t, m): return np.asarray(Image.open(os.path.join(SRC[t], m, 'gf_b2.png')).convert('RGB')).astype(np.int16)
def mask(m, shape, R):
    d = json.load(open(os.path.join(O14, 'dump_%s.json' % m))); A = d['toDevA']
    im = Image.new('L', (shape[1], shape[0]), 0); dr = ImageDraw.Draw(im); r = R * abs(A[0])
    for pl in d['arcs']:
        pts = [(x * A[0] + A[4], y * A[3] + A[5]) for x, y in pl]
        if len(pts) > 1: dr.line(pts, fill=255, width=int(2 * r))
        for (x, y) in pts: dr.ellipse([x - r, y - r, x + r, y + r], fill=255)
    return np.asarray(im) > 0
def box(d, x, y, h=60): return d[max(0, y - h):y + h + 1, max(0, x - h):x + h + 1]
res = {'mazes': {}, 'places': []}; other = []
for m in mz:
    I = {t: load(t, m) for t in SRC}
    D = {k: np.abs(I[a] - I[b]).max(2) for k, (a, b) in {'s16-m16': ('s16', 'm16'), 's16-v1': ('s16', 'v1'), 'm16-mnow': ('m16', 'mnow'), 'v1-mnow': ('v1', 'mnow')}.items()}
    near = mask(m, I['m16'].shape, 1.5)
    o = {}
    for k, d in D.items():
        o[k] = {'>%d on,off' % t: [int(((d > t) & near).sum()), int(((d > t) & ~near).sum())] for t in (0, 2, 6)}
    res['mazes'][m] = o
    for g, nm, pm, x, y in P:
        if pm != m: continue
        q = {'group': g, 'name': nm, 'm': m, 'x': x, 'y': y}
        for k, d in D.items(): q[k] = [int((box(d, x, y) > t).sum()) for t in (0, 2, 6)]
        res['places'].append(q)
    d = D['s16-m16']; ys, xs = np.nonzero(d > 2); cl = []
    for x, y in zip(xs, ys):
        for c in cl:
            if abs(c['cx'] - x) < 40 and abs(c['cy'] - y) < 40: c['p'].append((x, y)); break
        else: cl.append({'cx': x, 'cy': y, 'p': [(x, y)]})
    for c in cl:
        Q = np.array(c['p']); cx, cy = int(Q[:, 0].mean()), int(Q[:, 1].mean())
        if len(Q) <= 20: continue
        hit = [nm for g, nm, pm, x, y in P if pm == m and abs(cx - x) < 60 and abs(cy - y) < 60]
        dd = (I['s16'].max(2) - I['m16'].max(2))[Q[:, 1], Q[:, 0]]
        e = {'m': m, 'x': cx, 'y': cy, 'n': len(Q), 'max': int(d[Q[:, 1], Q[:, 0]].max()), 'lighter': int((dd > 2).sum()), 'darker': int((dd < -2).sum()), 'named': hit,
             'v1': int((box(D['s16-v1'], cx, cy) > 6).sum())}
        o.setdefault('clusters', []).append(e)
        if not hit: other.append(dict(e, head='%s (%d, %d): %d px changed > 2 levels against master' % (m, cx, cy, len(Q))))
for m, o in res['mazes'].items():
    print(m, json.dumps({k: v for k, v in o.items() if k != 'clusters'}))
    for c in o.get('clusters', []): print('   ', c)
print('places: name group | s16-v1 >0,2,6 | s16-m16 >0,2,6 | m16-mnow >0,2,6')
for q in res['places']: print('  %-9s %-5s %s | %-18s | %-18s | %s' % (q['name'], q['group'], q['m'], q['s16-v1'], q['s16-m16'], q['m16-mnow']))
json.dump(res, open(os.path.join(O, 'done16%s.json' % SUF), 'w'), indent=1)
json.dump(other, open(os.path.join(O, 'places16_other%s.json' % SUF), 'w'), indent=1); print('other places', len(other))
