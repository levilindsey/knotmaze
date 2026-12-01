# K1657 s1: every pixel that differs between two capture tags, clustered (8-connected after a 2 px dilation), with the
# bbox, count, max |delta| and the mean grey of each side.   python dif.py <tagA> <tagB> <maze>... [--min=1] [--sheet=<png>]
# --sheet: one tile pair per cluster (A | B, +-16 px at x7, the cluster's bbox boxed in red), 3 pairs a row.
import os, sys
import numpy as np
from PIL import Image, ImageDraw
here = os.path.dirname(os.path.abspath(__file__)); O = os.path.join(here, 'out')
args = [a for a in sys.argv[1:] if not a.startswith('--')]
sh = next((a[8:] for a in sys.argv[1:] if a.startswith('--sheet=')), None); tiles = []
mn = int(next((a[6:] for a in sys.argv[1:] if a.startswith('--min=')), '1'))
ta, tb, mzs = args[0], args[1], args[2:]
def clusters(k):
    seen = np.zeros_like(k); out = []
    for y0, x0 in zip(*np.nonzero(k)):
        if seen[y0, x0]: continue
        st = [(y0, x0)]; seen[y0, x0] = True; pts = []
        while st:
            y, x = st.pop(); pts.append((y, x))
            for dy in (-2, -1, 0, 1, 2):
                for dx in (-2, -1, 0, 1, 2):
                    yy, xx = y + dy, x + dx
                    if 0 <= yy < k.shape[0] and 0 <= xx < k.shape[1] and k[yy, xx] and not seen[yy, xx]:
                        seen[yy, xx] = True; st.append((yy, xx))
        out.append(pts)
    return out
for mz in mzs:
    A = np.asarray(Image.open(os.path.join(O, ta, mz, 'gf_b2.png')).convert('RGB')).astype(int)
    B = np.asarray(Image.open(os.path.join(O, tb, mz, 'gf_b2.png')).convert('RGB')).astype(int)
    d = np.abs(A - B).max(axis=2); k = d >= mn
    cl = clusters(k)
    print('%s %s|%s px %d clusters %d max %d' % (mz, ta, tb, int(k.sum()), len(cl), int(d.max())))
    ga, gb = A.mean(axis=2), B.mean(axis=2)
    for pts in sorted(cl, key=lambda p: -max(d[q] for q in p)):
        ys = [q[0] for q in pts]; xs = [q[1] for q in pts]
        print('   (%d,%d)-(%d,%d) n%d max %d grey %d->%d' % (min(xs), min(ys), max(xs), max(ys), len(pts),
              max(d[q] for q in pts), np.mean([ga[q] for q in pts]), np.mean([gb[q] for q in pts])))
        tiles.append((mz, A, B, min(xs), min(ys), max(xs), max(ys), len(pts), max(d[q] for q in pts)))
if sh and tiles:
    H, S = 16, 7; T = 2 * H * S; G = 10; per = 3
    rows = (len(tiles) + per - 1) // per
    im = Image.new('RGB', (per * (2 * T + 3 * G), rows * (T + 2 * G + 14)), 'white'); dr = ImageDraw.Draw(im)
    for i, (mz, A, B, x0, y0, x1, y1, n, mx) in enumerate(tiles):
        cx, cy = (x0 + x1) // 2, (y0 + y1) // 2; ox = (i % per) * (2 * T + 3 * G) + G; oy = (i // per) * (T + 2 * G + 14) + G
        for k, M in enumerate((A, B)):
            c = np.zeros((2 * H, 2 * H, 3), np.uint8) + 255; ya, xa = max(0, cy - H), max(0, cx - H)
            sub = M[ya:cy + H, xa:cx + H]; c[ya - (cy - H):ya - (cy - H) + sub.shape[0], xa - (cx - H):xa - (cx - H) + sub.shape[1]] = sub
            t = Image.fromarray(c).resize((T, T), Image.NEAREST); im.paste(t, (ox + k * (T + G), oy))
            dr.rectangle((ox + k * (T + G) + (x0 - cx + H) * S - 1, oy + (y0 - cy + H) * S - 1, ox + k * (T + G) + (x1 - cx + H + 1) * S, oy + (y1 - cy + H + 1) * S), outline=(230, 40, 40))
        dr.text((ox, oy + T + 2), '%d %s (%d,%d) n%d max %d' % (i + 1, mz, cx, cy, n, mx), fill='black')
    im.save(sh); print('sheet', sh, len(tiles))
