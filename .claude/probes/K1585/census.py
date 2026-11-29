# K1585 s1: stubs at 3-way junctions, counted on a real capture (cap40pin's gf_b2.png) with the scene's geometry.
#   python census.py <capDir> [--scene <dirWithScene>] [--json out.json] [--crops <dir>] [--R 1.2]
# Measure. For every junction of the scene with 3 arms, every device pixel within R (world) of its centre:
#   depth = h - d, d = the distance to the nearest centreline of the junction's own arms (its chains within arc
#   R + 2h of the arm roots); depth is the distance into the union of the arms' tubes (exact away from fillets,
#   and a fillet only moves the outline outward, so it never makes a pixel shallower).
#   A pixel within h + 3 px of any OTHER piece (another chain, or a far pass of an arm chain: a crossing) is
#   skipped, so an over pass's border across an under pass is not counted.
#   ink = how dark the pixel is against the fill (blue channel: fill level to ink level), counted at ink > 0.5.
#   Overrun ink = ink pixels with depth > W + 2 aa (W the ink band, aa half a device pixel in world): past
#   the depth where every border of the union ends. Its components (8-connected) are the stubs; a stub's length
#   is the longest path along its ink (4/8-neighbour steps, 1 and sqrt 2 px) from the band's edge (the
#   component's pixels at depth <= W + 2 aa + 1 px, i.e. where it leaves a border) to its far end, in thread
#   widths w = 2h. A component that never touches the band is a detached blob; its length is its diameter.
import sys, json, math, argparse, heapq
from pathlib import Path
import numpy as np
from PIL import Image

ap = argparse.ArgumentParser()
ap.add_argument('cap'); ap.add_argument('--scene', default=None); ap.add_argument('--json', default=None)
ap.add_argument('--crops', default=None); ap.add_argument('--R', type=float, default=1.2); ap.add_argument('--png', default='gf_b2.png')
ap.add_argument('--thr', type=float, default=0.15); ap.add_argument('--debug', default=None)
a = ap.parse_args()
cap = Path(a.cap); scd = Path(a.scene) if a.scene else cap

def dec(v):
    if isinstance(v, dict) and '__t' in v: return [(math.inf if x == 'Inf' else -math.inf if x == '-Inf' else math.nan if x == 'NaN' else x) for x in v['v']]
    return v

S = json.loads((scd / 'scene_gf.json').read_text())
SJ = json.loads((cap / 'sites_gf.json').read_text())
A = SJ['toDevA']
im = np.asarray(Image.open(cap / a.png).convert('RGB')).astype(np.float64)
H_, W_ = im.shape[:2]
h = S['look']['halfWidth']; Wb = S['look']['band']
det = A[0] * A[3] - A[1] * A[2]
pxw = math.sqrt(abs(det))  # device px per world unit
aa = 0.5 / pxw
chains = []
for c in S['chains']:
    p = np.array(dec(c['pts']), dtype=np.float64).reshape(-1, 2)
    if c.get('closed'): p = np.vstack([p, p[:1]])
    seg = np.sqrt(((p[1:] - p[:-1]) ** 2).sum(1))
    s = np.concatenate([[0.0], np.cumsum(seg)])
    chains.append((p, s, bool(c.get('closed'))))
idx = {c['id']: i for i, c in enumerate(S['chains'])}
KJ = {}
for k in json.loads((scd / 'corners_gf.json').read_text()): KJ.setdefault(k['j'], []).append(k)

def toDev(x, y): return A[0] * x + A[2] * y + A[4], A[1] * x + A[3] * y + A[5]
def toWorld(X, Y):
    X = X - A[4]; Y = Y - A[5]
    return (A[3] * X - A[2] * Y) / det, (-A[1] * X + A[0] * Y) / det

# ink level: the channel mean's paper and ink levels, from the image's histogram (the two modes; the border look's
# interior is clear, so a thread's inside is paper)
B = im.mean(axis=2)
hist = np.bincount(B.astype(int).ravel(), minlength=256)
# paper = the commonest level; ink = the commonest level well below it; ink > 0.5 = darker than the histogram's
# valley between the two (pre-2026-11-29 builds draw near-black ink on dark paper, a 10-level gap)
hi = int(np.median(B)); lo = int(np.argmax(hist[:max(1, hi - 3)]))
val = lo + int(np.argmin(hist[lo:hi + 1]))
inkLv, fillLv = float(lo), float(hi)
INK = np.where(B < val + 0.5, 1.0, 0.0)

def segdist(P, p, lo_i, hi_i):
    """min distance from points P (n,2) to polyline p's segments [lo_i, hi_i)."""
    a0 = p[lo_i:hi_i]; a1 = p[lo_i + 1:hi_i + 1]
    if len(a0) == 0: return np.full(len(P), np.inf), np.zeros(len(P), int)
    d = a1 - a0; l2 = (d ** 2).sum(1); l2[l2 == 0] = 1e-18
    best = np.full(len(P), np.inf); bi = np.zeros(len(P), int)
    for k in range(len(a0)):
        u = np.clip(((P - a0[k]) @ d[k]) / l2[k], 0, 1)
        q = a0[k] + u[:, None] * d[k]
        dd = np.sqrt(((P - q) ** 2).sum(1))
        m = dd < best; best[m] = dd[m]; bi[m] = lo_i + k
    return best, bi

res = []
for J in S['junctions']:
    arms = J['arms']
    if len(arms) != 3: continue
    cx, cy = J['c']; R = a.R
    X0, Y0 = toDev(cx, cy); rp = R * pxw
    x0 = max(0, int(X0 - rp)); x1 = min(W_, int(X0 + rp) + 1); y0 = max(0, int(Y0 - rp)); y1 = min(H_, int(Y0 + rp) + 1)
    if x1 <= x0 or y1 <= y0: continue
    gy, gx = np.mgrid[y0:y1, x0:x1]
    wx, wy = toWorld(gx + 0.5, gy + 0.5)
    P = np.stack([wx.ravel(), wy.ravel()], 1)
    inR = ((P[:, 0] - cx) ** 2 + (P[:, 1] - cy) ** 2) <= R * R
    own = np.full(len(P), np.inf); foreign = np.full(len(P), np.inf)
    armS = {}
    for ar in arms: armS.setdefault(idx[ar['chain']], []).append(ar['s'])
    reach = R + 2 * h
    for ci, (p, s, closed) in enumerate(chains):
        # segments with any point near the box
        bx0, bx1 = wx.min() - h - 0.2, wx.max() + h + 0.2; by0, by1 = min(wy.min(), wy.max()) - h - 0.2, max(wy.min(), wy.max()) + h + 0.2
        near = (np.maximum(p[:-1, 0], p[1:, 0]) >= bx0) & (np.minimum(p[:-1, 0], p[1:, 0]) <= bx1) & (np.maximum(p[:-1, 1], p[1:, 1]) >= by0) & (np.minimum(p[:-1, 1], p[1:, 1]) <= by1)
        ks = np.nonzero(near)[0]
        if len(ks) == 0: continue
        L = s[-1]
        for k in ks:
            sm = 0.5 * (s[k] + s[k + 1])
            mine = False
            for sr in armS.get(ci, []):
                ds = abs(sm - sr)
                if closed: ds = min(ds, L - ds)
                if ds < reach: mine = True
            dd, _ = segdist(P, p, k, k + 1)
            if mine: own = np.minimum(own, dd)
            else: foreign = np.minimum(foreign, dd)
    depth = h - own
    skip = foreign < h + 3.0 / pxw
    ink = INK[y0:y1, x0:x1].ravel()
    nW = x1 - x0; nH = y1 - y0
    # the body: the arms' tubes plus each corner's fillet fill (triangle ta, tb, V minus the ball, V where the
    # tangent lines at ta and tb meet), eroded by W + 2 aa: ink there is deeper than any border of the body
    body = own < h
    for k in KJ.get(J['id'], []):
        r = k['r']
        if not (r > 1e-6): continue
        q = np.array([k['cx'], k['cy']]); ua = (np.array(k['ta']) - q) / r; ub = (np.array(k['tb']) - q) / r
        cdot = float(ua @ ub); al = min(r / max(1e-6, 1 + cdot), r + 3 * h)
        V = q + al * (ua + ub); ta = q + r * ua; tb = q + r * ub
        def side(p1, p2, P_):
            return (p2[0] - p1[0]) * (P_[:, 1] - p1[1]) - (p2[1] - p1[1]) * (P_[:, 0] - p1[0])
        s1 = side(ta, tb, P); s2 = side(tb, V, P); s3 = side(V, ta, P)
        inT = ((s1 >= 0) & (s2 >= 0) & (s3 >= 0)) | ((s1 <= 0) & (s2 <= 0) & (s3 <= 0))
        body |= inT & (((P - q) ** 2).sum(1) > r * r)
    rE = (Wb + 2 * aa) * pxw
    BB = body.reshape(nH, nW); rI = int(math.ceil(rE))
    pad = np.pad(BB, rI, mode='edge'); deep = BB.copy()
    for dy in range(-rI, rI + 1):
        for dx in range(-rI, rI + 1):
            if dy * dy + dx * dx <= rE * rE: deep &= pad[rI + dy:rI + dy + nH, rI + dx:rI + dx + nW]
    deep = deep.ravel()
    over = (ink > 0.5) & deep & inR & ~skip
    band = (ink > 0.5) & ~deep & inR & ~skip
    nOverAll = int(((ink > 0.5) & deep & inR & (foreign > h - Wb - 2 * aa)).sum())  # incl. skip, minus foreign interiors
    OV = over.reshape(nH, nW); BD = band.reshape(nH, nW); DP = depth.reshape(nH, nW)
    if a.debug and J['id'] in a.debug.split(','):
        dbg = (np.stack([ink, ink, ink], 1) * -200 + 230).clip(0, 255)
        dbg[body & ~skip] *= np.array([1.0, 1.0, 0.75])  # the body: yellowish
        dbg[deep & ~skip] *= np.array([1.0, 0.8, 0.6])  # deeper than W + 2aa: orange
        dbg[skip] *= np.array([0.7, 1.0, 0.7])
        dbg[over] = [255, 0, 0]; dbg[band] = [0, 90, 255]
        Image.fromarray(dbg.reshape(nH, nW, 3).astype(np.uint8)).resize((nW * 4, nH * 4), Image.NEAREST).save(Path(a.crops or '.') / f"dbg_{J['id']}.png")
        print(J['id'], 'ink', int((ink > 0.5).sum()), 'inR', int(inR.sum()), 'depth max', float(depth[inR].max()), 'over', int(over.sum()), 'band', int(band.sum()))
    seen = np.zeros_like(OV)
    nbr = [(-1, -1), (-1, 0), (-1, 1), (0, -1), (0, 1), (1, -1), (1, 0), (1, 1)]
    stubs = []
    for (yy, xx) in zip(*np.nonzero(OV)):
        if seen[yy, xx]: continue
        comp = []; st = [(yy, xx)]; seen[yy, xx] = True
        while st:
            u = st.pop(); comp.append(u)
            for dy, dx in nbr:
                v = (u[0] + dy, u[1] + dx)
                if 0 <= v[0] < nH and 0 <= v[1] < nW and OV[v] and not seen[v]: seen[v] = True; st.append(v)
        cs = set(comp)
        # sources: band pixels adjacent to the component
        src = set()
        for u in comp:
            for dy, dx in nbr:
                v = (u[0] + dy, u[1] + dx)
                if 0 <= v[0] < nH and 0 <= v[1] < nW and BD[v]: src.add(v)
        dist = {}
        pq = [(0.0, v) for v in src]
        for _, v in pq: dist[v] = 0.0
        heapq.heapify(pq)
        while pq:
            dv, u = heapq.heappop(pq)
            if dv > dist.get(u, 1e30): continue
            for dy, dx in nbr:
                v = (u[0] + dy, u[1] + dx)
                if v not in cs: continue
                nd = dv + (1.4142 if dy and dx else 1.0)
                if nd < dist.get(v, 1e30): dist[v] = nd; heapq.heappush(pq, (nd, v))
        detached = len(src) == 0
        if detached:
            ys = np.array([u[0] for u in comp]); xs = np.array([u[1] for u in comp])
            Lpx = float(math.hypot(ys.max() - ys.min(), xs.max() - xs.min()) + 1)
            tip = comp[0]
        else:
            tip = max((u for u in comp if u in dist), key=lambda u: dist[u])
            Lpx = dist[tip] + 0.5
        Lw = Lpx / pxw / (2 * h)
        # at a crossing: the component comes within 2 px of the skipped area (another thread's tube): a gap end
        SKr = skip.reshape(nH, nW)
        xing = any(SKr[min(nH - 1, max(0, u[0] + dy)), min(nW - 1, max(0, u[1] + dx))] for u in comp for dy in (-2, 0, 2) for dx in (-2, 0, 2))
        stubs.append({'len_w': round(Lw, 3), 'len_px': round(Lpx, 1), 'n': len(comp), 'detached': detached, 'xing': bool(xing),
                      'tip': [int(tip[1] + x0), int(tip[0] + y0)], 'maxDepth_w': round(float(max(DP[u] for u in comp)) / (2 * h), 3)})
    stubs.sort(key=lambda r: -r['len_w'])
    res.append({'j': J['id'], 'c': [cx, cy], 'dev': [round(X0, 1), round(Y0, 1)], 'arms': [[ar['chain'], round(ar['s'], 3), ar['dir'], ar['kind']] for ar in arms],
                'skipFrac': round(float((skip & inR).sum()) / max(1, int(inR.sum())), 3), 'stubs': stubs,
                'longest_w': stubs[0]['len_w'] if stubs else 0.0, 'nOverAll': nOverAll})

onscreen = [r for r in res]
over = [r for r in res if r['longest_w'] > a.thr]
nst = sum(1 for r in res for s_ in r['stubs'] if s_['len_w'] > a.thr)
longest = max([r['longest_w'] for r in res] + [0])
nIn = sum(1 for r in res for s_ in r['stubs'] if s_['len_w'] > a.thr and not s_['xing'])
lIn = max([s_['len_w'] for r in res for s_ in r['stubs'] if not s_['xing']] + [0])
print(f"{cap}: px/world {pxw:.3f} h {h} W {Wb} inkLv {inkLv} fillLv {fillLv}  3-way junctions {len(res)}  stubs>{a.thr}w {nst} (at {len(over)} junctions)  longest {longest:.3f} w  | away from crossings: {nIn}, longest {lIn:.3f} w")
for r in sorted(res, key=lambda r: -r['longest_w'])[:40]:
    if r['longest_w'] <= 0.05: break
    print(f"  {r['j']:>6} dev {r['dev'][0]:7.1f},{r['dev'][1]:7.1f} skip {r['skipFrac']:.2f}  " + "  ".join(f"{s_['len_w']:.3f}w@{s_['tip'][0]},{s_['tip'][1]}{'D' if s_['detached'] else ''}" for s_ in r['stubs'][:4] if s_['len_w'] > 0.05))
if a.json:
    Path(a.json).write_text(json.dumps({'cap': str(cap), 'pxw': pxw, 'h': h, 'W': Wb, 'n': len(res), 'nStubs': nst, 'longest_w': longest, 'junctions': res}, indent=1))
if a.crops:
    cd = Path(a.crops); cd.mkdir(parents=True, exist_ok=True)
    img = Image.open(cap / a.png).convert('RGB')
    for r in sorted(res, key=lambda r: -r['longest_w']):
        if r['longest_w'] <= a.thr: break
        X0, Y0 = r['dev']; hw = 60
        cr = img.crop((int(X0 - hw), int(Y0 - hw), int(X0 + hw), int(Y0 + hw))).resize((480, 480), Image.NEAREST)
        cr.save(cd / f"{r['j']}_{r['longest_w']:.2f}.png")
