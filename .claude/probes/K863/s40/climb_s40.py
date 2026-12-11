r"""K863 s40: the kit's climb (work38/dbg/climb_k863n.py, untouched), re-pointed: builds v6.8 | J3NV | J3NW_a (or the
builds named on the command line), generator gen_k863o (work39's), the kit read in place (never written: gen_k863o's
fit cache is only read for builds whose fits it holds; s40's own generator, gen_s40, is used when --gen gen_s40).
Per pair out of b, v, w into a..z: the drop below the exit's top before the join climbs (u), the lowest point (u), the
climb's bow (0 = a straight climb), the join's largest curvature (1/u), and the last build's join end against the
first's (fu).
Run with the kit's venv, $env:K926_FINAL_E = "shear", no $env:K1009_PINS:
  python -I climb_s40.py <out.txt> [--letters bvw] [--gen gen_k863o] [--build name=dir ...]   (dir: absolute or under
  the kit)"""
import json
import os
import sys

T = r"C:\Users\lsl\Repositories\knotmaze\.claude\probes\K863\trace"
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(T, "tools"))
sys.path.insert(0, HERE)
sys.path.insert(1, os.path.join(T, "work39", "dbg"))
sys.path.insert(2, os.path.join(T, "work38", "dbg"))
sys.path.insert(3, os.path.join(T, "work34", "dbg"))
sys.path.insert(4, os.path.join(T, "work27", "dbg"))
import importlib  # noqa: E402

import numpy as np  # noqa: E402
from k863lib import Font  # noqa: E402

U = 0.24
LOW = "ehkrs"


def bez(c, n=60):
    c = np.asarray(c, float)
    t = np.linspace(0.0, 1.0, n)[:, None]
    return ((1 - t) ** 3) * c[0] + 3 * ((1 - t) ** 2) * t * c[1] + 3 * (1 - t) * (t ** 2) * c[2] + (t ** 3) * c[3]


def kmax(g):
    d1 = np.gradient(g, axis=0)
    d2 = np.gradient(d1, axis=0)
    v = np.linalg.norm(d1, axis=1)
    k = (d1[:, 0] * d2[:, 1] - d1[:, 1] * d2[:, 0]) / np.maximum(v, 1e-9) ** 3
    return float(np.abs(k[3:-3]).max()) / U


def measure(A):
    j = next(j for j in A["joins"] if j["iL"] == 0)
    st = np.asarray(A["letters"][0]["strokes"][-1], float)
    body = np.vstack([bez(c) for c in st[-2:]])
    g = np.asarray(j["gen"], float)
    top = int(np.argmax(body[:, 1]))
    seq = np.vstack([body[top:], g])
    imin = int(np.argmin(seq[:, 1]))
    clim = seq[imin:]
    ch = clim[-1] - clim[0]
    L_ = float(np.linalg.norm(ch))
    if L_ > 1e-6 and len(clim) > 2:
        nrm = np.array([-ch[1], ch[0]]) / L_
        bow = float(np.abs((clim - clim[0]) @ nrm).max()) / L_
    else:
        bow = 0.0
    return dict(top=body[top, 1] * U, drop=(body[top, 1] - seq[imin, 1]) * U, miny=seq[imin, 1] * U, bow=bow,
                kmax=kmax(g), end=g[-1] - A["letters"][1]["x"] * np.array([1.0, 0.0]), src=str(j.get("src")))


def main():
    a = sys.argv[1:]
    out = a.pop(0)
    lets, gen, builds = "bvw", "gen_k863o", []
    while a:
        k = a.pop(0)
        if k == "--letters":
            lets = a.pop(0)
        elif k == "--gen":
            gen = a.pop(0)
        elif k == "--build":
            nm, d = a.pop(0).split("=", 1)
            builds.append((nm, d))
    if not builds:
        builds = [("v6.8", r"work34\base"), ("J3NV", r"work38\cand\J3NV"), ("J3NW_a", r"work39\cand\J3NW_a")]
    G = importlib.import_module(gen)
    font = Font(os.path.join(T, "font", "PlaywriteUSTrad[wght].ttf"))
    ports = G.load_ports(os.path.join(T, r"work28\ports_k990e.json"), "M")
    data = {}
    for nm, d in builds:
        d = d if os.path.isabs(d) else os.path.join(T, d)
        B = json.load(open(os.path.join(d, "bodies.json")))
        P = json.load(open(os.path.join(d, "join_params.json")))
        for X in lets:
            for Y in "abcdefghijklmnopqrstuvwxyz":
                data[(nm, X + Y)] = measure(G.assemble(font, B, P, X + Y, with_ref=False, ports=ports))
    names = [nm for nm, _ in builds]
    rows = [f"K863 s40 climb ({gen}): the joins out of {lets} into a..z, per build {' | '.join(names)}: drop below the top "
            f"(u), lowest point (u), the climb's bow (0 = straight), the join's largest curvature (1/u); end = "
            f"{names[-1]}'s join end against {names[0]}'s (fu)", ""]
    for X in lets:
        for Y in "abcdefghijklmnopqrstuvwxyz":
            w = X + Y
            cls = "low" if Y in LOW else "high"
            c = [data[(nm, w)] for nm in names]
            e = float(np.linalg.norm(c[-1]["end"] - c[0]["end"]))
            rows.append(f"{w} {cls:4s} | " + " | ".join(f"drop {m['drop']:5.1f} min {m['miny']:5.1f} bow {m['bow']:.3f} "
                                                        f"k {m['kmax']:.3f}" for m in c) + f" | end {e:.2f}")
    rows.append("")
    groups = [("into b f l (ascenders, high)", "bfl"), ("into h k (ascenders, low)", "hk"), ("into r", "r"),
              ("into e", "e"), ("into s", "s"), ("high, all", "abcdfgijlmnopqtuvwxyz"), ("low, all", LOW)]
    for gname, ys in groups:
        parts = []
        for nm in names:
            ms = [data[(nm, X + Y)] for X in lets for Y in ys]
            parts.append(f"{nm}: drop {np.mean([m['drop'] for m in ms]):.1f} [{min(m['drop'] for m in ms):.1f}, "
                         f"{max(m['drop'] for m in ms):.1f}], min y {np.mean([m['miny'] for m in ms]):.1f}, bow "
                         f"{np.mean([m['bow'] for m in ms]):.3f} [{min(m['bow'] for m in ms):.3f}, "
                         f"{max(m['bow'] for m in ms):.3f}], kmax {max(m['kmax'] for m in ms):.3f}")
        rows.append(f"{gname}: " + "; ".join(parts))
    txt = "\n".join(rows) + "\n"
    with open(out, "w", encoding="utf-8") as fh:
        fh.write(txt)
    print("\n".join(rows[-len(groups):]))


if __name__ == "__main__":
    main()
