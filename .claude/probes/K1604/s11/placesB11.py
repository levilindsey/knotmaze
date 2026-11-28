# K1604 s11: page place lists from the real captures. python placesB11.py <S>
# _diff: the 12 largest clusters of pixels the port changed against master (> 30 levels), away from Levi's nine rows
# (90 px): changed px binned into 24 px cells, cells joined 8-connected, ranked by changed px. _newfail: crossings that
# pass on master and fail on the port (A_3, A_4, A_6). _three: A_4's inherited vertices with three distinct overs.
import sys, os, json
import numpy as np
from PIL import Image
S = sys.argv[1]; O = os.path.join(S, 'out'); MZ = ['A_3', 'A_4', 'A_6']; F = ('r2', 'r2f', 'r3', 'r4l', 'r4s')
rows = json.load(open(os.path.join(O, 'places11_rows.json')))
used = [(p['m'], p['x'], p['y']) for p in rows]
ld = lambda t: {(q['m'], q['x']): q for q in json.load(open(os.path.join(O, 'chk_%s.json' % t)))}
CM, CP = ld('master'), ld('port')
cl = []
for m in MZ:
    A = np.asarray(Image.open(os.path.join(O, 'master', m, 'gf_b2.png')).convert('RGB')).astype(int)
    B = np.asarray(Image.open(os.path.join(O, 'port', m, 'gf_b2.png')).convert('RGB')).astype(int)
    d = np.abs(A - B).max(-1); ys, xs = np.nonzero(d > 30); w = d[ys, xs]
    C = 24; cells = {}
    for i, k in enumerate(zip((xs // C).tolist(), (ys // C).tolist())): cells.setdefault(k, []).append(i)
    seen = set()
    for k0 in cells:
        if k0 in seen: continue
        st = [k0]; seen.add(k0); idx = []
        while st:
            k = st.pop(); idx += cells[k]
            for dx in (-1, 0, 1):
                for dy in (-1, 0, 1):
                    n = (k[0] + dx, k[1] + dy)
                    if n in cells and n not in seen: seen.add(n); st.append(n)
        ww = w[idx].astype(float); x, y = float((xs[idx] * ww).sum() / ww.sum()), float((ys[idx] * ww).sum() / ww.sum())
        if any(mm == m and np.hypot(x - ux, y - uy) < 90 for mm, ux, uy in used): continue
        near = sorted((np.hypot(q['cx'] - x, q['cy'] - y), k[1]) for k, q in CP.items() if k[0] == m)[:1]
        cl.append({'m': m, 'x': x, 'y': y, 'n': len(idx), 'xn': near[0][1] if near else -1})
cl.sort(key=lambda d: -d['n'])
diff = [{'m': d['m'], 'x': d['x'], 'y': d['y'], 'head': 'changed %d.  %s near x%d (%d px changed > 30 levels)' % (i + 1, d['m'], d['xn'], d['n'])} for i, d in enumerate(cl[:12])]
json.dump(diff, open(os.path.join(O, 'places11_diff.json'), 'w'), indent=1)
fl = lambda q: bool(q['r2'] or q['r3'] or q['r4l'] or q['r4s'])
nf = [{'m': k[0], 'x': CP[k]['cx'], 'y': CP[k]['cy'], 'head': 'new fail vs master.  %s x%d  master %s  port %s' % (k[0], k[1], [CM[k][f] for f in F], [CP[k][f] for f in F])} for k in sorted(CP) if fl(CP[k]) and not fl(CM[k])]
json.dump(nf, open(os.path.join(O, 'places11_newfail.json'), 'w'), indent=1)
print('diff', len(diff), [p['head'] for p in diff]); print('newfail', len(nf))