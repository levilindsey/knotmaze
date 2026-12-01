import sys
import numpy as np
from PIL import Image
a = np.asarray(Image.open(sys.argv[1]).convert('RGB'), dtype=np.int16)
b = np.asarray(Image.open(sys.argv[2]).convert('RGB'), dtype=np.int16)
d = np.abs(a - b).max(axis=2) > 0
ys, xs = np.nonzero(d)
print('bbox', xs.min(), ys.min(), xs.max(), ys.max())
# coarse grid of where
H, W = d.shape
g = 8
for gy in range(g):
    print(''.join('#' if d[gy*H//g:(gy+1)*H//g, gx*W//g:(gx+1)*W//g].sum() > 20 else ('.' if d[gy*H//g:(gy+1)*H//g, gx*W//g:(gx+1)*W//g].sum() else ' ') for gx in range(g)))
m = np.zeros((H, W, 3), np.uint8); m[d] = (255, 0, 0)
out = (a.astype(np.uint8) // 3) + m // 3 * 2
Image.fromarray(out.astype(np.uint8)).resize((W // 2, H // 2)).save(sys.argv[3])
