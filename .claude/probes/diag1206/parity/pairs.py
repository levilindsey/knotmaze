# diag1206 lane A: per-row pair sheets and a diff table from par.mjs shots.
#   python pairs.py <outDir> [crop row:x,y,w,h ...]
# For every <name>_today.png with a <name>_gf.png beside it: pair_<name>.png (today | gf, each scaled to 800 wide),
# and one table line: changed px (any channel > 24), the bbox of the changes, mean |diff| over the thread area
# (pixels where either shot differs from the frame's corner colour by > 24). A crop arg writes
# crop_<row>_x3.png and crop_<row>_x8.png (today above gf, nearest-neighbour).
import sys, os, glob
import numpy as np
from PIL import Image
out = sys.argv[1]
crops = {}
for a in sys.argv[2:]:
    k, v = a.split(":"); crops.setdefault(k, []).append(tuple(int(t) for t in v.split(",")))
lines = []
for tp in sorted(glob.glob(os.path.join(out, "*_today.png"))):
    name = os.path.basename(tp)[:-len("_today.png")]
    gp = os.path.join(out, name + "_gf.png")
    if not os.path.exists(gp): continue
    A = np.asarray(Image.open(tp).convert("RGB")).astype(int); B = np.asarray(Image.open(gp).convert("RGB")).astype(int)
    if A.shape != B.shape: lines.append(f"{name:16} shapes differ {A.shape} {B.shape}"); continue
    d = np.abs(A - B).max(axis=2)
    bg = A[5, 5]
    ink = (np.abs(A - bg).max(axis=2) > 24) | (np.abs(B - bg).max(axis=2) > 24)
    ch = d > 24
    ys, xs = np.nonzero(ch)
    bb = f"{xs.min()},{ys.min()}-{xs.max()},{ys.max()}" if len(xs) else "-"
    inkA = int((np.abs(A - bg).max(axis=2) > 24).sum()); inkB = int((np.abs(B - bg).max(axis=2) > 24).sum())
    lines.append(f"{name:16} changed {int(ch.sum()):7d}  ink today {inkA:7d} gf {inkB:7d} ({inkB / max(inkA, 1):.3f}x)  mean|d| ink {d[ink].mean() if ink.any() else 0:5.1f}  bbox {bb}")
    h, w = A.shape[:2]; s = 800 / w
    pa = Image.open(tp).convert("RGB").resize((800, int(h * s))); pb = Image.open(gp).convert("RGB").resize((800, int(h * s)))
    sheet = Image.new("RGB", (1608, int(h * s)), (255, 0, 255)); sheet.paste(pa, (0, 0)); sheet.paste(pb, (808, 0))
    sheet.save(os.path.join(out, f"pair_{name}.png"))
    for (x, y, cw, chh) in crops.get(name, []):
        for k in (3, 8):
            ca = Image.open(tp).convert("RGB").crop((x, y, x + cw, y + chh)).resize((cw * k, chh * k), Image.NEAREST)
            cb = Image.open(gp).convert("RGB").crop((x, y, x + cw, y + chh)).resize((cw * k, chh * k), Image.NEAREST)
            c = Image.new("RGB", (cw * k, chh * k * 2 + 6), (255, 0, 255)); c.paste(ca, (0, 0)); c.paste(cb, (0, chh * k + 6))
            c.save(os.path.join(out, f"crop_{name}_{x}_{y}_x{k}.png"))
with open(os.path.join(out, "pairs.txt"), "w") as f: f.write("\n".join(lines) + "\n")
print("\n".join(lines))
