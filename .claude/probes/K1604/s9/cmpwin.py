# K1604 s9: compare a gapmir.mts --win window (mirror ink) with a capture's border look.
#   python cmpwin.py <win.json> <gf_b2.png> [--uncut] [--map]
# --uncut compares the mirror's ink before the gap cut (for the no-gap capture ng).
# Map: '#' capture ink (< 128), 'X' strong mirror-only ink (mirror >= 0.85, capture > 200), 'Y' strong capture-only ink
# (capture < 60, mirror < 0.15), 'm' weak mirror-only ink (mirror >= 0.5, capture >= 128), '.' paper in both.
import sys, json
import numpy as np
from PIL import Image
w = json.load(open(sys.argv[1])); im = np.asarray(Image.open(sys.argv[2]).convert('L')).astype(np.float32)
cx, cy, hf = w['cx'], w['cy'], w['hf']; W = 2 * hf + 1
ink = np.array(w['ink0' if '--uncut' in sys.argv else 'ink'], np.float32).reshape(W, W)
cap = im[cy - hf:cy + hf + 1, cx - hf:cx + hf + 1]
X = (ink >= 0.85) & (cap > 200); Y = (cap < 60) & (ink < 0.15)
print('window %d,%d half %d (%s): mirror ink %d, capture ink %d, weak M %d, weak C %d, strong M %d, strong C %d' % (
    cx, cy, hf, 'uncut' if '--uncut' in sys.argv else 'cut', (ink >= 0.5).sum(), (cap < 128).sum(), ((ink >= 0.5) & (cap >= 128)).sum(),
    ((cap < 128) & (ink < 0.5)).sum(), X.sum(), Y.sum()))
if '--map' in sys.argv:
    for y in range(W):
        print(''.join('X' if X[y, x] else 'Y' if Y[y, x] else '#' if cap[y, x] < 128 else 'm' if ink[y, x] >= 0.5 else '.' for x in range(W)))
