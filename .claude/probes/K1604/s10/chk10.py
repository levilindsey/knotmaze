# K1604 s9: chk.py (s7/s8) plus --dump m:x,m:x (each listed crossing's r2 / r2f / r4s pixel lists -> out/chk_<tag>_dump.json).
# K1604 s7: the rule checker. For every crossing within JN world of a junction (or every crossing, --all) on the 21
# mazes + L, score a capture's border look (gf_b2.png) against the gap rule, using the same frozen state's no-gap
# capture (tag ng: master with p_nogap.json, every border drawn whole) as the record of what is drawn beneath:
#   r2  rule 2, ink left inside the over's band: T ink (gray < 128) at h + 1.2 px < d_over < h + margin + fade/4 * max(sin,
#       0.2) (where the cut is > ~0.85), within RN of the crossing, that N also inks (a border beneath the over), less
#       the outline of a thread crossing OVER this crossing's over thread there (crossings whose under is that thread).
#   r2f the same zone, faint remnants (128 <= T < 200 where N < 128).
#   r3  rule 3, border LOST VS THE REFERENCE (default m0, master) outside every band: N ink, T paper (>= 160), farther than h + margin + fade + 2 px from
#       every crossing's over thread (its arc within ARCW of the crossing), in components of >= 3 px, within RN.
#   r4l rule 4, loose pieces: T-ink components of <= 40 px (a whole border run is hundreds), centroid within RN; no
#       reference (the final form; an earlier one compared N's component).
#   r4s rule 4, slivers/necks: dark T-ink px (gray < 60) with no px of erosion depth >= 2 within 2 px (a line thinned to
#       <= ~3 px; the outline is ~5 px), within RN. Dark only: a gap's fade tip is thin but grey.
# The ng/reference capture (default m0) is used by r2 (N inks) and r3 (N ink lost in T) only.
# omem / umem: the over / under thread is an arm of a junction within 1.5 world of the crossing.
#   python chk.py <tag> [--ng m0] [--all] [--mazes A_3,...]  -> out/chk_<tag>.json, out/chk_<tag>_masks/<m>.png
#   (do not pass --out: it moves the INPUT root too.)
import sys, json, os, collections
import numpy as np
from PIL import Image
here = os.path.dirname(os.path.abspath(__file__))
a = sys.argv[1:]
opt = lambda n, d: a[a.index(n) + 1] if n in a else d
TAG = a[0]; NG = opt('--ng', 'm0'); O = opt('--out', os.path.join(here, 'out')); ALL = '--all' in a
MZ = opt('--mazes', 'A_3,A_4,A_5,A_6,A_7,A_8,A_9,A_a,A_b,A_c,A_d,D_1,D_2,D_3,D_4,D_5,D_6,D_7,D_8,D_9,D_a,L').split(',')
H, MARG, FADE = 0.4, 0.07, 0.14
JN = 2.5; RN = 1.5; ARCW = 1.6
DUMP = set(tuple((s.split(':')[0], int(s.split(':')[1]))) for s in opt('--dump', '').split(',') if s); DUMPED = {}

def polyarc(P):
    return np.concatenate([[0.0], np.cumsum(np.hypot(np.diff(P[:, 0]), np.diff(P[:, 1])))])

def sub(P, arcs, s, w, closed):
    if closed:
        tot = arcs[-1] + float(np.hypot(*(P[0] - P[-1])))
        rel = ((arcs - s + tot / 2) % tot) - tot / 2
        idx = np.nonzero(np.abs(rel) <= w)[0]
        if len(idx) < 2: return None
        idx = idx[np.argsort(rel[idx])]
        return P[idx]
    m = (arcs >= s - w) & (arcs <= s + w)
    return P[m] if m.sum() >= 2 else None

def dist_update(D, ox, oy, S, OX, OY, P, rw):
    """D: float32 array of world distances for pixels [oy:oy+h, ox:ox+w]; min-update with polyline P within rw (world)"""
    h_, w_ = D.shape; rp = rw * S + 1
    for i in range(len(P) - 1):
        ax, ay = P[i] * S + (OX, OY); bx, by = P[i + 1] * S + (OX, OY)
        x0 = max(int(min(ax, bx) - rp) - ox, 0); x1 = min(int(max(ax, bx) + rp) + 1 - ox, w_)
        y0 = max(int(min(ay, by) - rp) - oy, 0); y1 = min(int(max(ay, by) + rp) + 1 - oy, h_)
        if x0 >= x1 or y0 >= y1: continue
        yy, xx = np.mgrid[y0 + oy:y1 + oy, x0 + ox:x1 + ox].astype(np.float32)
        px = (xx + 0.5 - OX) / S; py = (yy + 0.5 - OY) / S
        A = P[i]; ab = P[i + 1] - A; L2 = max(float(ab @ ab), 1e-12)
        t = np.clip(((px - A[0]) * ab[0] + (py - A[1]) * ab[1]) / L2, 0, 1)
        d = np.hypot(px - A[0] - t * ab[0], py - A[1] - t * ab[1])
        np.minimum(D[y0:y1, x0:x1], d, out=D[y0:y1, x0:x1])

def label(mask):
    """8-connected components by runs: returns label image (0 = none) and sizes (index = label)"""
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
    sizes = np.zeros(len(uniq) + 1, np.int64)
    np.add.at(sizes, lab_r + 1, ec - sc)
    return lab, sizes

def erode_depth(m, n=2):
    dd = np.zeros(m.shape, np.int8); cur = m.copy()
    for _ in range(n):
        dd[cur] += 1
        nx = cur.copy(); nx[1:] &= cur[:-1]; nx[:-1] &= cur[1:]; nx[:, 1:] &= cur[:, :-1]; nx[:, :-1] &= cur[:, 1:]
        cur = nx
    return dd

def maxf(d, r):
    o = d.copy()
    for dy in range(-r, r + 1):
        for dx in range(-r, r + 1):
            if dx * dx + dy * dy <= r * r: o = np.maximum(o, np.roll(np.roll(d, dy, 0), dx, 1))
    return o

res = []
os.makedirs(os.path.join(O, 'chk_%s_masks' % TAG), exist_ok=True)
for m in MZ:
    pT = os.path.join(O, TAG, m, 'gf_b2.png'); pN = os.path.join(O, NG, m, 'gf_b2.png')
    if not (os.path.exists(pT) and os.path.exists(pN)): print(m, 'MISSING'); continue
    sc_ = json.load(open(os.path.join(O, 'm0', m, 'scene_gf.json')))
    # the scene's own half width (A 0.4, D 0.26); margin and fade taken to scale with it (validated by eye on D_1)
    H = float(sc_['look']['halfWidth']); MARG, FADE = 0.07 * H / 0.4, 0.14 * H / 0.4
    if 'L' == m and float(np.median(np.asarray(Image.open(pT).convert('L')))) > 0 and (np.asarray(Image.open(pT).convert('L')) < 128).mean() < 1e-3:
        print(m, 'NOT BORDER LOOK (no ink < 128), skipped'); continue
    v = [float(t) for t in open(os.path.join(O, 'm0', m, 'gf_b2view.txt')).read().split('\n')[0].split(',')]
    S = 2 * v[0]; OX, OY = 2 * v[4], 2 * v[5]
    T = np.asarray(Image.open(pT).convert('L')).astype(np.float32); N = np.asarray(Image.open(pN).convert('L')).astype(np.float32)
    IH, IW = T.shape
    tI = T < 128; nI = N < 128
    ch = {}
    for c in sc_['chains']:
        P = np.array(c['pts'], float).reshape(-1, 2); ch[c['id']] = (P, polyarc(P), c['closed'])
    J = [(j['id'], np.array(j['c']), set(ar['chain'] for ar in j['arms'])) for j in sc_['junctions']]
    X = []
    for i, x in enumerate(sc_['crossings']):
        ov, un = (x['a'], x['b']) if x['over'] == 'a' else (x['b'], x['a'])
        def at(cid, s):
            P, ar, _ = ch[cid]; k = int(np.clip(np.searchsorted(ar, s) - 1, 0, len(P) - 2)); t = (s - ar[k]) / max(ar[k + 1] - ar[k], 1e-9)
            tg = P[k + 1] - P[k]; return P[k] + tg * t, tg / max(float(np.hypot(*tg)), 1e-9)
        po, to = at(ov['chain'], ov['s']); pu, tu = at(un['chain'], un['s'])
        p = (po + pu) / 2
        dj = min(((float(np.hypot(*(p - c))), jid) for jid, c, _ in J), default=(1e9, ''))
        X.append({'i': i, 'o': ov['chain'], 'so': ov['s'], 'u': un['chain'], 'su': un['s'], 'p': p,
                  'sin': abs(float(to[0] * tu[1] - to[1] * tu[0])), 'dj': dj[0], 'jn': dj[1],
                  'omem': any(ov['chain'] in arms and np.hypot(*(p - c)) < 1.5 for _, c, arms in J),
                  'umem': any(un['chain'] in arms and np.hypot(*(p - c)) < 1.5 for _, c, arms in J)})
    # every band (all crossings), full image
    BD = np.full(T.shape, 1e9, np.float32)
    subs = {}
    for x in X:
        P, ar, cl = ch[x['o']]; sp = sub(P, ar, x['so'], ARCW, cl); subs[x['i']] = sp
        if sp is not None: dist_update(BD, 0, 0, S, OX, OY, sp, H + MARG + FADE + 0.2)
    BAND = BD < H + MARG + FADE + 2 / S
    miss = nI & (T >= 160) & ~BAND
    labM, szM = label(miss); miss3 = miss & (szM[labM] >= 3)
    labT, szT = label(tI)
    # loose pieces (s7 final form, no reference needed): T-ink components of <= 40 px (a whole border run is hundreds)
    small = np.nonzero((szT <= 40) & (np.arange(len(szT)) > 0))[0]
    loose = []
    if len(small):
        ys, xs = np.nonzero(np.isin(labT, small))
        ls = labT[ys, xs]
        order = np.argsort(ls, kind='stable'); ls, ys, xs = ls[order], ys[order], xs[order]
        bnd = np.searchsorted(ls, small); bnd2 = np.searchsorted(ls, small, side='right')
        for k, b0, b1 in zip(small, bnd, bnd2):
            loose.append((float(xs[b0:b1].mean()), float(ys[b0:b1].mean()), int(szT[k])))
    # slivers / necks: T ink no thicker than ~3 px (no px of erosion depth 2 within 2 px); the outline is ~5 px
    dT = erode_depth(tI)
    SL = tI & (maxf(dT, 2) <= 1) & (T < 60)  # dark only: a gap's fade tip is thin but grey
    LO = np.array([(lx, ly) for lx, ly, _ in loose]) if loose else np.zeros((0, 2))
    LS = np.array([s for _, _, s in loose]) if loose else np.zeros(0)
    viz = np.stack([T, T, T], -1).astype(np.uint8)
    for x in X:
        if not ALL and x['dj'] > JN: continue
        cx, cy = x['p'] * S + (OX, OY)
        r = int(RN * S) + 2; x0, y0 = int(cx) - r, int(cy) - r; x1, y1 = x0 + 2 * r + 1, y0 + 2 * r + 1
        if x0 < 0 or y0 < 0 or x1 > IW or y1 > IH: continue
        yy, xx = np.mgrid[y0:y1, x0:x1]
        disc = np.hypot(xx + 0.5 - cx, yy + 0.5 - cy) < RN * S
        # this crossing's own band only: the over's arc as far as its band spans the under (plus a margin), so a small loop
        # of the over (or the under, below) does not bring another pass of the same thread into the zone
        iw = 1.0 / max(x['sin'], 0.3)
        Po, ao, clo = ch[x['o']]; sp = sub(Po, ao, x['so'], 0.5 + 0.5 * iw, clo)
        dO = np.full(disc.shape, 1e9, np.float32)
        if sp is not None: dist_update(dO, x0, y0, S, OX, OY, sp, H + MARG + FADE)
        cutl = H + MARG + 0.25 * FADE * max(x['sin'], 0.2)
        z2 = disc & (dO > H + 1.2 / S) & (dO < cutl)
        ex = np.full(disc.shape, 1e9, np.float32)
        for y in X:
            if y['u'] == x['o'] and np.hypot(*(y['p'] - x['p'])) < RN + ARCW and subs[y['i']] is not None:
                dist_update(ex, x0, y0, S, OX, OY, subs[y['i']], H + 0.2)
        exm = ex < H + 1.5 / S
        Pu, au, clu = ch[x['u']]; su = sub(Pu, au, x['su'], 0.5 + 0.7 * iw, clu)
        dU = np.full(disc.shape, 1e9, np.float32)
        if su is not None: dist_update(dU, x0, y0, S, OX, OY, su, H + 0.2)
        unm = dU < H + 1.5 / S  # the under's own outline (not a neighbouring arm running beside the over)
        t = T[y0:y1, x0:x1]; nI_ = nI[y0:y1, x0:x1]
        r2m = z2 & (t < 128) & nI_ & ~exm & unm
        r2fm = z2 & (t >= 128) & (t < 200) & nI_ & ~exm & unm
        r3m = disc & miss3[y0:y1, x0:x1]
        slm = disc & SL[y0:y1, x0:x1]
        inl = (np.hypot(LO[:, 0] - cx, LO[:, 1] - cy) < RN * S) if len(LO) else np.zeros(0, bool)
        vz = viz[y0:y1, x0:x1]
        vz[r2m] = (255, 0, 0); vz[r2fm] = (255, 160, 0); vz[r3m] = (0, 120, 255); vz[slm] = (200, 0, 200)
        res.append({'m': m, 'x': x['i'], 'o': x['o'], 'u': x['u'], 'jn': x['jn'], 'dj': round(x['dj'], 2), 'sin': round(x['sin'], 2),
                    'omem': bool(x['omem']), 'umem': bool(x['umem']), 'cx': round(float(cx), 1), 'cy': round(float(cy), 1),
                    'r2': int(r2m.sum()), 'r2f': int(r2fm.sum()), 'r3': int(r3m.sum()), 'r4l': int(inl.sum()),
                    'r4lpx': int(LS[inl].sum()) if len(LS) else 0, 'r4s': int(slm.sum())})
        if (m, x['i']) in DUMP:
            DUMPED['%s:%d' % (m, x['i'])] = {k: [[int(a_ + x0), int(b_ + y0)] for b_, a_ in zip(*np.nonzero(mm))] for k, mm in (('r2', r2m), ('r2f', r2fm), ('r4s', slm))}
            DUMPED['%s:%d' % (m, x['i'])]['loose'] = [[round(lx), round(ly), int(sz)] for (lx, ly, sz), q in zip(loose, inl) if q]
    for lx, ly, _ in loose:
        vz = viz[max(int(ly) - 3, 0):int(ly) + 4, max(int(lx) - 3, 0):int(lx) + 4]; vz[..., 1] = 200
    Image.fromarray(viz).save(os.path.join(O, 'chk_%s_masks' % TAG, m + '.png'))
    print(m, 'scored', sum(1 for q in res if q['m'] == m), 'loose', len(loose), flush=True)
json.dump(res, open(os.path.join(O, 'chk_%s.json' % TAG), 'w'))
if DUMP: json.dump(DUMPED, open(os.path.join(O, 'chk_%s_dump.json' % TAG), 'w'))
def fails(q):
    k = []
    if q['r2'] >= 3: k.append('r2')
    if q['r3'] >= 6: k.append('r3')
    if q['r4l'] > 0 or q['r4s'] >= 3: k.append('r4')
    return k
print('%s: %d crossings scored, %d fail' % (TAG, len(res), sum(1 for q in res if fails(q))))
print(' by kind', dict(collections.Counter('+'.join(fails(q)) for q in res if fails(q))))
print(' totals r2 %d r2f %d r3 %d r4l %d r4s %d' % tuple(sum(q[k] for q in res) for k in ('r2', 'r2f', 'r3', 'r4l', 'r4s')))
