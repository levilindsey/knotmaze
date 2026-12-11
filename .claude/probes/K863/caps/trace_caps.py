"""K931 s1: trace the 26 cursive capitals (Playwrite US Trad, wght-100 centreline) into cursive_capitals.svg.

Usage: python -I -B trace_caps.py <font.ttf> <lowercase_template.svg> <out.svg> <frames.json> [letters]

Per pen stroke: the route (ROUTES, waypoints in glyph fu, 'c' = a cusp) runs over the wght-100 skeleton (Dijkstra
between waypoints); free ends and cusps on skeleton ends extend to the centre of the stroke's round tip; the path is
split at its cusps, each piece smoothed (gaussian, 2.5 fu) and fitted by a least-squares cubic B-spline (knots uniform
in arc length, the worst span bisected until the fit is within FIT_TOL, capped by audit rule S4), which is C2, then
written as Beziers. Near the skeleton's junction clusters the samples are down-weighted, so the spline bridges the
skeleton's crossing artifacts. A joining capital's exit stroke is fitted to the connector's end, then cut where its
frame best matches its class's lowercase exit (n, c or g: height, then direction) and refitted to the cut.
Entries: capslib's ENTRY_CONES (from below, from above) at stroke 1's start; see capslib.
"""
import json
import math
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np  # noqa: E402
from scipy.ndimage import gaussian_filter1d  # noqa: E402
from scipy.interpolate import BSpline, make_lsq_spline  # noqa: E402
from scipy.spatial import cKDTree  # noqa: E402
import capslib as C  # noqa: E402

U = C.U
FIT_TOL = 2.0          # fu, max distance of the spline to the smoothed skeleton path (0.48 u)
SMOOTH = 2.5           # fu
PARAM_ITERS = 6
RETRACE_U = 3.0        # u: a piece after a reversal shares the run within this of the piece before
RETRACE_W = 20.0       # fit weight on the shared run (measured: 200 leaves a longer ghost past the run)
RETRACE_MIN_U = 15.0   # u: ... if that run is at least this long (P3's ghost bound)
RETRACE_CUTBACK_U = (0.0, 8.0, 16.0, 24.0, 32.0)  # u: the shared run may end this far before the junction zone,
#                        (40 and 48 measured on R: no lower ghost)
#                        the stretch between left free (a shallow Y's branch leaves the stem below the zone)
GHOST_MAX_U = 15.0     # P3's bound, used to pick the cutback
MIN_SPAN_U = 8.0       # never bisect a span below 2 x this (S5: segments >= 6 u)
JUNC_PAD = 24.0        # fu past a junction cluster's radius where samples are down-weighted
KAPPA_W = 0.0          # fu: knot density grows by this x |k| (tried 120: worse fits; kept off)
EXIT_WIN = 40.0 / 0.24 # fu of the exit piece bent onto its class frame
PEN = "fill:none;stroke:#000000;stroke-width:6;stroke-linecap:round;stroke-linejoin:round"
c_ = "c"

# Pen routes over the wght-100 skeleton, glyph fu (x from the capital's origin, y up from the baseline). Node and
# edge-quarter points come from graph_sheet.py's graph.txt. One list per pen stroke, in pen order.
ROUTES = {
    "A": [[(1024, 874), (482, 892), (180, 384), (480, 34), (887, 472), (928, 570), (964, 670), (998, 770),
           (1024, 874), (1084, 1006, c_), (1024, 874), (998, 770), (964, 670), (928, 570), (887, 472), (804, 184),
           (926, 36), (1110, 286), (1316, 509)]],
    "B": [[(209, 691), (281, 748), (355, 808), (425, 878), (494, 940), (526, 998, c_), (494, 940), (443, 711),
           (374, 534), (315, 353), (256, 172), (189, -3, c_), (256, 172), (315, 353), (374, 534), (443, 711),
           (645, 928), (922, 974), (955, 711), (717, 544), (623, 537, c_), (717, 544), (900, 382), (857, 138),
           (643, 11), (391, 44)]],
    "C": [[(968, 892), (392, 846), (184, 253), (680, 56), (1137, 509)]],
    "D": [[(562, 834), (497, 660), (440, 483), (382, 306), (325, 129), (298, 64), (203, -2), (106, 54), (166, 138),
           (281, 108), (345, 81), (868, 116), (1098, 616), (754, 996), (271, 759)]],
    "E": [[(829, 890), (624, 996), (402, 922), (302, 712), (424, 526), (616, 528, c_), (424, 526), (134, 254),
           (391, 2), (758, 198), (1041, 509)]],
    "F": [[(926, 936), (897, 830), (864, 724), (831, 619), (803, 512), (790, 510), (660, 176), (363, 9), (128, 270),
           (437, 282)],
          [(342, 838), (470, 936), (616, 991), (778, 986), (926, 936), (1196, 986)],
          [(600, 508), (971, 516)]],
    "G": [[(43, 4), (119, 19), (189, 51), (254, 97), (314, 153), (364, 208), (410, 268), (453, 330), (491, 391),
           (544, 490), (590, 591), (615, 659), (664, 872), (546, 976), (447, 785), (561, 626), (646, 628), (769, 660),
           (885, 712), (994, 780), (1098, 861), (1114, 877), (1138, 877), (1138, 854), (1125, 834), (1083, 703),
           (1039, 572), (993, 443), (943, 315), (912, 249), (821, 100), (673, 12), (501, 38), (363, 151), (317, 210),
           (244, 326), (186, 450), (307, 418), (435, 372), (511, 349), (601, 326), (693, 308), (788, 294), (883, 285),
           (974, 280), (1100, 280)]],
    "H": [[(265, 894), (340, 956), (430, 986), (516, 950), (608, 978), (624, 998, c_), (608, 978), (574, 856),
           (536, 736), (498, 617), (466, 496), (440, 401), (396, 306), (363, 202), (330, 100), (291, 0)],
          [(1187, 991), (1131, 835), (1080, 678), (1029, 520), (984, 360), (945, 300), (928, 221), (907, 145),
           (882, 70), (853, -2)],
          [(932, 380), (863, 495), (736, 540), (595, 538), (466, 496), (440, 401), (536, 333), (658, 317), (782, 324),
           (904, 340), (1148, 395)]],
    "I": [[(437, 282), (168, 317), (214, 101), (455, 5), (692, 122), (750, 175), (976, 578), (869, 994), (635, 654),
           (704, 187), (741, 112), (924, 6), (1079, 168), (1204, 355), (1363, 509)]],
    "J": [[(376, 164), (291, 695), (695, 986), (658, 484), (498, -31), (468, -75), (383, -345), (165, -490),
           (230, -244), (468, -75), (498, -31), (663, 75), (806, 220), (929, 379), (1078, 505)]],
    "K": [[(264, 894), (340, 956), (429, 986), (516, 950), (608, 977), (626, 1000, c_), (608, 977), (576, 859),
           (538, 744), (501, 628), (469, 511), (422, 384), (380, 256), (338, 126), (292, 0)],
          [(1209, 976), (1028, 954), (912, 796), (806, 632), (654, 510), (469, 511, c_), (654, 510), (752, 220),
           (890, 24), (1083, 279), (1293, 509)]],
    "L": [[(261, 774), (432, 697), (504, 682), (764, 722), (862, 947), (628, 940), (480, 719), (454, 657), (410, 533),
           (369, 409), (328, 284), (286, 161), (257, 96), (174, 5), (61, 31), (106, 130), (233, 134), (310, 118),
           (566, 26), (814, 83), (972, 312), (1160, 509)]],
    "M": [[(254, 821), (352, 944), (490, 990), (482, 848), (446, 702), (378, 526), (320, 348), (262, 169),
           (196, -4, c_), (262, 169), (320, 348), (378, 526), (446, 702), (580, 864), (753, 987), (923, 915),
           (890, 707), (822, 531), (763, 352), (704, 172), (639, -3, c_), (704, 172), (763, 352), (822, 531),
           (890, 707), (1349, 959), (1222, 408), (1310, 60), (1675, 509)]],
    "N": [[(254, 821), (362, 952), (505, 970), (470, 811), (431, 654), (367, 491), (312, 324), (258, 156),
           (196, -4, c_), (258, 156), (312, 324), (367, 491), (431, 654), (906, 995), (866, 456), (919, 42),
           (1303, 509)]],
    "O": [[(698, 994), (607, 992), (523, 943), (216, 532), (310, 44), (791, 134), (1008, 601), (1013, 688),
           (994, 814), (934, 921), (826, 984), (698, 994), (620, 962), (546, 919), (513, 756), (629, 640), (800, 616),
           (974, 636), (1049, 652), (1210, 698)]],
    "P": [[(209, 691), (281, 748), (355, 808), (425, 878), (494, 940), (526, 998, c_), (494, 940), (442, 708),
           (373, 532), (314, 352), (255, 171), (189, -3, c_), (255, 171), (314, 352), (373, 532), (442, 708),
           (698, 962), (952, 840), (783, 532), (449, 416)]],
    "Q": [[(190, 217), (300, 736), (752, 996), (994, 586), (755, 113), (698, 67), (464, 2), (310, 170), (498, 262),
           (700, 114), (755, 65), (944, 23), (1080, 190), (1198, 366), (1350, 509)]],
    "R": [[(209, 691), (281, 748), (355, 808), (425, 878), (494, 940), (526, 998, c_), (494, 940), (441, 706),
           (372, 530), (314, 350), (255, 170), (189, -3, c_), (255, 170), (314, 350), (372, 530), (441, 706),
           (683, 946), (982, 922), (885, 617), (590, 460), (532, 480, c_), (590, 460), (684, 169), (895, 31),
           (1083, 282), (1291, 509)]],
    "S": [[(-39, 6), (193, 118), (367, 324), (520, 540), (676, 751), (676, 776), (773, 916), (736, 1054), (628, 938),
           (676, 776), (676, 751), (859, 494), (884, 192), (646, 5), (364, 118)]],
    "T": [[(669, 979), (574, 671), (475, 365), (365, 62), (148, 151)],
          [(211, 792), (288, 897), (398, 967), (530, 980), (669, 979), (843, 980), (1015, 989)]],
    "U": [[(252, 822), (468, 809), (317, 340), (455, 14), (812, 355), (875, 514), (928, 676), (981, 839),
           (1037, 1000, c_), (981, 839), (928, 676), (875, 514), (812, 355), (752, 88), (947, 82), (1105, 312),
           (1294, 509)]],
    "V": [[(239, 822), (401, 658), (256, 34), (751, 368), (1004, 958), (972, 986, c_), (1004, 958), (1182, 907)]],
    "W": [[(236, 822), (424, 746), (262, 217), (563, 160), (849, 632), (899, 761, c_), (849, 632), (727, 182),
           (1007, 120), (1269, 518), (1426, 959), (1395, 986, c_), (1426, 959), (1602, 906)]],
    "X": [[(251, 960), (405, 986), (464, 838), (493, 678), (524, 517), (522, 489), (582, 186), (751, 35), (936, 286),
           (1142, 509)],
          [(976, 997), (864, 874), (753, 751), (641, 628), (524, 517), (522, 489), (404, 376), (292, 252), (180, 128),
           (68, 6)]],
    "Y": [[(240, 822), (464, 836), (319, 395), (454, 90), (788, 413), (845, 558), (894, 708), (943, 857),
           (998, 1002, c_), (943, 857), (894, 708), (845, 558), (788, 413), (764, 306), (730, 200), (695, 94),
           (668, -14), (639, -58), (548, -344), (312, -490), (386, -232), (639, -58), (668, -14), (825, 90),
           (961, 232), (1078, 386), (1222, 505)]],
    "Z": [[(268, 821), (620, 994), (894, 786), (694, 452), (359, 254), (349, 252, c_), (359, 254), (449, 221),
           (520, 154), (540, 59), (539, -44), (529, -77), (454, -351), (230, -490), (292, -244), (529, -77),
           (539, -44), (711, 62), (861, 210), (988, 374), (1141, 505)]],
}
EXIT_STROKE = {"X": 0}   # the stroke that carries a joining capital's exit (default: the last)


def lower_exits(tpl_path):
    """The lowercase n, c, g exit frames (fu, y up) read from the lowercase template: {cls: (P, T, k)}."""
    txt = open(tpl_path, encoding="utf-8").read()
    out = {}
    for ch in "ncg":
        m = re.search(r'<g id="letter-%s"[^>]*data-origin-x="([-\d.]+)" data-baseline-y="([-\d.]+)"' % ch, txt)
        ox, by = float(m.group(1)), float(m.group(2))
        m = re.search(r'<path id="join-%s-exit"[^>]* d="([^"]+)"' % ch, txt)
        b = C.parse_d(m.group(1))[0]
        b = [np.array([(p[0] - ox) / U, (by - p[1]) / U]) for p in b]
        d1, d2 = C.bez_d1(b, 0.0), C.bez_d2(b, 0.0)
        sp = float(np.linalg.norm(d1))
        k = float(d1[0] * d2[1] - d1[1] * d2[0]) / sp ** 3
        out[ch] = (b[0], d1 / sp, k)
    return out


def junction_zones(sk):
    """Junction clusters (centre, radius) of the skeleton: junction pixels grouped within 45 fu."""
    _, js = sk.nodes()
    if len(js) == 0:
        return []
    js = list(js)
    grp = list(range(len(js)))

    def f(i):
        while grp[i] != i:
            i = grp[i]
        return i
    for i in range(len(js)):
        for j in range(i + 1, len(js)):
            if np.linalg.norm(js[i] - js[j]) < 45:
                grp[f(j)] = f(i)
    zones = {}
    for i in range(len(js)):
        zones.setdefault(f(i), []).append(js[i])
    out = []
    for pts in zones.values():
        pts = np.array(pts)
        c = pts.mean(0)
        out.append((c, float(np.linalg.norm(pts - c, axis=1).max()) + JUNC_PAD))
    return out


def route_stroke(sk, wps, free_end=True):
    """Waypoints -> raw fu polyline with tip extensions, and its cusp indices."""
    raw, cusp_at, _ = sk.route(wps)
    pts = list(raw)
    n = len(pts)
    back = 12
    out, cusps = [], []
    i0 = sk.snap(pts[0])[0]
    if sk.deg[i0] == 1:
        t = sk.tip(pts[0], pts[min(back, n - 1)])
        if t is not None:
            out.extend(np.linspace(t, pts[0], 8)[:-1])
    cset = set(cusp_at)
    for i in range(n):
        out.append(pts[i])
        if i in cset:
            j = sk.snap(pts[i])[0]
            if sk.deg[j] == 1:
                t = sk.tip(pts[i], pts[max(0, i - back)])
                if t is not None:
                    out.extend(np.linspace(pts[i], t, 8)[1:])
                    cusps.append(len(out) - 1)
                    out.extend(np.linspace(t, pts[i], 8)[1:])
                    continue
            cusps.append(len(out) - 1)
    i1 = sk.snap(pts[-1])[0]
    if free_end and sk.deg[i1] == 1:
        t = sk.tip(pts[-1], pts[max(0, n - 1 - back)])
        if t is not None:
            out.extend(np.linspace(pts[-1], t, 8)[1:])
    return np.array(out, float), cusps


def curv(Q):
    d1 = np.gradient(Q, axis=0)
    d2 = np.gradient(d1, axis=0)
    sp = np.maximum(np.linalg.norm(d1, axis=1), 1e-9)
    return (d1[:, 0] * d2[:, 1] - d1[:, 1] * d2[:, 0]) / sp ** 3


def _lsq(u, Q, w, knots):
    return make_lsq_spline(u, Q, np.r_[[0.0] * 3, knots, [1.0] * 3], k=3, w=w)


def _reparam(u, Q, w, knots, iters=PARAM_ITERS):
    """Parameter correction (Hoschek): Newton steps of each sample toward its foot point, kept increasing."""
    spl = _lsq(u, Q, w, knots)
    for _ in range(iters):
        d0, d1, d2 = spl(u) - Q, spl(u, 1), spl(u, 2)
        den = np.sum(d1 * d1, 1) + np.sum(d0 * d2, 1)
        du = -np.sum(d0 * d1, 1) / np.where(den > 1e-12, den, 1e-12)
        un = np.clip(u + np.clip(du, -0.02, 0.02), 0.0, 1.0)
        un[0], un[-1] = 0.0, 1.0
        un = np.maximum.accumulate(un) + np.arange(len(un)) * 1e-9
        un = (un - un[0]) / (un[-1] - un[0])
        try:
            s2 = _lsq(un, Q, w, knots)
        except Exception:
            break
        u, spl = un, s2
    return u, spl


def _err(spl, u, Q, w):
    e = np.linalg.norm(spl(u) - Q, axis=1)
    e[w < 0.5] = 0.0
    return float(e.max())


def fit_lsq(Q, w, tol=FIT_TOL):
    """Least-squares cubic B-spline through Q (weights w, ends pinned), knots by greedy REMOVAL: fit with a knot
    every 2 x MIN_SPAN_U, correct the parameters to foot points, then drop the knot whose removal raises the max
    error least, while the error stays within tol or the piece is over the S4 node cap (ceil(L/70)+1 spans); the
    final knots get a last parameter correction. Returns (spline, knots, max error over weighted samples)."""
    s = C.arclen(Q)
    L = float(s[-1])
    u = s / L
    L_u = L * U
    max_spans = int(math.ceil(L_u / 70.0)) + 1
    nd = max(1, int(L_u // (2 * MIN_SPAN_U)))
    knots = list(np.linspace(0.0, 1.0, nd + 1))
    try:
        u, spl = _reparam(u, Q, w, knots)
    except Exception:
        knots = [0.0, 1.0]
        u, spl = _reparam(u, Q, w, knots)
    while len(knots) > 2:
        best = None
        for j in range(1, len(knots) - 1):
            kk = knots[:j] + knots[j + 1:]
            try:
                sp = _lsq(u, Q, w, kk)
            except Exception:
                continue
            e = _err(sp, u, Q, w)
            if best is None or e < best[0]:
                best = (e, j)
        if best is None:
            break
        if best[0] > tol and len(knots) - 1 <= max_spans:
            break
        knots.pop(best[1])
    u, spl = _reparam(u, Q, w, knots)
    return spl, knots, _err(spl, u, Q, w)


def spline_beziers(spl, knots):
    d = spl.derivative(1)
    out = []
    for a, b in zip(knots[:-1], knots[1:]):
        p0, p3 = spl(a), spl(b)
        out.append((p0, p0 + d(a) * (b - a) / 3.0, p3 - d(b) * (b - a) / 3.0, p3))
    return out


def end_tan(Q, a, side, near=6, far=46):
    """Tangent at sample a read by a quadratic fit to the samples near..far fu outside it (side -1: before a,
    +1: after), so the skeleton's bend toward a junction does not tilt it."""
    if side < 0:
        idx = np.arange(max(0, a - far), max(1, a - near + 1))
    else:
        idx = np.arange(min(len(Q) - 2, a + near), min(len(Q), a + far + 1))
    if len(idx) < 5:
        T = Q[a] - Q[a - 10] if side < 0 else Q[a + 10] - Q[a]
        return T
    tt = (idx - a).astype(float)
    T = np.array([np.polyval(np.polyder(np.polyfit(tt, Q[idx, d], 2)), 0.0) for d in (0, 1)])
    return T if side < 0 else T


def bridge_zones(Q, zones):
    """Replace each pass of the route through a junction zone (where the skeleton bends toward the other stroke)
    by a cubic Hermite between the zone's entry and exit, tangents read 6-16 fu outside it: the pen goes straight
    through a crossing. Returns the new samples and a mask of the samples still unreliable (a run that touches an
    end of the piece)."""
    Q = Q.copy()
    weak = np.zeros(len(Q), bool)
    for c, r in zones:
        inz = np.linalg.norm(Q - c, axis=1) < r
        i = 0
        while i < len(Q):
            if not inz[i]:
                i += 1
                continue
            j = i
            while j + 1 < len(Q) and inz[j + 1]:
                j += 1
            a, b = i - 1, j + 1
            if a < 16 or b > len(Q) - 17:
                weak[i:j + 1] = True
            else:
                Ta = end_tan(Q, a, -1)
                Tb = end_tan(Q, b, +1)
                Ta /= max(1e-9, np.linalg.norm(Ta))
                Tb /= max(1e-9, np.linalg.norm(Tb))
                L = float(np.linalg.norm(Q[b] - Q[a]))
                tt = np.linspace(0, 1, b - a + 1)[:, None]
                h00, h10 = 2 * tt ** 3 - 3 * tt ** 2 + 1, tt ** 3 - 2 * tt ** 2 + tt
                h01, h11 = -2 * tt ** 3 + 3 * tt ** 2, tt ** 3 - tt ** 2
                Q[a:b + 1] = h00 * Q[a] + h10 * L * Ta + h01 * Q[b] + h11 * L * Tb
            i = j + 1
    return Q, weak


def piece_fit(P, zones, tol=FIT_TOL, prev=None):
    Q = C.resample(P, 1.0)
    if len(Q) < 8:
        Q = np.linspace(P[0], P[-1], 8)
    Q, weak = bridge_zones(Q, zones)
    Qs = gaussian_filter1d(Q, SMOOTH, axis=0, mode="nearest")
    Qs[0], Qs[-1] = Q[0], Q[-1]
    w = np.ones(len(Qs))
    w[weak] = 0.02
    if prev is not None:
        # a retrace (the piece starts by running back over the one before, after a reversal): over the shared
        # run, aim at the previous piece's fitted curve, not the skeleton again, so the two passes coincide (P3)
        Dp = prev(np.linspace(0.0, 1.0, 4000))
        dp, ip = cKDTree(Dp).query(Qs)
        # the shared run: from the reversal while the passes stay within RETRACE_U, ending where the junction
        # zone in which the other stroke branches off begins (past it the skeleton forks; snapping further drags
        # this pass onto the other branch)
        run = int(np.argmax(dp > RETRACE_U / U)) if (dp > RETRACE_U / U).any() else len(Qs)
        for c, r in zones:
            inz = np.nonzero(np.linalg.norm(Qs[:run] - c, axis=1) < r)[0]
            inz = inz[inz > 5]
            if len(inz):
                run = min(run, int(inz[0]))
        print(f"   retrace run {run * U:.1f} u (first gap {dp[0] * U:.1f} u)")
        if run * U >= RETRACE_MIN_U:
            # where the branch leaves the stem: the skeleton runs on along the stem up to the junction zone, but a
            # shallow Y's branch leaves it lower (its own centreline meets the stem's well below the fork). Try
            # ending the snapped run earlier, the stretch up to the zone left free; keep the cutback whose fit
            # stays closest (largest error) with the two passes' ghost within P3's bound.
            s_all = C.arclen(Qs)
            cands = []
            for cb in RETRACE_CUTBACK_U:
                r2 = int(np.searchsorted(s_all, s_all[run - 1] - cb / U)) if cb > 0 else run
                if r2 * U < RETRACE_MIN_U:
                    break
                Qc, wc = Qs.copy(), w.copy()
                Qc[:r2] = Dp[ip[:r2]]
                wc[:r2] = RETRACE_W
                wc[r2:run] = np.minimum(wc[r2:run], 0.02)
                wc[0] = wc[-1] = 1e3
                spl_c = fit_lsq(Qc, wc, tol)[0]
                Dc = spl_c(np.linspace(0.0, 1.0, 4000))
                ec = cKDTree(Dc).query(Qc)[0]
                ec[wc < 0.5] = 0
                gd = cKDTree(Dp).query(Dc)[0] * U
                far = np.nonzero(gd > RETRACE_U)[0]
                k = int(far[0]) if len(far) else len(Dc)
                seg = np.r_[0.0, np.linalg.norm(np.diff(Dc[:k], axis=0), axis=1)] * U
                ghost = float(seg[(gd[:k] >= 0.5)].sum())
                cands.append((ghost > GHOST_MAX_U, float(ec.max()), cb, r2, ghost))
                print(f"   cutback {cb:.0f} u: err {ec.max():.2f} fu ghost {ghost:.1f} u")
            if cands:
                # a cutback only where it brings the ghost within the bound; otherwise the plain snap (measured
                # on R: the least-ghost cutback, still over the bound, bent the branch worse than no cutback)
                ok_c = [q for q in cands if not q[0]]
                _, _, cb, r2, ghost = min(ok_c, key=lambda q: (q[1], q[2])) if ok_c else cands[0]
                print(f"   cutback chosen {cb:.0f} u (ghost {ghost:.1f} u)")
                Qs[:r2] = Dp[ip[:r2]]
                w[:r2] = RETRACE_W
                w[r2:run] = np.minimum(w[r2:run], 0.02)
    w[0] = w[-1] = 1e3
    spl, knots, emax = fit_lsq(Qs, w, tol)
    s = C.arclen(Qs)
    D = spl(np.linspace(0.0, 1.0, 4000))
    e = cKDTree(D).query(Qs)[0]
    e[w < 0.5] = 0
    i = int(np.argmax(e))
    emax = float(e.max())
    print(f"   piece L {s[-1] * U:.0f} u spans {len(knots) - 1} err {emax:.2f} fu at ({Qs[i][0]:.0f},{Qs[i][1]:.0f})")
    return spl, knots, emax, Qs


# ------------------------------------------------------------------ K931 s2 retraces: exact shared run + G2 branch

BRANCH_STEP_U = 4.0     # u between branch-point candidates along the shared run
SPLIT_MIN_U = 6.0       # S5: a split never leaves a segment shorter than this (it snaps to the segment's end)
RETRACE_ERR_SLACK = 2.0  # fu the exact retrace's branch may fit worse than s1's snapped fit of the same piece
# letters that keep s1's snapped retrace (prev = the piece before's spline): the exact retrace broke B's S5 (a
# 5.1 u segment), K's E1 (its exit cut at -21.8 deg, the capped branch's tail) and Y's S3; A's falls back anyway
S1_RETRACE = set("ABKY")


def bez_split(b, t):
    p0, p1, p2, p3 = (np.asarray(v, float) for v in b)
    a, bb, c = p0 + (p1 - p0) * t, p1 + (p2 - p1) * t, p2 + (p3 - p2) * t
    d, e = a + (bb - a) * t, bb + (c - bb) * t
    f = d + (e - d) * t
    return (p0, a, d, f), (f, e, c, p3)


def bz_reverse(bzs):
    return [tuple(np.asarray(p, float) for p in b[::-1]) for b in reversed(bzs)]


def bz_samples(bzs, n=200):
    """Points, arc length (fu), segment index and local t of a cubic chain."""
    P, seg, tt = [], [], []
    for i, b in enumerate(bzs):
        t = np.linspace(0, 1, n + 1)[(0 if i == 0 else 1):]
        P.append(C.bez_pt(b, t))
        seg.append(np.full(len(t), i))
        tt.append(t)
    P = np.vstack(P)
    return P, C.arclen(P), np.concatenate(seg), np.concatenate(tt)


def bz_frame(b, t):
    d1, d2 = C.bez_d1(b, t), C.bez_d2(b, t)
    sp = max(1e-12, float(np.linalg.norm(d1)))
    return C.bez_pt(b, t), d1 / sp, float((d1[0] * d2[1] - d1[1] * d2[0]) / sp ** 3)


def _g2_solve(u, Q, w, knots, B, T, k0, iters=5):
    """Weighted least-squares cubic B-spline (clamped, interior knots knots[1:-1]) that starts at B with unit tangent
    T and signed curvature k0: c0 = B, c1 = B + a T, c2 = B + b T + g N with N = rot90(T) and
    g = 1.5 k0 a^2 t5 / t4 (the start curvature of a clamped cubic), g iterated from the previous a."""
    t = np.r_[[0.0] * 4, knots[1:-1], [1.0] * 4]
    nc = len(t) - 4
    A = BSpline.design_matrix(u, t, 3).toarray()
    N = np.array([-T[1], T[0]])
    t4, t5 = t[4], t[5]
    n = len(u)
    M = np.zeros((2 * n, 2 + 2 * (nc - 3)))
    for d in (0, 1):
        r = slice(d * n, (d + 1) * n)
        M[r, 0] = A[:, 1] * T[d]
        M[r, 1] = A[:, 2] * T[d]
        for j in range(3, nc):
            M[r, 2 + 2 * (j - 3) + d] = A[:, j]
    sw = np.sqrt(np.r_[w, w])
    Mw = M * sw[:, None]
    base = (A[:, 0] + A[:, 1] + A[:, 2])[:, None] * B
    a_min = 1.5 / U
    g, x = 0.0, None
    for _ in range(iters):
        R = Q - base - A[:, 2][:, None] * (g * N)
        rr = np.r_[R[:, 0], R[:, 1]]
        x = np.linalg.lstsq(Mw, rr * sw, rcond=None)[0]
        if x[0] < a_min:   # the tangent arm held at its S5 minimum
            x = np.r_[a_min, np.linalg.lstsq(Mw[:, 1:], (rr - M[:, 0] * a_min) * sw, rcond=None)[0]]
        g = 1.5 * k0 * x[0] ** 2 * t5 / t4
    a, b = x[0], x[1]
    ctrl = [B, B + a * T, B + b * T + g * N] + [x[2 + 2 * (j - 3):4 + 2 * (j - 3)] for j in range(3, nc)]
    return BSpline(t, np.asarray(ctrl), 3)


def _g2_reparam(u, Q, w, knots, B, T, k0, iters=PARAM_ITERS):
    spl = _g2_solve(u, Q, w, knots, B, T, k0)
    for _ in range(iters):
        d0, d1, d2 = spl(u) - Q, spl(u, 1), spl(u, 2)
        den = np.sum(d1 * d1, 1) + np.sum(d0 * d2, 1)
        du = -np.sum(d0 * d1, 1) / np.where(den > 1e-12, den, 1e-12)
        un = np.clip(u + np.clip(du, -0.02, 0.02), 0.0, 1.0)
        un[0], un[-1] = 0.0, 1.0
        un = np.maximum.accumulate(un) + np.arange(len(un)) * 1e-9
        un = (un - un[0]) / (un[-1] - un[0])
        u, spl = un, _g2_solve(un, Q, w, knots, B, T, k0)
    return u, spl


def g2_fit(Q, w, B, T, k0, tol, max_spans):
    """fit_lsq's knot removal and parameter correction for a branch that starts G2 on a shared run."""
    s = C.arclen(Q)
    L = float(s[-1])
    u = s / L
    nd = max(1, int(L * U // (2 * MIN_SPAN_U)))
    knots = list(np.linspace(0.0, 1.0, nd + 1))
    u, spl = _g2_reparam(u, Q, w, knots, B, T, k0, 3)
    sub = np.r_[np.arange(0, len(Q) - 1, 2), len(Q) - 1]   # removal reads every 2nd sample (speed)
    while len(knots) > 2:
        best = None
        for j in range(1, len(knots) - 1):
            kk = knots[:j] + knots[j + 1:]
            sp = _g2_solve(u[sub], Q[sub], w[sub], kk, B, T, k0, 3)
            e = _err(sp, u[sub], Q[sub], w[sub])
            if best is None or e < best[0]:
                best = (e, j)
        if best[0] > tol and len(knots) - 1 <= max_spans:
            break
        knots.pop(best[1])
    u, spl = _g2_reparam(u, Q, w, knots, B, T, k0)
    return spl, knots, _err(spl, u, Q, w)


def retrace_piece(P, zones, prev_bz, tol=FIT_TOL):
    """A piece after a reversal that runs back over the piece before it (prev_bz, that piece's Beziers in its own
    direction). The shared run IS the previous piece's curve, reversed and split where this pass leaves it, so the
    two passes coincide exactly (P3); the rest is a least-squares B-spline that starts there with the shared run's
    tangent and curvature (G2, a smooth node). The branch point is the candidate whose branch fits the route best.
    Returns None when the passes share less than RETRACE_MIN_U (a ball end: the piece is fitted on its own)."""
    Q = C.resample(P, 1.0)
    if len(Q) < 8:
        return None
    Q, weak = bridge_zones(Q, zones)
    Qs = gaussian_filter1d(Q, SMOOTH, axis=0, mode="nearest")
    Qs[0], Qs[-1] = Q[0], Q[-1]
    w = np.ones(len(Qs))
    w[weak] = 0.02
    rev = bz_reverse(prev_bz)
    Pr, sr, segr, tr = bz_samples(rev)
    dp = cKDTree(Pr).query(Qs)[0]
    far = np.nonzero(dp > RETRACE_U / U)[0]
    run = int(far[0]) if len(far) else len(Qs)
    sQ = C.arclen(Qs)
    s_run = float(sQ[max(0, run - 1)])
    print(f"   retrace: passes within {RETRACE_U:.0f} u for {s_run * U:.1f} u")
    if s_run * U < RETRACE_MIN_U:
        return None
    # candidates: every BRANCH_STEP_U and every segment end of the reversed piece, up to where the passes part
    seg_end = np.array([sr[np.nonzero(segr == j)[0][-1]] for j in range(len(rev))])
    cand = list(np.arange(RETRACE_MIN_U / U, min(s_run, sr[-1]), BRANCH_STEP_U / U))
    cand += [float(v) for v in seg_end if RETRACE_MIN_U / U <= v <= min(s_run, sr[-1])]
    seen, scan = set(), []
    for sig in sorted(cand):
        i = min(int(np.searchsorted(sr, sig)), len(sr) - 1)
        j = int(segr[i])
        s0 = 0.0 if j == 0 else float(seg_end[j - 1])
        s1 = float(seg_end[j])
        if sig - s0 < SPLIT_MIN_U / U:
            if j == 0:
                continue
            shared, bb, tb, sig = rev[:j], rev[j], 0.0, s0
        elif s1 - sig < SPLIT_MIN_U / U:
            shared, bb, tb, sig = rev[:j + 1], rev[j], 1.0, s1
        else:
            tb = float(tr[i])
            shared, bb = rev[:j] + [bez_split(rev[j], tb)[0]], rev[j]
        key = (len(shared), round(tb, 4))
        if key in seen:
            continue
        seen.add(key)
        B, T, k0 = bz_frame(bb, tb)
        iB = int(np.argmin(np.linalg.norm(Qs[:min(len(Qs), run + 40)] - B, axis=1)))
        if len(Qs) - iB < 12:
            continue
        Qb = Qs[iB:].copy()
        Qb[0] = B
        wb = w[iB:].copy()
        wb[0] = wb[-1] = 1e3
        L_tot = (sig + float(C.arclen(Qb)[-1])) * U
        max_sp = max(1, int(math.ceil(L_tot / 70.0)) + 1 - len(shared))
        # the scan: knots every 2 x MIN_SPAN_U, every 2nd sample, a short parameter correction
        sb = C.arclen(Qb)
        sub = np.r_[np.arange(0, len(Qb) - 1, 2), len(Qb) - 1]
        nd = max(1, int(sb[-1] * U // (2 * MIN_SPAN_U)))
        uu, sp_ = _g2_reparam(sb[sub] / sb[-1], Qb[sub], wb[sub], list(np.linspace(0, 1, nd + 1)), B, T, k0, 2)
        err = _err(sp_, uu, Qb[sub], wb[sub])
        # the doubled line it leaves: branch length at 0.5-3 u from the rest of the stem (a branch that leaves
        # early and runs on beside the stem fits the merged skeleton as well, but draws two lines)
        rest = Pr[sr >= sig]
        Db = sp_(np.linspace(0.0, 1.0, 600))
        gd = cKDTree(C.resample(rest, 0.1 / U) if len(rest) > 1 else Pr[-1:]).query(Db)[0] * U
        ds = np.r_[0.0, np.linalg.norm(np.diff(Db, axis=0), axis=1)] * U
        ghost = float(ds[(gd >= 0.5) & (gd <= 3.0)].sum())
        score = err + ghost / 10.0 * (1.0 / U) * U   # fu: 10 u of doubled line costs 1 fu of fit
        print(f"   branch at {sig * U:6.1f} u ({len(shared)} shared segs): scan err {err:.2f} fu ghost {ghost:.1f} u")
        scan.append((score, -sig, dict(Qs=Qb, w=wb, shared=shared, B=B, T=T, k0=k0, L_sh=sig, max_sp=max_sp,
                                       ghost=ghost)))
    if not scan:
        return None
    scan.sort(key=lambda q: (q[0], q[1]))
    best = None
    for err0, _, d in scan[:2]:
        spl, knots, err = g2_fit(d["Qs"], d["w"], d["B"], d["T"], d["k0"], tol, d["max_sp"])
        Dd = spl(np.linspace(0.0, 1.0, 4000))
        e = cKDTree(Dd).query(d["Qs"])[0]
        e[d["w"] < 0.5] = 0
        q = d["Qs"][int(np.argmax(e))]
        print(f"   branch fit at {d['L_sh'] * U:.1f} u: err {err:.2f} fu at ({q[0]:.0f},{q[1]:.0f}) spans "
              f"{len(knots) - 1} of {d['max_sp']}, ghost {d['ghost']:.1f} u")
        if best is None or err + d["ghost"] / 10.0 < best["emax"] + best["ghost"] / 10.0 - 1e-6:
            best = dict(d, spl=spl, knots=knots, emax=err)
    print(f"   branch best at {best['L_sh'] * U:.1f} u, err {best['emax']:.2f} fu")
    return best


def cut_exit(spl, L, cls, target):
    """Dense samples of the fitted exit piece cut where its frame best matches the class's exit frame."""
    n = int(math.ceil(L)) + 1
    uu = np.linspace(0.0, 1.0, n)
    D = spl(uu)
    d1 = spl.derivative(1)(uu)
    th = np.degrees(np.arctan2(d1[:, 1], d1[:, 0]))
    y = D[:, 1]
    if cls == "g":
        low = np.nonzero(y < -200)[0]
        lo = int(low[-1]) if len(low) else 0
    else:
        mins = [i for i in range(15, n - 15) if y[i] < 40 and y[i] <= y[i - 15:i + 16].min()]
        lo = mins[-1] if mins else int(np.argmin(y))
    ty = target[0][1]
    tth = math.degrees(math.atan2(target[1][1], target[1][0]))
    idx = np.arange(lo, n)
    sc = ((y[idx] - ty) / (2.0 / U)) ** 2 + ((th[idx] - tth) / 8.0) ** 2
    inb = np.abs(y[idx] - ty) <= 1.8 / U          # E1: within 2 u of the class height (0.2 u spare)
    if inb.any():
        sc = np.where(inb, np.abs(th[idx] - tth), 1e9)  # then the closest direction
    cut = int(idx[int(np.argmin(sc))])
    return D[:cut + 1], D[cut:], float(uu[cut])


def bend_tail(D, target, win=EXIT_WIN):
    """Bend the last `win` fu of D so it ends on the class frame: the tangent angle turns by a smoothstep share of
    the miss (the end curvature unchanged), then y moves by a smootherstep share of the height miss (end tangent and
    curvature unchanged). x stays free: the join places the next letter."""
    s = C.arclen(D)
    if s[-1] < 2 * win:
        win = 0.5 * s[-1]
    i0 = int(np.searchsorted(s, s[-1] - win))
    d = np.gradient(D, axis=0)
    th = np.unwrap(np.arctan2(d[:, 1], d[:, 0]))
    tt = math.atan2(target[1][1], target[1][0])
    phi = (tt - th[-1] + math.pi) % (2 * math.pi) - math.pi
    uu = np.clip((s - s[i0]) / (s[-1] - s[i0]), 0, 1)
    b = 3 * uu ** 2 - 2 * uu ** 3
    thn = th + phi * b
    P = D.copy()
    for i in range(i0 + 1, len(D)):
        ds = s[i] - s[i - 1]
        a = 0.5 * (thn[i] + thn[i - 1])
        P[i] = P[i - 1] + ds * np.array([math.cos(a), math.sin(a)])
    b2 = 10 * uu ** 3 - 15 * uu ** 4 + 6 * uu ** 5
    P[:, 1] += (target[0][1] - P[-1, 1]) * b2
    return P


def _jd(o):
    if isinstance(o, np.ndarray):
        return o.tolist()
    if isinstance(o, (np.floating, np.integer)):
        return o.item()
    if isinstance(o, np.bool_):
        return bool(o)
    raise TypeError(type(o))


def trace_letter(font, X, exits):
    sk = C.Skel(font, X)
    zones = junction_zones(sk)
    cls = C.EXIT_CLASS.get(X)
    routes = ROUTES[X]
    ex_i = EXIT_STROKE.get(X, len(routes) - 1) if cls else None
    strokes, conn_ref = [], None
    for si, wps in enumerate(routes):
        is_exit = cls is not None and si == ex_i
        raw, cusps = route_stroke(sk, wps, free_end=not is_exit)
        cuts = [0] + cusps + [len(raw) - 1]
        pieces, emax_all = [], 0.0
        for pi, (a, b) in enumerate(zip(cuts[:-1], cuts[1:])):
            if b - a < 1:
                continue
            rt = None
            if pieces and a >= 6 and a + 6 < len(raw):
                ti, to = raw[a] - raw[a - 6], raw[a + 6] - raw[a]
                cosang = float(np.dot(ti, to) / max(1e-9, np.linalg.norm(ti) * np.linalg.norm(to)))
                if cosang <= math.cos(math.radians(150.0)) and X in S1_RETRACE:
                    rt = "s1"
                elif cosang <= math.cos(math.radians(150.0)):
                    # a retrace: the shared run is the piece before, reversed exactly; the branch leaves it G2
                    rt = retrace_piece(raw[a:b + 1], zones, pieces[-1])
                    if isinstance(rt, dict):
                        # s1's snapped fit as the reference: the exact retrace is kept unless its branch fits the
                        # route worse than both 3 x FIT_TOL and the snapped fit + RETRACE_ERR_SLACK (a pointed turn
                        # the passes only touch at, or a branch the S4 cap leaves too few spans)
                        pb = pieces[-1]
                        snap = piece_fit(raw[a:b + 1], zones,
                                         prev=(lambda uu, pb=pb: bz_samples(pb, max(10, len(uu) // len(pb)))[0]))
                        if rt["emax"] > max(3 * FIT_TOL, snap[2] + RETRACE_ERR_SLACK):
                            print(f"   exact retrace err {rt['emax']:.2f} fu vs snapped {snap[2]:.2f} fu: snapped")
                            rt = "snap"
                        else:
                            print(f"   exact retrace err {rt['emax']:.2f} fu vs snapped {snap[2]:.2f} fu: exact")
            if isinstance(rt, dict):
                spl, knots, emax, Qs, shared = rt["spl"], rt["knots"], rt["emax"], rt["Qs"], rt["shared"]
            else:
                prev = None
                if rt == "snap":
                    pb = pieces[-1]
                    prev = (lambda uu, pb=pb: bz_samples(pb, max(10, len(uu) // len(pb)))[0])
                elif rt == "s1":
                    prev = prev_spl
                spl, knots, emax, Qs = piece_fit(raw[a:b + 1], zones, prev=prev)
                shared, rt = [], None
            if is_exit and pi == len(cuts) - 2:
                L = float(C.arclen(Qs)[-1])
                Dc, conn_ref, u_cut = cut_exit(spl, L, cls, exits[cls])
                # the same spline, truncated at the cut (exact: each span is one cubic); a last span shorter than
                # MIN_SPAN_U merges into the one before it
                kk = [q for q in knots if q < u_cut - 1e-9]
                if len(kk) > 1 and (u_cut - kk[-1]) * L * U < MIN_SPAN_U:
                    kk = kk[:-1]
                knots = kk + [u_cut]
                L_sh = rt["L_sh"] if rt is not None else 0.0
                cap = int(math.ceil((float(C.arclen(Dc)[-1]) + L_sh) * U / 70.0)) + 1
                if len(knots) - 1 + len(shared) > cap:
                    # over the S4 cap once cut: refit the cut path, its first sample and last 4 fu held (end frame)
                    wc = np.ones(len(Dc))
                    wc[0] = 1e3
                    wc[-5:] = 1e3
                    if rt is not None:
                        spl, knots, _ = g2_fit(Dc, wc, rt["B"], rt["T"], rt["k0"], 1.0, max(1, cap - len(shared)))
                    else:
                        spl, knots, _ = fit_lsq(Dc, wc, 1.0)
            prev_spl = spl
            pieces.append(shared + spline_beziers(spl, knots))
            emax_all = max(emax_all, emax)
        bz, types = [], []
        for pi, pc in enumerate(pieces):
            bz.extend(pc)
            types.extend(["c" if pi == 0 else "c"] + ["s"] * (len(pc) - 1))
        types.append("c")
        strokes.append(dict(bz=[[list(map(float, p)) for p in b] for b in bz], types="".join(types),
                            fit_err=emax_all, exit=is_exit))
    return sk, strokes, ex_i, conn_ref


def frame_of(bz, end):
    b = [np.asarray(p, float) for p in bz]
    t = 1.0 if end else 0.0
    p, d1, d2 = C.bez_pt(b, t), C.bez_d1(b, t), C.bez_d2(b, t)
    sp = float(np.linalg.norm(d1))
    k = float(d1[0] * d2[1] - d1[1] * d2[0]) / sp ** 3
    return p, d1 / sp, k


def fmt(v):
    s = f"{v:.6f}".rstrip("0").rstrip(".")
    return "0" if s in ("-0", "") else s


def to_u(p, ox, by):
    return (ox + p[0] * U, by - p[1] * U)


def path_d(bzs, ox, by):
    p0 = to_u(bzs[0][0], ox, by)
    parts = [f"M {fmt(p0[0])},{fmt(p0[1])} C"]
    for b in bzs:
        for p in b[1:]:
            q = to_u(p, ox, by)
            parts.append(f"{fmt(q[0])},{fmt(q[1])}")
    return " ".join(parts)


def frame_bez(P, T, k, length_fu, back):
    """A short cubic from P along T (back=False) or against it (back=True), bending with curvature k (fu)."""
    sgn = -1.0 if back else 1.0
    s = np.linspace(0, length_fu, 25)
    N = np.array([-T[1], T[0]])
    pts = P[None, :] + sgn * s[:, None] * T[None, :] + 0.5 * k * (s ** 2)[:, None] * N[None, :]
    a, b = pts[0], pts[-1]
    ta = sgn * T
    tb = pts[-1] - pts[-2]
    tb = tb / np.linalg.norm(tb)
    L = length_fu / 3.0
    return [a, a + ta * L, b - tb * L, b]


def cell_origin(i, bbox):
    col, row = i % 5, i // 5
    cx, cy = 40 + 430 * col, 160 + 478 * row
    xmin, xmax = bbox
    ox = cx + (414 - (xmax - xmin) * U) / 2 - xmin * U
    return cx, cy, ox, cy + 310.56


def main():
    font = C.Font(sys.argv[1])
    exits = lower_exits(sys.argv[2])
    out_svg, out_json = sys.argv[3], sys.argv[4]
    letters = sys.argv[5] if len(sys.argv) > 5 else C.CAPS
    for k_, (P, T, k) in exits.items():
        print(f"class {k_}: exit ({P[0]:.1f},{P[1]:.1f}) {C.ang(T):.1f} deg k {k:.5f}/fu")
    guides, ctx, lets, joins, frames = [], [], [], [], {}
    # K931_CACHE=<dir>: each letter's finished svg parts and frames are saved there; with K931_FROM_CACHE=1 the
    # letters found there are read back instead of traced (parallel runs over letter subsets, then one assembly)
    cache = os.environ.get("K931_CACHE")
    for i, X in enumerate(C.CAPS):
        if X not in letters:
            continue
        cf = os.path.join(cache, f"{X}.json") if cache else None
        if cf and os.environ.get("K931_FROM_CACHE") == "1" and os.path.exists(cf):
            cd = json.load(open(cf, encoding="utf-8"))
            guides += cd["g"]; ctx += cd["ctx"]; lets += cd["lets"]; joins += cd["jg"]; frames[X] = cd["frame"]
            print(cd["line"], flush=True)
            continue
        n_g, n_ctx, n_lets, n_joins = len(guides), len(ctx), len(lets), len(joins)
        sk, strokes, ex_i, conn_ref = trace_letter(font, X, exits)
        allp = np.concatenate([C.sample_path([[np.asarray(p) for p in b] for b in s["bz"]], 8)[0] for s in strokes])
        bbox = (float(allp[:, 0].min()), float(allp[:, 0].max()))
        cx, cy, ox, by = cell_origin(i, bbox)
        # guides
        g = [f'<g id="guides-{X}" inkscape:label="{X} guides">',
             f'<rect id="guides-{X}-cell" x="{cx}" y="{cy}" width="414" height="462" style="fill:none;stroke:#d1d5db;stroke-width:1" />']
        for nm, yy, st in (("capheight", by - 243.8, "stroke:#9ca3af;stroke-width:1.25;stroke-dasharray:2 5"),
                           ("xheight", by - 120.0, "stroke:#16a34a;stroke-width:1.25;stroke-dasharray:8 5"),
                           ("baseline", by, "stroke:#2563eb;stroke-width:1.75"),
                           ("descender", by + 124.56, "stroke:#9ca3af;stroke-width:1.25;stroke-dasharray:2 5")):
            g.append(f'<line id="guides-{X}-{nm}" x1="{cx}" y1="{fmt(yy)}" x2="{cx + 414}" y2="{fmt(yy)}" style="fill:none;{st}" />')
        g.append(f'<text id="label-{X}" x="{cx + 12}" y="{cy + 30}" style="font-family:sans-serif;font-size:26px;font-weight:bold;fill:#6b7280">{X}</text>')
        g.append("</g>")
        guides += g
        # font outline (context)
        for nm, polys, col in (("glyph", sk.polys_cap, "#e5e7eb"), ("connector", sk.polys_conn, "#f3f4f6")):
            if not polys:
                continue
            d = " ".join("M " + " L ".join(f"{fmt(q[0])},{fmt(q[1])}" for q in (to_u(p, ox, by) for p in poly)) + " Z"
                         for poly in polys)
            ctx.append(f'<path id="font-{X}-{nm}" inkscape:label="{X} font {nm} (wght 100)" d="{d}" '
                       f'style="fill:{col};fill-rule:nonzero;stroke:none" />')
        # letters
        lets.append(f'<g id="letter-{X}" inkscape:label="{X}" data-origin-x="{fmt(ox)}" data-baseline-y="{fmt(by)}">')
        for si, s in enumerate(strokes):
            bz = [[np.asarray(p) for p in b] for b in s["bz"]]
            lets.append(f'<path id="letter-{X}-s{si + 1}" inkscape:label="{X} stroke {si + 1}" d="{path_d(bz, ox, by)}" '
                        f'style="{PEN}" sodipodi:nodetypes="{s["types"]}" />')
        lets.append("</g>")
        # entries and exit
        b0 = [np.asarray(p) for p in strokes[0]["bz"][0]]
        P0, T0, k0 = frame_of(b0, False)
        xmin = float(allp[:, 0].min())
        dense = np.concatenate([C.sample_path([[np.asarray(p) for p in b] for b in s["bz"]], 40)[0] for s in strokes])
        jg = [f'<g id="joins-{X}" inkscape:label="{X} joins">']
        q = to_u(P0, ox, by)
        jg.append(f'<circle id="join-{X}-entry-dot" cx="{fmt(q[0])}" cy="{fmt(q[1])}" r="4.5" style="fill:#ea580c;stroke:none" />')
        ent = {}
        for mode, col in (("below", "#ea580c"), ("above", "#0891b2")):
            cone = C.ENTRY_CONES[mode]
            ld = C.fit_lead(mode, xmin, P0, T0, k0, cone, letter_pts=dense)
            ent[mode] = ld
            attrs = f'data-from="{mode}" data-kind="{ld["kind"]}" data-cone="{fmt(cone[0])} {fmt(cone[1])}"'
            if ld["kind"] == "none":
                jg.append(f'<path id="join-{X}-entry-{mode}" inkscape:label="{X} entry-{mode} (none)" {attrs} d="M {fmt(q[0])},{fmt(q[1])}" style="fill:none;stroke:{col};stroke-width:3" />')
                continue
            attrs += f' data-arrive="{fmt(ld["arrive"][0])} {fmt(ld["arrive"][1])}"'
            Ta = np.asarray(ld["T"])
            fb = frame_bez(P0, Ta, ld["k"], 14.0 / U, back=True)
            d = path_d([fb], ox, by)
            jg.append(f'<path id="join-{X}-entry-{mode}" inkscape:label="{X} entry-{mode} frame ({ld["kind"]})" {attrs} '
                      f'd="{d}" style="fill:none;stroke:{col};stroke-width:3;stroke-linecap:round" />')
            if ld["kind"] == "cusp":
                jg.append(f'<circle id="join-{X}-entry-{mode}-ring" cx="{fmt(q[0])}" cy="{fmt(q[1])}" r="10" style="fill:none;stroke:{col};stroke-width:2" />')
        ex = None
        if ex_i is not None:
            bl = [np.asarray(p) for p in strokes[ex_i]["bz"][-1]]
            Pe, Te, ke = frame_of(bl, True)
            qe = to_u(Pe, ox, by)
            fb = frame_bez(Pe, Te, ke, 14.0 / U, back=False)
            jg.append(f'<circle id="join-{X}-exit-dot" cx="{fmt(qe[0])}" cy="{fmt(qe[1])}" r="4.5" style="fill:#7c3aed;stroke:none" />')
            jg.append(f'<path id="join-{X}-exit" inkscape:label="{X} exit frame (class {C.EXIT_CLASS[X]})" data-class="{C.EXIT_CLASS[X]}" '
                      f'd="{path_d([fb], ox, by)}" style="fill:none;stroke:#7c3aed;stroke-width:3;stroke-linecap:round" />')
            ex = dict(cls=C.EXIT_CLASS[X], P=list(Pe), T=list(Te), k=ke, stroke=ex_i,
                      conn_ref=[list(map(float, p)) for p in conn_ref[::4]] if conn_ref is not None else None)
            tP, tT, tk = exits[C.EXIT_CLASS[X]]
            print(f"{X} exit ({Pe[0]:.0f},{Pe[1]:.1f}) {C.ang(Te):.1f} deg k {ke:.5f} | class dy {Pe[1] - tP[1]:+.1f} fu "
                  f"dth {C.ang(Te) - C.ang(tT):+.1f} deg")
        jg.append("</g>")
        joins += jg
        frames[X] = dict(origin_x=ox, baseline_y=by, strokes=strokes, exit=ex,
                         entry=dict(P=list(P0), T=list(T0), k=k0, modes=ent))
        nodes = [len(s["bz"]) + 1 for s in strokes]
        line = (f"{X}: strokes {len(strokes)} nodes {nodes} fit {max(s['fit_err'] for s in strokes):.2f} fu | "
                f"entry T0 {C.ang(T0):.0f} below {ent['below']['kind']} above {ent['above']['kind']}")
        print(line, flush=True)
        if cf:
            os.makedirs(cache, exist_ok=True)
            with open(cf, "w", encoding="utf-8") as f:
                json.dump(dict(g=guides[n_g:], ctx=ctx[n_ctx:], lets=lets[n_lets:], jg=joins[n_joins:], line=line,
                               frame=json.loads(json.dumps(frames[X], default=_jd))), f)
    H = 160 + 478 * 5 + 462 + 30
    head = [
        "<?xml version='1.0' encoding='utf-8'?>",
        f'<svg xmlns="http://www.w3.org/2000/svg" xmlns:inkscape="http://www.inkscape.org/namespaces/inkscape" '
        f'xmlns:sodipodi="http://sodipodi.sourceforge.net/DTD/sodipodi-0.dtd" width="2214" height="{H}" viewBox="0 0 2214 {H}">',
        "<title>Cursive capitals (K931 s1)</title>",
        '<text id="header-1" x="40.0" y="50.0" style="font-family:sans-serif;font-size:26px;font-weight:bold;fill:#374151">'
        "Cursive capitals (K931 s1, traced from Playwrite US Trad at wght 100): edit each letter in 'Letters - draw here' "
        "(one path per pen stroke, in pen order).</text>",
        '<text id="header-2" x="40.0" y="82.0" style="font-family:sans-serif;font-size:20px;font-weight:normal;fill:#374151">'
        "Reference only: 'Joins' = entry frames at stroke 1's start (orange from below, cyan from above; a ring = a cusp "
        "entry; data-cone = the arrival directions allowed), exit frame (purple, data-class n / c / g).</text>",
        '<text id="header-3" x="40.0" y="114.0" style="font-family:sans-serif;font-size:20px;font-weight:normal;fill:#374151">'
        "Guides: cap height 243.8 u, x-height 120 u, baseline, descender -124.56 u (as the lowercase template). "
        "'Context' = the font's wght-100 outline.</text>",
        '<g inkscape:groupmode="layer" inkscape:label="Guides" id="guides">',
        f'<rect id="page-bg" x="0" y="0" width="2214" height="{H}" style="fill:#ffffff;stroke:none" />',
    ]
    body = head + guides + ["</g>",
                            '<g inkscape:groupmode="layer" inkscape:label="Context - reference" id="context" sodipodi:insensitive="true">']
    body += ctx + ["</g>", '<g inkscape:groupmode="layer" inkscape:label="Letters - draw here" id="letters">']
    body += lets + ["</g>", '<g inkscape:groupmode="layer" inkscape:label="Joins - reference" id="joins" sodipodi:insensitive="true">']
    body += joins + ["</g>", "</svg>"]
    with open(out_svg, "w", encoding="utf-8", newline="\n") as f:
        f.write("\n".join(body) + "\n")
    with open(out_json, "w", encoding="utf-8") as f:
        json.dump(dict(exits={k_: dict(P=list(v[0]), T=list(v[1]), k=v[2]) for k_, v in exits.items()},
                       letters=frames), f, default=float)


if __name__ == "__main__":
    main()
