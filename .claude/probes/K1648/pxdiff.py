# K1648 s1: differing pixels between two pluckshot output folders (same shot names under each c<chain>k<ctrl>).
#   python -I pxdiff.py <dirA> <dirB> [diffDir]
# Prints, per shot: px with any channel different, max |d|, and the changed px's bounding box. With diffDir, writes
# <sub>_<shot>.png (changed px white over a dimmed A) for every shot that differs.
import sys, os, json
import numpy as np
from PIL import Image

a_dir, b_dir = sys.argv[1], sys.argv[2]
d_dir = sys.argv[3] if len(sys.argv) > 3 else None
if d_dir:
    os.makedirs(d_dir, exist_ok=True)
rows = []
for sub in sorted(os.listdir(a_dir)):
    pa, pb = os.path.join(a_dir, sub), os.path.join(b_dir, sub)
    if not os.path.isdir(pa):
        continue
    for name in sorted(os.listdir(pa)):
        if not name.endswith(".png"):
            continue
        fa, fb = os.path.join(pa, name), os.path.join(pb, name)
        if not os.path.exists(fb):
            rows.append((sub, name, "missing in B"))
            continue
        A = np.asarray(Image.open(fa).convert("RGBA")).astype(np.int16)
        B = np.asarray(Image.open(fb).convert("RGBA")).astype(np.int16)
        if A.shape != B.shape:
            rows.append((sub, name, f"shape {A.shape} vs {B.shape}"))
            continue
        d = np.abs(A - B).max(axis=2)
        m = d > 0
        n = int(m.sum())
        box = ""
        if n:
            ys, xs = np.nonzero(m)
            box = f"x {xs.min()}-{xs.max()} y {ys.min()}-{ys.max()}"
            if d_dir:
                out = (A[:, :, :3] * 0.35).astype(np.uint8)
                out[m] = 255
                Image.fromarray(out).save(os.path.join(d_dir, f"{sub}_{name}"))
        rows.append((sub, name, f"{n} px, max {int(d.max())} {box}"))
for sub, name, s in rows:
    print(f"{sub}/{name}: {s}")
for sub in sorted(os.listdir(a_dir)):
    for side, base in (("A", a_dir), ("B", b_dir)):
        mf = os.path.join(base, sub, "meta.json")
        if os.path.exists(mf):
            m = json.load(open(mf))
            print(f"{side} {sub}: hash {m.get('hash')} pluck {m.get('pluckOk')} moved {json.dumps(m.get('moved'))} stamp {str(m.get('stamp'))[:40]}")
