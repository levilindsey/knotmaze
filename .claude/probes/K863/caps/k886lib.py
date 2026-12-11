"""K886 shared helpers: bezier frames and cuts, connector centrelines from the font, the G2 quintic connector.

Units are font units (fu), letter-local unless a function says otherwise; y is up.
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np  # noqa: E402
from scipy.sparse.csgraph import dijkstra  # noqa: E402
from scipy.spatial import cKDTree  # noqa: E402

import trace_k886  # noqa: E402,F401  (patches trace_k879: p = ss02 p.jmc)
import trace_k879 as K  # noqa: E402
from k863lib import Raster, skeleton, LETTERS, resample  # noqa: E402,F401

HIGH = set("bovw")          # letters whose exit leaves at the x-height
S_TPL = 0.24                # template units per fu (x-height 500 fu = 120 u)
UNIT = 1.0 / S_TPL          # fu per template unit


def feats_for(text):
    """ss02 on every p cluster (p = p.jmc, the stem p that joins); nothing else."""
    f = [(i, i + 1, True) for i, ch in enumerate(text) if ch == "p"]
    return {"ss02": f} if f else {}


# ---------------------------------------------------------------- beziers

def _b(b):
    return [np.asarray(p, float) for p in b]


def bez_pt(b, t):
    p0, p1, p2, p3 = _b(b)
    u = 1 - t
    return u * u * u * p0 + 3 * u * u * t * p1 + 3 * u * t * t * p2 + t * t * t * p3


def bez_d1(b, t):
    p0, p1, p2, p3 = _b(b)
    u = 1 - t
    return 3 * (u * u * (p1 - p0) + 2 * u * t * (p2 - p1) + t * t * (p3 - p2))


def bez_d2(b, t):
    p0, p1, p2, p3 = _b(b)
    u = 1 - t
    return 6 * (u * (p2 - 2 * p1 + p0) + t * (p3 - 2 * p2 + p1))


def cross(a, b):
    return float(a[0] * b[1] - a[1] * b[0])


def bez_frame(b, t):
    """(point, unit tangent, signed curvature; + = turning left) at t; nudged inside at degenerate ends."""
    for tt in (t, min(1.0, max(0.0, t + (1e-3 if t < 0.5 else -1e-3))), min(1.0, max(0.0, t + (1e-2 if t < 0.5 else -1e-2)))):
        d1, d2 = bez_d1(b, tt), bez_d2(b, tt)
        n = float(np.linalg.norm(d1))
        if n > 1e-6:
            return bez_pt(b, t), d1 / n, cross(d1, d2) / n ** 3
    raise ValueError("degenerate bezier")


def split(b, t):
    p0, p1, p2, p3 = _b(b)
    a, m, c = p0 + (p1 - p0) * t, p1 + (p2 - p1) * t, p2 + (p3 - p2) * t
    d, e = a + (m - a) * t, m + (c - m) * t
    f = d + (e - d) * t
    return [p0, a, d, f], [f, e, c, p3]


def sub_path(bzs, k0, t0, k1, t1):
    """Beziers of the chain between (k0, t0) and (k1, t1), (k0, t0) <= (k1, t1)."""
    out = []
    for k in range(k0, k1 + 1):
        b = _b(bzs[k])
        lo = t0 if k == k0 else 0.0
        hi = t1 if k == k1 else 1.0
        if hi - lo < 1e-9:
            continue
        if hi < 1.0:
            b, _ = split(b, hi)
        if lo > 0.0:
            _, b = split(b, lo / hi)
        out.append(b)
    return [[[float(v) for v in p] for p in b] for b in out]


def samples(bzs, step=0.5):
    P, Kb, Tb = K.chain_samples(bzs, step)
    s = np.concatenate([[0.0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))])
    return P, Kb, Tb, s


def poly_frame(P, at_end, W=30.0):
    """Tangent and curvature at one end of a polyline from a quadratic fit in arclength over W fu."""
    P = np.asarray(P, float)
    if at_end:
        P = P[::-1]
    s = np.concatenate([[0.0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))])
    m = s <= W
    if m.sum() < 5:
        m[:5] = True
    u = s[m]
    A = np.stack([np.ones_like(u), u, u * u], 1)
    cx = np.linalg.lstsq(A, P[m, 0], rcond=None)[0]
    cy = np.linalg.lstsq(A, P[m, 1], rcond=None)[0]
    d1 = np.array([cx[1], cy[1]])
    d2 = np.array([2 * cx[2], 2 * cy[2]])
    n = float(np.linalg.norm(d1))
    T = d1 / n
    k = cross(d1, d2) / n ** 3
    if at_end:          # walked backwards: flip the tangent; curvature sign flips with direction too
        T = -T
        k = -k
    return T, k


# ---------------------------------------------------------------- font centrelines

def glyph_centreline(font, glyphs, origin=0.0, start_hint=None, end_hint=None, wght=100, smooth=True):
    """Centreline of these glyphs alone (wght 100): the skeleton path between two of its ends.
    start = the end nearest start_hint (else the leftmost end); end = the end nearest end_hint (else the end
    farthest from start along the skeleton). Returns (N,2) fu, start -> end, resampled at 1 fu, smoothed."""
    gpolys = [K.placed_polys(font, g, wght, origin) for g in glyphs]
    R = Raster(gpolys, S=K.S, pad=30)
    sk = skeleton(R.ink, min_spur_px=10)
    sg = K.SkelGraph(R, sk)
    ends = np.nonzero(sg.deg == 1)[0]
    if len(ends) < 2:
        ends = np.arange(len(sg.fu))
    if start_hint is not None:
        i0 = int(ends[np.argmin(np.linalg.norm(sg.fu[ends] - np.asarray(start_hint, float), axis=1))])
    else:
        i0 = int(ends[np.argmin(sg.fu[ends, 0])])
    if end_hint is not None:
        i1 = int(ends[np.argmin(np.linalg.norm(sg.fu[ends] - np.asarray(end_hint, float), axis=1))])
    else:
        dist = dijkstra(sg.G, directed=False, indices=i0)
        de = np.where(np.isfinite(dist[ends]), dist[ends], -1)
        i1 = int(ends[np.argmax(de)])
    path = sg.leg(i0, i1)
    P = sg.fu[path]
    P = resample(P, 1.0)
    if smooth and len(P) > 8:
        P = K.smooth_open(P, K.SMOOTH)
    return np.asarray(P, float)


# ---------------------------------------------------------------- the G2 connector

def rot90(v):
    return np.array([-v[1], v[0]])


def quintic(P0, T0, k0, P1, T1, k1, a0, a1, b0=0.0, b1=0.0, n=200):
    """Quintic Hermite from frame (P0, T0, k0) to (P1, T1, k1): position, unit tangent and curvature match at
    both ends for any a0, a1 > 0 (speeds as fractions of the chord) and b0, b1 (tangential accelerations)."""
    P0, P1, T0, T1 = (np.asarray(v, float) for v in (P0, P1, T0, T1))
    L = max(float(np.linalg.norm(P1 - P0)), 1e-6)
    v0, v1 = a0 * L, a1 * L
    V0, V1 = v0 * T0, v1 * T1
    A0 = v0 * v0 * k0 * rot90(T0) + b0 * L * T0
    A1 = v1 * v1 * k1 * rot90(T1) + b1 * L * T1
    t = np.linspace(0.0, 1.0, n)[:, None]
    t2, t3, t4, t5 = t * t, t ** 3, t ** 4, t ** 5
    H0 = 1 - 10 * t3 + 15 * t4 - 6 * t5
    H1 = t - 6 * t3 + 8 * t4 - 3 * t5
    H2 = 0.5 * t2 - 1.5 * t3 + 1.5 * t4 - 0.5 * t5
    H3 = 0.5 * t3 - t4 + 0.5 * t5
    H4 = -4 * t3 + 7 * t4 - 3 * t5
    H5 = 10 * t3 - 15 * t4 + 6 * t5
    return H0 * P0 + H1 * V0 + H2 * A0 + H3 * A1 + H4 * V1 + H5 * P1


def quintic_coeffs(P0, T0, k0, P1, T1, k1, a0, a1, b0=0.0, b1=0.0):
    """Monomial coefficients c[0..5] (each a 2-vector) of the same quintic: p(t) = sum c_i t^i."""
    P0, P1, T0, T1 = (np.asarray(v, float) for v in (P0, P1, T0, T1))
    L = max(float(np.linalg.norm(P1 - P0)), 1e-6)
    v0, v1 = a0 * L, a1 * L
    V0, V1 = v0 * T0, v1 * T1
    A0 = v0 * v0 * k0 * rot90(T0) + b0 * L * T0
    A1 = v1 * v1 * k1 * rot90(T1) + b1 * L * T1
    c0, c1, c2 = P0, V0, 0.5 * A0
    # remaining from the end conditions
    M = np.array([[1, 1, 1], [3, 4, 5], [6, 12, 20]], float)
    rhs = np.stack([P1 - c0 - c1 - c2, V1 - c1 - 2 * c2, A1 - 2 * c2])
    c345 = np.linalg.solve(M, rhs)
    return [c0, c1, c2, c345[0], c345[1], c345[2]]


def poly_eval(c, t):
    p = np.zeros(2)
    d1 = np.zeros(2)
    d2 = np.zeros(2)
    for i, ci in enumerate(c):
        p = p + ci * t ** i
        if i >= 1:
            d1 = d1 + i * ci * t ** (i - 1)
        if i >= 2:
            d2 = d2 + i * (i - 1) * ci * t ** (i - 2)
    return p, d1, d2


def quintic_to_beziers(c, nseg=4):
    """Cubic beziers approximating the quintic (Hermite cubic per segment: exact ends, tangents; for SVG)."""
    out = []
    ts = np.linspace(0, 1, nseg + 1)
    for a, b in zip(ts[:-1], ts[1:]):
        pa, da, _ = poly_eval(c, a)
        pb, db, _ = poly_eval(c, b)
        h = b - a
        out.append([pa, pa + da * h / 3, pb - db * h / 3, pb])
    return [[[float(v) for v in p] for p in bz] for bz in out]


def hausdorff(A, B):
    A, B = np.asarray(A, float), np.asarray(B, float)
    return float(max(cKDTree(B).query(A)[0].max(), cKDTree(A).query(B)[0].max()))


def one_sided(A, B):
    return float(cKDTree(np.asarray(B, float)).query(np.asarray(A, float))[0].max())


# ---------------------------------------------------------------- frames and connectors in word coordinates

def frame_at(f, dx=0.0, dy=0.0):
    """A recorded frame (dict pt, T, k) moved by (dx, dy): (P, T, k) as arrays."""
    return (np.asarray(f["pt"], float) + np.array([dx, dy]), np.asarray(f["T"], float), float(f["k"]))


def connector(fL, fR, prm):
    """The G2 connector: quintic from frame fL = (P, T, k) to frame fR; prm = (a0, a1, b0, b1). Coefficients."""
    a0, a1, b0, b1 = prm
    return quintic_coeffs(fL[0], fL[1], fL[2], fR[0], fR[1], fR[2], a0, a1, b0, b1)


def sample_c(c, n=160):
    t = np.linspace(0.0, 1.0, n)
    return np.stack([sum(ci[d] * t ** i for i, ci in enumerate(c)) for d in (0, 1)], 1)


def end_checks(c, fL, fR):
    """Position gaps (fu), tangent angles (deg) and curvature jumps (1/fu) at both ends of a connector."""
    out = []
    for t, (P, T, k) in ((0.0, fL), (1.0, fR)):
        p, d1, d2 = poly_eval(c, t)
        n = float(np.linalg.norm(d1))
        ang = math.degrees(math.acos(max(-1.0, min(1.0, float(np.dot(d1 / n, T))))))
        kk = cross(d1, d2) / n ** 3
        out.append((float(np.linalg.norm(p - P)), ang, abs(kk - k)))
    return out


def tail_frame(fX, d, theta_deg):
    """End frame of a generated lead-in start or tail end: offset d = (dx, dy) from frame fX, level-relative angle."""
    th = math.radians(theta_deg)
    return (np.asarray(fX[0], float) + np.asarray(d, float), np.array([math.cos(th), math.sin(th)]), 0.0)
