# K1687 s1: every piece (local distance minimum along a chain, split where |ds| > pi h) within r px of image pixels.
#   python pieces.py <capDir> <r_px> <x,y> [<x,y> ...]
import json, os, sys
import numpy as np
D, R = sys.argv[1], float(sys.argv[2]); pts = [tuple(map(float, a.split(','))) for a in sys.argv[3:]]
S = json.load(open(os.path.join(D, 'scene_gf.json')))
cam = S['camera']; k = cam['pxPerUnit']; dpr = cam['dpr']; tx, ty = cam['worldToCss'][4], cam['worldToCss'][5]
hw = S['look']['halfWidth']; hpx = hw * k * dpr
def p2w(x, y): return np.array([(x / dpr - tx) / k, (y / dpr - ty) / k])
CH = []
for c in S['chains']:
    P = np.array(c['pts'], dtype=np.float64).reshape(-1, 2)
    if c['closed']: P = np.vstack([P, P[:1]])
    A = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(P, axis=0).T))]); CH.append((c['id'], P, A))
print('h = %.1f px' % hpx)
for (x, y) in pts:
    q = p2w(x, y); out = []
    for cid, P, A in CH:
        a, b = P[:-1], P[1:]; d = b - a; L2 = np.maximum((d * d).sum(1), 1e-18)
        t = np.clip(((q - a) * d).sum(1) / L2, 0, 1); F = a + d * t[:, None]; dist = np.hypot(*(F - q).T) * k * dpr
        s = A[:-1] + t * np.sqrt(L2)
        idx = np.where(dist < R)[0]
        if not len(idx): continue
        # group by s gaps > pi h
        order = idx[np.argsort(s[idx])]; grp = [[order[0]]]
        for i in order[1:]:
            if s[i] - s[grp[-1][-1]] > np.pi * hw: grp.append([i])
            else: grp[-1].append(i)
        for g in grp:
            i = g[int(np.argmin(dist[g]))]
            fx, fy = (F[i][0] * k + tx) * dpr, (F[i][1] * k + ty) * dpr
            tg = d[i] / np.sqrt(L2[i]); side = np.sign(tg[0] * (q[1] - F[i][1]) - tg[1] * (q[0] - F[i][0]))
            out.append('  c%d s%.3f d%.1f (%s) foot (%.0f,%.0f) tan (%.2f,%.2f)' % (cid, s[i], dist[i], 'L' if side < 0 else 'R', fx, fy, tg[0], tg[1]))
    print('(%g,%g):' % (x, y)); print('\n'.join(out) if out else '  none')
