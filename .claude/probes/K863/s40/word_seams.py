"""K863 s40: the n->X entry as the GENERATOR draws it (gen_s40 on a build), against the template's drawing of it.
python word_seams.py <build dir> [letters] [--json out.json]
Per X: assembles "nXn" (as template_k863o does), takes the n->X connector and X's placed stroke it lands on, and
prints the seam (angle between the connector's end tangent and the stroke's tangent at the attach point; 0 = G1 merge,
+-180 = G1 retrace), the curvature on both sides, the connector's inflections and |k| maxima, and how far X's placed
stroke is from the stored body (B[X]) moved by the letter's x (a shear or shift the template does not draw)."""
import json
import os
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
T = r"C:\Users\lsl\Repositories\knotmaze\.claude\probes\K863\trace"
for p in (HERE, os.path.join(T, "work39", "dbg"), os.path.join(T, "tools")):
    if p not in sys.path:
        sys.path.insert(1, p)
os.environ["K926_FINAL_E"] = "shear"
os.environ.pop("K1009_PINS", None)
import gen_s40 as G  # noqa: E402
import fewnode_k930 as FN  # noqa: E402
from k863lib import Font  # noqa: E402
import tpl  # noqa: E402

args = [a for a in sys.argv[1:] if not a.startswith("--")]
BUILD = args[0] if os.path.isabs(args[0]) else os.path.join(T, args[0])
LET = args[1] if len(args) > 1 else "abcdefghijklmnopqrstuvwxyz"
font = Font(os.path.join(T, "font", "PlaywriteUSTrad[wght].ttf"))
B = json.load(open(os.path.join(BUILD, "bodies.json")))
P = json.load(open(os.path.join(BUILD, "join_params.json")))
ports = G.load_ports(os.path.join(T, "work28", "ports_k990e.json"), "M")
S = 0.24   # u per fu


def arr(bz):
    return [np.asarray(b, float) for b in bz]


def nearest_on(bzs, pt):
    best = (1e18, 0, 0.0)
    for j, b in enumerate(bzs):
        t = np.linspace(0, 1, 401)
        Pp, _, _ = tpl.ev(b, t)
        d = np.linalg.norm(Pp - pt, axis=1)
        i = int(np.argmin(d))
        if d[i] < best[0]:
            best = (float(d[i]), j, float(t[i]))
    return best


out = {}
for X in LET:
    A = G.assemble(font, B, P, "n" + X + "n", with_ref=False, ports=ports)
    lets = {lt["i"]: lt for lt in A["letters"]}
    js = [jj for jj in A["joins"] if jj.get("R") == X and jj.get("L") == "n"]
    if not js:
        print(f"{X}: no n->{X} join; joins {[(jj.get('L'), jj.get('R'), jj.get('iL'), jj.get('iR')) for jj in A['joins']]}")
        continue
    j = js[0]
    pc = arr(FN.conn_beziers(j["coeffs"]))
    lR = lets[j["iR"]]
    end = pc[-1][3]
    best = (1e18, None)
    for si, st in enumerate(lR["strokes"]):
        bz = arr(st)
        r = nearest_on(bz, end)
        if r[0] < best[0]:
            best = (r[0], si, r[1], r[2])
    d, si, bj, bt = best
    bz = arr(lR["strokes"][si])
    _, D1, D2 = tpl.ev(bz[bj], np.array([bt]))
    kb, _ = tpl.curv(D1, D2)
    Tb = D1[0] / np.linalg.norm(D1[0])
    Tc = tpl.end_tangent(pc[-1], True)
    kc = tpl.end_curv(pc[-1], True)
    a = tpl.ang(Tc, Tb)
    Pi, si_, ki, _ = tpl.dense(pc, 200)
    band = 2e-3 * S   # 2e-3 /u in /fu
    inf, last = [], 0
    for i in range(len(ki)):
        if not np.isfinite(ki[i]) or abs(ki[i]) < band:
            continue
        sg = 1 if ki[i] > 0 else -1
        if last and sg != last:
            inf.append(round(float(si_[i]) * S, 1))
        last = sg
    # placed stroke vs stored body (moved by the letter's x only)
    st0 = arr(B[X]["strokes"][si]["beziers"]) if si < len(B[X]["strokes"]) else None
    dev = float("nan")
    if st0 is not None and len(st0) == len(bz):
        dev = max(float(np.abs((b1 - b0) - (bz[0][0] - st0[0][0])).max()) for b0, b1 in zip(st0, bz)) * S
    port = j.get("port", {}).get("entry", {})
    out[X] = dict(angle=a, k_conn=kc / S, k_body=float(kb[0]) / S, gap_u=d * S, stroke=si, infl_u=inf,
                  conn_len_u=float(si_[-1]) * S, port=dict(kind=port.get("kind"), s_u=port.get("s_u"),
                                                           retrace=port.get("retrace")), placed_vs_stored_u=dev,
                  src=str(j.get("src")))
    print(f"{X}: port {port.get('kind')} s {port.get('s_u') if port.get('s_u') is None else round(port['s_u'], 2)} "
          f"retrace {port.get('retrace')} src {j.get('src')}; seam {a:7.1f} deg, k conn {kc / S:+.4f} body {kb[0] / S:+.4f}"
          f" /u, gap {d * S:.2f} u; conn {si_[-1] * S:.0f} u, inflections at {inf}; placed-stored {dev:.2f} u")
if "--json" in sys.argv:
    json.dump(out, open(sys.argv[sys.argv.index("--json") + 1], "w"), indent=1)
