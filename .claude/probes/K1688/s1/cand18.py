# K1688 s1: candidate places for the page, one image: per candidate, today (out/b) | va | vb at x2 (+-60 px), labelled
# with its index and centre, so places can be chosen by eye before sheet18 draws them large.
#   python cand18.py <maze> <out.png> x,y x,y ...
import sys, os
import numpy as np
from PIL import Image, ImageDraw
here = os.path.dirname(os.path.abspath(__file__)); O = os.path.join(here, 'out')
m, outp, pts = sys.argv[1], sys.argv[2], [tuple(int(v) for v in s.split(',')) for s in sys.argv[3:]]
H, Z = 60, 2
def im(t): return np.asarray(Image.open(os.path.join(O, t, m, 'gf_b2.png')).convert('RGB'))
A = {t: im(t) for t in ('b', 'va', 'vb')}
def crop(a, x, y):
    out = np.full((2 * H, 2 * H, 3), 255, np.uint8); h0, w0 = a.shape[:2]
    x0, y0 = x - H, y - H; sx0, sy0 = max(x0, 0), max(y0, 0); sx1, sy1 = min(x + H, w0), min(y + H, h0)
    out[sy0 - y0:sy1 - y0, sx0 - x0:sx1 - x0] = a[sy0:sy1, sx0:sx1]
    return Image.fromarray(out).resize((2 * H * Z, 2 * H * Z), Image.NEAREST)
T = 2 * H * Z; cw = 3 * T + 16; cols = 2; rows = (len(pts) + cols - 1) // cols
S = Image.new('RGB', (cols * cw, rows * (T + 18)), (255, 255, 255)); d = ImageDraw.Draw(S)
for i, (x, y) in enumerate(pts):
    cx, cy = (i % cols) * cw, (i // cols) * (T + 18)
    d.text((cx + 2, cy + 2), '%d (%d,%d)  today | a | b' % (i, x, y), fill=(200, 0, 0))
    for j, t in enumerate(('b', 'va', 'vb')): S.paste(crop(A[t], x, y), (cx + j * (T + 4), cy + 16))
S.save(outp); print(outp, S.size)
