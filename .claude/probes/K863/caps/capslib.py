"""K931 s1: shared pieces for the capitals' tracer, audit and sheets.

Units: font units (fu) in the glyph's own frame (x from the capital's origin, y up from the baseline) unless a name
says u (template units, 0.24 u per fu: the lowercase template's scale, x-height 500 fu = 120 u).
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np  # noqa: E402
from scipy import ndimage  # noqa: E402
from scipy.sparse import coo_matrix  # noqa: E402
from scipy.sparse.csgraph import dijkstra  # noqa: E402
from scipy.spatial import cKDTree  # noqa: E402
from k863lib import Font, Raster, skeleton, arclen, resample  # noqa: E402,F401

CAPS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ"
U = 0.24          # u per fu
S = 2.0           # raster px per fu
WGHT = 100        # the centreline reference weight (the lowercase's)
# exit classes, from the connector glyph the font puts after the word-initial capital (survey_caps.py):
# cnct.cnt_n_n -> leaves like n (baseline, rising), cnct.cnt_C_n -> like c, cnct.cnt_G_n -> like g (descender loop)
EXIT_CLASS = {"A": "n", "I": "n", "K": "n", "L": "n", "M": "n", "N": "n", "Q": "n", "R": "n", "U": "n", "X": "n",
              "C": "c", "E": "c", "J": "g", "Y": "g", "Z": "g"}
# the lowercase stand-in whose exit the capital's matches (its in-word form shapes the next letter the same way)
STANDIN = {"n": "n", "c": "c", "g": "g"}


def shaped(font, X):
    """Glyphs of X as a word's first letter before 'nn': [capital, connector or None]."""
    sh = font.shape(X + "nn", WGHT)
    cap = sh[0]
    conn = sh[1] if sh[1]["name"].startswith("cnct") else None
    return cap, conn, sh


def glyph_polys(font, g, dx=0.0):
    return [p + np.array([g["x"] + dx, g["y"]]) for p in font.polys(g["name"], WGHT)]


class Skel:
    """The wght-100 ink of a capital (and its connector) as a skeleton pixel graph."""

    def __init__(self, font, X, with_conn=True, pad=30):
        cap, conn, sh = shaped(font, X)
        self.cap, self.conn, self.sh = cap, conn, sh
        self.polys_cap = glyph_polys(font, cap)
        self.polys_conn = glyph_polys(font, conn) if (conn is not None and with_conn) else []
        allp = [self.polys_cap] + ([self.polys_conn] if self.polys_conn else [])
        self.R = Raster(allp, S=S, pad=pad)
        self.ink = self.R.ink
        self.sk = skeleton(self.ink)
        self.edt = ndimage.distance_transform_edt(self.ink) / S   # fu to the ink edge
        rr, cc = np.nonzero(self.sk)
        self.rc = np.stack([rr, cc], -1)
        self.fu = self.R.to_fu(np.stack([cc, rr], -1).astype(float))
        idx = -np.ones(self.sk.shape, int)
        idx[rr, cc] = np.arange(len(rr))
        a, b, w = [], [], []
        H, W = self.sk.shape
        for dr, dc in ((0, 1), (1, -1), (1, 0), (1, 1)):
            r2, c2 = rr + dr, cc + dc
            ok = (r2 >= 0) & (r2 < H) & (c2 >= 0) & (c2 < W)
            ok[ok] = self.sk[r2[ok], c2[ok]]
            a.append(idx[rr[ok], cc[ok]])
            b.append(idx[r2[ok], c2[ok]])
            w.append(np.full(ok.sum(), math.hypot(dr, dc)))
        a, b, w = np.concatenate(a), np.concatenate(b), np.concatenate(w)
        n = len(rr)
        self.G = coo_matrix((w, (a, b)), shape=(n, n)).tocsr()
        self.Gs = (self.G + self.G.T).tocsr()
        self.deg = np.diff(self.Gs.indptr)
        self.tree = cKDTree(self.fu)

    def nodes(self):
        """(ends, junctions) as fu points; junction pixels clustered."""
        ends = self.fu[self.deg == 1]
        jp = self.deg >= 3
        js = []
        if jp.any():
            pts = self.fu[jp]
            used = np.zeros(len(pts), bool)
            for i in range(len(pts)):
                if used[i]:
                    continue
                d = np.linalg.norm(pts - pts[i], axis=1)
                m = (d < 6) & ~used
                used |= m
                js.append(pts[m].mean(0))
        return ends, np.array(js)

    def half_width(self, p):
        q = self.R.to_px(np.asarray(p, float))
        c = int(min(self.R.W - 1, max(0, round(q[0]))))
        r = int(min(self.R.H - 1, max(0, round(q[1]))))
        return float(self.edt[r, c])

    def snap(self, xy):
        d, i = self.tree.query(xy)
        return int(i), float(d)

    def leg(self, i, j, avoid=None):
        if i == j:
            return [i]
        G = self.Gs
        dist, pred = dijkstra(G, directed=False, indices=i, return_predecessors=True)
        if not np.isfinite(dist[j]):
            return None
        path = [j]
        while path[-1] != i:
            path.append(int(pred[path[-1]]))
        return path[::-1]

    def route(self, wps):
        """Waypoints [(x, y[, 'c'])] -> fu polyline over skeleton pixels, cusp indices, snap distances."""
        ids, snaps = [], []
        for wp in wps:
            i, d = self.snap(wp[:2])
            ids.append(i)
            snaps.append(d)
        path, cusp_at = [ids[0]], []
        for k in range(1, len(ids)):
            lg = self.leg(ids[k - 1], ids[k])
            if lg is None:
                raise RuntimeError(f"waypoints {wps[k-1]} -> {wps[k]} are not connected")
            path.extend(lg[1:])
            if len(wps[k]) > 2 and wps[k][2] == "c":
                cusp_at.append(len(path) - 1)
        return self.fu[path], cusp_at, snaps

    def tip(self, p_end, p_prev, max_fu=40.0, frac=0.9):
        """Extend a skeleton end out to the centre of the stroke's round tip: the last point, going outward, where
        the ink is still at least frac x the stroke's half-width deep (past it the round cap closes in)."""
        d = np.asarray(p_end, float) - np.asarray(p_prev, float)
        n = np.linalg.norm(d)
        if n < 1e-9:
            return None
        d /= n
        h0 = max(self.half_width(p_end), self.half_width(p_prev))
        best, s = None, 0.5
        while s <= max_fu:
            q = np.asarray(p_end, float) + d * s
            if self.half_width(q) < max(frac * h0, 1.0):
                break
            best = q
            s += 0.5
        return best


# ------------------------------------------------------------------ cubic Bezier helpers

def bez_pt(b, t):
    t = np.asarray(t, float)[..., None]
    p0, p1, p2, p3 = (np.asarray(v, float) for v in b)
    return (1 - t) ** 3 * p0 + 3 * (1 - t) ** 2 * t * p1 + 3 * (1 - t) * t ** 2 * p2 + t ** 3 * p3


def bez_d1(b, t):
    t = np.asarray(t, float)[..., None]
    p0, p1, p2, p3 = (np.asarray(v, float) for v in b)
    return 3 * (1 - t) ** 2 * (p1 - p0) + 6 * (1 - t) * t * (p2 - p1) + 3 * t ** 2 * (p3 - p2)


def bez_d2(b, t):
    t = np.asarray(t, float)[..., None]
    p0, p1, p2, p3 = (np.asarray(v, float) for v in b)
    return 6 * (1 - t) * (p2 - 2 * p1 + p0) + 6 * t * (p3 - 2 * p2 + p1)


def sample_path(bzs, n=40):
    """Dense samples of a cubic chain: points, unit tangents, signed curvature, arc length, segment index."""
    P, T, K, seg = [], [], [], []
    for i, b in enumerate(bzs):
        t = np.linspace(0, 1, n + 1)[(0 if i == 0 else 1):]
        p, d1, d2 = bez_pt(b, t), bez_d1(b, t), bez_d2(b, t)
        sp = np.maximum(np.linalg.norm(d1, axis=1), 1e-12)
        k = (d1[:, 0] * d2[:, 1] - d1[:, 1] * d2[:, 0]) / sp ** 3
        P.append(p)
        T.append(d1 / sp[:, None])
        K.append(k)
        seg.append(np.full(len(t), i))
    P, T, K, seg = np.vstack(P), np.vstack(T), np.concatenate(K), np.concatenate(seg)
    s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))])
    return P, T, K, s, seg


def parse_d(d):
    """'M x,y C x,y x,y x,y ...' (absolute, the template's form) -> list of cubic Beziers [(p0,p1,p2,p3)]."""
    tok = d.replace(",", " ").split()
    i, cur, out = 0, None, []
    cmd = None
    while i < len(tok):
        if tok[i] in ("M", "C", "L"):
            cmd = tok[i]
            i += 1
            continue
        if cmd == "M":
            cur = np.array([float(tok[i]), float(tok[i + 1])])
            i += 2
        elif cmd == "C":
            p1 = np.array([float(tok[i]), float(tok[i + 1])])
            p2 = np.array([float(tok[i + 2]), float(tok[i + 3])])
            p3 = np.array([float(tok[i + 4]), float(tok[i + 5])])
            out.append((cur, p1, p2, p3))
            cur = p3
            i += 6
        elif cmd == "L":
            p3 = np.array([float(tok[i]), float(tok[i + 1])])
            out.append((cur, cur + (p3 - cur) / 3, cur + 2 * (p3 - cur) / 3, p3))
            cur = p3
            i += 2
        else:
            raise ValueError(f"unsupported path token {tok[i]}")
    return out


# ------------------------------------------------------------------ the one join rule (K1112) for leads and joins

def qcurve(c, n=300):
    """A connector's samples: points, speed, signed curvature, arc length (the generator's curve())."""
    t = np.linspace(0.0, 1.0, n)
    P = np.stack([sum(ci[d] * t ** i for i, ci in enumerate(c)) for d in (0, 1)], 1)
    D1 = np.stack([sum(i * ci[d] * t ** (i - 1) for i, ci in enumerate(c) if i >= 1) for d in (0, 1)], 1)
    D2 = np.stack([sum(i * (i - 1) * ci[d] * t ** (i - 2) for i, ci in enumerate(c) if i >= 2) for d in (0, 1)], 1)
    sp = np.linalg.norm(D1, axis=1)
    k = (D1[:, 0] * D2[:, 1] - D1[:, 1] * D2[:, 0]) / np.maximum(sp, 1e-12) ** 3
    s = np.concatenate([[0.0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))])
    return P, sp, k, s


def rot90(v):
    return np.array([-v[1], v[0]])


def quintic_coeffs(P0, T0, k0, P1, T1, k1, a0, a1, b0=0.0, b1=0.0):
    """k886lib.quintic_coeffs (copied: k886lib imports the old tracers): the G2 quintic Hermite's monomial
    coefficients c[0..5] from frame (P0, T0, k0) to (P1, T1, k1)."""
    P0, P1, T0, T1 = (np.asarray(v, float) for v in (P0, P1, T0, T1))
    L = max(float(np.linalg.norm(P1 - P0)), 1e-6)
    v0, v1 = a0 * L, a1 * L
    V0, V1 = v0 * T0, v1 * T1
    A0 = v0 * v0 * k0 * rot90(T0) + b0 * L * T0
    A1 = v1 * v1 * k1 * rot90(T1) + b1 * L * T1
    c0, c1, c2 = P0, V0, 0.5 * A0
    M = np.array([[1, 1, 1], [3, 4, 5], [6, 12, 20]], float)
    rhs = np.stack([P1 - c0 - c1 - c2, V1 - c1 - 2 * c2, A1 - 2 * c2])
    c345 = np.linalg.solve(M, rhs)
    return [c0, c1, c2, c345[0], c345[1], c345[2]]


def connector(fL, fR, prm):
    a0, a1, b0, b1 = prm
    return quintic_coeffs(fL[0], fL[1], fL[2], fR[0], fR[1], fR[2], a0, a1, b0, b1)


class _KL:
    connector = staticmethod(connector)


def fair_join(fx, fT, n=300, starts=None, maxiter=2500, avoid=None):
    """The fairest G2 quintic from frame fx to frame fT ((P, T, k) in fu), by the generator's fit_prm cost
    (int (dk/ds)^2 ds x S^3 plus its penalties). avoid = (letter samples, clearance r, near): a lead keeps its
    centreline r clear of the letter except within `near` of its end (the attachment). Returns (coeffs, prm, cost)."""
    from scipy.optimize import minimize
    KL = _KL
    max_sc = int(fx[2] < -1e-6) + int(fT[2] < -1e-6)

    def cost(x):
        a0, a1, b0, b1 = x
        if a0 <= 0.05 or a1 <= 0.05:
            return 1e9
        c = KL.connector(fx, fT, tuple(float(v) for v in x))
        P, sp, k, s = qcurve(c, n)
        dk = np.diff(k)
        ds = np.maximum(np.diff(s), 1e-9)
        S_ = s[-1]
        E = float(np.sum(dk * dk / ds)) * S_ ** 3
        pen = 1e4 * (max(0.0, 0.15 - a0) + max(0.0, 0.15 - a1) + max(0.0, a0 - 3.0) + max(0.0, a1 - 3.0))
        kk = k[3:-3]
        sg = np.sign(kk[np.abs(kk) > 1e-6])
        sc = int(np.sum(sg[1:] != sg[:-1])) if len(sg) > 1 else 0
        pen += 1e3 * max(0, sc - max_sc)
        if sp.min() < 0.02 * S_:
            pen += 1e4
        if avoid is not None:
            pen += 1e5 * lead_overlap(P, avoid)
        return E + pen

    best = None
    for s0 in (starts or ([0.5, 0.5, 0.0, 0.0], [0.8, 0.8, 0.0, 0.0], [1.0, 1.0, 0.0, 0.0], [0.4, 1.0, 0.5, -0.5],
                          [1.2, 0.6, -0.5, 0.5], [1.5, 1.5, 0.0, 0.0])):
        r = minimize(cost, np.asarray(s0, float), method="Nelder-Mead",
                     options=dict(maxiter=maxiter, xatol=1e-5, fatol=1e-7))
        if best is None or r.fun < best.fun:
            best = r
    prm = tuple(float(v) for v in best.x)
    return KL.connector(fx, fT, prm), prm, float(best.fun)


# ------------------------------------------------------------------ capital entries (Levi 2026-10-27, "Capitals, later")
# A capital declares where an entry may attach (stroke 1's start) and the directions a lead may arrive from: a cone
# per mode. The lead's arrival must lie in the cone. If the stroke's own first tangent lies in it the entry is smooth
# (G2: the lead arrives along it with its curvature); otherwise it is a cusp, the lead arriving in the cone at an
# angle that turns at least 120 deg into the stroke (C2's bound), the generator picking the fairest such arrival.
ENTRY_CONES = {"below": (0.0, 180.0), "above": (-180.0, 0.0)}   # heading upward / heading downward
CUSP_MIN_TURN = 120.0
CAP_TOP_FU = 243.8 / U          # the wght-100 outline's cap top, the cap-height guide
LEAD_DX_U = 70.0                # test leads start 70 u left of the letter's leftmost point
LEAD_DX_OPTS = (70.0, 40.0, 110.0, 160.0)   # ... or at these: the entry may come from nearer or further (E2)
LEAD_ABOVE_U = 30.0             # the from-above lead starts 30 u over the cap height


def ang(v):
    return math.degrees(math.atan2(v[1], v[0]))


def turn_deg(a_deg, T):
    d = np.array([math.cos(math.radians(a_deg)), math.sin(math.radians(a_deg))])
    T = np.asarray(T, float) / np.linalg.norm(T)
    return math.degrees(math.acos(max(-1.0, min(1.0, float(d @ T)))))


def cusp_arc(T0, cone):
    """The arrivals in the cone that turn at least CUSP_MIN_TURN from T0 (a cusp entry), as (lo, hi) or (None, None)."""
    lo, hi = cone
    ok = [a for a in np.arange(lo, hi + 0.01, 1.0) if turn_deg(a, T0) >= CUSP_MIN_TURN]
    return (float(min(ok)), float(max(ok))) if ok else (None, None)


def entry_mode(T0, cone):
    """(kind, arrive_lo, arrive_hi): smooth if T0 lies in the cone, else the cusp arrivals' arc, else none."""
    lo, hi = cone
    a0 = ang(T0)
    if lo <= a0 <= hi:
        return "smooth", a0, a0
    ok = [a for a in np.arange(lo, hi + 0.01, 1.0) if turn_deg(a, T0) >= CUSP_MIN_TURN]
    if not ok:
        return "none", None, None
    return "cusp", float(min(ok)), float(max(ok))


def lead_start(mode, xmin_fu, dx_u=None):
    x0 = xmin_fu - (LEAD_DX_U if dx_u is None else dx_u) / U
    if mode == "below":
        return (np.array([x0, 0.0]), np.array([math.cos(math.radians(30)), math.sin(math.radians(30))]), 0.0)
    return (np.array([x0, CAP_TOP_FU + LEAD_ABOVE_U / U]),
            np.array([math.cos(math.radians(-30)), math.sin(math.radians(-30))]), 0.0)


def lead_overlap(P, avoid):
    """Mean squared shortfall of a lead's clearance (0 = clear everywhere it must be)."""
    tree, r, near = avoid
    m = np.linalg.norm(P - P[-1], axis=1) > near
    if not m.any():
        return 0.0
    d = tree.query(P[m])[0]
    return float(np.mean(np.clip((r - d) / r, 0.0, None) ** 2))


def forced_infl(P0, T0, k0, P1, T1, k1):
    """Inflections the end frames force: one if the two ends need opposite turns (an S: the start turns toward the
    chord, the end away from it), plus one at each end whose curvature turns against the turn needed there."""
    ch = np.asarray(P1, float) - np.asarray(P0, float)
    r0 = np.sign(T0[0] * ch[1] - T0[1] * ch[0])
    r1 = np.sign(ch[0] * T1[1] - ch[1] * T1[0])
    n = int(r0 != 0 and r1 != 0 and r0 != r1)
    for k, r in ((k0, r0), (k1, r1)):
        if abs(k) > 1e-6 and r != 0 and np.sign(k) != r:
            n += 1
    return n


INFL_SAG_U = 0.05   # S3's bound: an inner curvature lobe with a smaller sagitta is fit noise no one sees


def n_infl(K, P, tol=1e-6):
    """Curvature sign changes along samples P (fu), an inner lobe whose sagitta is under INFL_SAG_U merged into its
    neighbours (a fair quintic passing through k = 0 on a straight stretch dips a hair over and back)."""
    sg = np.sign(np.where(np.abs(K) < tol, 0, K))
    nz = np.nonzero(sg)[0]
    if len(nz) < 2:
        return 0
    runs, a = [], 0
    for i in range(1, len(nz) + 1):
        if i == len(nz) or sg[nz[i]] != sg[nz[a]]:
            runs.append([sg[nz[a]], nz[a], nz[i - 1]])
            a = i
    def sag(i0, i1):
        Q = P[i0:i1 + 1]
        if len(Q) < 3:
            return 0.0
        ch = Q[-1] - Q[0]
        L = max(float(np.linalg.norm(ch)), 1e-12)
        return float(np.abs(ch[0] * (Q[:, 1] - Q[0, 1]) - ch[1] * (Q[:, 0] - Q[0, 0])).max() / L) * U
    j = 1
    while j < len(runs) - 1:
        if sag(max(runs[j][1] - 1, 0), runs[j][2] + 1) < INFL_SAG_U and runs[j - 1][0] == runs[j + 1][0]:
            runs[j - 1][2] = runs[j + 1][2]
            del runs[j:j + 2]
        else:
            j += 1
    return len(runs) - 1


def lead_clean(c):
    """E2's shape terms for a lead: no inflection beyond those its end frames force, and left to right over its
    first 80 %."""
    P, sp, K, s = qcurve(c, 400)
    d1 = np.gradient(P, axis=0)
    T = d1 / np.maximum(np.linalg.norm(d1, axis=1), 1e-12)[:, None]
    f = forced_infl(P[0], T[0], float(K[0]), P[-1], T[-1], float(K[-1]))
    ni = n_infl(K, P)
    m80 = s <= 0.8 * s[-1]
    return ni <= f and bool(np.all(np.diff(P[m80][:, 0]) >= -1e-6))


def lead_clearance(P, avoid):
    tree, r, near = avoid
    m = np.linalg.norm(P - P[-1], axis=1) > near
    return float(tree.query(P[m])[0].min()) if m.any() else float("inf")


def lead_crosses(P, tree):
    """Does the lead touch or cross the letter inside the near zone, where the clearance does not look ("the entry
    segment should NOT cross over the vertical segment--it should instead just come up to meet it from the one
    side", v5.8)? A lead point more than 4 u from the attachment lying within min(1 u, 0.15 r) of the letter."""
    P = np.asarray(P, float)
    r = np.linalg.norm(P - P[-1], axis=1)
    d = tree.query(P)[0]
    return bool(np.any((r > 4.0 / U) & (d < np.minimum(1.0 / U, 0.15 * r))))


LEAD_CLEAR_U = 9.0   # lead and letter centrelines 9 u apart: a 3 u gap at the template's 6 u pen (E2)
LEAD_NEAR_U = 30.0   # except within 30 u of the attachment


def fit_lead(mode, xmin_fu, P0, T0, k0, cone, letter_pts=None):
    """The test lead for one entry mode: the fairest arrival the mode allows, kept clear of the letter.
    kind: smooth, cusp, or none (no arrival in the cone can form a cusp; or every lead the fit finds hits the
    letter: reason blocked)."""
    kind, lo, hi = entry_mode(T0, cone)
    if kind == "none":
        return dict(kind=kind, cone=list(cone), reason="cone")
    avoid = None
    if letter_pts is not None:
        lp = np.asarray(letter_pts, float)
        near = LEAD_NEAR_U / U
        avoid = (cKDTree(lp), LEAD_CLEAR_U / U, near)
    P0 = np.asarray(P0, float)
    cands = []
    if kind == "smooth":
        cands.append(("smooth", ang(T0), np.asarray(T0, float), float(k0)))
    lo_c, hi_c = cusp_arc(T0, cone)
    if lo_c is not None:
        angs = sorted(set([lo_c, hi_c] + [float(a) for a in np.arange(math.ceil(lo_c / 10) * 10, hi_c, 10.0)]))
        cands += [("cusp", a, np.array([math.cos(math.radians(a)), math.sin(math.radians(a))]), 0.0) for a in angs]
        if kind != "smooth":
            lo, hi = lo_c, hi_c
    quick = ([0.5, 0.5, 0.0, 0.0], [1.0, 1.0, 0.0, 0.0])
    if avoid is not None:   # aim a little wide of the clearance so the full fit lands on the right side of it
        avoid = (avoid[0], (LEAD_CLEAR_U + 1.0) / U, avoid[2])
    ranked = []
    for dx in LEAD_DX_OPTS:
        fx = lead_start(mode, xmin_fu, dx)
        for kd, a, T, k in cands:
            c, prm, cst = fair_join(fx, (P0, T, k), starts=quick, maxiter=400, avoid=avoid)
            Pq = qcurve(c, 300)[0]
            clr = lead_clearance(Pq, avoid) * U if avoid is not None else 99.0
            if avoid is not None and lead_crosses(Pq, avoid[0]):
                clr = 0.0
            ranked.append((clr < LEAD_CLEAR_U, not lead_clean(c), kd != "smooth", cst, dx, kd, a, T, k))
        if min(q[:2] for q in ranked) == (False, False):
            break   # the nearer starts already give a clear, clean lead: further ones only cost time
    ranked.sort(key=lambda q: q[:4])
    kind, best = "none", None
    for _, _, _, _, dx, kd, a, T, k in ranked[:4]:
        fx = lead_start(mode, xmin_fu, dx)
        c, prm, cst = fair_join(fx, (P0, T, k), avoid=avoid)
        Pq = qcurve(c, 600)[0]
        clear = lead_clearance(Pq, avoid) * U if avoid is not None else None
        if clear is None or (clear >= LEAD_CLEAR_U and not lead_crosses(Pq, avoid[0])):
            key = (not lead_clean(c), kd != "smooth", cst)
            if best is None or key < best[0]:
                best = (key, kd, a, T, k, c, prm, cst, clear, fx)
            if not key[0]:
                break
    if best is not None and best[0][0]:
        # every clear lead needs more inflections than its frames force or turns back right to left: no fair
        # arrival this way (E2), the mode is declared none
        return dict(kind="none", reason="unfair", cone=list(cone), clear_u=best[8])
    if best is not None:
        _, kind, a, T, k, c, prm, cst, clear, fx = best
    if kind == "cusp":
        lo, hi = lo_c, hi_c
    return dict(kind=kind, reason="blocked" if kind == "none" else "", clear_u=clear, cone=list(cone), arrive=[lo, hi], chosen=a, T=list(T), k=k, prm=list(prm), cost=cst,
                start=[list(fx[0]), list(fx[1]), fx[2]], coeffs=[list(map(float, ci)) for ci in c])