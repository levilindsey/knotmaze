# K1657 s1: print the grey (0..99) of a pixel box in two capture tags side by side.   python grey.py <maze> <x0> <y0> <x1> <y1> <tagA> <tagB>
import os, sys
import numpy as np
from PIL import Image
here = os.path.dirname(os.path.abspath(__file__)); O = os.path.join(here, 'out')
mz = sys.argv[1]; x0, y0, x1, y1 = map(int, sys.argv[2:6]); tags = sys.argv[6:]
G = [np.asarray(Image.open(os.path.join(O, t, mz, 'gf_b2.png')).convert('L')).astype(int) for t in tags]
print('%s (%d,%d)-(%d,%d)  %s' % (mz, x0, y0, x1, y1, ' | '.join(tags)))
for y in range(y0, y1 + 1):
    print('%5d ' % y + ' | '.join(' '.join('%2d' % min(99, g[y, x] * 100 // 256) for x in range(x0, x1 + 1)) for g in G))
