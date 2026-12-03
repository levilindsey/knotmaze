# K1604 s17: one place, before | after | diff (red = lighter after, i.e. more cut; blue = darker after) with the scene's
# chain centrelines, crossings (circles, S = self) and junctions (squares) drawn on the diff panel.
#   python diffov17.py <maze> cx cy [half=40] [scale=8] [out.png] [--b b17] [--a a17]
import json, math, os, sys
import numpy as np
from PIL import Image, ImageDraw
here = os.path.dirname(os.path.abspath(__file__)); O = os.path.join(here, 'out')
av = sys.argv[1:]; opt = lambda n, d: av[av.index(n) + 1] if n in av else d
pos = [a for i, a in enumerate(av) if not a.startswith('--') and (i == 0 or not av[i - 1].startswith('--'))]
m, cx, cy = pos[0], int(pos[1]), int(pos[2])
hf = int(pos[3]) if len(pos) > 3 else 40; sc = int(pos[4]) if len(pos) > 4 else 8
outp = pos[5] if len(pos) > 5 else os.path.join(O, 'dov_%s_%d_%d.png' % (m, cx, cy))
TB, TA = opt('--b', 'b17'), opt('--a', 'a17')
S = json.load(open(os.path.join(O, TB, m, 'scene_gf.json')))
M = S['camera']['worldToCss']; dpr = S['camera']['dpr']
def px(x, y): return ((M[0] * x + M[2] * y + M[4]) * dpr, (M[1] * x + M[3] * y + M[5]) * dpr)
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
box = (cx - hf, cy - hf, cx + hf, cy + hf)
ld = lambda t: Image.open(os.path.join(O, t, m, 'gf_b2.png')).convert('RGB').crop(box)
B, A = ld(TB), ld(TA)
b, a = np.asarray(B).astype(float), np.asarray(A).astype(float)
w = np.array([0.299, 0.587, 0.114]); dl = a @ w - b @ w
g = (b @ w * 0.5 + 100).clip(0, 255)
D = np.stack([g, g, g], 2)
D[dl > 2] = [255, 40, 40]; D[dl < -2] = [40, 90, 255]
Dm = Image.fromarray(D.astype(np.uint8))
W = 2 * hf * sc
up = lambda im: im.resize((W, W), Image.NEAREST)
Dm = up(Dm); dr = ImageDraw.Draw(Dm)
T = lambda p: ((p[0] - cx + hf) * sc, (p[1] - cy + hf) * sc)
cols = [(0, 160, 0), (230, 0, 160), (255, 140, 0), (140, 0, 255), (0, 170, 170), (120, 120, 0)]
ci = 0
for k, (P, Ar) in CH.items():
    Q = [T(px(*p)) for p in P]
    if not any(-50 < q[0] < W + 50 and -50 < q[1] < W + 50 for q in Q): continue
    col = cols[ci % len(cols)]; ci += 1
    dr.line(Q, fill=col, width=1)
    q = next((q for q in Q if 0 < q[0] < W and 0 < q[1] < W), None)
    if q: dr.text((q[0] + 3, q[1] + 3), 'c%d' % k, fill=col)
for n, x in enumerate(S['crossings']):
    a_, b_ = x['a'], x['b']; o = a_ if x['over'] == 'a' else b_; u = b_ if x['over'] == 'a' else a_
    q = T(px(*at(a_['chain'], a_['s'])))
    if -10 < q[0] < W + 10 and -10 < q[1] < W + 10:
        dr.ellipse((q[0] - 6, q[1] - 6, q[0] + 6, q[1] + 6), outline=(255, 0, 0), width=2)
        dr.text((q[0] + 8, q[1] - 6), 'x%d c%d/c%d%s' % (n, o['chain'], u['chain'], ' S' if o['chain'] == u['chain'] else ''), fill=(255, 0, 0))
for j in S['junctions']:
    q = T(px(*j['c']))
    if -10 < q[0] < W + 10 and -10 < q[1] < W + 10:
        dr.rectangle((q[0] - 5, q[1] - 5, q[0] + 5, q[1] + 5), outline=(120, 0, 200), width=2); dr.text((q[0] + 7, q[1] + 4), j['id'], fill=(120, 0, 200))
out = Image.new('RGB', (3 * W + 20, W + 24), (255, 255, 255))
d2 = ImageDraw.Draw(out)
for i, (im, t) in enumerate([(up(B), 'before'), (up(A), 'after'), (Dm, 'diff: red lighter after, blue darker')]):
    out.paste(im, (i * (W + 10), 24)); d2.text((i * (W + 10) + 4, 6), '%s %s (%d,%d) %s' % (m, t, cx, cy, ''), fill=(0, 0, 0))
out.save(outp); print('wrote', outp, 'lighter', int((dl > 2).sum()), 'darker', int((dl < -2).sum()))
