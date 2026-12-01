# K1643 s4: pixel diffs between two capture tags (out/cap/<tag>/<maze>/<shot>.png): differing px and the max channel delta.
#   python px_s4.py <tagA> <tagB> [mazes=A_4,L]
import os, sys
import numpy as np
from PIL import Image
O = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'out', 'cap')
a, b = sys.argv[1], sys.argv[2]
mazes = (sys.argv[3] if len(sys.argv) > 3 else 'A_4,L').split(',')
for m in mazes:
    for shot in ('gf.png', 'gf_b2.png'):
        pa, pb = os.path.join(O, a, m, shot), os.path.join(O, b, m, shot)
        if not (os.path.exists(pa) and os.path.exists(pb)):
            print(m, shot, 'missing', os.path.exists(pa), os.path.exists(pb)); continue
        A = np.asarray(Image.open(pa).convert('RGB')).astype(int); B = np.asarray(Image.open(pb).convert('RGB')).astype(int)
        if A.shape != B.shape:
            print(m, shot, 'shape', A.shape, B.shape); continue
        d = np.abs(A - B).max(2)
        print(f'{m} {shot} {a} vs {b}: {int((d > 0).sum())} px differ (max {int(d.max())}) of {d.size}')
