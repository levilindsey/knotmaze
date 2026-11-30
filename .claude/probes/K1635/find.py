# K1635 s1: numeric finders for the soft fade's two faults on a real capture (rp=gf, cap40pin's gf.png + scene_gf.json).
#   python find.py <capDir> [<capDir> ...]  -> <capDir>/find.json and one summary line per capture
# (a) RETURN: along one border (each side of each chain, sampled every DS world units in the border band
#     [h - band, h], max ink over three offsets), a stretch where ink drops below 0.5 and comes back to full (>= 0.85,
#     two samples) within 1.5 thread widths (1.2 world), over samples that no other thread's body covers (no centreline
#     of another chain, or of this chain more than 3 widths away in arc, within h + COVER_M): so no crossing gap.
# (b) FEATHER: connected grey ink (0.10 < ink < 0.85 everywhere, nothing darker) lying off every border band (each
#     chain's [h - band - M, h + M], dead-end caps included), whose run is longer than 4 px and 1 to 2 px wide
#     (area / length <= 2.5), the length being the component's extent along its principal axis.
# Ink = (paper L - L) / (paper L - ink L), from the capture's own paper (median) and ink (0.5th percentile) levels.
import json, os, sys
import numpy as np
from PIL import Image, ImageDraw

DS = 0.02; LOW = 0.7; FULL = 0.85; MAXLEN = 1.2; STEP = 0.06; INK0 = 0.08; PLAT = 7; PL_LO = 0.15; PL_HI = 0.8; PL_RANGE = 0.3; RISE = 0.2; WIDE = 0.04
FB_R = 0.07; FB_HI = 0.75; FB_LEN = 12.0; FB_W = 2.5; FB_GAP = 2; FB_TIP = 2.0; FB_BLOB = 0.3; FB_ISO = 0.6; FB_SIDE = 3


def load(d):
    sc = json.load(open(os.path.join(d, 'scene_gf.json')))
    im = np.asarray(Image.open(os.path.join(d, 'gf_b2.png')).convert('RGB')).astype(np.float32)
    L = 0.299 * im[..., 0] + 0.587 * im[..., 1] + 0.114 * im[..., 2]
    vp = os.path.join(d, 'gf_b2view.txt')
    if os.path.exists(vp):
        v = [float(x) for x in open(vp).read().split('\n')[1].split(',')]  # line 2: the view gf_b2.png was shot at
    else:
        v = sc['camera']['worldToCss']
    dpr = sc['camera']['dpr']
    lp = float(np.median(L)); li = float(np.percentile(L, 0.5))
    ink = np.clip((lp - L) / max(lp - li, 1.0), 0.0, 1.0)
    global COLOR
    sat = im.max(axis=2) - im.min(axis=2) > 40  # the start / finish markers' rings (and nothing else is coloured)
    H, W = sat.shape; cs = 20; g = sat[:H // cs * cs, :W // cs * cs].reshape(H // cs, cs, W // cs, cs).any(axis=(1, 3))
    r = 4; gp = np.pad(g, r); gd = np.zeros_like(g)
    for dy in range(-r, r + 1):
        for dx in range(-r, r + 1): gd |= gp[r + dy:r + dy + g.shape[0], r + dx:r + dx + g.shape[1]]
    COLOR = (gd, cs)
    return sc, ink, v, dpr


def nearMarker(x, y):
    gd, cs = COLOR; i = min(int(y) // cs, gd.shape[0] - 1); j = min(int(x) // cs, gd.shape[1] - 1)
    return bool(gd[max(i, 0), max(j, 0)])


def toDev(v, dpr, x, y):
    return dpr * (v[0] * x + v[2] * y + v[4]), dpr * (v[1] * x + v[3] * y + v[5])


def resample(pts, closed):
    P = np.asarray(pts, dtype=np.float64).reshape(-1, 2)
    if closed: P = np.vstack([P, P[:1]])
    seg = np.hypot(*np.diff(P, axis=0).T); s = np.concatenate([[0], np.cumsum(seg)])
    n = max(2, int(s[-1] / DS) + 1); S = np.linspace(0, s[-1], n)
    X = np.interp(S, s, P[:, 0]); Y = np.interp(S, s, P[:, 1])
    tx = np.gradient(X); ty = np.gradient(Y); tl = np.hypot(tx, ty) + 1e-12
    return S, X, Y, tx / tl, ty / tl, s[-1]


def bilin(img, x, y):
    H, W = img.shape
    x = np.clip(x, 0, W - 1.001); y = np.clip(y, 0, H - 1.001)
    x0 = np.floor(x).astype(int); y0 = np.floor(y).astype(int); fx = x - x0; fy = y - y0
    return (img[y0, x0] * (1 - fx) * (1 - fy) + img[y0, x0 + 1] * fx * (1 - fy) + img[y0 + 1, x0] * (1 - fx) * fy + img[y0 + 1, x0 + 1] * fx * fy)


def cover(ch, h):
    """per chain: min distance from each centreline sample to another chain's centreline, or to its own more than
    3 widths away in arc (closed chains wrap); grid search, cell 0.6"""
    allX = np.concatenate([c['X'] for c in ch]); allY = np.concatenate([c['Y'] for c in ch])
    allC = np.concatenate([np.full(len(c['X']), i) for i, c in enumerate(ch)]); allS = np.concatenate([c['S'] for c in ch])
    allT = np.concatenate([np.full(len(c['X']), c['T'] if c['closed'] else 0.0) for c in ch])
    C = 0.6; gx = np.floor(allX / C).astype(np.int64); gy = np.floor(allY / C).astype(np.int64)
    gx0, gy0 = gx.min() - 2, gy.min() - 2; GW = gx.max() - gx0 + 3
    key = (gy - gy0) * GW + (gx - gx0); order = np.argsort(key, kind='stable'); ks = key[order]
    return dict(X=allX[order], Y=allY[order], C=allC[order], S=allS[order], T=allT[order], ks=ks, C0=C, gx0=gx0, gy0=gy0, GW=GW)


def nearOther(G, ci, qx, qy, qs, h):
    best = np.full(len(qx), 1e9)
    gx = np.floor(qx / G['C0']).astype(np.int64) - G['gx0']; gy = np.floor(qy / G['C0']).astype(np.int64) - G['gy0']
    for dy in (-1, 0, 1):
        for dx in (-1, 0, 1):
            k = (gy + dy) * G['GW'] + (gx + dx)
            lo = np.searchsorted(G['ks'], k, 'left'); hi = np.searchsorted(G['ks'], k, 'right')
            m = int((hi - lo).max()) if len(k) else 0
            for t in range(m):
                idx = lo + t; ok = idx < hi; idx = np.where(ok, idx, 0)
                d = np.hypot(G['X'][idx] - qx, G['Y'][idx] - qy)
                same = G['C'][idx] == ci
                da = np.abs(G['S'][idx] - qs); T = G['T'][idx]
                da = np.where(T > 0, np.minimum(da, T - da), da)
                okd = ok & (~same | (da > 6 * h))
                best = np.where(okd, np.minimum(best, d), best)
    return best


def findA(sc, ink, v, dpr, ch, G):
    """a RETURN: a step from grey to full along one border. Ink is the mean over the stroke's middle (three offsets);
    a sample is COVERED when another thread's fill lies there (another centreline within h - band + 0.03). At a step
    (ink < LOW to >= FULL within STEP), walk back over the grey side while it stays under FULL, uncovered and above
    INK0: that grey stretch must run GREY_MIN to MAXLEN with median under LOW. An approved fade into a crossing gap
    reaches the over thread's fill (or zero) within its 0.14 ramp, so it never makes a GREY_MIN stretch."""
    h = sc['look']['halfWidth']; band = sc['look']['band']; out = []
    ends = [(e['chain'], e['s']) for e in sc.get('deadEnds', [])]
    st = int(round(STEP / DS))
    for ci, c in enumerate(ch):
        S, X, Y, tx, ty = c['S'], c['X'], c['Y'], c['tx'], c['ty']
        nx, ny = -ty, tx
        for side in (-1, 1):
            bx = X + side * nx * (h - 0.5 * band); by = Y + side * ny * (h - 0.5 * band)
            iv = 0
            for f in (0.3, 0.5, 0.7):
                o = h - band * f
                dx, dy = toDev(v, dpr, X + side * nx * o, Y + side * ny * o)
                iv = iv + bilin(ink, dx, dy) / 3
            dmin = nearOther(G, ci, bx, by, S, h)
            cov = dmin < h - band + 0.03
            # SOLID: the longest run of full ink across the border's normal (h - band - 0.08 .. h + 0.08, every 0.01)
            # spans >= 0.6 band: a whole stroke the centreline misplaces, not a fade (whose full part is a sliver)
            run = np.zeros(len(S)); best = np.zeros(len(S))
            for o in np.arange(h - band - 0.08, h + 0.0801, 0.01):
                dx, dy = toDev(v, dpr, X + side * nx * o, Y + side * ny * o)
                f = bilin(ink, dx, dy) >= FULL
                run = np.where(f, run + 0.01, 0.0); best = np.maximum(best, run)
            solid = best >= 0.6 * band
            near_end = np.zeros(len(S), bool)
            for (ec, es) in ends:
                if ec == ci: near_end |= np.abs(S - es) < 1.5 * h
            n = len(S)
            for dirn in (1, -1):
                idx = range(n) if dirn == 1 else range(n - 1, -1, -1)
                for k in idx:
                    if iv[k] < FULL or cov[k] or near_end[k]: continue
                    p = k - dirn
                    if p < 0 or p >= n or iv[p] >= FULL: continue
                    # a STEP: up >= RISE within STEP of the full sample, after a PLATEAU (the PLAT samples before the
                    # step) that is grey (PL_LO..PL_HI), flat (range <= PL_RANGE) and uncovered: a fade ramp has no plateau
                    js = [k - dirn * q for q in range(st, st + PLAT)]
                    if js[-1] < 0 or js[-1] >= n: continue
                    pv = iv[js]
                    if cov[js].any() or near_end[js].any() or solid[js].sum() * 2 > len(js): continue
                    if pv.min() < PL_LO or pv.max() > PL_HI or pv.max() - pv.min() > PL_RANGE or iv[k] - pv.max() < RISE: continue
                    j = p; g = []
                    while 0 <= j < n and iv[j] < FULL and not cov[j] and iv[j] > INK0 and not near_end[j]:
                        g.append(j); j -= dirn
                    L = len(g) * DS
                    if L > MAXLEN: continue
                    px, py = toDev(v, dpr, bx[k], by[k])
                    if nearMarker(px, py): continue
                    out.append(dict(kind='a', chain=ci, side=side, dir=dirn, s=round(float(S[k]), 3), grey=round(float(L), 3),
                                    med=round(float(np.median(iv[g])), 3), x=round(float(px), 1), y=round(float(py), 1),
                                    prof=[round(float(iv[q]), 2) for q in g[::-3]] + [round(float(iv[k]), 2)]))
    return out

def footMask(sc, v, dpr, shape, m=0.1):
    """every thread's footprint: within h + m of a centreline (round ends)"""
    h = sc['look']['halfWidth']; scale = dpr * v[0]; Hh, W = shape
    o = Image.new('L', (W, Hh), 0); do = ImageDraw.Draw(o); ro = (h + m) * scale
    for c in sc['chains']:
        P = np.asarray(c['pts']).reshape(-1, 2)
        if c['closed']: P = np.vstack([P, P[:1]])
        dx, dy = toDev(v, dpr, P[:, 0], P[:, 1]); pts = list(zip(dx.tolist(), dy.tolist()))
        do.line(pts, fill=255, width=int(round(2 * ro)), joint='curve')
        for (px, py) in (pts[0], pts[-1]): do.ellipse([px - ro, py - ro, px + ro, py + ro], fill=255)
    return np.asarray(o) > 0

def components(mask):
    ys, xs = np.nonzero(mask); H, W = mask.shape
    lab = -np.ones(mask.shape, np.int32); comps = []
    for y, x in zip(ys.tolist(), xs.tolist()):
        if lab[y, x] >= 0: continue
        cid = len(comps); st = [(y, x)]; lab[y, x] = cid; px = []
        while st:
            cy, cx = st.pop(); px.append((cy, cx))
            for ddy in (-1, 0, 1):
                for ddx in (-1, 0, 1):
                    ny_, nx_ = cy + ddy, cx + ddx
                    if 0 <= ny_ < H and 0 <= nx_ < W and mask[ny_, nx_] and lab[ny_, nx_] < 0:
                        lab[ny_, nx_] = cid; st.append((ny_, nx_))
        comps.append(px)
    return comps


def shift(img, dx, dy):
    o = np.zeros_like(img); H, W = img.shape
    o[max(0, dy):H + min(0, dy), max(0, dx):W + min(0, dx)] = img[max(0, -dy):H + min(0, -dy), max(0, -dx):W + min(0, -dx)]
    return o


def findB(sc, ink, v, dpr):
    """b FEATHER: a faint thin LINE off the strokes. A line filter (the mean ink over a 9 px segment, minus the mean
    of the two segments FB_SIDE px to either side, so a faded stroke's band reads flat, best of 12 headings) finds 1 to 2 px lines down to ink 0.1, under the
    paper grain's level but not its shape. Kept: pixels whose response > FB_R, more than FB_GAP px from full ink
    (>= FULL), grouped 8-connected; a group longer than FB_LEN px along its principal axis and at most FB_W px wide."""
    full = ink >= FULL; r = FB_GAP; fp = np.pad(full, r); near = np.zeros_like(full)
    for dy in range(-r, r + 1):
        for dx in range(-r, r + 1):
            if dx * dx + dy * dy <= r * r: near |= fp[r + dy:r + dy + full.shape[0], r + dx:r + dx + full.shape[1]]
    resp = np.full(ink.shape, -1.0, np.float32); ink32 = ink.astype(np.float32)
    for k in range(12):
        th = np.pi * k / 12; c, s = np.cos(th), np.sin(th)
        ln = np.zeros_like(ink32); sl = np.zeros_like(ink32); sr = np.zeros_like(ink32)
        for tt in range(-4, 5):
            ln += shift(ink32, int(round(tt * c)), int(round(tt * s)))
            sl += shift(ink32, int(round(tt * c - FB_SIDE * s)), int(round(tt * s + FB_SIDE * c)))
            sr += shift(ink32, int(round(tt * c + FB_SIDE * s)), int(round(tt * s - FB_SIDE * c)))
        resp = np.maximum(resp, (ln - 0.5 * (sl + sr)) / 9)
    grey = (resp > FB_R) & (ink > 0.06) & (ink < FB_HI) & ~near & footMask(sc, v, dpr, ink.shape)
    out = []
    gp = np.pad(grey, 1); joined = np.zeros_like(grey)  # a dashed line's dashes, 1 px apart, join
    for dy in (-1, 0, 1):
        for dx in (-1, 0, 1): joined |= gp[1 + dy:1 + dy + grey.shape[0], 1 + dx:1 + dx + grey.shape[1]]
    for px in components(joined):
        px = [q for q in px if grey[q]]
        if len(px) < 4: continue
        a = np.asarray(px); vals = ink[a[:, 0], a[:, 1]]
        cc = a.mean(0); u = a - cc
        w, V = np.linalg.eigh(np.cov(u.T) + 1e-9 * np.eye(2)); ax = V[:, 1]
        pr = u @ ax; length = pr.max() - pr.min() + 1.0; width = len(px) / length
        if not (length > FB_LEN and width <= FB_W) or nearMarker(cc[1], cc[0]): continue
        # STRAIGHT: a wedge's remains is a straight 1 px line (dashed allowed); a fade's tip is a blob joined to grain.
        # The pixels within 0.8 px of the axis, their longest run with gaps <= 3 px, and the blob pixels beside it
        perp = u @ np.array([-ax[1], ax[0]]); inl = np.abs(perp) <= 0.8; al = np.sort(pr[inl])
        runL, runN, best = 0.0, 0, (0.0, 0.0)
        if len(al):
            st = 0
            for k in range(1, len(al) + 1):
                if k == len(al) or al[k] - al[k - 1] > 3.0:
                    if al[k - 1] - al[st] + 1 > runL: runL, runN, best = al[k - 1] - al[st] + 1, k - st, (al[st], al[k - 1])
                    st = k
        side = int(((pr >= best[0]) & (pr <= best[1]) & (np.abs(perp) > 1.2)).sum())
        corr = runL; flank = side / max(runN, 1)
        if runL < FB_LEN or flank > FB_BLOB: continue
        # ISOLATED (the brief's "off every border"): across the line, ink dips to half the line's before any full ink,
        # on both sides; a fade's feathered side ramps up into its own stroke without a dip
        H_, W_ = ink.shape; nv = np.array([-ax[1], ax[0]]); iso = []
        for (py, pxx), pp, vv in zip(a[inl], perp[inl], vals[inl]):
            ok = True
            for sg in (-1, 1):
                dip = False
                for dd in range(1, 9):
                    yy = int(round(py + sg * dd * nv[0])); xx = int(round(pxx + sg * dd * nv[1]))
                    if not (0 <= yy < H_ and 0 <= xx < W_): dip = True; break
                    if ink[yy, xx] < 0.5 * vv: dip = True; break
                    if ink[yy, xx] >= FULL: break
                ok = ok and dip
            iso.append(ok)
        isoF = float(np.mean(iso)) if iso else 0.0
        if isoF < FB_ISO: continue
        if True:
            out.append(dict(kind='b', x=round(float(cc[1]), 1), y=round(float(cc[0]), 1), len=round(float(length), 1), w=round(float(width), 2),
                            n=len(px), maxInk=round(float(vals.max()), 2), meanInk=round(float(vals.mean()), 2), corr=round(float(corr), 2), flank=round(flank, 2), iso=round(isoF, 2)))
    return out, grey

def run(d):
    sc, ink, v, dpr = load(d)
    ch = []
    for c in sc['chains']:
        S, X, Y, tx, ty, T = resample(c['pts'], c['closed'])
        ch.append(dict(S=S, X=X, Y=Y, tx=tx, ty=ty, T=T, closed=c['closed']))
    G = cover(ch, sc['look']['halfWidth'])
    A = findA(sc, ink, v, dpr, ch, G)
    B, _ = findB(sc, ink, v, dpr)
    json.dump(dict(a=A, b=B), open(os.path.join(d, 'find.json'), 'w'), indent=0)
    return A, B


if __name__ == '__main__':
    for d in sys.argv[1:]:
        A, B = run(d)
        print('%s  a %d  b %d' % (d, len(A), len(B)))
