# recount 1130 shared helpers: scene + capture loading, world->device, chain polylines, strand grid, labelling.
import json, os, math
import numpy as np
from PIL import Image
here = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(here, 'out')

class Cap:
    def __init__(s, d):
        s.d = d; s.sc = json.load(open(os.path.join(d, 'scene_gf.json')))
        T = s.sc['camera']['worldToCss']; dpr = s.sc['camera']['dpr']
        s.S = T[0] * dpr; s.OX = T[4] * dpr; s.OY = T[5] * dpr
        s.h = float(s.sc['look']['halfWidth']); s.w = 2 * s.h
        s.chains = {c['id']: c for c in s.sc['chains']}
        s.P = {}; s.arc = {}
        for cid, c in s.chains.items():
            p = np.array(c['pts'], float).reshape(-1, 2)
            s.P[cid] = p; s.arc[cid] = np.concatenate([[0.0], np.cumsum(np.hypot(*np.diff(p, axis=0).T))])
        s._g = None

    @property
    def gray(s):
        if s._g is None:
            s._g = np.asarray(Image.open(os.path.join(s.d, 'gf_b2.png')).convert('L')).astype(np.float32)
        return s._g

    def at(s, cid, sv):
        p = s.P[cid]; a = s.arc[cid]; sv = min(max(sv, 0), a[-1])
        i = min(max(int(np.searchsorted(a, sv)) - 1, 0), len(p) - 2); l = a[i + 1] - a[i]
        t = (sv - a[i]) / l if l > 0 else 0
        return p[i] + t * (p[i + 1] - p[i])

    def tan(s, cid, sv, e=0.05):
        a = s.at(cid, sv - e); b = s.at(cid, sv + e); d = b - a; n = np.hypot(*d)
        return d / n if n > 0 else np.array([1.0, 0.0])

    def dev(s, w): return (w[0] * s.S + s.OX, w[1] * s.S + s.OY)

    def strands(s, cell=1.0, step=0.08):
        """dense sample points of every chain: (xy[N,2], chain[N], s[N], grid{cell: [idx]})"""
        xy = []; ch = []; sv = []
        for cid in s.P:
            ss = np.arange(0, s.arc[cid][-1] + 1e-9, step)
            p = s.P[cid]; a = s.arc[cid]
            ix = np.clip(np.searchsorted(a, ss) - 1, 0, len(p) - 2); l = np.maximum(a[ix + 1] - a[ix], 1e-12)
            t = (ss - a[ix]) / l
            xy.append(p[ix] + t[:, None] * (p[ix + 1] - p[ix])); ch.append(np.full(len(ss), cid)); sv.append(ss)
        xy = np.concatenate(xy); ch = np.concatenate(ch); sv = np.concatenate(sv)
        G = {}
        for k, (x, y) in enumerate(xy): G.setdefault((int(x // cell), int(y // cell)), []).append(k)
        return xy, ch, sv, G, cell

def near_strand(St, pt, r, own=None, own_s=None, own_gap=2.0):
    """min distance from world point pt to any strand sample (excluding samples of chain `own` within own_gap arc of own_s), < r else inf"""
    xy, ch, sv, G, cell = St; cx, cy = int(pt[0] // cell), int(pt[1] // cell); k = int(math.ceil(r / cell))
    best = math.inf
    for gx in range(cx - k, cx + k + 1):
        for gy in range(cy - k, cy + k + 1):
            for i in G.get((gx, gy), ()):
                if own is not None and ch[i] == own and abs(sv[i] - own_s) < own_gap: continue
                d = math.hypot(xy[i][0] - pt[0], xy[i][1] - pt[1])
                if d < best: best = d
    return best if best < r else math.inf

def label(mask):
    """8-connected components: label image (0 none) and sizes (index = label). Union-find on runs."""
    Hh, Ww = mask.shape
    m2 = np.zeros((Hh, Ww + 2), np.int8); m2[:, 1:-1] = mask
    d = np.diff(m2, axis=1)
    sr, sc = np.nonzero(d == 1); er, ec = np.nonzero(d == -1)
    n = len(sr); par = list(range(n))
    def find(i):
        while par[i] != i: par[i] = par[par[i]]; i = par[i]
        return i
    rs = np.searchsorted(sr, np.arange(Hh + 1))
    for r in range(1, Hh):
        i0, i1 = rs[r - 1], rs[r]; j0, j1 = rs[r], rs[r + 1]
        i = i0; j = j0
        while i < i1 and j < j1:
            if sc[i] <= ec[j] and sc[j] <= ec[i]:
                ri, rj = find(i), find(j)
                if ri != rj: par[ri] = rj
            if ec[i] < ec[j]: i += 1
            else: j += 1
    if n == 0: return np.zeros(mask.shape, np.int32), np.zeros(1, np.int64)
    root = np.array([find(i) for i in range(n)], np.int64)
    uniq, lab_r = np.unique(root, return_inverse=True)
    lab = np.zeros(mask.shape, np.int32)
    for k in range(n): lab[sr[k], sc[k]:ec[k]] = lab_r[k] + 1
    sizes = np.zeros(len(uniq) + 1, np.int64); np.add.at(sizes, lab_r + 1, ec - sc)
    return lab, sizes
