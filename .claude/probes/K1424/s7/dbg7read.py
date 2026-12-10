# K1424 s7: decode the dbg7 build's raw facts (dbg7_apply.py's header) at the pixels c5 changed against master.
#   python dbg7read.py <outRoot> <maze> <m> <c5> <dbg> [--ji 151,153] [--R 151.9] [--list 1] [--mode b]
# Per junction: c5-vs-m px, how many carry a valid debug pixel, the facts (counted), and with --list each pixel's
# master and c5 RGB beside its facts.
import sys, os, json
from collections import Counter
import numpy as np
from PIL import Image

av = sys.argv[1:]
opts = {}; pos = []
i = 0
while i < len(av):
    if av[i].startswith('--'): opts[av[i][2:]] = av[i + 1]; i += 2
    else: pos.append(av[i]); i += 1
root, mz, bm, bc, bd = pos[:5]
R = float(opts.get('R', 151.9)); LIST = opts.get('list') == '1'
only = set(int(x) for x in opts['ji'].split(',')) if 'ji' in opts else None
def load(b):
    d = os.path.join(root, b, mz, 'gf')
    C = json.load(open(os.path.join(d, 'census.json')))
    return C, np.asarray(Image.open(os.path.join(d, 'on.png')).convert('RGB')).astype(np.int16)
Cm, M = load(bm); Cc, C1 = load(bc); Cd, D = load(bd)
for nm, C in (('c5', Cc), ('dbg', Cd)):
    if any(C['view'].get(q) != Cm['view'].get(q) for q in ('x', 'y', 's')): print('REFUSED (view gate)', nm, C['view'], Cm['view']); sys.exit(1)
def chrome(d):
    if d.shape[1] > 2000: d[100:126, 2200:] = 0
    else: d[50:64, 1100:] = 0; d[100:126, 1050:] = 0
    return d
dif = chrome(np.abs(M - C1).max(axis=2))
valid = (D[:, :, 2] & 0xF0) == 0xA0
rt = Cd.get('rt') or {}
bands = rt.get('bands', []); djn = rt.get('jn', [])
def bandJn(bi): return djn[bands[bi]['disc']] if bi < len(bands) and bands[bi]['disc'] < len(djn) else f'?b{bi}'
J = [(j['ji'], j['pt'][0], j['pt'][1]) for j in Cm['data']['jn'] if j.get('pt')]
def near(x, y):
    best, bdd = None, 1e18
    for ji, cx, cy in J:
        q = (x - cx) ** 2 + (y - cy) ** 2
        if q < bdd: bdd, best = q, ji
    return best if bdd <= R * R else None
groups = {}
ys, xs = np.nonzero(dif)
for x, y in zip(xs, ys): groups.setdefault(near(x, y), []).append((x, y))
vy, vx = np.nonzero(valid)
fired = Counter(near(x, y) for x, y in zip(vx, vy))
print(f'{mz}: {len(xs)} px c5 vs m; {len(vx)} valid dbg px in all; bands {len(bands)} discs {len(djn)}')
MODE = opts.get('mode', '')
def facts(x, y):
    r, g, b = int(D[y, x, 0]), int(D[y, x, 1]), int(D[y, x, 2])
    if MODE == 'b':
        bi = b & 15; ch = f"a{bands[bi]['a']}/b{bands[bi]['b']}" if bi < len(bands) else '?'
        return f'band{bi}(ji{bandJn(bi)},{ch}) label{r} bandOverChain{g - 1}'
    bi = r & 63
    ch = f"a{bands[bi]['a']}/b{bands[bi]['b']}" if bi < len(bands) else '?'
    return (f'band{bi}(ji{bandJn(bi)},{ch}) same{(r >> 6) & 1} ownB{(r >> 7) & 1} dz(zB-zL)={(g - 128) / 40:+.2f} '
            f'labUnderBand{b & 1} labUnderOther{(b >> 1) & 1} bandUnder{(b >> 2) & 1} zL>0:{(b >> 3) & 1}')
for ji in sorted(groups, key=lambda k: -len(groups[k])):
    if only and ji not in only: continue
    P = groups[ji]
    f = Counter(); nv = 0
    bx = [min(p[0] for p in P), max(p[0] for p in P), min(p[1] for p in P), max(p[1] for p in P)]
    for x, y in P:
        if not valid[y, x]: f['(no dbg)'] += 1; continue
        nv += 1; f[facts(x, y)] += 1
    print(f'ji{ji}: {len(P)} px (box x{bx[0]}-{bx[1]} y{bx[2]}-{bx[3]}), {nv} with dbg; dbg px fired near it {fired.get(ji, 0)}')
    for k, n in f.most_common(8): print(f'   {n:4d}  {k}')
    if LIST:
        for x, y in P[:40]:
            fx = facts(x, y) if valid[y, x] else '(no dbg)'
            print(f'     ({x},{y}) m{tuple(int(v) for v in M[y, x])} c5{tuple(int(v) for v in C1[y, x])}  {fx}')
