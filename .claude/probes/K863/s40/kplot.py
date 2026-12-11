"""K863 s40: curvature plots of each letter's entry (context-X-in, grey) run on into its body's first stroke (black).
python kplot.py <template.svg> <out.png> [letters] [--body 60]
Each panel: k(s) in 1/u (+ = left turn on paper), node ticks at cubic joints, the seam as a red line. Prints per letter
the in-connector's cubic count, length, inflections (sign carried through the zero band) and |k| local maxima."""
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFont

import tpl

args = [a for a in sys.argv[1:] if not a.startswith("--")]
BODY = 60.0
if "--body" in sys.argv:
    BODY = float(sys.argv[sys.argv.index("--body") + 1])
    args = [a for a in args if a != sys.argv[sys.argv.index("--body") + 1]]
L = tpl.load(args[0])
OUT = args[1]
LET = args[2] if len(args) > 2 else "abcdefghijklmnopqrstuvwxyz"


def infl(k, s, band=2e-3):
    """Sign changes of k, the sign carried through |k| < band; returns their s."""
    out, last = [], 0
    for i in range(len(k)):
        if not np.isfinite(k[i]) or abs(k[i]) < band:
            continue
        sg = 1 if k[i] > 0 else -1
        if last and sg != last:
            out.append(float(s[i]))
        last = sg
    return out


def bumps(k, s, prom=0.004):
    """Local maxima of |k| with prominence >= prom on both sides (within the same sign lobe)."""
    a = np.abs(np.nan_to_num(k))
    out = []
    for i in range(1, len(a) - 1):
        if a[i] >= a[i - 1] and a[i] > a[i + 1]:
            lo = i
            while lo > 0 and a[lo - 1] <= a[lo] + 1e-12:
                lo -= 1
            left = a[i] - min(a[: i + 1][max(0, lo - 400):])
            j = i
            while j < len(a) - 1 and a[j + 1] <= a[j] + 1e-12:
                j += 1
            right = a[i] - a[j]
            if min(left, right) >= prom:
                out.append((float(s[i]), float(k[i])))
    return out


W, H = 520, 260
panels = []
font = ImageFont.load_default()
for X in LET:
    d = L.get(X, {})
    if "in" not in d or "body" not in d:
        continue
    Pi, si, ki, ii = tpl.dense(d["in"], 200)
    b0 = d["body"][0][1]
    Pb, sb, kb, ib = tpl.dense(b0, 200)
    m = sb <= BODY
    s_all = np.concatenate([si, si[-1] + sb[m]])
    k_all = np.concatenate([ki, kb[m]])
    inf = infl(ki, si)
    bm = bumps(ki, si)
    gap = float(np.linalg.norm(Pi[-1] - Pb[0]))
    print(f"{X}: in {len(d['in'])} cubics, {si[-1]:.1f} u; inflections at s {[round(v, 1) for v in inf]}; "
          f"|k| maxima {[(round(a, 1), round(b, 4)) for a, b in bm]}; seam gap {gap:.2f} u; end k {ki[-1]:.4f} -> body {kb[0]:.4f}")
    im = Image.new("RGB", (W, H), "white")
    dr = ImageDraw.Draw(im)
    S = s_all[-1]
    KM = 0.1
    fx = lambda v: 30 + (W - 40) * v / S
    fy = lambda v: H / 2 - (H / 2 - 20) * max(-1.0, min(1.0, v / KM))
    dr.line([(30, H / 2), (W - 10, H / 2)], fill=(180, 180, 180))
    for kv in (0.05, -0.05):
        dr.line([(30, fy(kv)), (W - 10, fy(kv))], fill=(230, 230, 230))
    for seg, (ss, kk, col) in enumerate([(si, ki, (120, 120, 120)), (si[-1] + sb[m], kb[m], (0, 0, 0))]):
        pts = [(fx(a), fy(b)) for a, b in zip(ss, kk) if np.isfinite(b)]
        dr.line(pts, fill=col, width=2)
    for j in range(1, len(d["in"])):
        sj = si[np.argmax(ii == j)]
        dr.line([(fx(sj), H - 20), (fx(sj), H - 8)], fill=(0, 120, 255), width=2)
    for j in range(1, len(b0)):
        if not (ib == j).any():
            continue
        sj = si[-1] + sb[np.argmax(ib == j)]
        if sj - si[-1] <= BODY:
            dr.line([(fx(sj), H - 20), (fx(sj), H - 8)], fill=(0, 160, 80), width=2)
    dr.line([(fx(si[-1]), 10), (fx(si[-1]), H - 10)], fill=(220, 0, 0), width=1)
    for v in inf:
        dr.ellipse([fx(v) - 4, H / 2 - 4, fx(v) + 4, H / 2 + 4], outline=(255, 0, 200), width=2)
    dr.text((6, 4), f"{X}  k range +-{KM}/u, in {si[-1]:.0f}u | body {min(BODY, sb[-1]):.0f}u", fill=(0, 0, 0), font=font)
    panels.append(im)
cols = 4
rows = (len(panels) + cols - 1) // cols
sheet = Image.new("RGB", (cols * W, rows * H), "white")
for n, im in enumerate(panels):
    sheet.paste(im, ((n % cols) * W, (n // cols) * H))
sheet.save(OUT)
print(OUT, sheet.size)
