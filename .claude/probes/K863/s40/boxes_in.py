"""K863 s40 scratch: crop boxes around each letter's context-in connector and the body's first 40 u."""
import json
import sys

import numpy as np

import tpl

L = tpl.load(sys.argv[1])
out, pad = [], 8.0
for X in sorted(L):
    d = L[X]
    if "in" not in d:
        continue
    P, s, k, _ = tpl.dense(d["in"])
    PB, sB, _, _ = tpl.dense(d["body"][0][1])
    Q = np.vstack([P, PB[sB < 40]])
    x0, y0 = Q.min(0) - pad
    x1, y1 = Q.max(0) + pad
    out.append(dict(name=X, box=[round(float(v), 2) for v in (x0, y0, x1, y1)], marks=[]))
json.dump(out, open(sys.argv[2], "w"), indent=1)
