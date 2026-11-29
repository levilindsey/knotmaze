# K1604 s14: contact sheet of changed places. python csheet14.py <out_prefix> <a.png> <b.png> [--per 15] [--h 22] [--sc 4] [--r 40] [--min 3]
# Clusters |a-b|>2 like clus14.py; each tile pair is a | b centred on the cluster, labelled with its index and centre.
import sys
import numpy as np
from PIL import Image, ImageDraw
a = sys.argv[1:]; opt = lambda n, d: a[a.index(n) + 1] if n in a else d
pre, pa, pb = a[0], a[1], a[2]; per, h, sc, r, mn = int(opt('--per', 15)), int(opt('--h', 22)), int(opt('--sc', 4)), int(opt('--r', 40)), int(opt('--min', 3))
IA, IB = Image.open(pa).convert('RGB'), Image.open(pb).convert('RGB')
A = np.asarray(IA.convert('L')).astype(int); B = np.asarray(IB.convert('L')).astype(int)
ys, xs = np.nonzero(np.abs(A - B) > 2); cl = []
for x, y in zip(xs, ys):
    for c in cl:
        if abs(c['cx'] - x) < r and abs(c['cy'] - y) < r: c['p'].append((x, y)); break
    else: cl.append({'cx': x, 'cy': y, 'p': [(x, y)]})
cl = [c for c in cl if len(c['p']) >= mn]
T = 2 * h * sc; cols = 3
for s in range(0, len(cl), per):
    part = cl[s:s + per]; rows = (len(part) + cols - 1) // cols
    S = Image.new('RGB', (cols * (2 * T + 24), rows * (T + 18)), (255, 0, 255)); d = ImageDraw.Draw(S)
    for i, c in enumerate(part):
        P = np.array(c['p']); cx, cy = int(P[:, 0].mean()), int(P[:, 1].mean())
        X, Y = (i % cols) * (2 * T + 24), (i // cols) * (T + 18)
        for k, I in enumerate((IA, IB)):
            S.paste(I.crop((cx - h, cy - h, cx + h, cy + h)).resize((T, T), Image.NEAREST), (X + k * (T + 4), Y + 16))
        d.text((X + 2, Y + 2), '#%d (%d,%d) n%d' % (s + i, cx, cy, len(P)), fill=(0, 0, 0))
    S.save('%s_%d.png' % (pre, s // per)); print('%s_%d.png' % (pre, s // per), S.size, len(part))
