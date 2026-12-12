"""K931 s3: procedural entries and exits for the capitals (prototype).

The letter stores its BODY only (stage 2's traced strokes, `cursive_capitals.svg` / the tracer's frames json) and one
stored fact that the rules cannot derive (LIFT below: the letters the font does not join after, G H). Everything that joins it to its neighbours is
computed here, from the body's own geometry:

  trimmed(body)          the lead-in rule: cut the run before the first stem or bar when it is a short rising hook
  entry(body, prev)      the entry rule: the fairest G2 quintic (the one join rule's curve family) from the previous
                         letter's end frame (or a word-start frame on the baseline) to an attach frame on the body,
                         over candidates (attach point, smooth or cusp arrival, start), by a stated cost
  exit_end(body)         the exit rule: does the body's end leave toward the next letter (else a pen lift), and its frame
  (how the two meet)     ONE curve from the left letter's exit frame to the right letter's attach, chosen by the
                         right letter's entry rule (sheets_s3.layout)

Units: font units (fu), the glyph's own frame (y up, baseline 0). 0.24 u per fu. Design: docs/design/K931_procedural_joins.md.
"""
import json
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np  # noqa: E402
from scipy.optimize import minimize  # noqa: E402
from scipy.spatial import cKDTree  # noqa: E402
import capslib as C  # noqa: E402

U = C.U
CAP = C.CAP_TOP_FU            # cap height, fu (243.8 u)
XH = 500.0                    # x-height, fu (120 u)
DESC = -124.56 / U            # descender, fu
PEN_U = 6.0                   # the template's pen width, u
PEN = PEN_U / U               # fu

# ------------------------------------------------------------------ the body

NAMED = set("BHKMNPRVTWUXY")  # Levi 2026-12-11: the letters whose lead-in ink is not needed


def load_bodies(frames_json):
    d = json.load(open(frames_json, encoding="utf-8"))
    out = {}
    for X, r in d["letters"].items():
        strokes = []
        for s in r["strokes"]:
            bz = [[np.asarray(p, float) for p in b] for b in s["bz"]]
            strokes.append(dict(bz=bz, types=s["types"]))
        out[X] = dict(strokes=strokes, s2=r)
    return out, d["exits"]


def dense(bz, n=40):
    P, T, K, s, seg = C.sample_path(bz, n)
    return P, T, K, s, seg


def heading(T):
    return math.degrees(math.atan2(T[1], T[0]))


def wrap(a):
    return (a + 180.0) % 360.0 - 180.0


# ------------------------------------------------------------------ the trim rule (lead-in)
# Every pen stroke is read from its start. Its MAIN RUN is its first long straight run: a stem (heading down, between
# -150 and -30 deg) or a bar (within 20 deg of horizontal), at least MAIN_LEN x cap height long with its heading
# within MAIN_SPREAD of its mean. The run before the main run is a LEAD-IN, and is cut, when it
#   (1) starts heading up and to the right (start heading within 50 deg of 50 deg: the pen climbs toward the main
#       run's start from the lower left),
#   (2) climbs: its highest point is at least TRIM_RISE over its start,
#   (3) is short against the letter: at most TRIM_MAX x cap height of arc, and at least TRIM_MIN, and
#   (4) turns into the main run: the heading swings at least TRIM_SWING between the lead-in's start and the cut.
# The cut sits at the first declared cusp before the main run, else where the heading first comes within
# CUT_ALIGN of the main run's mean heading (the top of the stem or the bar's start). The body starts there.
TRIM_RISE = 5.0 / U           # fu (about a pen width: the pen visibly climbs)
TRIM_MAX = 0.50               # x cap height
TRIM_MIN = 8.0 / U            # fu
TRIM_SWING = 45.0             # deg
MAIN_LEN = 0.40               # x cap height
MAIN_SPREAD = 12.0            # deg
CUT_ALIGN = 10.0              # deg


def main_run(P, h, s, i_from, max_s):
    """The first straight run (stem or bar) starting at or after sample i_from and before arc max_s:
    (i_start, i_end, mean heading, kind) or None."""
    need = MAIN_LEN * CAP
    n = len(s)
    for i in range(i_from, n):
        if s[i] > max_s:
            return None
        j = int(np.searchsorted(s, s[i] + need))
        if j >= n:
            return None
        hh = h[i:j + 1]
        m = float(np.mean(hh))
        if float(np.max(np.abs(hh - m))) > MAIN_SPREAD:
            continue
        mw = wrap(m)
        if -150.0 <= mw <= -30.0:
            return i, j, m, "stem"
        if abs(mw) <= 20.0 or abs(wrap(mw - 180.0)) <= 20.0:
            return i, j, m, "bar"
    return None


def find_trim(stroke):
    """The lead-in at a stroke's start, by the rule above: dict(cut_s (0 = none), why, ...)."""
    bz = stroke["bz"]
    types = stroke["types"]
    P, T, K, s, seg = dense(bz, 60)
    h = np.degrees(np.unwrap(np.arctan2(T[:, 1], T[:, 0])))
    h0 = float(h[0])
    info = dict(cut_s=0.0, h0=wrap(h0), why="")
    mr = main_run(P, h, s, 1, TRIM_MAX * CAP)
    if mr is None:
        info["why"] = "no stem or bar within reach"
        return info
    i_m, j_m, hm, mkind = mr
    info.update(main=mkind, main_h=wrap(hm), main_s=float(s[i_m]))
    # the cut: the first declared cusp before the main run, else where the heading first aligns with it
    cusp_s = [float(s[np.nonzero(seg == j - 1)[0][-1]]) for j, ch in enumerate(types) if ch == "c" and 0 < j < len(types) - 1]
    cusp_s = [x for x in cusp_s if x <= s[i_m] + 1e-6]
    if cusp_s:
        s_cut, kind = cusp_s[0], "cusp"
    else:
        al = np.nonzero(np.abs(h[:i_m + 1] - hm) <= CUT_ALIGN)[0]
        s_cut, kind = (float(s[al[0]]) if len(al) else float(s[i_m])), "align"
    i_c = int(np.searchsorted(s, s_cut))
    i_c = min(i_c, len(s) - 1)
    rise = float(np.max(P[:i_c + 1, 1]) - P[0, 1])   # the climb: highest point of the lead-in over its start
    swing = float(np.max(np.abs(h[:i_c + 1] - h0))) if i_c > 0 else 0.0
    if kind == "cusp":
        swing = max(swing, 180.0 - abs(wrap(h[min(i_c + 1, len(h) - 1)] - h[max(i_c - 1, 0)] - 180.0)))
    info.update(kind=kind, s_cut=s_cut, rise=rise, swing=swing, P_cut=P[i_c].tolist())
    if abs(wrap(h0 - 50.0)) > 50.0:
        info["why"] = f"starts heading {wrap(h0):.0f} deg, not up and right"
    elif s_cut < TRIM_MIN:
        info["why"] = f"the stroke starts on its {mkind}"
    elif rise < TRIM_RISE:
        info["why"] = f"does not rise ({rise * U:.1f} u)"
    elif s_cut > TRIM_MAX * CAP:
        info["why"] = f"long ({s_cut * U:.0f} u)"
    elif swing < TRIM_SWING:
        info["why"] = f"no turn into the {mkind} ({swing:.0f} deg)"
    else:
        info["cut_s"] = s_cut
        info["why"] = f"lead-in to a {mkind} ({kind})"
    return info

def split_at_s(bz, s_cut):
    """Cut a Bezier chain at arc length s_cut: (before, after) chains (de Casteljau inside the segment)."""
    acc = 0.0
    for si, b in enumerate(bz):
        t = np.linspace(0.0, 1.0, 801)
        p = C.bez_pt(b, t)
        ls = np.concatenate([[0.0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))])
        if acc + ls[-1] >= s_cut or si == len(bz) - 1:
            tc = float(np.interp(s_cut - acc, ls, t))
            if tc > 1.0 - 1e-3:     # on a node: no sliver segment
                return bz[:si + 1], bz[si + 1:]
            if tc < 1e-3:
                return bz[:si], bz[si:]
            p0, p1, p2, p3 = b
            a = p0 + (p1 - p0) * tc
            bb = p1 + (p2 - p1) * tc
            c = p2 + (p3 - p2) * tc
            d = a + (bb - a) * tc
            e = bb + (c - bb) * tc
            f = d + (e - d) * tc
            return bz[:si] + [[p0, a, d, f]], [[f, e, c, p3]] + bz[si + 1:]
        acc += ls[-1]

def trimmed(body):
    """The body with every stroke's lead-in cut: (strokes, [trim info per stroke], [cut-off chains per stroke])."""
    strokes, infos, cuts = [], [], []
    for st in body["strokes"]:
        tr = find_trim(st)
        infos.append(tr)
        if tr["cut_s"] <= 0:
            strokes.append(dict(bz=st["bz"], types=st["types"]))
            cuts.append(None)
            continue
        left, right = split_at_s(st["bz"], tr["cut_s"])
        # node types: the cut node becomes the stroke's start; the nodes after it keep theirs
        strokes.append(dict(bz=right, types="c" + st["types"][-len(right):]))
        cuts.append(left)
    return strokes, infos, cuts


# ------------------------------------------------------------------ frames and ink

def frame(bz, end=False):
    """(P, T, k) at a chain's start (or end): position, unit heading, signed curvature (+ = turning left)."""
    b = bz[-1] if end else bz[0]
    t = np.array([1.0 if end else 0.0])
    d1 = C.bez_d1(b, t)[0]
    d2 = C.bez_d2(b, t)[0]
    sp = max(float(np.linalg.norm(d1)), 1e-12)
    k = float(d1[0] * d2[1] - d1[1] * d2[0]) / sp ** 3
    return np.asarray(b[3] if end else b[0], float), d1 / sp, k


def ink(strokes, n=30):
    return np.vstack([C.sample_path(s["bz"], n)[0] for s in strokes])


def shift_strokes(strokes, d):
    d = np.asarray(d, float)
    return [dict(bz=[[np.asarray(p, float) + d for p in b] for b in s["bz"]], types=s["types"]) for s in strokes]


# ------------------------------------------------------------------ the join and its cost
# The curve family is the one join rule's (K1112): the fairest G2 quintic between two frames (C.fair_join). Every
# candidate join is scored by the same terms:
#   fair   int (dk/ds)^2 ds x S^3       how evenly it bends (the fit's own objective; scale-free)
#   bend   int k^2 ds x S                how much it bends in all (scale-free; a half turn at constant k is ~10)
#   jump   |k_join - k_body| x S at the attach (0 for a smooth G2 attach, the turn angle in radians for a cusp)
#   clear  its nearest approach to any ink, in pen widths, away from its two ends (NEAR_U); 1.5 needed
#   len    arc length / chord - 1
#   band   how far it leaves the line's band (below the baseline by more than a pen, or over the capitals' top), u
# A candidate is ADMISSIBLE when clear >= CLEAR_PEN, it does not cross the ink near its ends, it has no inflection
# beyond those its two end frames force (curvature sign matched at the attach: no S kink), band <= BAND_TOL_U, and
# it stays IN FRONT of the letter it enters: away from the attach, none of that letter's ink lies to its left at
# its height (a join that runs over, under or behind the letter to reach its start, E, is not a pen movement into it).
# Among admissible candidates of one tier the lowest J = fair + 10 bend + 30 jump + 50 len + 5 band wins.
CLEAR_PEN = 1.5               # 9 u at the 6 u pen: a 3 u gap between the two inks' edges (E2's clearance)
NEAR_U = 30.0                 # the zone at each end of a join where it meets its own letter's ink
BAND_LO_U = -PEN_U            # the baseline, less a pen
BAND_HI_U = 254.0             # the capitals' own top (the tallest capital ink, S, at 253 u) + 1 u
BAND_TOL_U = 6.0
W = dict(fair=1.0, bend=10.0, jump=30.0, len=50.0, band=5.0)
QUICK = ([0.5, 0.5, 0.0, 0.0], [1.0, 1.0, 0.0, 0.0])


def ink_terms(P, pts, end, near_u=NEAR_U, front=True):
    """A join polyline P against one letter's ink pts: clear (pens, outside the near zone at the join end `end` that
    meets this letter), cross (it crosses that letter's ink inside the near zone), behind (samples running behind the
    letter, for the letter it enters)."""
    near = near_u / U
    clear, cross, behind = float("inf"), False, 0
    tree = cKDTree(pts)
    m = np.ones(len(P), bool)
    if end in ("start", "both"):
        m &= np.linalg.norm(P - P[0], axis=1) > near
    if end in ("end", "both"):
        m &= np.linalg.norm(P - P[-1], axis=1) > near
    if m.any():
        clear = float(tree.query(P[m])[0].min()) * U / PEN_U
    if end in ("end", "both") and C.lead_crosses(P, tree):
        cross = True
    if end in ("start", "both") and C.lead_crosses(P[::-1], tree):
        cross = True
    if end == "end" and front:
        # in front of the letter: away from the attach, no ink of the letter lies to the join's left at the
        # join's height (the join would be running behind it, over or under it)
        for p in P[m][::4]:
            band_ = np.abs(pts[:, 1] - p[1]) < 0.5 * PEN
            if np.any(band_ & (pts[:, 0] < p[0] - PEN)):
                behind += 1
    return dict(clear=clear, cross=cross, behind=behind)


def lower_bar(P_stored, pts, end):
    """The bar a join into (end="end") or out of (end="start") a LOWERCASE letter is held to against that letter's
    ink: the capitals' bar, or what the lowercase's own stored join there meets, whichever is weaker. The lowercase
    keeps its stored attach frames, and some sit on its own ink (l h k b e: the loop crosses the upstroke there; a o:
    the bowl closes there), where no join can meet the capitals' bar; the font's own connector is the bar there."""
    t = ink_terms(np.asarray(P_stored, float), pts, end)
    clear = CLEAR_PEN if t["clear"] >= CLEAR_PEN else t["clear"] - BAR_TOL_PEN
    return dict(clear=clear, cross=t["cross"], behind=t["behind"] > 0, stored_clear=t["clear"])


BAR_TOL_PEN = 0.25   # 1.5 u: a join within a quarter pen of the font's own connector's clearance is as close as it is


def score(c, fx, fT, inks, k_body=None, near_u=NEAR_U, front=True):
    """The cost terms of a join with coefficients c from frame fx to frame fT. inks: [(points fu, end)] or
    [(points fu, end, bar)] where end names the join end whose near zone that ink may enter ("start", "end", None)
    and bar (lower_bar) relaxes the tests against a lowercase letter's ink to what its stored join meets."""
    P, sp, k, s = C.qcurve(c, 500)
    S = float(s[-1])
    ds = np.maximum(np.diff(s), 1e-12)
    dk = np.diff(k)
    fair = float(np.sum(dk * dk / ds)) * S ** 3
    km = 0.5 * (k[1:] + k[:-1])
    bend = float(np.sum(km * km * ds)) * S
    jump = abs(float(k[-1]) - k_body) * S if k_body is not None else 0.0
    clear = float("inf")
    cross = False
    behind = 0
    ink_ok = True
    for it in inks:
        pts, end = it[0], it[1]
        bar = it[2] if len(it) > 2 and it[2] is not None else dict(clear=CLEAR_PEN, cross=False, behind=False)
        if pts is None or len(pts) == 0:
            continue
        t = ink_terms(P, pts, end, near_u, front)
        clear = min(clear, t["clear"])
        cross = cross or t["cross"]
        behind += t["behind"]
        ink_ok = ink_ok and t["clear"] >= bar["clear"] and (not t["cross"] or bar["cross"]) \
            and (t["behind"] == 0 or bar["behind"])
    chord = max(float(np.linalg.norm(P[-1] - P[0])), 1e-9)
    ln = S / chord - 1.0
    yu = P[:, 1] * U
    band = float(max(0.0, (BAND_LO_U - yu).max(), (yu - BAND_HI_U).max()))
    f_inf = C.forced_infl(P[0], fx[1], fx[2], P[-1], fT[1], fT[2])
    extra = C.n_infl(k, P) - f_inf
    J = W["fair"] * fair + W["bend"] * bend + W["jump"] * jump + W["len"] * ln + W["band"] * band
    ok = ink_ok and extra <= 0 and band <= BAND_TOL_U
    return dict(fair=fair, bend=bend, jump=jump, clear=clear, cross=cross, len=ln, band=band, extra_infl=extra, J=J,
                ok=ok, P=P, S=S, behind=behind)


def fit(fx, fT, inks, k_body=None, quick=False, avoid_pts=None):
    avoid = None
    if avoid_pts is not None and len(avoid_pts):
        avoid = (cKDTree(avoid_pts), (CLEAR_PEN * PEN_U + 1.0) / U, NEAR_U / U)
    c, prm, cst = C.fair_join(fx, fT, starts=QUICK if quick else None, maxiter=400 if quick else 2500, avoid=avoid)
    sc = score(c, fx, fT, inks, k_body)
    sc.update(coeffs=c, prm=prm)
    return sc


# ------------------------------------------------------------------ the entry rule
# The join into a capital from the previous letter's exit frame fx. Candidates, in tiers tried in order:
#   0 smooth     attach at the body's start (stroke 1's start after the trim), G2: the join arrives along the
#                body's heading with its curvature
#   1 elsewhere  smooth at another stroke's start (that stroke is then drawn first)
#   2 cusp       at a stroke's start (stroke 1's first), arriving heading anywhere that turns at least
#                C.CUSP_MIN_TURN into the stroke, with zero curvature (the pen stops and turns)
#   3 lift       no join: the pen lifts and the capital starts bare
# The first tier with an admissible candidate wins; inside it the lowest J. At a word's start the entry comes from
# word_start_frame (below); whether it is drawn is a switch.
CUSP_STEP = 15.0


def entry(strokes, fx, left_ink=None, left_bar=None):
    """left_ink: the previous letter's ink; left_bar: lower_bar of its stored exit join when it is lowercase."""
    body_ink = ink(strokes)
    inks = [(body_ink, "end")]
    if left_ink is not None:
        inks.append((left_ink, "start", left_bar))
    tiers = []
    order = list(range(len(strokes)))
    tiers.append(("smooth", [(0, "s")]))
    tiers.append(("elsewhere", [(i, "s") for i in order[1:]]))
    tiers.append(("cusp", [(i, "c") for i in order]))
    tried = []
    for tier, cands in tiers:
        res = []
        for si, mode in cands:
            P0, T0, k0 = frame(strokes[si]["bz"])
            if mode == "s":
                arrivals = [(T0, k0, None)]
            else:
                a0 = math.degrees(math.atan2(T0[1], T0[0]))
                arrivals = []
                for a in np.arange(-180.0, 180.0, CUSP_STEP):
                    if C.turn_deg(a, T0) >= C.CUSP_MIN_TURN:
                        arrivals.append((np.array([math.cos(math.radians(a)), math.sin(math.radians(a))]), 0.0, a))
            for T, k, a in arrivals:
                fT = (P0, T, k)
                q = fit(fx, fT, inks, k_body=(k0 if mode == "s" else None), quick=True, avoid_pts=body_ink)
                if mode == "c":
                    q["jump"] = math.radians(C.turn_deg(math.degrees(math.atan2(T[1], T[0])), T0))
                    q["J"] += W["jump"] * q["jump"]
                q.update(tier=tier, stroke=si, arrive=a, fT=fT)
                res.append(q)
        res.sort(key=lambda q: (not q["ok"], q["J"]))
        for q in res[:3]:   # refine the best three with the full fit
            r = fit(fx, q["fT"], inks, k_body=(None if q["tier"] == "cusp" else frame(strokes[q["stroke"]]["bz"])[2]),
                    avoid_pts=body_ink)
            if q["tier"] == "cusp":
                r["jump"] = q["jump"]
                r["J"] += W["jump"] * r["jump"]
            r.update(tier=q["tier"], stroke=q["stroke"], arrive=q["arrive"], fT=q["fT"])
            tried.append(r)
            if r["ok"]:
                best = min([t for t in tried if t["ok"] and t["tier"] == tier], key=lambda t: t["J"])
                best["tried"] = [(t["tier"], t["stroke"], t["arrive"], t["ok"], round(t["clear"], 2)) for t in tried]
                return best
        tried += [q for q in res[3:4]]
    best = dict(tier="lift", ok=False, P=None)
    best["tried"] = [(t["tier"], t["stroke"], t["arrive"], t["ok"], round(t["clear"], 2)) for t in tried]
    # the nearest miss, for the table
    miss = [t for t in tried if "clear" in t]
    if miss:
        m = min(miss, key=lambda t: (t["cross"], -t["clear"]))
        best.update(miss=dict(tier=m["tier"], clear=m["clear"], cross=m["cross"], extra_infl=m["extra_infl"], band=m["band"]))
    return best


# ------------------------------------------------------------------ the exit rule
# A capital's exit is one of its stroke ends, read from its frame (P, T, k):
#   it must sit in the lowercase band (at or below the x-height), and head right (within EXIT_CONE of level);
#   of the ends that do, the rightmost is the exit. Its join continues the end's heading and curvature (G2) into the
#   next letter's entry, and must clear the ink like any join. An end that heads up, left or down into the letter
#   (B P S T), or sits high (D O V W), gives no exit: the pen lifts. One stored fact overrides the rule: LIFT, the
#   letters whose end could join but the font (Playwrite US Trad) does not join (G H); the sheet shows the rule's
#   join for them dotted.
EXIT_CONE = (-75.0, 75.0)     # deg: the end's heading
LIFT = {"G": "the font lifts after G (its spur ends the letter)",
        "H": "the font lifts after H (the crossbar's tail ends the letter)"}


def exit_end(strokes, X=None, nxt=None):
    """The exit by the rule: dict(case=join|lift, stroke, frame, why, declared). nxt = (the next letter's entry
    frame, its ink, its lower_bar) when the next letter is lowercase (its stored entry): the join is then tested too."""
    best = None
    whys = []
    for si, st in enumerate(strokes):
        P, T, k = frame(st["bz"], end=True)
        h = math.degrees(math.atan2(T[1], T[0]))
        if P[1] > XH:
            whys.append(f"s{si + 1} ends high ({P[1] * U:.0f} u)")
            continue
        if not (EXIT_CONE[0] <= h <= EXIT_CONE[1]):
            whys.append(f"s{si + 1} ends heading {h:.0f} deg")
            continue
        if best is None or P[0] > best[1][0][0]:
            best = (si, (P, T, k), h)
    if best is None:
        return dict(case="lift", stroke=None, frame=None, why="; ".join(whys), declared=False)
    if nxt is not None:   # the join must be admissible like any join (F: it would cross the stem)
        q = fit(best[1], nxt[0], [(ink(strokes), "start"), (nxt[1], "end", nxt[2] if len(nxt) > 2 else None)])
        if not q["ok"]:
            return dict(case="lift", stroke=best[0], frame=None, declared=False, join=q,
                        why=f"s{best[0] + 1}'s join is blocked (clear {q['clear']:.1f} pen, cross {q['cross']}, extra infl {q['extra_infl']})")
    si, fr, h = best
    out = dict(case="join", stroke=si, frame=fr, why=f"s{si + 1} ends low heading {h:.0f} deg", declared=False)
    if X in LIFT:
        out.update(case="lift", declared=True, rule_frame=fr, why=LIFT[X])
    return out


def exit_join(fx, fR, inks):
    """The exit join into a lowercase letter's stored entry frame fR (the lowercase keeps its stored joins)."""
    return fit(fx, fR, inks)


# ------------------------------------------------------------------ a word's start
# At a word's start there is no previous letter: the entry comes from the baseline, WS_DX_U left of the letter's
# leftmost ink, rising at WS_HEADING (the lowercase's own word-start frame, E2). Whether a word-initial capital shows
# it is a switch for the renderer (Levi: the lead-in "probably isn't necessary"); the sheets draw it dotted.
WS_DX_U = 70.0
WS_HEADING = 30.0


def word_start_frame(strokes):
    xmin = float(ink(strokes)[:, 0].min())
    a = math.radians(WS_HEADING)
    return np.array([xmin - WS_DX_U / U, 0.0]), np.array([math.cos(a), math.sin(a)]), 0.0