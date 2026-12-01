# K1656 s1: what the scene holds around an image pixel of a capture (scene_gf.json: chains, crossings, dead ends).
#   python scene_at.py <capture dir (holds scene_gf.json)> <x> <y> [r_px=90]
# Image px -> world: css = px / dpr, world = (css - t) / pxPerUnit (camera.worldToCss). Per chain within r: the nearest
# point (image px), its arc s, distance in px, depth z there, whether the chain ends within r (open chain ends) and the
# chain's crossings within r (over/under, the other chain). halfWidth (look) in px is printed: a thread's edge lies
# halfWidth from its centreline.
import json, math, os, sys
import numpy as np

D, X, Y = sys.argv[1], float(sys.argv[2]), float(sys.argv[3])
R = float(sys.argv[4]) if len(sys.argv) > 4 else 90.0
S = json.load(open(os.path.join(D, 'scene_gf.json')))
cam = S['camera']; k = cam['pxPerUnit']; dpr = cam['dpr']; tx, ty = cam['worldToCss'][4], cam['worldToCss'][5]
def w2i(wx, wy): return ((wx * k + tx) * dpr, (wy * k + ty) * dpr)
def i2w(px, py): return ((px / dpr - tx) / k, (py / dpr - ty) / k)
wx, wy = i2w(X, Y); rw = R / (k * dpr)
hw = S['look']['halfWidth']
print('pixel (%g,%g) = world (%.3f,%.3f); r %g px = %.3f world; halfWidth %.3f = %.1f px' % (X, Y, wx, wy, R, rw, hw, hw * k * dpr))
arcs = {}
for c in S['chains']:
    P = np.array(c['pts'], dtype=np.float64).reshape(-1, 2)
    if c['closed']: P = np.vstack([P, P[:1]])
    seg = np.hypot(*np.diff(P, axis=0).T); A = np.concatenate([[0], np.cumsum(seg)]); arcs[c['id']] = (P, A)
    a, b = P[:-1], P[1:]; d = b - a; L2 = np.maximum((d * d).sum(1), 1e-12)
    t = np.clip(((wx - a[:, 0]) * d[:, 0] + (wy - a[:, 1]) * d[:, 1]) / L2, 0, 1)
    q = a + d * t[:, None]; dist = np.hypot(q[:, 0] - wx, q[:, 1] - wy); i = int(np.argmin(dist))
    if dist[i] > rw: continue
    s = A[i] + t[i] * seg[i]; z = np.array(c['z'], dtype=np.float64)
    zi = z[min(i, len(z) - 1)] if len(z) == len(P) - (1 if c['closed'] else 0) or len(z) >= i + 1 else float('nan')
    qi = w2i(*q[i])
    ends = []
    if not c['closed']:
        for nm, e in (('start', P[0]), ('end', P[-1])):
            ei = w2i(*e)
            if math.hypot(ei[0] - X, ei[1] - Y) <= R: ends.append('%s at (%.0f,%.0f)' % (nm, *ei))
    print('chain %d: nearest (%.0f,%.0f) %.1f px, s %.2f of %.2f, z %.3f%s' % (c['id'], qi[0], qi[1], dist[i] * k * dpr, s, A[-1], zi, ('; ' + ', '.join(ends)) if ends else ''))
def at(ch, s):
    P, A = arcs[ch]; i = int(np.clip(np.searchsorted(A, s) - 1, 0, len(A) - 2)); f = (s - A[i]) / max(A[i + 1] - A[i], 1e-12)
    return P[i] + (P[i + 1] - P[i]) * f
for x in S['crossings']:
    pa = at(x['a']['chain'], x['a']['s']); pi = w2i(*pa)
    if math.hypot(pi[0] - X, pi[1] - Y) > R: continue
    o, u = (x['a'], x['b']) if x['over'] == 'a' else (x['b'], x['a'])
    print('crossing at (%.0f,%.0f): over chain %d s %.2f, under chain %d s %.2f' % (pi[0], pi[1], o['chain'], o['s'], u['chain'], u['s']))
for e in S['deadEnds']:
    pi = w2i(*at(e['chain'], e['s']))
    if math.hypot(pi[0] - X, pi[1] - Y) <= R: print('dead end chain %d s %.2f at (%.0f,%.0f)' % (e['chain'], e['s'], *pi))
