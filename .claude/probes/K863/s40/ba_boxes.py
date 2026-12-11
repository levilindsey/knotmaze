r"""K863 s40: before | after crop boxes for each letter's entry (context-X-in plus the body's first BODY u).
python ba_boxes.py <before.svg> <after.svg> <letters> <out boxes.json> [--body 40] [--pad 10] [--part in|out|tail]
Each letter gives two boxes side by side, "X before" on <before.svg> and "X after" on <after.svg>, the same box (the
union of both drawings), marks at the after-drawing's cubic joints and its attach point. Then run crops.py on it."""
import json
import sys

import numpy as np

import tpl

a = [x for x in sys.argv[1:]]
opt = {}
for k in ("--body", "--pad", "--part", "--report"):
    if k in a:
        opt[k] = a[a.index(k) + 1]
        a = a[:a.index(k)] + a[a.index(k) + 2:]
BODY = float(opt.get("--body", 40))
PAD = float(opt.get("--pad", 10))
PART = opt.get("--part", "in")
old, new, LET, out = a[0], a[1], a[2], a[3]
Lo, Ln = tpl.load(old), tpl.load(new)
# --report <fair_s40 template report>: each after panel says what the rule did ("REFIT 3 -> 1 sign changes", "left")
NOTES = {}
if "--report" in opt:
    import re
    for ln in open(opt["--report"], encoding="utf-8"):
        m = re.match(r"(\w) " + PART + r": (.*)", ln.strip())
        if not m:
            continue
        sc = re.search(r"sign changes (\d+) (->|<=) (\d+)", m.group(2))
        if "REFIT" in m.group(2) and sc:
            NOTES[m.group(1)] = f"REFIT: sign changes {sc.group(1)} -> {sc.group(3)}"
        elif sc:
            NOTES[m.group(1)] = f"unchanged: {sc.group(1)} sign changes, all forced by the end frames"
        else:
            NOTES[m.group(1)] = "unchanged: " + m.group(2)[:60]
    if PART == "in":
        # the two named entries the rule cannot fix (audit_s40 + fair_s40 findings, 2026-12-11)
        NOTES["k"] = "unchanged: its S (+ - +) is forced by the ports; needs a moved attach port"
        NOTES["m"] = "unchanged: connector is one clean S; m's wave is in the body's first downstroke"
boxes = []
for X in LET:
    if X not in Lo or PART not in Lo[X]:
        continue
    pts = []
    for Lt in (Lo, Ln):
        bz = Lt[X][PART]
        if PART == "tail":
            bz = [b for t in bz for b in t] if bz and isinstance(bz[0], list) and len(np.shape(bz[0])) == 3 else bz
        P, s, k, _ = tpl.dense(bz, 80)
        pts.append(P)
        if PART == "in" and Lt[X].get("body"):
            Pb, sb, _, _ = tpl.dense(Lt[X]["body"][0][1], 120)
            pts.append(Pb[sb <= BODY])
    P = np.vstack(pts)
    x0, y0 = P.min(0) - PAD
    x1, y1 = P.max(0) + PAD
    for tag, sv, Lt in (("before", old, Lo), ("after", new, Ln)):
        nb = Lt[X][PART]
        # each side marks its own cubic joints and the attach point
        marks = [list(map(float, b[0])) for b in nb[1:]] + [list(map(float, nb[-1][3]))]
        boxes.append(dict(name=f"{X} {tag}", box=[round(float(x0), 2), round(float(y0), 2), round(float(x1), 2),
                                                 round(float(y1), 2)], marks=marks, svg=sv,
                          note=NOTES.get(X, "") if tag == "after" else ""))
json.dump(boxes, open(out, "w"), indent=1)
print(len(boxes), "boxes ->", out)
