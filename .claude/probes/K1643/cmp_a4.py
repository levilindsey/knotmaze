# K1643 s3: pixel-compare two cap16 tags on A_4 only (cmp28.py's measure, one maze).
#   python cmp_a4.py <tagA> <tagB>
import os, sys
import numpy as np
from PIL import Image
here = os.path.dirname(os.path.abspath(__file__))
O = os.path.join(here, "..", "K1604", "s16", "out")
ta, tb = sys.argv[1], sys.argv[2]
for img in ("gf.png", "gf_b2.png"):
    a = np.asarray(Image.open(os.path.join(O, ta, "A_4", img)).convert("RGB")).astype(int)
    b = np.asarray(Image.open(os.path.join(O, tb, "A_4", img)).convert("RGB")).astype(int)
    d = np.abs(a - b).max(axis=2)
    print("A_4", img, "shape", a.shape, "px>6:", int((d > 6).sum()), "px>0:", int((d > 0).sum()), "max:", int(d.max()))
