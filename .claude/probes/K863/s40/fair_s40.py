r"""K863 s40 / K1780 (b): the entry rule. A solved port join (gen_k1009's window objective) can leave its connector
with curvature lobes its two end frames do not force: the long n->X entries Levi named (2026-12-11: i j k p u v m h r
w n s x t y, "discontinuous and bumpy") carry an S-wave mid-length (k + - + where + then - is all the frames need).
The window objective prices the connector's middle too low (20 u windows at the ports, the connector's fairness
scaled by length cubed), so a long connector keeps a wave a short one would not.
The rule: a solved port join whose connector has more VISIBLE curvature sign changes (|k| over BAND 2e-3/u, the
sign carried through the band) than its end frames force (need_sc: the tangents against the chord, then the two end
curvatures; k's entry is forced to + - + this way, so it is left) is re-fitted
between the SAME two frames - attach points, tangents and curvatures unchanged, so the ports, both seams (G2) and both
letters stay as they are - to the fairest quintic: gen_k863o's fit_prm cost (integral of (dk/ds)^2 times length
cubed, the rule the preset joins and fin tails already use), no more sign changes than the frames force, under the
solve's own guards (radius >= R_MIN_U, min speed >= SPEED_RATIO x mean, a0 a1 in [A_LO, A_HI], |b| <= B_LIM, no dip
under the floor). The refit is kept only when its visible sign changes fall to what the frames force and the guards
hold; otherwise the solve stands. A preset join (b, v, w ...) is never a solved port join, so it is never touched.
  python fair_s40.py template <in.svg> <out.svg> [letters] [--report out.txt]
      rewrites context-X-in (the n->X entry) of each letter whose connector the rule changes; everything else in the
      file is byte for byte the input's. Checks first that it reproduces the input's connector (else that letter is
      skipped), and counts connector-body crossings before and after (a refit that adds one is refused).
  import fair_s40; fair_s40.install()   - every later assemble (words, the census) draws its port joins by the rule.
"""
import json
import os
import re
import sys

import numpy as np
from scipy.optimize import minimize

HERE = os.path.dirname(os.path.abspath(__file__))
T = r"C:\Users\lsl\Repositories\knotmaze\.claude\probes\K863\trace"
for p in (HERE, os.path.join(T, "work39", "dbg"), os.path.join(T, "tools")):
    if p not in sys.path:
        sys.path.insert(1, p)
os.environ.setdefault("K926_FINAL_E", "shear")
os.environ.pop("K1009_PINS", None)
import gen_s40 as G  # noqa: E402
import gen_k1027 as G27  # noqa: E402
import gen_k1009 as GK  # noqa: E402
import k886lib as L  # noqa: E402
import fewnode_k930 as FN  # noqa: E402

S = 0.24
BAND = 2e-3 * S          # 1/fu: the visible band (2e-3 /u), as the audit and kplot count lobes
_FIT = {}
# K1780_PULL (env, default 30; 0 = off): weight on the mean squared distance (u^2) from the refit to the solved
# connector it replaces. The solve fits the font's band, so the pull keeps the refit near the font while the sign rule
# still takes the wave out ("the nearest wave-free connector" instead of "the fairest one"). Census (12 solved joins
# the rule changes over the review + K998 + open words): at 0, 3 of 12 went further from the font (in, ip x2); at 30
# all 12 measure closer in dmax and mean (out\census_cmp_pull30.txt); 150 is closer in mean, less so in dmax.
PULL = float(os.environ.get("K1780_PULL", "30") or 0)


def curve(c, n=300):
    return G.curve(c, n)   # gen_k863o's sampler: P (fu), speed, k (1/fu), s (fu)


def vis_sc(k):
    """Visible sign changes of k (sign carried through |k| < BAND)."""
    last, n = 0, 0
    for v in k:
        if not np.isfinite(v) or abs(v) < BAND:
            continue
        sg = 1 if v > 0 else -1
        if last and sg != last:
            n += 1
        last = sg
    return n


def need_sc(fL, fR, near_deg=2.0):
    """The fewest visible curvature sign changes any curve between the two frames can have. The tangent turns
    monotonically only if the end tangents lie on opposite sides of the chord (else it must swing past the chord and
    back: one forced change); then each end curvature over BAND that turns against its end's swing adds one."""
    kL, kR = float(fL[2]), float(fR[2])
    p0, p1 = np.asarray(fL[0], float), np.asarray(fR[0], float)
    t0, t1 = np.asarray(fL[1], float), np.asarray(fR[1], float)
    phi = np.arctan2(*(p1 - p0)[::-1])
    rel = lambda t: (np.degrees(np.arctan2(t[1], t[0]) - phi) + 180.0) % 360.0 - 180.0  # noqa: E731
    a0, a1 = rel(t0), rel(t1)
    best = 9
    for s0 in ([-1, 1] if abs(a0) < near_deg else [np.sign(a0)]):
        for s1 in ([-1, 1] if abs(a1) < near_deg else [np.sign(a1)]):
            seq = [1] if (s0 < 0 < s1) else [-1] if (s0 > 0 > s1) else ([1, -1] if s0 < 0 else [-1, 1])
            if abs(kL) >= BAND and np.sign(kL) != seq[0]:
                seq = [int(np.sign(kL))] + seq
            if abs(kR) >= BAND and np.sign(kR) != seq[-1]:
                seq = seq + [int(np.sign(kR))]
            best = min(best, len(seq) - 1)
    return best


def guards(c, fL, fR, n=300):
    P, sp, k, s = curve(c, n)
    kmax_u = float(np.abs(k).max()) / S
    ratio = float(sp.min() / max(sp.mean(), 1e-12))
    floor = min(0.0, float(fL[0][1]), float(fR[0][1])) - GK.FLOOR_U / S
    dip_u = max(0.0, floor - float(P[:, 1].min())) * S
    return dict(kmax_u=kmax_u, speed_ratio=ratio, dip_u=dip_u, ok=bool(kmax_u <= 1.0 / GK.R_MIN_U and
                                                                    ratio >= GK.SPEED_RATIO and dip_u <= 1e-6))


def fit(fL, fR, prm0, n=300, pull=None):
    """The fairest connector prm between fixed frames (fit_prm's cost, parity sign rule, the solve's guards), pulled
    toward the solved connector (prm0) by `pull` (default PULL)."""
    pull = PULL if pull is None else pull
    key = json.dumps([np.round(np.ravel(fL[0]) - [fL[0][0], 0], 6).tolist(), np.round(fL[1], 9).tolist(),
                      round(float(fL[2]), 9), np.round(np.ravel(fR[0]) - [fL[0][0], 0], 6).tolist(),
                      np.round(fR[1], 9).tolist(), round(float(fR[2]), 9), pull] +
                     ([np.round(prm0, 9).tolist()] if pull else []))
    if key in _FIT:
        return _FIT[key]
    need = need_sc(fL, fR)
    if pull:
        from scipy.spatial import cKDTree
        tree0 = cKDTree(curve(L.connector(fL, fR, tuple(float(v) for v in prm0)), n)[0])
    floor = min(0.0, float(fL[0][1]), float(fR[0][1])) - GK.FLOOR_U / S

    def cost(x):
        a0, a1, b0, b1 = x
        if a0 <= 0.05 or a1 <= 0.05:
            return 1e9
        c = L.connector(fL, fR, tuple(float(v) for v in x))
        P, sp, k, s = curve(c, n)
        dk = np.diff(k)
        ds = np.maximum(np.diff(s), 1e-9)
        Ls = s[-1]
        E = float(np.sum(dk * dk / ds)) * Ls ** 3
        pen = 1e4 * (max(0.0, GK.A_LO - a0) + max(0.0, GK.A_LO - a1) + max(0.0, a0 - GK.A_HI) + max(0.0, a1 - GK.A_HI)
                     + max(0.0, abs(b0) - GK.B_LIM) + max(0.0, abs(b1) - GK.B_LIM))
        kk = k[3:-3]
        sg = np.sign(kk[np.abs(kk) > 1e-6])
        sc = int(np.sum(sg[1:] != sg[:-1])) if len(sg) > 1 else 0
        pen += 1e3 * max(0, sc - need)
        pen += 1e3 * max(0.0, float(np.abs(k).max()) / S - 1.0 / GK.R_MIN_U) ** 2
        pen += 1e4 * max(0.0, GK.SPEED_RATIO - float(sp.min() / max(sp.mean(), 1e-12))) ** 2
        pen += 1e2 * (max(0.0, floor - float(P[:, 1].min())) * S) ** 2
        if pull:
            pen += pull * float(np.mean((tree0.query(P)[0] * S) ** 2))
        return E + pen

    best = None
    for s0 in ([float(v) for v in prm0], [0.5, 0.5, 0.0, 0.0], [0.8, 0.8, 0.0, 0.0], [1.0, 1.0, 0.0, 0.0],
               [0.4, 1.0, 0.5, -0.5], [1.2, 0.6, -0.5, 0.5], [1.5, 1.5, 0.0, 0.0]):
        r = minimize(cost, np.asarray(s0, float), method="Nelder-Mead",
                     options=dict(maxiter=2500, xatol=1e-5, fatol=1e-7))
        if best is None or r.fun < best.fun:
            best = r
    prm = tuple(float(v) for v in best.x)
    _FIT[key] = prm
    return prm


def fair_E(c, n=300):
    P, sp, k, s = curve(c, n)
    dk = np.diff(k)
    ds = np.maximum(np.diff(s), 1e-9)
    return float(np.sum(dk * dk / ds)) * s[-1] ** 3


def refit(fL, fR, prm):
    """None when the rule leaves the join alone; else dict(prm, coeffs, info)."""
    c0 = L.connector(fL, fR, tuple(float(v) for v in prm))
    k0 = curve(c0)[2]
    need = need_sc(fL, fR)
    sc0 = vis_sc(k0)
    info = dict(need=need, sc_before=sc0)
    if sc0 <= need:
        return None
    # the pulled fit first (nearest wave-free connector); when it breaks the sign rule or a guard (h's entry at pull 30:
    # min speed 0.296 < 0.3), the unpulled fairest one
    for pull in ((PULL, 0.0) if PULL else (0.0,)):
        p1 = fit(fL, fR, prm, pull=pull)
        c1 = L.connector(fL, fR, p1)
        k1 = curve(c1)[2]
        g = guards(c1, fL, fR)
        if vis_sc(k1) <= need and g["ok"]:
            break
    info.update(sc_after=vis_sc(k1), E_before=fair_E(c0), E_after=fair_E(c1), turn_before=tot_turn_deg(c0),
                turn_after=tot_turn_deg(c1), prm_before=[float(v) for v in prm],
                prm_after=list(p1), guards=g, pull=pull)
    if info["sc_after"] > need or not g["ok"]:
        info["refused"] = "sign changes" if info["sc_after"] > need else "guards"
        return dict(prm=None, coeffs=None, info=info)
    return dict(prm=p1, coeffs=[np.asarray(v, float) for v in c1], info=info)


_DONE = {}
REPORT = []


def install():
    """Every later solve_join (gen_k1027's, which gen_k863k/gen_k863o/gen_s40's assemble call) applies the rule."""
    orig = G27.solve_join
    if getattr(orig, "_k1780", False):
        return

    def solve_join(B, ports, Lk, Rk, dxR, shearR, pins):
        sol = orig(B, ports, Lk, Rk, dxR, shearR, pins)
        if id(sol) in _DONE:
            return _DONE[id(sol)][1]
        r = refit(sol["fL"], sol["fR"], sol["prm"])
        out = sol
        if r is not None and r["prm"] is not None:
            out = dict(sol)
            out["coeffs"] = r["coeffs"]
            out["prm"] = r["prm"]
            out["k1780"] = r["info"]
        if r is not None:
            REPORT.append((Lk + Rk, r["info"]))
        _DONE[id(sol)] = (sol, out)
        return out
    solve_join._k1780 = True
    G27.solve_join = solve_join


# ---------------------------------------------------------------- the template rewrite
def fmt(v):
    return f"{v:.6f}".rstrip("0").rstrip(".") if abs(v) > 1e-9 else "0"


def d_of(bzs_u):
    p0 = bzs_u[0][0]
    out = [f"M {fmt(p0[0])},{fmt(p0[1])}"]
    for b in bzs_u:
        out.append("C " + " ".join(f"{fmt(p[0])},{fmt(p[1])}" for p in b[1:]))
    return " ".join(out)


def poly(bzs, n=60):
    t = np.linspace(0, 1, n + 1)
    pts = []
    for j, b in enumerate(bzs):
        b = np.asarray(b, float)
        P = ((1 - t) ** 3)[:, None] * b[0] + (3 * (1 - t) ** 2 * t)[:, None] * b[1] + \
            (3 * (1 - t) * t * t)[:, None] * b[2] + (t ** 3)[:, None] * b[3]
        pts.append(P if j == 0 else P[1:])
    return np.vstack(pts)


def crossings(A_, Bs, excl_pts, excl_r):
    """Segment intersections between polyline A_ and each polyline in Bs, away from excl_pts (radius excl_r)."""
    n = 0
    a0, a1 = A_[:-1], A_[1:]
    for Bp in Bs:
        b0, b1 = Bp[:-1], Bp[1:]
        d1 = a1 - a0
        d2 = b1 - b0
        den = d1[:, None, 0] * d2[None, :, 1] - d1[:, None, 1] * d2[None, :, 0]
        w = b0[None, :, :] - a0[:, None, :]
        with np.errstate(divide="ignore", invalid="ignore"):
            ta = (w[..., 0] * d2[None, :, 1] - w[..., 1] * d2[None, :, 0]) / den
            tb = (w[..., 0] * d1[:, None, 1] - w[..., 1] * d1[:, None, 0]) / den
        hit = (np.abs(den) > 1e-12) & (ta >= 0) & (ta < 1) & (tb >= 0) & (tb < 1)
        for i, j in zip(*np.nonzero(hit)):
            p = a0[i] + ta[i, j] * d1[i]
            cosang = abs(float(np.dot(d1[i], d2[j]))) / max(float(np.linalg.norm(d1[i]) * np.linalg.norm(d2[j])), 1e-12)
            if np.degrees(np.arccos(min(1.0, cosang))) < GRAZE_DEG:
                continue   # a graze along the stroke it merges into or retraces (p, t: 0.1-0.9 deg), not a crossing
            if all(np.linalg.norm(p - e) > excl_r for e in excl_pts):
                n += 1
    return n


GRAZE_DEG = 10.0


def tot_turn_deg(c, n=300):
    P, sp, k, s = curve(c, n)
    return float(np.degrees(np.sum(np.abs(0.5 * (k[1:] + k[:-1])) * np.diff(s))))


def template(src, dst, letters, report, parts="in"):
    """parts: "in" (context-X-in, the n->X join), "out" (context-X-out, the X->n join) or "in,out"."""
    text = open(src, encoding="utf-8").read()
    lines = []
    for part in parts.split(","):
        text, ln = _template_part(src, text, letters, part)
        lines += ln
    open(dst, "w", encoding="utf-8", newline="").write(text)
    out = "\n".join(lines) + "\n"
    if report:
        open(report, "w", encoding="utf-8").write(out)
    print(out)


MID = 2   # assemble's index of the middle letter of "nXn" (letters are 0, 2, 4; joins between)


def _template_part(src, text, letters, part):
    from k863lib import Font
    import tpl
    font = Font(os.path.join(T, "font", "PlaywriteUSTrad[wght].ttf"))
    build = os.path.join(T, "work39", "cand", "J3NW_a")
    B = json.load(open(os.path.join(build, "bodies.json")))
    P = json.load(open(os.path.join(build, "join_params.json")))
    ports = G.load_ports(os.path.join(T, "work28", "ports_k990e.json"), "M")
    Lt = tpl.load(src)
    lines = []
    for X0 in letters:
        X = f"{X0} {part}"
        if part not in Lt.get(X0, {}):
            lines.append(f"{X}: the template has no context-{X0}-{part}; left")
            continue
        A = G.assemble(font, B, P, "n" + X0 + "n", with_ref=False, ports=ports)
        if part == "in":
            js = [jj for jj in A["joins"] if jj.get("R") == X0 and jj.get("L") == "n" and jj.get("iR") == MID]
        else:
            js = [jj for jj in A["joins"] if jj.get("L") == X0 and jj.get("R") == "n" and jj.get("iL") == MID]
        if not js or js[0].get("src") != "solved":
            lines.append(f"{X}: no solved port join ({js[0].get('src') if js else 'none'}); left")
            continue
        j = js[0]
        x0 = [lt for lt in A["letters"] if lt["i"] == MID][0]["x"]
        old = [np.asarray(b, float) - [x0, 0.0] for b in FN.conn_beziers(j["coeffs"])]
        tin = [np.asarray(b, float) for b in Lt[X0][part]]
        if len(tin) != len(old):
            lines.append(f"{X}: template in has {len(tin)} cubics, the solve {len(old)}; left")
            continue
        ox = tin[0][0][0] - S * old[0][0][0]
        by = tin[0][0][1] + S * old[0][0][1]
        dev = max(float(np.abs(np.stack([ox + S * b[:, 0], by - S * b[:, 1]], 1) - tb).max())
                  for b, tb in zip(old, tin))
        if dev > 1e-3:
            lines.append(f"{X}: the solve does not reproduce the template's connector (max {dev:.4f} u); left")
            continue
        r = refit(j["fL"], j["fR"], j["prm"])
        if r is None:
            lines.append(f"{X}: sign changes {vis_sc(curve(L.connector(j['fL'], j['fR'], tuple(j['prm'])))[2])} "
                         f"<= {need_sc(j['fL'], j['fR'])} forced; left")
            continue
        inf = r["info"]
        if r["prm"] is None:
            lines.append(f"{X}: refit REFUSED ({inf['refused']}): {inf}")
            continue
        new = [np.asarray(b, float) - [x0, 0.0] for b in FN.conn_beziers(r["coeffs"])]
        to_u = lambda bz: [np.stack([ox + S * b[:, 0], by - S * b[:, 1]], 1) for b in bz]  # noqa: E731
        nu, ou = to_u(new), to_u(old)
        # crossings with both letters' strokes (template u), away from the two attach points
        bodies = [poly(to_u([np.asarray(b, float) - [x0, 0.0] for b in st])) for lt in A["letters"]
                  for st in lt["strokes"]]
        ends = [ou[0][0], ou[-1][3]]
        cx0 = crossings(poly(ou), bodies, ends, GK.EXCL_U)
        cx1 = crossings(poly(nu), bodies, ends, GK.EXCL_U)
        seam = max(float(np.abs(nu[0][0] - ou[0][0]).max()), float(np.abs(nu[-1][3] - ou[-1][3]).max()))
        g = inf["guards"]
        if cx1 > cx0:
            lines.append(f"{X}: refit REFUSED (crossings {cx0} -> {cx1})")
            continue
        pat = re.compile(r'(<path id="context-' + X0 + "-" + part + r'" d=")([^"]*)(")')
        if len(pat.findall(text)) != 1:
            lines.append(f"{X}: path context-{X0}-{part} not found once; left")
            continue
        text = pat.sub(lambda m: m.group(1) + d_of(nu) + m.group(3), text)
        lines.append(f"{X}: REFIT  sign changes {inf['sc_before']} -> {inf['sc_after']} (forced {inf['need']}); "
                     f"pull {inf['pull']:g}; "
                     f"total turning {inf['turn_before']:.1f} -> {inf['turn_after']:.1f} deg; "
                     f"fairness {inf['E_before']:.3g} -> {inf['E_after']:.3g}; cubics {len(old)} -> {len(new)}; "
                     f"ends moved {seam:.2e} u; kmax {g['kmax_u']:.3f}/u speed {g['speed_ratio']:.2f} dip "
                     f"{g['dip_u']:.2f} u; crossings {cx0} -> {cx1}; prm {[round(v, 3) for v in inf['prm_before']]}"
                     f" -> {[round(v, 3) for v in inf['prm_after']]}")
    return text, lines


if __name__ == "__main__":
    a = [x for x in sys.argv[1:]]
    rep = None
    if "--report" in a:
        rep = a[a.index("--report") + 1]
        a = a[:a.index("--report")] + a[a.index("--report") + 2:]
    parts = "in"
    if "--parts" in a:
        parts = a[a.index("--parts") + 1]
        a = a[:a.index("--parts")] + a[a.index("--parts") + 2:]
    if a[0] == "template":
        template(a[1], a[2], a[3] if len(a) > 3 else "abcdefghijklmnopqrstuvwxyz", rep, parts)
