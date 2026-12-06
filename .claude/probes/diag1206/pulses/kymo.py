"""diag1206 lane E: reduce strips.mjs captures (one stand, today + gf) to strips and numbers.
  python kymo.py <todayDir> <gfDir|-> <outDir> <stand>
Sites: the head, behind-you and beyond-head 3-arm junctions, a 4-arm junction, a crossing on a lit arm.
Per site and renderer:
  strip_<stand>_<site>.png  two rows (today, gf), 8 frames (every other of 16 phases), x3 of a ~4 world crop
  big_<stand>_<site>_<rp>.png  one frame x8 (the crest at the joint)
Numbers (table to stdout, one line per site x renderer x path):
  crest track along each path (parent arm -> joint -> child arm): crest arc per phase, its speed per segment
  (world/s; asked 1.6), the light's level at the joint vs 0.6 world either side (the dip or step), arrival
  order on sibling arms (phase lag), and inside the junction disc the largest neighbour-pixel jump of the pulse
  light (frame - base) against the same measure on a plain arm stretch (a seam reads far above the arm's).
"""
import json, sys, math, os
import numpy as np
from PIL import Image

TD, GD, OUT, STAND = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4]
os.makedirs(OUT, exist_ok=True)
DSF = 2


def load(d):
    if d == '-' or not os.path.exists(os.path.join(d, 'meta.json')):
        return None
    m = json.load(open(os.path.join(d, 'meta.json')))
    base = np.asarray(Image.open(os.path.join(d, 'base.png')).convert('RGB')).astype(np.float32)
    fr = [np.asarray(Image.open(os.path.join(d, f'f{k}.png')).convert('RGB')).astype(np.float32) for k in range(m['nf'])]
    return m, base, fr


T = load(TD)
G = load(GD)
m = T[0]
sc = m['scene']
items = sc['items']
ppw = sc['pxPerWorld']
polys = {p['eid']: np.array(p['pts'], dtype=np.float64) for p in m['polys']}
vs = sc['vs']
head = sc['head']
byEdge = {it['edge']: it for it in items}


def lum(img):
    return img[..., 0] * 0.299 + img[..., 1] * 0.587 + img[..., 2] * 0.114


def arm_pts(it, from_v):
    """points along item's run starting at vertex from_v (CSS px), and cumulative arc (world)."""
    P = polys[it['edge']]
    # frac 0 is ctrlA; atA means near is at A
    near_at_start = it['atA']
    start_is_near = (from_v == it['near'])
    pts = P if (near_at_start == start_is_near) else P[::-1]
    seg = np.r_[0, np.cumsum(np.hypot(*np.diff(pts, axis=0).T))] / ppw
    return pts, seg


def resample(pts, seg, step, upto):
    s = np.arange(0, min(upto, seg[-1]) + 1e-9, step)
    x = np.interp(s, seg, pts[:, 0]); y = np.interp(s, seg, pts[:, 1])
    return s, np.c_[x, y]


def sample_line(lumd, xy):
    """max of frame-base luminance over a 5x5 device-px patch at each point."""
    H, W = lumd.shape
    out = []
    for x, y in xy:
        X, Y = int(round(x * DSF)), int(round(y * DSF))
        if X < 3 or Y < 3 or X >= W - 3 or Y >= H - 3:
            out.append(np.nan); continue
        out.append(float(lumd[Y - 2:Y + 3, X - 2:X + 3].max()))
    return np.array(out)


# ---- sites
children = {}
for it in items:
    children.setdefault(it['near'], []).append(it)
sites = []
# head
sites.append(('head', head, None, children.get(head, [])))
cands = []
for v, ch in children.items():
    if v == head:
        continue
    par = byEdge.get(ch[0]['parent'])
    if par is None:
        continue
    lit = 1 + len(ch)
    cands.append((lit, ch[0]['inward'], ch[0]['dist0'], v, par, ch))
cands.sort(key=lambda c: c[2])
got = set()
for lit, inward, d0, v, par, ch in cands:
    key = (lit, inward)
    if key in got:
        continue
    got.add(key)
    sites.append((f'j{lit}{"in" if inward else "out"}', v, par, ch))
# crossing: on the nearest outward (else any) lit arm, the first intersection with another run, away from its ends
def seg_inter(p1, p2, q1, q2):
    d = (p2[0] - p1[0]) * (q2[1] - q1[1]) - (p2[1] - p1[1]) * (q2[0] - q1[0])
    if abs(d) < 1e-9:
        return None
    t = ((q1[0] - p1[0]) * (q2[1] - q1[1]) - (q1[1] - p1[1]) * (q2[0] - q1[0])) / d
    u = ((q1[0] - p1[0]) * (p2[1] - p1[1]) - (q1[1] - p1[1]) * (p2[0] - p1[0])) / d
    return t if 0 <= t <= 1 and 0 <= u <= 1 else None


cross = None
for it in sorted(items, key=lambda i: (i['inward'], i['dist0'])):
    pts, seg = arm_pts(it, it['near'])
    best = None
    for eid, Q in polys.items():
        if eid == it['edge']:
            continue
        for i in range(len(pts) - 1):
            if seg[i] < 0.8 or seg[-1] - seg[i + 1] < 0.8:
                continue
            for j in range(len(Q) - 1):
                t = seg_inter(pts[i], pts[i + 1], Q[j], Q[j + 1])
                if t is not None:
                    s = seg[i] + t * (seg[i + 1] - seg[i])
                    if best is None or s < best[0]:
                        best = (s, eid, pts[i] + t * (pts[i + 1] - pts[i]))
    if best:
        cross = (it, best)
        break
if cross:
    sites.append(('cross', None, None, [cross[0]]))
# TWO="<vertex>:<edge>" (K1201): the joint at a two-ended arm's ridge end; paths from the arm arriving there into
# each lit arm leaving it, the two-ended arm included (twoscan.mjs finds the state, strips.mjs seq: plays it)
if os.environ.get('TWO'):
    tv, te = os.environ['TWO'].split(':')
    tit = byEdge[int(te)]
    tch = [i for i in children.get(tv, []) if i['edge'] != int(te)]
    tpar = next((i for i in items if i['far'] == tv and i['edge'] != int(te)), None)
    sites = [s for s in sites if s[0] == 'head'] + [('two', tv, tpar, [tit] + tch)]
    print('TWO site', tv, 'parent', tpar and tpar['edge'], 'arms', [i['edge'] for i in [tit] + tch])

# ---- per site paths: list of (name, arcs, xy) with arc 0 at the joint, negative on the parent arm
REACH = 2.6
STEP = 0.04


def site_paths(name, v, par, ch):
    paths = []
    if name == 'cross':
        it, (s0, eid, pt) = ch[0], cross[1]
        pts, seg = arm_pts(it, it['near'])
        s, xy = resample(pts, seg, STEP, seg[-1])
        sel = (s > s0 - REACH) & (s < s0 + REACH)
        paths.append((f'e{it["edge"]}x{eid}', s[sel] - s0, xy[sel]))
        return paths, pt
    centre = np.array([vs[v]['x'], vs[v]['y']])
    if par is not None:
        pp, ps = arm_pts(par, v)
        s_in, xy_in = resample(pp, ps, STEP, REACH)
    else:
        s_in, xy_in = None, None
    for c in ch:
        cp, cs = arm_pts(c, v)
        s_out, xy_out = resample(cp, cs, STEP, REACH)
        if s_in is not None:
            arcs = np.r_[-s_in[::-1], s_out[1:]]
            xy = np.r_[xy_in[::-1], xy_out[1:]]
        else:
            arcs, xy = s_out, xy_out
        paths.append((f'e{par["edge"] if par else "-"}>e{c["edge"]}', arcs, xy))
    return paths, centre


def crest_track(R, arcs, xy):
    m_, base, fr = R
    lb = lum(base)
    # NORM=1: the light's whitening weight, not its luminance step. kComposePaint mixes the thread's colour toward
    # white by K_BAND * v, so the step is (255 - base) * w: dividing by the headroom takes out the base colour
    # (a gold traveled arm against an untraveled one; a fan's blended colour) - first order (shading ignored).
    norm = os.environ.get('NORM') == '1'
    hd = np.maximum(255.0 - lb, 25.0) / 100.0
    K = []
    for f in fr:
        K.append(sample_line((lum(f) - lb) / hd if norm else lum(f) - lb, xy))
    return np.array(K)  # [phase, arc]


def analyse(R, label, paths, centre):
    rows = []
    m_, base, fr = R
    nf = len(fr)
    period = m_['period']
    dt = period / nf
    lb = lum(base)
    for pname, arcs, xy in paths:
        K = crest_track(R, arcs, xy)
        ok = ~np.isnan(K).any(axis=0)
        # crest per phase: argmax over arc
        cr = []
        for k in range(nf):
            row = np.where(ok, K[k], -1)
            cr.append(arcs[int(np.argmax(row))])
        cr = np.array(cr)
        # speed: unwrap jumps by the spacing (a new crest enters)
        sp = np.diff(cr) / dt
        good = np.abs(np.diff(cr)) < 1.0
        spd = sp[good]
        # light level at the joint vs 0.6 world either side, at the phase the crest is nearest the joint
        kj = int(np.argmin(np.abs(cr)))
        def at(a):
            i = int(np.argmin(np.abs(arcs - a)))
            return K[kj, i]
        lv = (at(-0.6), at(-0.25), at(0.0), at(0.25), at(0.6))
        # step: the largest jump in the light between neighbouring samples within 0.5 world of the joint, all phases
        near = np.abs(arcs) < 0.5
        far = (np.abs(arcs) > 1.0) & (np.abs(arcs) < 2.4)
        dK = np.abs(np.diff(K, axis=1))
        dn = np.nanmax(dK[:, near[1:] & near[:-1]]) if (near[1:] & near[:-1]).any() else np.nan
        df = np.nanmax(dK[:, far[1:] & far[:-1]]) if (far[1:] & far[:-1]).any() else np.nan
        # peak brightness of the crest on each side
        pk_in = np.nanmax(K[:, (arcs < -0.6) & ok]) if ((arcs < -0.6) & ok).any() else np.nan
        pk_j = np.nanmax(K[:, (np.abs(arcs) < 0.3) & ok]) if ((np.abs(arcs) < 0.3) & ok).any() else np.nan
        pk_out = np.nanmax(K[:, (arcs > 0.6) & ok]) if ((arcs > 0.6) & ok).any() else np.nan
        rows.append(dict(rp=label, path=pname, crest=[round(float(c), 2) for c in cr],
                         speed_med=round(float(np.median(spd)), 2) if len(spd) else None,
                         speed_rng=(round(float(spd.min()), 2), round(float(spd.max()), 2)) if len(spd) else None,
                         joint_lv=[round(float(x), 1) for x in lv], jump_near=round(float(dn), 1), jump_arm=round(float(df), 1),
                         pk=(round(float(pk_in), 1), round(float(pk_j), 1), round(float(pk_out), 1))))
    # seam measure inside the junction disc (radius 0.9 world) vs a ring 1.6-2.4 world out, over all phases:
    # the 99th percentile of the neighbour-pixel jump of the pulse light (frame - base luminance)
    cx, cy = centre * DSF
    H, W = lb.shape
    r0 = int(2.6 * ppw * DSF)
    x0, x1, y0, y1 = max(0, int(cx) - r0), min(W, int(cx) + r0), max(0, int(cy) - r0), min(H, int(cy) + r0)
    yy, xx = np.mgrid[y0:y1, x0:x1]
    rr = np.hypot(xx - cx, yy - cy) / (ppw * DSF)
    disc = rr < 0.9
    ring = (rr > 1.6) & (rr < 2.4)
    js, jr = [], []
    for f in fr:
        L = lum(f)[y0:y1, x0:x1] - lb[y0:y1, x0:x1]
        L = np.clip(L, 0, None)
        g = np.maximum(np.abs(np.diff(L, axis=0))[:, :-1], np.abs(np.diff(L, axis=1))[:-1, :])
        lit = L[:-1, :-1] > 8
        dm = disc[:-1, :-1] & lit
        rm = ring[:-1, :-1] & lit
        if dm.sum() > 20:
            js.append(np.percentile(g[dm], 99))
        if rm.sum() > 20:
            jr.append(np.percentile(g[rm], 99))
    seam = (round(float(np.max(js)), 1) if js else None, round(float(np.max(jr)), 1) if jr else None)
    return rows, seam


SPEED, SPACING = 1.6, 2.5


def traj(R, arcs, xy):
    """Follow the crest at the asked constant speed through the joint: fit the travel direction and phase on the
    arm stretches only (|arc| >= 0.9), then read, along that line, the light (max within 0.15 world of the
    predicted crest) and where the local crest really is (lag, world, + = ahead in the travel direction).
    Returns the kymograph and per-arc bins of (B % of the arm's level, lag)."""
    m_, base, fr = R
    nf = len(fr)
    dt = m_['period'] / nf
    K = crest_track(R, arcs, xy)
    ok = ~np.isnan(K).any(axis=0)
    Kz = np.where(ok, K, 0.0)
    arm = ok & (np.abs(arcs) >= 0.9)
    best = (-1, 1, 0.0)
    for sgn in (1, -1):
        for a0 in np.arange(0, SPACING, 0.02):
            tot = 0.0
            for k in range(nf):
                c = a0 + sgn * SPEED * k * dt
                d = np.abs(((arcs - c + SPACING / 2) % SPACING) - SPACING / 2)
                sel = arm & (d < 0.1)
                if sel.any():
                    tot += Kz[k][sel].max()
            if tot > best[0]:
                best = (tot, sgn, a0)
    _, sgn, a0 = best
    pts = []
    for k in range(nf):
        c0 = a0 + sgn * SPEED * k * dt
        for j in range(-4, 5):
            c = c0 + j * SPACING
            if c < arcs[0] - 0.2 or c > arcs[-1] + 0.2:
                continue
            d = arcs - c
            w1 = ok & (np.abs(d) < 0.15)
            w2 = ok & (np.abs(d) < 0.35)
            if not w1.any():
                continue
            B = Kz[k][w1].max()
            i2 = np.where(w2)[0]
            pos = arcs[i2[int(np.argmax(Kz[k][i2]))]]
            pts.append((c, B, (pos - c) * sgn))
    pts = np.array(pts)
    # each side against its own arm's level (arms differ in colour, so in how much the light lifts luminance);
    # the joint itself against the mean of the two
    def lvl(lo, hi):
        s = pts[(pts[:, 0] >= lo) & (pts[:, 0] <= hi), 1]
        return float(np.median(s)) if len(s) else np.nan
    armP, armC = lvl(-2.4, -1.0), lvl(1.0, 2.4)
    armB = np.nanmean([armP, armC])
    # raw levels per bin (with NORM=1: the whitening weight in %); the ratio is to the two arms' mean
    ref = lambda a: armB
    bins = {}
    for a in (-0.9, -0.6, -0.3, 0.0, 0.3, 0.6, 0.9):
        sel = np.abs(pts[:, 0] - a) <= 0.08
        if sel.any():
            bins[a] = (round(float(pts[sel, 1].mean()), 1), round(float(pts[sel, 2].mean()), 2))
    near = pts[np.abs(pts[:, 0]) <= 0.7]
    if len(near) and not np.isnan(armB):
        rel = np.array([b / ref(a) for a, b in near[:, :2]])
        mn = (round(100 * rel.min()), round(float(near[rel.argmin(), 0]), 2), round(100 * rel.max()), round(float(near[rel.argmax(), 0]), 2))
    else:
        mn = None
    # the phase whose predicted crest copy is nearest the joint
    kj = int(np.argmin([min(abs(a0 + sgn * SPEED * k * dt + j * SPACING) for j in range(-4, 5)) for k in range(nf)]))
    return dict(sgn=sgn, a0=round(float(a0), 2), armB=round(float(armB), 1), bins=bins, min=mn, kj=kj), K, ok


def kymo_img(Ks, arcs):
    """Rows: phases (x6 tall), columns: arc samples (x2); levels 0..120 -> 0..255; red column at the joint."""
    tiles = []
    for K, ok in Ks:
        img = np.clip(np.where(ok, K, 0) / 120.0 * 255, 0, 255).astype(np.uint8)
        img = np.repeat(np.repeat(img, 6, axis=0), 2, axis=1)
        rgb = np.stack([img] * 3, -1)
        j = int(np.argmin(np.abs(arcs))) * 2
        rgb[:, j:j + 2] = (rgb[:, j:j + 2] * 0.4 + np.array([255, 0, 0]) * 0.6).astype(np.uint8)
        tiles.append(rgb)
        tiles.append(np.full((4, rgb.shape[1], 3), (255, 0, 255), np.uint8))
    return np.concatenate(tiles[:-1], 0)


def crop(img, centre, half, scale):
    cx, cy = centre * DSF
    h = int(half * DSF)
    x0, y0 = int(cx) - h, int(cy) - h
    im = Image.fromarray(img.astype(np.uint8)).crop((x0, y0, x0 + 2 * h, y0 + 2 * h))
    return im.resize((2 * h * scale // DSF, 2 * h * scale // DSF), Image.NEAREST)


res = {}
for name, v, par, ch in sites:
    paths, centre = site_paths(name, v, par, ch)
    for R, label in ((T, 'today'), (G, 'gf')):
        if R is None:
            continue
        rows, seam = analyse(R, label, paths, centre)
        res[(name, label)] = (rows, seam)
        for r in rows:
            print(f"{STAND} {name:8s} {v or '-':10s} {label:5s} {r['path']:14s} speed {r['speed_med']} rng {r['speed_rng']} "
                  f"jointLv {r['joint_lv']} jump near/arm {r['jump_near']}/{r['jump_arm']} pk in/j/out {r['pk']}")
        print(f"{STAND} {name:8s} {v or '-':10s} {label:5s} SEAM disc/ring p99 {seam}")
        for r in rows:
            print(f"{STAND} {name:8s} {label:5s} {r['path']:14s} crest {r['crest']}")
    # constant-speed trajectories through the joint, and the kymographs (rows: path x renderer)
    kys = []
    for pname, arcs, xy in paths:
        for R, label in ((T, 'today'), (G, 'gf')):
            if R is None:
                continue
            tr, K, ok = traj(R, arcs, xy)
            res[(name, label, pname)] = tr
            print(f"TRAJ {STAND} {name:6s} {label:5s} {pname:12s} dir {tr['sgn']:+d} a0 {tr['a0']} arm {tr['armB']} "
                  f"min%@,max%@ {tr['min']} B%/lag {tr['bins']}")
            kys.append((K, ok))
        Image.fromarray(kymo_img(kys[-2 if G is not None and T is not None else -1:], arcs)).save(
            os.path.join(OUT, f'kymo_{STAND}_{name}_{pname.replace(">", "-")}.png'))
    # strips: 8 frames x3, rows today / gf
    half = 2.0 * ppw  # CSS px: a 4 world crop
    tiles = []
    for R in (T, G):
        if R is None:
            continue
        tiles.append([crop(R[2][k], centre, half, 3) for k in range(0, len(R[2]), 2)])
    tw, th = tiles[0][0].size
    sheet = Image.new('RGB', (tw * len(tiles[0]) + 4 * (len(tiles[0]) - 1), th * len(tiles) + 4 * (len(tiles) - 1)), (255, 0, 255))
    for r, row in enumerate(tiles):
        for c, t in enumerate(row):
            sheet.paste(t, (c * (tw + 4), r * (th + 4)))
    sheet.save(os.path.join(OUT, f'strip_{STAND}_{name}.png'))
    # x8 close-up of the joint at the phase the crest is nearest it (first path), each renderer
    for R, label in ((T, 'today'), (G, 'gf')):
        if R is None or (name, label) not in res:
            continue
        k = res[(name, label, paths[0][0])]['kj']
        crop(R[2][k], centre, 1.4 * ppw, 8).save(os.path.join(OUT, f'big_{STAND}_{name}_{label}_f{k}.png'))
print('sites', [(s[0], s[1]) for s in sites], 'cross', (cross[0]['edge'], cross[1][1], round(cross[1][0], 2)) if cross else None)
