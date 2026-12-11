"""K931 s1: the scripted audit of the traced capitals (docs/design/cursive_audit.md), every rule with its number.

Usage: python -I -B audit_caps.py <font.ttf> <capitals.svg> <frames.json> <out_dir> [letters] [--no-e3] [--no-inkscape]
Writes <out_dir>/audit_table.md, audit_table.json, audit_table.png and still_failing.md.

Units: u = template units (0.24 per font unit); curvature in 1/u. Where a rule needed a concrete reading, the
reading is stated in the rule's function and in the table legend (cursive_audit.md "Capitals" notes).
"""
import json
import math
import os
import re
import subprocess
import sys
import xml.etree.ElementTree as ET

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import numpy as np  # noqa: E402
from scipy import ndimage  # noqa: E402
from scipy.spatial import cKDTree  # noqa: E402
from PIL import Image, ImageDraw, ImageFont  # noqa: E402
import capslib as C  # noqa: E402
import trace_caps as TC  # noqa: E402

U = C.U
RULES = ["S1", "S2", "S3", "S4", "S5", "C1", "C2", "C3", "E1", "E2", "E3", "F1", "F2", "F3", "F4", "P1", "P2", "P3"]
INKSCAPE = r"C:\Program Files\Inkscape\bin\inkscape.exe"


def R(ok, val, note=""):
    return dict(ok=bool(ok), val=val, note=note)


def NA(val="-"):
    return dict(ok=None, val=val, note="")


def ang(v):
    return math.degrees(math.atan2(v[1], v[0]))


def turn(a, b):
    """Unsigned angle (deg) between direction vectors a and b."""
    a = np.asarray(a, float)
    b = np.asarray(b, float)
    c = float(np.dot(a, b) / max(1e-12, np.linalg.norm(a) * np.linalg.norm(b)))
    return math.degrees(math.acos(max(-1.0, min(1.0, c))))


def bk(b, t):
    d1 = C.bez_d1(b, np.array([t]))[0]
    d2 = C.bez_d2(b, np.array([t]))[0]
    sp = max(1e-12, float(np.linalg.norm(d1)))
    return float((d1[0] * d2[1] - d1[1] * d2[0]) / sp ** 3) / U, d1 / sp


def bzs(rec):
    return [[[np.asarray(p, float) for p in b] for b in s["bz"]] for s in rec["strokes"]]


def pieces(bz, types):
    """Split a stroke's segments at its interior cusps (types[j] == 'c', 0 < j < n)."""
    cuts = [0] + [j for j in range(1, len(bz)) if types[j] == "c"] + [len(bz)]
    return [bz[a:b] for a, b in zip(cuts[:-1], cuts[1:]) if b > a], cuts[1:-1]


def dense(bz, n=40):
    P, T, K, s, seg = C.sample_path(bz, n)
    return P, T, K / U, s * U


# ------------------------------------------------------------------ smoothness S1-S5

def s1_s2(B, TY):
    worst_t, worst_k, where_t, where_k = 0.0, 0.0, "", ""
    for si, (bz, ty) in enumerate(zip(B, TY)):
        for j in range(1, len(bz)):
            if ty[j] == "c":
                continue
            t = turn(bz[j - 1][3] - bz[j - 1][2], bz[j][1] - bz[j][0])
            if t > worst_t:
                worst_t, where_t = t, f"s{si + 1} n{j}"
            km, _ = bk(bz[j - 1], 1.0)
            kp, _ = bk(bz[j], 0.0)
            ex = abs(km - kp) / max(0.004, 0.25 * max(abs(km), abs(kp)))
            if ex > worst_k:
                worst_k, where_k = ex, f"s{si + 1} n{j}"
    return (R(worst_t <= 1.0, f"{worst_t:.2f} deg", where_t),
            R(worst_k <= 1.0, f"{worst_k:.2f}x", where_k))


def lobes(K, s):
    """Inflection arc positions (sign changes of curvature)."""
    sg = np.sign(K)
    idx = np.nonzero(sg[1:] * sg[:-1] < 0)[0]
    return [(float(s[i]), i) for i in idx]


def s3(B, TY):
    """Wobble: two inflections within 25 u with |k| < 0.02 / u between them and a lobe sagitta of at least 0.05 u
    (a sign flip under that is numeric, not a bump). The font-inflection comparison is not scripted (eye)."""
    n_w, where, n_inf = 0, "", 0
    for si, (bz, ty) in enumerate(zip(B, TY)):
        for pc in pieces(bz, ty)[0]:
            P, T, K, s = dense(pc, 60)
            inf = lobes(K, s)
            n_inf += len(inf)
            for (sa, ia), (sb, ib) in zip(inf[:-1], inf[1:]):
                if sb - sa >= 25.0 or np.abs(K[ia:ib + 1]).max() >= 0.02:
                    continue
                ch = P[ib] - P[ia]
                L = np.linalg.norm(ch)
                if L < 1e-9:
                    continue
                nrm = np.array([-ch[1], ch[0]]) / L
                sag = float(np.abs((P[ia:ib + 1] - P[ia]) @ nrm).max()) * U
                if sag >= 0.05:
                    n_w += 1
                    where = f"s{si + 1} at ({P[ia][0]:.0f},{P[ia][1]:.0f}) sag {sag:.2f} u"
    return R(n_w == 0, f"{n_w} ({n_inf} infl)", where)


def s4(B, TY):
    worst, where, tot = -99, "", 0
    for si, (bz, ty) in enumerate(zip(B, TY)):
        tot += len(bz) + 1
        for pc in pieces(bz, ty)[0]:
            L = dense(pc, 20)[3][-1]
            lim = math.ceil(L / 70.0) + 2
            if len(pc) + 1 - lim > worst:
                worst, where = len(pc) + 1 - lim, f"s{si + 1}: {len(pc) + 1} of {lim} ({L:.0f} u)"
    return R(worst <= 0, f"{tot} nodes", where)


def s5(B):
    bad, where, worst = 0, "", 9.9
    for si, bz in enumerate(B):
        for j, b in enumerate(bz):
            ch = np.linalg.norm(b[3] - b[0]) * U
            for a in (np.linalg.norm(b[1] - b[0]) * U, np.linalg.norm(b[3] - b[2]) * U):
                r = min(a / 1.5, a / max(1e-9, 0.1 * ch))
                if r < 1.0:
                    bad += 1
                    if r < worst:
                        worst, where = r, f"s{si + 1} seg{j}: arm {a:.2f} u, chord {ch:.1f} u"
            if ch < 6.0:
                bad += 1
                where = where or f"s{si + 1} seg{j}: chord {ch:.1f} u"
    return R(bad == 0, f"{bad} short", where)


# ------------------------------------------------------------------ cusps C1-C3, retraces P3

def cusp_list(B, TY):
    out = []
    for si, (bz, ty) in enumerate(zip(B, TY)):
        P, T, K, s = dense(bz, 40)
        for j in range(1, len(bz)):
            if ty[j] == "c":
                out.append(dict(si=si, j=j, P=bz[j][0], tin=bz[j - 1][3] - bz[j - 1][2], tout=bz[j][1] - bz[j][0],
                                dense=(P, K, s), s0=float(s[40 * j])))
    return out


def side(Pd, s, s0, a, b):
    m = (s >= s0 + a) & (s <= s0 + b)
    return Pd[m]


def seg_cross(A, B):
    """Do polylines A and B cross (proper intersection of any two segments)?"""
    for i in range(len(A) - 1):
        p, r = A[i], A[i + 1] - A[i]
        for j in range(len(B) - 1):
            q, t = B[j], B[j + 1] - B[j]
            den = r[0] * t[1] - r[1] * t[0]
            if abs(den) < 1e-12:
                continue
            w = q - p
            u1 = (w[0] * t[1] - w[1] * t[0]) / den
            u2 = (w[0] * r[1] - w[1] * r[0]) / den
            if 0 < u1 < 1 and 0 < u2 < 1:
                return True
    return False


def c_rules(X, sk, B, TY, cusps):
    # C1: each declared cusp within 1.5 u of the route's turn point (the font centreline's tip or corner)
    d1, w1 = 0.0, ""
    for si, wps in enumerate(TC.ROUTES[X]):
        cls = C.EXIT_CLASS.get(X)
        ex_i = TC.EXIT_STROKE.get(X, len(TC.ROUTES[X]) - 1) if cls else None
        raw, rc = TC.route_stroke(sk, wps, free_end=not (cls and si == ex_i))
        mine = [c for c in cusps if c["si"] == si]
        for c, ri in zip(mine, rc):
            d = float(np.linalg.norm(c["P"] - raw[ri])) * U
            if d > d1:
                d1, w1 = d, f"s{si + 1} n{c['j']}"
        if len(mine) != len(rc):
            d1, w1 = 99.0, f"s{si + 1}: {len(mine)} cusps vs route {len(rc)}"
    # C2: turn >= 120 deg, radius >= 1.5 u within 4 u each side; C3: no crossing within 15 u
    t_min, r_min, n_x = 999.0, 999.0, 0
    for c in cusps:
        t_min = min(t_min, turn(c["tin"], c["tout"]))
        P, K, s = c["dense"]
        m = (np.abs(s - c["s0"]) <= 4.0) & (np.abs(s - c["s0"]) > 0.05)
        if m.any():
            r_min = min(r_min, 1.0 / max(1e-9, float(np.abs(K[m]).max())))
        A = side(P, s, c["s0"], -15.0, -0.3)
        Bq = side(P, s, c["s0"], 0.3, 15.0)
        if len(A) > 1 and len(Bq) > 1 and seg_cross(A, Bq):
            # a retrace (the passes coincide, median gap under 0.5 u) crosses by rounding only; P3 judges it
            # (K931 s2: gaps to the incoming pass resampled at 0.1 u; on the 40-per-segment samples two coincident
            # passes read up to half the sample spacing, about 0.9 u, apart)
            gap = np.median(cKDTree(C.resample(A, 0.1 / U)).query(Bq)[0])
            if gap >= 0.5 / U:
                n_x += 1
    if not cusps:
        return R(d1 <= 1.5, "no cusps", w1), NA("no cusps"), NA("no cusps")
    return (R(d1 <= 1.5, f"{d1:.2f} u", w1),
            R(t_min >= 120.0 and r_min >= 1.5, f"{t_min:.0f} deg, r {r_min:.1f} u"),
            R(n_x == 0, f"{n_x} cross"))


def p3(cusps):
    """Retraces: at a reversal (turn >= 150 deg), the outgoing pass's length at 0.5-3 u from the incoming pass in its
    first 60 u (a doubled line, neither merged nor apart) is at most 15 u."""
    worst, where = 0.0, ""
    n = 0
    for c in cusps:
        if turn(c["tin"], c["tout"]) < 150.0:
            continue
        n += 1
        P, K, s = c["dense"]
        A = side(P, s, c["s0"], -60.0, 0.0)
        Bq = side(P, s, c["s0"], 0.0, 60.0)
        if len(A) < 2 or len(Bq) < 2:
            continue
        # K931 s2: the incoming pass resampled at 0.1 u (point-to-point on 40-per-segment samples read two
        # coincident passes up to ~0.9 u apart, a doubled line that is not there)
        tr = cKDTree(C.resample(A, 0.1 / U))
        d = tr.query(Bq)[0] * U
        ds = np.r_[0.0, np.linalg.norm(np.diff(Bq, axis=0), axis=1) * U]
        ghost = float(ds[(d > 0.5) & (d <= 3.0)].sum())
        if ghost > worst:
            worst, where = ghost, f"s{c['si'] + 1} n{c['j']}"
    if n == 0:
        return NA("no reversals")
    return R(worst <= 15.0, f"{worst:.1f} u", where)


# ------------------------------------------------------------------ entries and exits E1-E3

forced_infl = C.forced_infl   # shared with the tracer's lead ranking (capslib)


def poly_eval(c, t, d=0):
    c = [np.asarray(v, float) for v in c]
    out = np.zeros((len(t), 2))
    for i, ci in enumerate(c):
        if i < d:
            continue
        f = math.factorial(i) / math.factorial(i - d)
        out += f * np.outer(t ** (i - d), ci)
    return out


def curve_frames(c, n=400):
    t = np.linspace(0, 1, n)
    P, d1, d2 = poly_eval(c, t), poly_eval(c, t, 1), poly_eval(c, t, 2)
    sp = np.maximum(np.linalg.norm(d1, axis=1), 1e-12)
    K = (d1[:, 0] * d2[:, 1] - d1[:, 1] * d2[:, 0]) / sp ** 3
    s = np.r_[0.0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]
    return P, d1 / sp[:, None], K, s


n_infl = C.n_infl             # (K, P): inner lobes under S3's 0.05 u sagitta merged


def e1(rec, exits):
    e = rec.get("exit")
    if not e:
        return NA("free")
    cx = exits[e["cls"]]
    dy = (e["P"][1] - cx["P"][1]) * U
    dth = ang(e["T"]) - ang(cx["T"])
    same = np.sign(e["k"]) == np.sign(cx["k"])
    return R(abs(dy) <= 2.0 and abs(dth) <= 8.0 and same, f"{dy:+.1f} u {dth:+.1f} deg", e["cls"])


def e2(rec, letter_pts):
    ent = rec["entry"]
    P0, T0, k0 = np.asarray(ent["P"]), np.asarray(ent["T"]), float(ent["k"])
    tree = cKDTree(letter_pts)
    vals, bad = [], []
    for m in ("below", "above"):
        md = ent["modes"][m]
        kind = md["kind"]
        if kind == "none":
            vals.append(f"{m[0]}:none({md.get('reason', '')})")
            continue
        c = md["coeffs"]
        P, T, K, s = curve_frames(c)
        lo, hi = md["cone"] if isinstance(md["cone"], list) else json.loads(md["cone"])
        a_end = ang(T[-1])
        in_cone = lo - 0.5 <= a_end <= hi + 0.5
        if kind == "smooth":
            g1 = turn(T[-1], T0)
            k_end = float(K[-1]) / U
            g2 = abs(k_end - k0 / U) / max(0.004, 0.25 * max(abs(k_end), abs(k0 / U)))
            ok_att = g1 <= 1.0 and g2 <= 1.0 and in_cone
        else:
            g1 = turn(T[-1], -T0)
            ok_att = in_cone and turn(T[-1], T0) >= C.CUSP_MIN_TURN
        Ts = np.asarray(md["start"][1], float) if isinstance(md["start"], list) else T[0]
        f = forced_infl(P[0], T[0], float(K[0]), P[-1], T[-1], float(K[-1]))
        ni = n_infl(K, P)
        m80 = s <= 0.8 * s[-1]
        ltr = bool(np.all(np.diff(P[m80][:, 0]) >= -1e-6))
        far = np.linalg.norm(P - P[-1], axis=1) * U > C.LEAD_NEAR_U
        clr = float(tree.query(P[far])[0].min()) * U if far.any() else 99.0
        crs = C.lead_crosses(P, tree)
        ok = ok_att and ni <= f and ltr and clr >= C.LEAD_CLEAR_U - 0.05 and not crs
        vals.append(f"{m[0]}:{kind}")
        if not ok:
            bad.append(f"{m}: att {'ok' if ok_att else 'BAD'} infl {ni}/{f} ltr {ltr} clear {clr:.1f} u"
                       + (" crosses the letter" if crs else ""))
    n_ok = sum(1 for m in ("below", "above") if ent["modes"][m]["kind"] != "none")
    note = "; ".join(bad) if bad else ("no entry fits" if n_ok == 0 else "")
    return R(not bad and n_ok > 0, " ".join(vals), note)


def e3(font, X, rec, WC):
    if not rec.get("exit"):
        return NA("free"), None
    w = WC.build(font, X, rec, C)
    cj = w["cap_join"]
    P, T, K, s = curve_frames(cj["coeffs"])
    fx, fR = cj["fx"], cj["fR"]
    f = forced_infl(fx[0], fx[1], fx[2], fR[0], fR[1], fR[2])
    ni = n_infl(K, P)
    y_lo = min(fx[0][1], fR[0][1])
    dip = max(0.0, (y_lo - P[:, 1].min()) * U)
    ref = w["conn_ref"]
    ref_dip = max(0.0, (min(ref[0][1], ref[-1][1]) - ref[:, 1].min()) * U) if ref is not None and len(ref) else 0.0
    # the font's own connector for this pair is the shaped word's: the capital's isolated connector (conn_ref) is
    # the one to 'n' and runs to the x-height, where 'l', 'a', 'h' ... are joined lower. The join's largest
    # distance to the word's wght-100 centreline (skeleton of its nonzero ink around the join).
    lo, hi = P.min(0) - 120.0, P.max(0) + 120.0
    Rw = C.Raster([w["polys"]], S=C.S, pad=4, bbox=(lo[0], lo[1], hi[0], hi[1]))
    rr, cc = np.nonzero(C.skeleton(Rw.ink))
    cl = Rw.to_fu(np.stack([cc, rr], -1).astype(float))
    dist = float(cKDTree(cl).query(P)[0].max()) * U
    ok = ni <= f and (dip <= 3.0 or dip <= ref_dip + 0.5) and dist <= 6.0
    return R(ok, f"{dist:.1f} u, dip {dip:.1f}, infl {ni}/{f}", w["word"]), w


# ------------------------------------------------------------------ fidelity F1-F4

def letter_samples(B, n=30):
    return np.vstack([C.sample_path(bz, n)[0] for bz in B])


def skel_ends(sk):
    ends, _ = sk.nodes()
    return ends


def f1(sk, P, zones):
    ends = skel_ends(sk)
    keep = np.ones(len(P), bool)
    for c, r in zones:
        keep &= np.linalg.norm(P - c, axis=1) >= r
    hw_end = np.array([sk.half_width(e) for e in ends]) if len(ends) else np.zeros(0)
    for e, h in zip(ends, hw_end):
        keep &= np.linalg.norm(P - e, axis=1) >= 1.3 * h + 4.0
    d = sk.tree.query(P[keep])[0] * U if keep.any() else np.zeros(1)
    i = int(np.argmax(d))
    q = P[keep][i] if keep.any() else P[0]
    return R(d.max() <= 1.0, f"{d.max():.2f} u (mean {d.mean():.2f})", f"at ({q[0]:.0f},{q[1]:.0f})")


def ink_points(sk):
    rr, cc = np.nonzero(sk.ink)
    return sk.R.to_fu(np.stack([cc, rr], -1).astype(float))


def f2(sk, P, conn_ref, zones=()):
    """Every ink pixel within its stroke's half width + 1 u of a traced path (the ink past a joining capital's exit
    cut belongs to the join and is left out)."""
    ink = ink_points(sk)
    hw_sk = sk.edt[sk.rc[:, 0], sk.rc[:, 1]]
    _, ni = sk.tree.query(ink, k=12)
    hw = hw_sk[ni].max(1)    # the widest of the 12 nearest skeleton pixels: a raster spur's tip is not the width
    d = cKDTree(P).query(ink)[0]
    exc = d - hw - 1.0 / U - 0.5
    if conn_ref is not None and len(conn_ref):
        dc = cKDTree(np.asarray(conn_ref)).query(ink)[0]
        exc[dc < d] = -1
    for c, r in zones:
        exc[np.linalg.norm(ink - c, axis=1) < r] = -1
    bad = exc > 0
    if bad.any():
        # a round terminal (a bulb) is wider than the stroke it ends, and the skeleton is pruned short of its
        # centre: an uncovered pixel's half width is also read as its local thickness, the radius of the largest
        # disk inside the ink that holds it. A stroke left out stays uncovered. K931 s2: the centres are every ink
        # pixel, not the EDT's 3x3 local maxima: a medial axis that rises toward a bulb's centre has no 3x3 maxima,
        # so a bulb's rim pixel just outside its largest disk (V, W 0.2 u) was read at a far smaller radius.
        ridge = sk.ink
        r2, c2 = np.nonzero(ridge)
        Q = sk.R.to_fu(np.stack([c2, r2], -1).astype(float))
        eq = sk.edt[r2, c2]
        tq = cKDTree(Q)
        for i in np.nonzero(bad)[0]:
            js = tq.query_ball_point(ink[i], float(eq.max()))
            if js:
                js = np.asarray(js)
                ok = np.linalg.norm(Q[js] - ink[i], axis=1) <= eq[js]
                if ok.any():
                    exc[i] = d[i] - max(hw[i], float(eq[js][ok].max())) - 1.0 / U - 0.5
        bad = exc > 0
    if not bad.any():
        return R(True, "0 px")
    i = int(np.argmax(exc))
    return R(False, f"{int(bad.sum())} px, {exc[i] * U:.1f} u over", f"at ({ink[i][0]:.0f},{ink[i][1]:.0f})")


def f3(sk, P, joining):
    ink = ink_points(sk)
    hw_sk = sk.edt[sk.rc[:, 0], sk.rc[:, 1]]
    out, worst, where = [], 0.0, ""
    for name, ax, sg in (("top", 1, 1), ("bottom", 1, -1), ("left", 0, -1), ("right", 0, 1)):
        if joining and name == "right":
            continue
        # the centreline's extent: the farthest ink edge less ITS OWN half width, taken over every ink point (the
        # farthest ink point can be a wide terminal bulb whose centre sits lower than a thinner loop's centreline)
        h_all = hw_sk[sk.tree.query(ink)[1]]
        cl = float((sg * ink[:, ax] - h_all).max()) * sg
        tr = (P[:, ax] * sg).max() * sg
        d = abs(tr - cl) * U
        if d > worst:
            worst, where = d, f"{name} {(tr - cl) * sg * U:+.1f} u"
    return R(worst <= 1.5, f"{worst:.2f} u", where)


def buried(B, si, nm, E, t, h0, s_out):
    """An end whose stroke tip the font hides under another pass (an O's start inside its own top arc): every
    point of the ink run past the end, from 2 u beyond the tip centre on, lies within a half width + 1 u of
    some other part of the trace (the end's own 25 fu of arc left out). F4 cannot be read there."""
    others = []
    for sj, bz in enumerate(B):
        P, _, _, s = C.sample_path(bz, 30)[:4]
        if sj == si:
            P = P[(s > 25.0) if nm == "start" else (s < s[-1] - 25.0)]
        others.append(P)
    tree = cKDTree(np.vstack(others))
    ss = np.arange(h0 + 2.0 / U, s_out, 2.0)
    if len(ss) == 0:
        return False
    d = tree.query(E[None, :] + t[None, :] * ss[:, None])[0]
    return bool((d <= h0 + 1.0 / U).all())


def f4(sk, rec, B):
    """A free end within 2 u of the centre of the font's round stroke tip: march out along the end tangent to the ink
    edge; the tip centre lies one half width (measured 10-30 fu back along the stroke) inside it."""
    worst, where = 0.0, ""
    e_i = rec["exit"]["stroke"] if rec.get("exit") else None
    for si, bz in enumerate(B):
        ends = [("start", bz[0][0], bz[0][0] - bz[0][1])]
        if si != e_i:
            ends.append(("end", bz[-1][3], bz[-1][3] - bz[-1][2]))
        for nm, E, t in ends:
            t = t / max(1e-9, np.linalg.norm(t))
            h0 = max(sk.half_width(E - t * b) for b in (10.0, 20.0, 30.0))
            if sk.half_width(E) <= 0:
                s = 0.0
                while s < 60 and sk.half_width(E - t * s) <= 0:
                    s += 0.5
                s_out = -s
            else:
                s = 0.0
                while s < 120 and sk.half_width(E + t * s) > 0:
                    s += 0.5
                s_out = s
            if s_out > h0 + 2.0 / U and buried(B, si, nm, E, t, h0, s_out):
                continue
            dev = (s_out - h0) * U
            if abs(dev) > abs(worst):
                worst, where = dev, f"s{si + 1} {nm} {'short' if dev > 0 else 'over'}"
    return R(abs(worst) <= 2.0, f"{abs(worst):.2f} u", where)


# ------------------------------------------------------------------ format P1-P2

def svg_info(path):
    ns = {"svg": "http://www.w3.org/2000/svg", "sodipodi": "http://sodipodi.sourceforge.net/DTD/sodipodi-0.dtd",
          "inkscape": "http://www.inkscape.org/namespaces/inkscape"}
    root = ET.parse(path).getroot()
    paths = {}
    for el in root.iter("{http://www.w3.org/2000/svg}path"):
        pid = el.get("id", "")
        m = re.match(r"letter-([A-Z])-s(\d+)$", pid)
        if m:
            paths.setdefault(m.group(1), []).append((int(m.group(2)), el))
    layers = [g.get("{%s}label" % ns["inkscape"]) for g in root.iter("{http://www.w3.org/2000/svg}g")
              if g.get("{%s}groupmode" % ns["inkscape"]) == "layer"]
    return paths, layers, ns


def p1_p2(X, paths, ns):
    probs = []
    lst = sorted(paths.get(X, []), key=lambda q: q[0])
    if [n for n, _ in lst] != list(range(1, len(lst) + 1)):
        probs.append("ids out of order")
    for n, el in lst:
        d = el.get("d", "")
        st = (el.get("style", "") + ";").replace(" ", "")
        if re.search(r"[zZ]", d):
            probs.append(f"s{n} closed")
        if "fill:none" not in st and el.get("fill") != "none":
            probs.append(f"s{n} filled")
        if "stroke:" not in st and not el.get("stroke"):
            probs.append(f"s{n} no stroke")
        nt = el.get("{%s}nodetypes" % ns["sodipodi"])
        nn = len(re.findall(r"[-+]?\d*\.?\d+(?:e[-+]?\d+)?", d)) // 2
        nseg = (nn - 1) // 3 if nn else 0
        if not nt or len(nt) != nseg + 1:
            probs.append(f"s{n} nodetypes")
    p1 = R(not probs, f"{len(probs)} issues", "; ".join(probs[:2]))
    want = len(TC.ROUTES[X])
    p2 = R(len(lst) == want, f"{len(lst)} of {want}")
    return p1, p2


def inkscape_ok(svg, out_png):
    if not os.path.exists(INKSCAPE):
        return None, "inkscape not found"
    r = subprocess.run([INKSCAPE, "--export-type=png", f"--export-filename={out_png}", svg],
                       capture_output=True, text=True, timeout=180)
    err = "\n".join(line for line in (r.stderr or "").splitlines() if line.strip() and "Gtk" not in line)
    return r.returncode == 0 and os.path.exists(out_png), err[:300]


# ------------------------------------------------------------------ table output

def cell(r):
    if r["ok"] is None:
        return r["val"]
    return ("ok " if r["ok"] else "FAIL ") + r["val"]


def write_png(tab, letters, path):
    F = None
    for f in (r"C:\Windows\Fonts\consola.ttf", r"C:\Windows\Fonts\arial.ttf"):
        if os.path.exists(f):
            F = ImageFont.truetype(f, 15)
            Fb = ImageFont.truetype(f, 17)
            break
    cw, rh, lw = 60, 30, 40
    W = lw + cw * len(RULES) + 10
    H = rh * (len(letters) + 2) + 10
    img = Image.new("RGB", (W, H), "white")
    d = ImageDraw.Draw(img)
    for j, r in enumerate(RULES):
        d.text((lw + j * cw + 14, 8), r, fill=(0, 0, 0), font=Fb)
    for i, X in enumerate(letters):
        y = rh * (i + 1) + 4
        d.text((12, y + 4), X, fill=(0, 0, 0), font=Fb)
        for j, r in enumerate(RULES):
            v = tab[X][r]
            col = (229, 231, 235) if v["ok"] is None else ((187, 247, 208) if v["ok"] else (254, 202, 202))
            d.rectangle([lw + j * cw + 2, y, lw + (j + 1) * cw - 2, y + rh - 4], fill=col)
            txt = "-" if v["ok"] is None else ("ok" if v["ok"] else "X")
            d.text((lw + j * cw + 20, y + 4), txt, fill=(0, 0, 0), font=F)
    y = rh * (len(letters) + 1) + 8
    d.text((12, y), "green ok, red fails (numbers in audit_table.md), grey n/a (free capital, no cusp)", fill=(75, 85, 99),
           font=F)
    img.save(path)


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    font_p, svg_p, frames_p, out = args[:4]
    out = os.path.abspath(out)
    svg_p = os.path.abspath(svg_p)
    os.makedirs(out, exist_ok=True)
    fr = json.load(open(frames_p, encoding="utf-8"))
    recs, exits = fr["letters"], fr["exits"]
    letters = args[4] if len(args) > 4 else "".join(X for X in C.CAPS if X in recs)
    font = C.Font(font_p)
    paths, layers, ns = svg_info(svg_p)
    WC = None
    if "--no-e3" not in sys.argv:
        import words_caps as WC
    tab = {}
    for X in letters:
        rec = recs[X]
        B = bzs(rec)
        TY = [s["types"] for s in rec["strokes"]]
        sk = C.Skel(font, X)
        zones = TC.junction_zones(sk)
        P = letter_samples(B)
        cusps = cusp_list(B, TY)
        r = {}
        r["S1"], r["S2"] = s1_s2(B, TY)
        r["S3"] = s3(B, TY)
        r["S4"] = s4(B, TY)
        r["S5"] = s5(B)
        r["C1"], r["C2"], r["C3"] = c_rules(X, sk, B, TY, cusps)
        r["E1"] = e1(rec, exits)
        r["E2"] = e2(rec, P)
        r["E3"] = e3(font, X, rec, WC)[0] if WC else NA("skipped")
        r["F1"] = f1(sk, P, zones)
        conn_ref = rec["exit"].get("conn_ref") if rec.get("exit") else None
        r["F2"] = f2(sk, P, conn_ref, zones)
        r["F3"] = f3(sk, P, bool(rec.get("exit")))
        r["F4"] = f4(sk, rec, B)
        r["P1"], r["P2"] = p1_p2(X, paths, ns)
        r["P3"] = p3(cusps)
        tab[X] = r
        print(X, " ".join(f"{k}:{'.' if v['ok'] else ('-' if v['ok'] is None else 'X')}" for k, v in r.items()),
              flush=True)
    ink = (None, "skipped")
    if "--no-inkscape" not in sys.argv:
        ink = inkscape_ok(svg_p, os.path.join(out, "inkscape_export.png"))
    with open(os.path.join(out, "audit_table.json"), "w", encoding="utf-8") as f:
        json.dump(dict(table=tab, inkscape=ink, layers=layers), f, indent=1, default=str)
    lines = ["# K931 s1 capitals: scripted audit", "",
             f"Rules: docs/design/cursive_audit.md (with its Capitals notes). Inkscape export: "
             f"{'ok' if ink[0] else ink}. Layers: {', '.join(l for l in layers if l)}.", "",
             "| | " + " | ".join(RULES) + " |", "|---" * (len(RULES) + 1) + "|"]
    for X in letters:
        lines.append(f"| **{X}** | " + " | ".join(cell(tab[X][k]) for k in RULES) + " |")
    with open(os.path.join(out, "audit_table.md"), "w", encoding="utf-8") as f:
        f.write("\n".join(lines) + "\n")
    fails = ["# K931 s1 capitals: still failing", ""]
    n = 0
    for X in letters:
        for k in RULES:
            v = tab[X][k]
            if v["ok"] is False:
                n += 1
                fails.append(f"- **{X} {k}**: {v['val']}{(' - ' + v['note']) if v['note'] else ''}")
    fails.insert(2, f"{n} failing checks over {len(letters)} capitals.\n")
    with open(os.path.join(out, "still_failing.md"), "w", encoding="utf-8") as f:
        f.write("\n".join(fails) + "\n")
    write_png(tab, letters, os.path.join(out, "audit_table.png"))
    print(f"failing checks: {n}")


if __name__ == "__main__":
    main()
