# K1604 s9: connected components of exact-vs-master differences (out/ex_info/<m>_diff.npy), largest first, with the
# nearest crossings (chk's numbering: the scene's crossing index).   python comps.py <m> [n]
import sys, json, numpy as np
sys.path.insert(0, __import__('os').path.dirname(__file__))
m = sys.argv[1]; N = int(sys.argv[2]) if len(sys.argv) > 2 else 15
d = np.load('out/ex_info/%s_diff.npy' % m)
sc = json.load(open('out/m0/%s/scene_gf.json' % m)); A = json.load(open('out/m0/%s/sites_gf.json' % m))['toDevA']
ch = {c['id']: np.array(c['pts']).reshape(-1, 2) for c in sc['chains']}
def at(cid, s):
    P = ch[cid]; ar = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(P, axis=0).T))]); k = int(np.clip(np.searchsorted(ar, s) - 1, 0, len(P) - 2))
    return P[k]
XP = []
for i, x in enumerate(sc['crossings']):
    ov, un = (x['a'], x['b']) if x['over'] == 'a' else (x['b'], x['a']); p = at(ov['chain'], ov['s'])
    XP.append((i, ov['chain'], un['chain'], p[0] * A[0] + A[4], p[1] * A[3] + A[5]))
XP = np.array(XP)
def label(mask):
    lab = np.zeros(mask.shape, np.int32); n = 0; H, W = mask.shape
    ys, xs = np.nonzero(mask)
    for y, x in zip(ys, xs):
        if lab[y, x]: continue
        n += 1; st = [(y, x)]; lab[y, x] = n
        while st:
            a, b = st.pop()
            for dy in (-1, 0, 1):
                for dx in (-1, 0, 1):
                    u, v = a + dy, b + dx
                    if 0 <= u < H and 0 <= v < W and mask[u, v] and not lab[u, v]: lab[u, v] = n; st.append((u, v))
    return lab, n
for sgn, nm in ((1, 'added cut'), (-1, 'restored')):
    lab, n = label(d == sgn)
    sz = np.bincount(lab.ravel())[1:]
    print(m, nm, 'components', n, 'pixels', int(sz.sum()))
    for k in np.argsort(-sz)[:N]:
        ys, xs = np.nonzero(lab == k + 1); cx, cy = xs.mean(), ys.mean()
        dd = np.hypot(XP[:, 3] - cx, XP[:, 4] - cy); o = np.argsort(dd)[:2]
        print('  %4d px at (%6.1f,%6.1f) bbox %dx%d  near %s' % (sz[k], cx, cy, np.ptp(xs) + 1, np.ptp(ys) + 1, ', '.join('x%d o%d u%d %.0fpx' % (XP[j, 0], XP[j, 1], XP[j, 2], dd[j]) for j in o)))
