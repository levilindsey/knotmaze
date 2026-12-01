# K1654 s1: K1643's cmp_a4.py over this dir's captures: gf.png and gf_b2.png of each maze, tag A against tag B.
#   python cmp.py <tagA> <tagB> [maze,...]   (default A_4,L)
import os, sys
import numpy as np
from PIL import Image
O = os.path.join(os.path.dirname(os.path.abspath(__file__)), "out")
ta, tb = sys.argv[1], sys.argv[2]
mazes = (sys.argv[3] if len(sys.argv) > 3 else "A_4,L").split(",")
for mz in mazes:
    for img in ("gf.png", "gf_b2.png"):
        pa, pb = os.path.join(O, ta, mz, img), os.path.join(O, tb, mz, img)
        if not (os.path.exists(pa) and os.path.exists(pb)):
            print(mz, img, "missing", os.path.exists(pa), os.path.exists(pb)); continue
        a = np.asarray(Image.open(pa).convert("RGB")).astype(int)
        b = np.asarray(Image.open(pb).convert("RGB")).astype(int)
        if a.shape != b.shape:
            print(mz, img, "shape", a.shape, b.shape); continue
        d = np.abs(a - b).max(axis=2)
        print(mz, img, "shape", a.shape, "px>6:", int((d > 6).sum()), "px>0:", int((d > 0).sum()), "max:", int(d.max()))
