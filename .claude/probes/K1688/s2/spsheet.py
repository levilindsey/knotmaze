# K1688 s2: where chk2's remaining c specks (over-stroke class) sit: the 40 px blocks with the most, each as s1c | c | c with
# specks in magenta, x5 crops (+-16 px), stacked.   python spsheet.py <maze> <n> <out.png> [seed]
import sys, os
import numpy as np
from PIL import Image, ImageDraw
here = os.path.dirname(os.path.abspath(__file__)); O = os.path.join(here, 'out')
m, n, out = sys.argv[1], int(sys.argv[2]), sys.argv[3]; seed = int(sys.argv[4]) if len(sys.argv) > 4 else 0
P = np.load(os.path.join(O, 'specks_c_%s.npy' % m))
def img(t): return np.asarray(Image.open(os.path.join(O, t, m, 'gf_b2.png')).convert('RGB')).copy()
A1, A2 = img('s1c'), img('c'); A3 = A2.copy()
for x, y in P: A3[y, x] = [255, 0, 255]
bs = 40; key = (P[:, 1] // bs) * 10000 + P[:, 0] // bs; u, cnt = np.unique(key, return_counts=True)
rng = np.random.default_rng(seed); pick = u[np.argsort(-cnt)[:n // 2]].tolist() + rng.choice(u, min(len(u), n - n // 2), replace=False).tolist()
h, z = 16, 5; rows = []
for k in pick[:n]:
    sel = P[key == k]; cx, cy = int(sel[:, 0].mean()), int(sel[:, 1].mean())
    t = [Image.fromarray(A[cy - h:cy + h, cx - h:cx + h]).resize((2 * h * z, 2 * h * z), Image.NEAREST) for A in (A1, A2, A3)]
    R = Image.new('RGB', (3 * 2 * h * z + 16, 2 * h * z + 16), (255, 255, 255)); dr = ImageDraw.Draw(R)
    for i, ti in enumerate(t): R.paste(ti, (i * (2 * h * z + 8), 16))
    dr.text((2, 2), '%s (%d,%d) %d specks: s1c | c | c+specks' % (m, cx, cy, len(sel)), fill=(0, 0, 0)); rows.append(R)
S = Image.new('RGB', (rows[0].width, sum(r.height for r in rows)), (255, 255, 255)); yy = 0
for r in rows: S.paste(r, (0, yy)); yy += r.height
S.save(out); print(out, S.size, 'blocks', len(u))
