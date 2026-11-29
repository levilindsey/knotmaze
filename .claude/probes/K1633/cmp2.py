# K1633 28B: byte/pixel compare of two PNGs (the cmp28 rule: = differing pixels / max channel delta).
#   python .claude/probes/K1633/cmp2.py <a.png> <b.png>
import sys
from PIL import Image
import numpy as np
a = Image.open(sys.argv[1]).convert("RGB")
b = Image.open(sys.argv[2]).convert("RGB")
if a.size != b.size:
    print("SIZE DIFF", a.size, b.size)
    sys.exit(1)
d = np.abs(np.asarray(a, dtype=np.int16) - np.asarray(b, dtype=np.int16))
print(f"{sys.argv[1].split('/')[-1]}: {(d.max(axis=2) > 0).sum()} px / max {d.max()}")
