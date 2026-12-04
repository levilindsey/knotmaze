# K1688 s1: crossings beside a junction, in capture px: for each crossing within D world of a junction whose arm is
# one of the crossing's two chains, its pixel point, the junction's, and how many px variant a changed within 24 px.
#   python jx18.py <maze> [D=1.2]
import json, math, sys, os
import numpy as np
from PIL import Image
here = os.path.dirname(os.path.abspath(__file__)); O = os.path.join(here, 'out')
m = sys.argv[1]; D = float(sys.argv[2]) if len(sys.argv) > 2 else 1.2
S = json.load(open(os.path.join(O, 'b', m, 'scene_gf.json')))
cam = S['camera']; M = cam['worldToCss']; dpr = cam['dpr']
def px(p): return ((M[0] * p[0] + M[2] * p[1] + M[4]) * dpr, (M[1] * p[0] + M[3] * p[1] + M[5]) * dpr)
CH = {}
for c in S['chains']:
    v = [float(t) for t in c['pts'].split()] if isinstance(c['pts'], str) else c['pts']
    P = [(v[2 * i], v[2 * i + 1]) for i in range(len(v) // 2)]
    if c['closed']: P = P + [P[0]]
    A = [0.0]
    for i in range(1, len(P)): A.append(A[-1] + math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]))
    CH[c['id']] = (P, A)
def at(ch, s):
    P, A = CH[ch]
    if s <= 0: return P[0]
    for i in range(1, len(A)):
        if A[i] >= s:
            t = (s - A[i - 1]) / max(1e-9, A[i] - A[i - 1]); return (P[i - 1][0] + t * (P[i][0] - P[i - 1][0]), P[i - 1][1] + t * (P[i][1] - P[i - 1][1]))
    return P[-1]
a = np.asarray(Image.open(os.path.join(O, 'b', m, 'gf_b2.png')).convert('RGB')).astype(int)
b = np.asarray(Image.open(os.path.join(O, 'va', m, 'gf_b2.png')).convert('RGB')).astype(int)
mk = np.abs(a - b).max(axis=2) > 16
H, W = mk.shape
for x in S['crossings']:
    p = at(x['a']['chain'], x['a']['s'])
    for j in S['junctions']:
        ch = set(ar['chain'] for ar in j['arms'])
        dd = math.hypot(p[0] - j['c'][0], p[1] - j['c'][1])
        if dd < D and (x['a']['chain'] in ch or x['b']['chain'] in ch):
            X, Y = px(p); JX, JY = px(j['c'])
            if not (60 < X < W - 60 and 60 < Y < H - 60): continue
            n = int(mk[int(Y) - 24:int(Y) + 24, int(X) - 24:int(X) + 24].sum())
            print('x %s/%s over %s  at (%d,%d)  %s at (%d,%d) d %.2f  changed %d' % (x['a']['chain'], x['b']['chain'], x['over'], X, Y, j['id'], JX, JY, dd, n))
