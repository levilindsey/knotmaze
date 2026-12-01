# K1643 s5: differing px and the max channel delta between two PNGs.  python pxdiff.py <a.png> <b.png>
import sys
import numpy as np
from PIL import Image
a = np.asarray(Image.open(sys.argv[1]).convert('RGBA'), dtype=np.int16)
b = np.asarray(Image.open(sys.argv[2]).convert('RGBA'), dtype=np.int16)
if a.shape != b.shape:
    print(f'shape {a.shape} vs {b.shape}')
    sys.exit(1)
d = np.abs(a - b).max(axis=2)
print(f'{int((d > 0).sum())} px differ, max delta {int(d.max())}')
