"""K863 s40 scratch: each letter's context-in connector against the body start (gap, angle, curvature), and its
curvature profile (inflections, extremes)."""
import sys

import numpy as np

import tpl

L = tpl.load(sys.argv[1])
for X in sorted(L):
    d = L[X]
    if "in" not in d:
        print(X, "no in")
        continue
    cin = d["in"]
    b0 = d["body"][0][1]
    P, s, k, idx = tpl.dense(cin)
    e = cin[-1][3]
    st = b0[0][0]
    # nearest body point to the in-connector's end
    PB, sB, kB, _ = tpl.dense(b0)
    j = int(np.argmin(np.linalg.norm(PB - e, axis=1)))
    tin = tpl.end_tangent(cin[-1], True)
    tb = tpl.end_tangent(b0[0], False)
    sg = np.sign(np.where(np.abs(k) < 1e-4, 0, k))
    flips = [i for i in range(1, len(sg)) if sg[i] and sg[i - 1] and sg[i] != sg[i - 1]]
    fs = ", ".join(f"{s[i]:.0f}" for i in flips)
    ent = d.get("frames", {}).get("entry")
    fe = ent[0][0] if ent else None
    print(f"{X}: in {len(cin)} cubics len {s[-1]:.0f}u, end->body start {np.linalg.norm(e - st):.2f}u, "
          f"nearest body s {sB[j]:.1f} d {np.linalg.norm(PB[j] - e):.2f}; seam angle {tpl.ang(tin, tb):.1f}; "
          f"k end {k[-1]:.4f} body k0 {kB[0]:.4f}; inflections at s=[{fs}] of {s[-1]:.0f}; |k|max {np.nanmax(np.abs(k)):.3f}; "
          f"entry frame at body start {'-' if fe is None else f'{np.linalg.norm(fe - st):.2f}'}")
