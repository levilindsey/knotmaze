r"""K863 s40: where each letter's entry (context-X-in) meets its body in a template, and what of the body lies before it.
python entry_geom.py <template.svg> [letters]
Per X: the in-connector's end, the nearest point on each body stroke (distance, stroke, arc length from that stroke's
start = the black stub drawn before the attach), the angle between the connector's end tangent and the stroke's
tangent there (0 = merge, 180 = retrace), and the stub's distance from the connector (a stub that runs under the grey is
hidden, one that leaves it is a spur)."""
import sys

import numpy as np

import tpl

Lt = tpl.load(sys.argv[1])
LET = sys.argv[2] if len(sys.argv) > 2 else "abcdefghijklmnopqrstuvwxyz"
for X in LET:
    d = Lt.get(X)
    if not d or "in" not in d:
        continue
    Pi, si, ki, _ = tpl.dense(d["in"], 200)
    end = Pi[-1]
    Tc = tpl.end_tangent(d["in"][-1], True)
    best = None
    for pid, bz, _nt in d["body"]:
        Pb, sb, kb, _ = tpl.dense(bz, 200)
        dist = np.linalg.norm(Pb - end, axis=1)
        i = int(np.argmin(dist))
        if best is None or dist[i] < best[0]:
            best = (float(dist[i]), pid, i, Pb, sb, kb)
    dist, pid, i, Pb, sb, kb = best
    j = min(i + 1, len(Pb) - 1)
    i0 = max(i - 1, 0)
    Tb = (Pb[j] - Pb[i0]) / max(np.linalg.norm(Pb[j] - Pb[i0]), 1e-12)
    a = tpl.ang(Tc, Tb)
    stub = Pb[: i + 1]
    # how far the stub strays from the grey connector (max over the stub of the distance to the connector)
    if len(stub) > 1:
        dd = np.min(np.linalg.norm(stub[:, None, :] - Pi[None, :, :], axis=2), axis=1)
        stray = float(dd.max())
    else:
        stray = 0.0
    print(f"{X}: attach on {pid} at s {sb[i]:.1f} u of {sb[-1]:.0f} (gap {dist:.2f} u); angle {a:6.1f} deg; "
          f"k conn {ki[-1]:+.4f} body {kb[i]:+.4f} /u; stub {sb[i]:.1f} u strays {stray:.1f} u from the grey")
