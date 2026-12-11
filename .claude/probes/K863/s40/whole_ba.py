r"""K863 s40: whole-letter before | after boxes (entry, body, exit), the same box on both templates.
python whole_ba.py <before.svg> <after.svg> <letters> <out boxes.json> [--pad 10]
Then crops.py <before.svg> <out boxes.json> <out.png> --dpi 192 (x2) --cols 6. No marks: the whole letter is the view."""
import json
import sys

import numpy as np

import tpl

a = sys.argv[1:]
PAD = float(a[a.index("--pad") + 1]) if "--pad" in a else 10.0
old, new, LET, out = a[0], a[1], a[2], a[3]
Lo, Ln = tpl.load(old), tpl.load(new)
boxes = []
for X in LET:
    pts = []
    for Lt in (Lo, Ln):
        d = Lt[X]
        for key in ("in", "out"):
            if key in d:
                pts.append(tpl.dense(d[key], 60)[0])
        for pid, bz, _ in d["body"]:
            pts.append(tpl.dense(bz, 120)[0])
    P = np.vstack(pts)
    x0, y0 = P.min(0) - PAD
    x1, y1 = P.max(0) + PAD
    for tag, sv in (("before", old), ("after", new)):
        boxes.append(dict(name=f"{X} {tag}", box=[round(float(x0), 2), round(float(y0), 2), round(float(x1), 2),
                                                 round(float(y1), 2)], marks=[], svg=sv))
json.dump(boxes, open(out, "w"), indent=1)
print(len(boxes), "boxes ->", out)
