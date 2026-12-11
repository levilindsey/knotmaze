r"""K863 s40 / K1780 (a): smoothness audit of every letter's pen strokes in a cursive template (out39 layout).
  python audit_s40.py <template.svg> <out.txt> [--json out.json] [--boxes crops.json]
Pieces per letter X (template units = u, x-height 120 u):
  entry - the pen path into X as the template shows it: context-X-in (the n->X connector), then through its seam
          onto X's first stroke (merge: on along the stroke; retrace: back up the stub to the stroke's start, the cusp,
          then down the stroke), up to RUN_U past the seam or the stroke's first intended corner.
  body  - every Letters-layer stroke (the entry run-on excluded from the first stroke's count is NOT excluded: the
          body is measured whole, so an entry fault in the first stroke shows in both rows).
  exit  - context-X-out (X -> n connector).   tail - context-X-tail-1 (X's word-end tail).
Measures and bounds (a value over its bound is a flag; ratio = value / bound):
  brk   tangent break at a node, deg, bound BRK_DEG; a break over CORNER_DEG is a corner: 'cusp' if the template's own
        node there is a cusp of >= 150 deg (a retrace the pen reverses on), else reported as a corner to check
        against the font.
  dk    curvature jump at a node, |k1 - k0| in 1/u, bound DK_ABS plus DK_REL * max(|k0|, |k1|).
  wig   a curvature lobe bounded by inflections on both sides (sign carried through |k| < BAND), shorter than
        WIG_LEN u, with peak |k| over WIG_K: a wiggle; value = peak |k| / WIG_K.
  bump  a SECONDARY |k| peak inside one sign lobe (not the lobe's highest), its prominence (above the higher dip
        toward the nearest higher peak on either side) over BUMP_PROM: a curvature bump without a sign change.
  wave  connectors (in, out, tail) only: visible curvature sign changes beyond the fewest the two end frames force
        (need_geo: end tangents against the chord, then the end curvatures); value = the excess. This is what Levi's
        bumpy entries are (2026-12-11): a + - + - S-wave mid-connector where + - is all the frames need.
  Curvature where a cubic's speed is under 2 % of its peak (a degenerate end) or the radius is under K_MASK_R u is
  masked (no pen draws it; it made the first draft flag tail ends at |k| 4e4).
  seg   a cubic shorter than SEG_MIN u.   arm  a control arm shorter than ARM_MIN u, or under ARM_REL of its chord,
        at a smooth node (a stubby arm puts a curvature spike at the node).
"""
import json
import math
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import tpl  # noqa: E402

BAND = 2e-3
BRK_DEG, CORNER_DEG = 2.0, 25.0
DK_ABS, DK_REL = 0.006, 0.35
WIG_LEN, WIG_K = 70.0, 0.004
BUMP_PROM, BUMP_WIN = 0.004, 25.0
SEG_MIN, ARM_MIN, ARM_REL = 2.0, 0.4, 0.04
RUN_U = 60.0
CUSP_WIN = 1.0   # u either side of a designed cusp left out of the lobe tests
K_MASK_R = 1.0
NAMED = "ijkpuvmhrwnsxty"


def need_geo(chain, near_deg=2.0):
    """The fewest visible curvature sign changes any curve between this chain's two end frames can have (the rule
    fair_s40.need_sc applies to the generator's frames): the tangent turns monotonically only if the end tangents lie
    on opposite sides of the chord, else it swings past the chord and back (one forced change); then an end
    curvature over BAND turning against its end's swing adds one. Template y is down: flipped to y up here."""
    fl = lambda v: np.array([v[0], -v[1]])  # noqa: E731
    p0, p1 = fl(chain[0][0]), fl(chain[-1][3])
    t0, t1 = fl(tpl.end_tangent(chain[0], False)), fl(tpl.end_tangent(chain[-1], True))
    kL, kR = tpl.end_curv(chain[0], False), tpl.end_curv(chain[-1], True)
    phi = math.atan2(p1[1] - p0[1], p1[0] - p0[0])
    rel = lambda t: (math.degrees(math.atan2(t[1], t[0]) - phi) + 180.0) % 360.0 - 180.0  # noqa: E731
    a0, a1 = rel(t0), rel(t1)
    best = 9
    for s0 in ([-1, 1] if abs(a0) < near_deg else [np.sign(a0)]):
        for s1 in ([-1, 1] if abs(a1) < near_deg else [np.sign(a1)]):
            seq = [1] if (s0 < 0 < s1) else [-1] if (s0 > 0 > s1) else ([1, -1] if s0 < 0 else [-1, 1])
            if np.isfinite(kL) and abs(kL) >= BAND and np.sign(kL) != seq[0]:
                seq = [int(np.sign(kL))] + seq
            if np.isfinite(kR) and abs(kR) >= BAND and np.sign(kR) != seq[-1]:
                seq = seq + [int(np.sign(kR))]
            best = min(best, len(seq) - 1)
    return best


def A(bz):
    return [np.asarray(b, float) for b in bz]


def split(b, t):
    p0, p1, p2, p3 = b
    a, bb, c = p0 + (p1 - p0) * t, p1 + (p2 - p1) * t, p2 + (p3 - p2) * t
    d, e = a + (bb - a) * t, bb + (c - bb) * t
    f = d + (e - d) * t
    return np.array([p0, a, d, f]), np.array([f, e, c, p3])


def rev(chain):
    return [b[::-1].copy() for b in chain[::-1]]


def nearest(chain, pt):
    best = (1e18, 0, 0.0)
    for j, b in enumerate(chain):
        t = np.linspace(0, 1, 801)
        P, _, _ = tpl.ev(b, t)
        d = np.linalg.norm(P - pt, axis=1)
        i = int(np.argmin(d))
        if d[i] < best[0]:
            best = (float(d[i]), j, float(t[i]))
    return best


def sample(chain, n=160):
    """Dense samples: points, s (u), k (1/u, + = left on paper), cubic index; node s values."""
    Ps, ks, idx, nodes = [], [], [], []
    for j, b in enumerate(chain):
        t = np.linspace(0.0, 1.0, n + 1)
        P, D1, D2 = tpl.ev(b, t)
        k, sp = tpl.curv(D1, D2)
        # a degenerate end (a control point on its end point) has speed -> 0 there and a curvature spike no pen draws:
        # mask it (speed under 2 % of the cubic's peak, or a radius under K_MASK_R u)
        k = np.where((sp < 0.02 * np.nanmax(sp)) | (np.abs(k) > 1.0 / K_MASK_R), np.nan, k)
        if j:
            P, k = P[1:], k[1:]
        Ps.append(P)
        ks.append(k)
        idx.append(np.full(len(P), j))
    P = np.vstack(Ps)
    s = np.concatenate([[0.0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))])
    idx = np.concatenate(idx)
    for j in range(1, len(chain)):
        nodes.append(float(s[np.argmax(idx == j)]))
    return P, s, np.concatenate(ks), idx, nodes


def lobes(k, s):
    """Sign lobes (sign carried through the band): list of (sign, i0, i1)."""
    sg = np.zeros(len(k), int)
    last = 0
    for i in range(len(k)):
        if np.isfinite(k[i]) and abs(k[i]) >= BAND:
            last = 1 if k[i] > 0 else -1
        sg[i] = last
    first = next((v for v in sg if v), 0)
    sg[sg == 0] = first
    out, i0 = [], 0
    for i in range(1, len(sg) + 1):
        if i == len(sg) or sg[i] != sg[i0]:
            out.append((int(sg[i0]), i0, i - 1))
            i0 = i
    return out


def measure(chain, label, skip_nodes=(), seg_from=0.0, conn=False, corner_ok=None):
    """Faults on one chain. skip_nodes: node indices (1..) that are intended (the retrace cusp, a seam).
    seg_from: faults at s < seg_from are not counted (an entry's measured run starts at the connector's start)."""
    P, s, k, idx, nodes = sample(chain)
    F = []
    for j in range(1, len(chain)):
        b0, b1 = chain[j - 1], chain[j]
        sn = nodes[j - 1]
        T0, T1 = tpl.end_tangent(b0, True), tpl.end_tangent(b1, False)
        brk = abs(tpl.ang(T0, T1))
        k0, k1 = tpl.end_curv(b0, True), tpl.end_curv(b1, False)
        at = b1[0]
        if j in skip_nodes:
            continue
        if brk > CORNER_DEG:
            kind = "cusp" if brk >= 150 else "corner"
            if corner_ok is not None and corner_ok(at):
                kind += " (font)"
            F.append(dict(m="corner", kind=kind, v=round(brk, 1), ratio=0.0 if "cusp" in kind or "font" in kind
                          else brk / BRK_DEG, s=sn, at=at.tolist(), node=j))
            continue
        if brk > BRK_DEG:
            F.append(dict(m="brk", v=round(brk, 2), ratio=brk / BRK_DEG, s=sn, at=at.tolist(), node=j))
        if np.isfinite(k0) and np.isfinite(k1):
            dk = abs(k1 - k0)
            bound = DK_ABS + DK_REL * max(abs(k0), abs(k1))
            if dk > bound:
                F.append(dict(m="dk", v=round(dk, 4), k0=round(k0, 4), k1=round(k1, 4), ratio=dk / bound, s=sn,
                              at=at.tolist(), node=j))
        l0 = float(np.linalg.norm(b0[3] - b0[2]))
        l1 = float(np.linalg.norm(b1[1] - b1[0]))
        for arm, bb in ((l0, b0), (l1, b1)):
            ch = float(np.linalg.norm(bb[3] - bb[0]))
            if arm < ARM_MIN or arm < ARM_REL * ch:
                F.append(dict(m="arm", v=round(arm, 2), chord=round(ch, 1), ratio=max(ARM_MIN / max(arm, 1e-6),
                              ARM_REL * ch / max(arm, 1e-6)), s=sn, at=at.tolist(), node=j))
                break
    for j, b in enumerate(chain):
        L = float(np.sum(np.linalg.norm(np.diff(tpl.ev(b, np.linspace(0, 1, 41))[0], axis=0), axis=1)))
        if L < SEG_MIN:
            F.append(dict(m="seg", v=round(L, 2), ratio=SEG_MIN / max(L, 1e-3), s=float(s[np.argmax(idx == j)]),
                          at=b[0].tolist(), node=j))
    # a designed cusp (a skipped node turning >= 150 deg: the retrace's stub tip) reverses the travel direction, so the
    # signed curvature flips there by construction; lobes are found on each side of it separately (a lobe that ends
    # at the cusp is an end lobe, never a wiggle)
    cuts = []
    for j in sorted(skip_nodes):
        if 0 < j < len(chain) and abs(tpl.ang(tpl.end_tangent(chain[j - 1], True),
                                              tpl.end_tangent(chain[j], False))) >= 150:
            cuts.append(int(np.argmax(idx == j)))
    if cuts:
        # the samples within CUSP_WIN u of the tip flip sign in 0.2 u slivers: not a pen's curvature
        k = k.copy()
        for c in cuts:
            k[np.abs(s - s[c]) < CUSP_WIN] = np.nan
    parts = []
    for a0, a1 in zip([0] + cuts, cuts + [len(k)]):
        if a1 - a0 > 2:
            parts.append([(sg, i0 + a0, i1 + a0) for sg, i0, i1 in lobes(k[a0:a1], s[a0:a1])])
    lb = [l for p in parts for l in p]
    ends = {id(p[0]) for p in parts} | {id(p[-1]) for p in parts}
    ninf = sum(len(p) - 1 for p in parts)
    need = need_geo(chain) if conn else None
    if conn and ninf > need:
        # the weakest interior lobe marks where the unforced wave is
        inner = lb[1:-1] or lb
        wk = min(inner, key=lambda l: float(np.nanmax(np.abs(k[l[1]:l[2] + 1]))))
        iw = wk[1] + int(np.nanargmax(np.abs(k[wk[1]:wk[2] + 1])))
        F.append(dict(m="wave", v=ninf - need, ratio=1.0 + (ninf - need), s=float(s[iw]), at=P[iw].tolist(),
                      sign_changes=ninf, forced=need, infl_s=[round(float(s[l[1]]), 1) for l in lb[1:]]))
    for l in lb:
        sg, i0, i1 = l
        if id(l) in ends:
            continue
        ln = float(s[i1] - s[i0])
        pk = float(np.nanmax(np.abs(k[i0:i1 + 1])))
        ipk = i0 + int(np.nanargmax(np.abs(k[i0:i1 + 1])))
        if ln < WIG_LEN and pk > WIG_K and s[ipk] >= seg_from:
            F.append(dict(m="wig", v=round(pk, 4), len=round(ln, 1), ratio=pk / WIG_K, s=float(s[ipk]),
                          at=P[ipk].tolist()))
    # bump: a SECONDARY |k| peak inside one sign lobe (the lobe's own highest peak is its shape, not a fault):
    # prominence = the peak minus the higher of the two dips toward the nearest higher peak on each side (the lobe's
    # end where there is none); a non-highest peak whose prominence is over BUMP_PROM is a bump (an elbow)
    a = np.abs(k)
    for sg, i0, i1 in lb:
        seg = a[i0:i1 + 1]
        if np.all(~np.isfinite(seg)):
            continue
        top = i0 + int(np.nanargmax(seg))
        for i in range(i0 + 1, i1):
            if not (np.isfinite(a[i]) and np.isfinite(a[i - 1]) and np.isfinite(a[i + 1])):
                continue
            if i == top or not (a[i] >= a[i - 1] and a[i] > a[i + 1]):
                continue
            hl = [q for q in range(i - 1, i0 - 1, -1) if np.isfinite(a[q]) and a[q] > a[i]]
            hr = [q for q in range(i + 1, i1 + 1) if np.isfinite(a[q]) and a[q] > a[i]]
            bl = np.nanmin(a[(hl[0] if hl else i0):i + 1])
            br = np.nanmin(a[i:(hr[0] if hr else i1) + 1])
            prom = float(a[i] - max(bl, br))
            if prom > BUMP_PROM and s[i] >= seg_from:
                F.append(dict(m="bump", v=round(float(a[i]), 4), prom=round(prom, 4), ratio=prom / BUMP_PROM,
                              s=float(s[i]), at=P[i].tolist()))
    for f in F:
        f["piece"] = label
        f["s"] = round(f["s"], 1)
    return F, dict(len=float(s[-1]), ninf=ninf, kmax=float(np.nanmax(np.abs(k))))


def entry_path(d):
    """The pen path through the entry: connector + body run-on. Returns chain, skip nodes, seam info."""
    conn = A(d["in"])
    end = conn[-1][3]
    Tc = tpl.end_tangent(conn[-1], True)
    best = (1e18,)
    for si, (pid, bz, nt) in enumerate(d["body"]):
        ch = A(bz)
        r = nearest(ch, end)
        if r[0] < best[0]:
            best = (r[0], si, r[1], r[2])
    gap, si, j, t = best
    st = A(d["body"][si][1])
    _, D1, _ = tpl.ev(st[j], np.array([t]))
    ang = tpl.ang(Tc, D1[0] / np.linalg.norm(D1[0]))
    nc = len(conn)
    if abs(ang) < 90:
        left, right = split(st[j], t)
        run = ([right] if np.linalg.norm(right[3] - right[0]) > 1e-6 else []) + st[j + 1:]
        chain = conn + run
        skip = {nc}  # the seam itself is measured separately (gap, angle)
        cusp_node = None
    else:
        left, right = split(st[j], t)
        stub = st[:j] + ([left] if np.linalg.norm(left[3] - left[0]) > 1e-6 else [])
        chain = conn + rev(stub) + st
        cusp_node = nc + len(stub)
        skip = {nc, cusp_node}
    # trim to RUN_U past the seam (whole cubics)
    P, s, k, idx, nodes = sample(chain)
    s_seam = nodes[nc - 1] if nc - 1 < len(nodes) else s[-1]
    s_end = s_seam + RUN_U + (0.0 if cusp_node is None else nodes[cusp_node - 1] - s_seam)
    keep = len(chain)
    for q in range(nc, len(chain)):
        if q - 1 < len(nodes) and nodes[q - 1] > s_end:
            keep = q
            break
    return chain[:keep], skip, dict(stroke=si + 1, cubic=j, t=round(t, 3), gap=round(gap, 3), angle=round(ang, 1),
                                    retrace=cusp_node is not None, s_seam=round(s_seam, 1),
                                    stub_u=round(0.0 if cusp_node is None else nodes[cusp_node - 1] - s_seam, 1))


def main():
    a = sys.argv[1:]
    L = tpl.load(a[0])
    out_p = a[1]
    rows, allF, info = [], [], {}
    for X in "abcdefghijklmnopqrstuvwxyz":
        d = L[X]
        F = []
        inf = {}
        if "in" in d:
            ch, skip, seam = entry_path(d)
            f, m = measure(ch, "entry", skip_nodes=skip, conn=False)
            # connector-only inflections
            f2, m2 = measure(A(d["in"]), "entry", conn=True)
            for x in f:
                x["piece"] = "entry" if x["s"] < seam["s_seam"] - 0.5 else "entry-run"
            F += f + [x for x in f2 if x["m"] == "wave"]
            inf["entry"] = dict(seam, ninf_conn=m2["ninf"], conn_len=round(m2["len"], 1))
        for si, (pid, bz, nt) in enumerate(d["body"]):
            f, m = measure(A(bz), f"body s{si + 1}")
            F += f
        for pc in ("out", "tail"):
            if pc in d:
                f, m = measure(A(d[pc]), pc, conn=True)
                F += f
                inf[pc] = dict(ninf=m["ninf"], len=round(m["len"], 1))
        for f in F:
            f["X"] = X
        allF += F
        info[X] = inf
    lines = [__doc__.strip().splitlines()[0], ""]
    lines.append(f"bounds: brk {BRK_DEG} deg (corner > {CORNER_DEG}); dk {DK_ABS} + {DK_REL}*|k| /u; wiggle lobe < "
                 f"{WIG_LEN} u, |k| > {WIG_K} /u; bump: a secondary peak in a lobe, prominence > {BUMP_PROM} /u; "
                 f"wave: sign changes > forced (connectors); seg < {SEG_MIN} u; arm < {ARM_MIN} u or < {ARM_REL} chord. Band {BAND} /u.")
    lines.append("")
    hdr = f"{'X':2} {'score':>6} {'entry (grey)':>30} {'seam + 60 u run':>30} {'body':>34} {'exit':>18} {'tail':>18}"
    summ = []
    for X in "abcdefghijklmnopqrstuvwxyz":
        F = [f for f in allF if f["X"] == X and f["ratio"] > 1.0]
        cell = {}
        for pc in ("entry", "entry-run", "body", "out", "tail"):
            G = [f for f in F if f["piece"] == pc or (pc in ("body",) and f["piece"].startswith(pc))]
            G.sort(key=lambda f: -f["ratio"])
            cell[pc] = (sum(math.log(f["ratio"]) + 1 for f in G), G)
        score = sum(v[0] for v in cell.values())
        summ.append((score, X, cell))
    summ.sort(key=lambda r: -r[0])
    lines.append(hdr)
    for score, X, cell in summ:
        def fmt(G):
            if not G:
                return "-"
            c = {}
            for f in G:
                c.setdefault(f["m"], []).append(f)
            return " ".join(f"{m}{len(v)}:{max(x['v'] for x in v)}" for m, v in c.items())
        nm = "*" if X in NAMED else " "
        lines.append(f"{X}{nm} {score:6.1f} {fmt(cell['entry'][1]):>30} {fmt(cell['entry-run'][1]):>30} {fmt(cell['body'][1]):>34} "
                     f"{fmt(cell['out'][1]):>18} {fmt(cell['tail'][1]):>18}")
    lines.append("")
    lines.append("(* = an entry Levi named. cell = measure+count:worst value)")
    miss = [X for X in NAMED if not any(f["X"] == X and f["piece"].startswith("entry") and f["ratio"] > 1 for f in allF)]
    lines.append(f"named entries NOT flagged: {miss or 'none'}")
    extra = sorted({f["X"] for f in allF if f["piece"].startswith("entry") and f["ratio"] > 1 and f["X"] not in NAMED})
    lines.append(f"unnamed entries flagged: {extra}")
    lines.append("")
    lines.append("All flags (ratio > 1), by letter:")
    for score, X, cell in summ:
        for pc in ("entry", "body", "out", "tail"):
            for f in cell[pc][1]:
                ex = {kk: vv for kk, vv in f.items() if kk not in ("X", "piece", "m", "v", "ratio", "s", "at")}
                lines.append(f"  {X} {f['piece']:8} {f['m']:6} {f['v']!s:>8} ratio {f['ratio']:5.2f} at s {f['s']:6.1f} "
                             f"({f['at'][0]:.1f}, {f['at'][1]:.1f}) {ex if ex else ''}")
    lines.append("")
    lines.append("Entry seams (template): " + "; ".join(
        f"{X} {info[X]['entry']['angle']} deg gap {info[X]['entry']['gap']} conn infl {info[X]['entry']['ninf_conn']}"
        for X in "abcdefghijklmnopqrstuvwxyz" if "entry" in info[X]))
    open(out_p, "w", encoding="utf-8").write("\n".join(lines) + "\n")
    if "--json" in a:
        json.dump(dict(flags=[f for f in allF], info=info), open(a[a.index("--json") + 1], "w"), indent=0)
    if "--boxes" in a:
        bx = []
        R = 14.0
        for score, X, cell in summ:
            for pc in ("entry", "body", "out", "tail"):
                for f in cell[pc][1]:
                    x, y = f["at"]
                    bx.append(dict(name=f"{X} {f['piece']} {f['m']} {f['v']}", box=[x - R, y - R, x + R, y + R],
                                   marks=[[x, y]]))
        json.dump(bx, open(a[a.index("--boxes") + 1], "w"))
    print(out_p, len([f for f in allF if f["ratio"] > 1]), "flags")


if __name__ == "__main__":
    main()
