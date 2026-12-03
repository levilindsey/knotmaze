# K1604 s17: the scene near a place: chains, crossings (self-crossings marked), junctions, over a crop of a capture.
#   python diag17.py <capdir> cx cy [half=60] [scale=8] [out.png]
# capdir holds scene_gf.json and gf_b2.png (cap16.ps1 output). Pixel = worldToCss * world * dpr.
import json, math, sys
from PIL import Image, ImageDraw
cap, cx, cy = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
hf = int(sys.argv[4]) if len(sys.argv) > 4 else 60
sc = int(sys.argv[5]) if len(sys.argv) > 5 else 8
outp = sys.argv[6] if len(sys.argv) > 6 else None
S = json.load(open(cap + '/scene_gf.json'))
cam = S['camera']; M = cam['worldToCss']; dpr = cam['dpr']
def px(x, y): return ((M[0] * x + M[2] * y + M[4]) * dpr, (M[1] * x + M[3] * y + M[5]) * dpr)
CH = {}
for c in S['chains']:
    v = [float(t) for t in c['pts'].split()] if isinstance(c['pts'], str) else c['pts']
    P = [(v[2 * i], v[2 * i + 1]) for i in range(len(v) // 2)]
    if c['closed']: P = P + [P[0]]
    A = [0.0]
    for i in range(1, len(P)): A.append(A[-1] + math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]))
    CH[c['id']] = (P, A, c['closed'])
def at(ch, s):
    P, A, _ = CH[ch]
    if s <= 0: return P[0]
    for i in range(1, len(A)):
        if A[i] >= s:
            t = (s - A[i - 1]) / max(1e-9, A[i] - A[i - 1]); return (P[i - 1][0] + t * (P[i][0] - P[i - 1][0]), P[i - 1][1] + t * (P[i][1] - P[i - 1][1]))
    return P[-1]
R = hf * 1.6
near = lambda p: abs(p[0] - cx) < R and abs(p[1] - cy) < R
print('chains near (px within %d):' % R)
for k, (P, A, cl) in CH.items():
    idx = [i for i, p in enumerate(P) if near(px(*p))]
    if idx: print('  c%d %s len %.2f, samples %d..%d (arc %.2f..%.2f)' % (k, 'closed' if cl else 'open', A[-1], idx[0], idx[-1], A[idx[0]], A[idx[-1]]))
print('crossings near:')
XS = []
for n, x in enumerate(S['crossings']):
    a, b = x['a'], x['b']; o = a if x['over'] == 'a' else b; u = b if x['over'] == 'a' else a
    p = px(*at(a['chain'], a['s']))
    if near(p):
        XS.append((p, x)); print('  x%d at px (%.0f,%.0f): c%d s %.3f OVER c%d s %.3f%s' % (n, p[0], p[1], o['chain'], o['s'], u['chain'], u['s'], '  SELF' if o['chain'] == u['chain'] else ''))
print('junctions near:')
JS = []
for j in S['junctions']:
    p = px(*j['c'])
    if near(p):
        JS.append((p, j)); print('  %s at px (%.0f,%.0f): %s' % (j['id'], p[0], p[1], ', '.join('c%d s %.2f %s %+d' % (a['chain'], a['s'], a['kind'], a['dir']) for a in j['arms'])))
for d in S.get('deadEnds', []):
    p = px(*at(d['chain'], d['s']))
    if near(p): print('  dead end c%d s %.2f at px (%.0f,%.0f)' % (d['chain'], d['s'], p[0], p[1]))
if outp:
    im = Image.open(cap + '/gf_b2.png').convert('RGB').crop((cx - hf, cy - hf, cx + hf, cy + hf)).resize((2 * hf * sc, 2 * hf * sc), Image.NEAREST)
    dr = ImageDraw.Draw(im)
    T = lambda p: ((p[0] - cx + hf) * sc, (p[1] - cy + hf) * sc)
    cols = [(0, 120, 255), (230, 0, 160), (0, 170, 0), (255, 120, 0), (140, 0, 255), (0, 170, 170)]
    ci = 0
    for k, (P, A, cl) in CH.items():
        Q = [T(px(*p)) for p in P]
        if not any(-50 < q[0] < 2 * hf * sc + 50 and -50 < q[1] < 2 * hf * sc + 50 for q in Q): continue
        col = cols[ci % len(cols)]; ci += 1
        dr.line(Q, fill=col, width=2)
        for i in range(0, len(Q), 1): dr.ellipse((Q[i][0] - 2, Q[i][1] - 2, Q[i][0] + 2, Q[i][1] + 2), fill=col)
        lab = [q for q in Q if 10 < q[0] < 2 * hf * sc - 60 and 10 < q[1] < 2 * hf * sc - 20]
        if lab: dr.text(lab[len(lab) // 2], 'c%d' % k, fill=col)
        for i in range(0, len(P), 10):
            q = Q[i]
            if 0 < q[0] < 2 * hf * sc and 0 < q[1] < 2 * hf * sc: dr.text((q[0] + 3, q[1] + 3), '%.1f' % A[i], fill=col)
    for p, x in XS:
        q = T(p); dr.ellipse((q[0] - 6, q[1] - 6, q[0] + 6, q[1] + 6), outline=(220, 0, 0), width=2)
        o = x['a'] if x['over'] == 'a' else x['b']; u = x['b'] if x['over'] == 'a' else x['a']
        dr.text((q[0] + 8, q[1] - 6), 'X c%d/c%d' % (o['chain'], u['chain']), fill=(220, 0, 0))
    for p, j in JS:
        q = T(p); dr.rectangle((q[0] - 5, q[1] - 5, q[0] + 5, q[1] + 5), outline=(120, 0, 200), width=2); dr.text((q[0] + 8, q[1] + 4), j['id'], fill=(120, 0, 200))
    q = T((cx, cy)); dr.line((q[0] - 8, q[1], q[0] + 8, q[1]), fill=(255, 0, 0)); dr.line((q[0], q[1] - 8, q[0], q[1] + 8), fill=(255, 0, 0))
    im.save(outp)
