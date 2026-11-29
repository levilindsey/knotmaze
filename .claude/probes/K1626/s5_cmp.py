"""K1626 s5: side-by-side the paper dumps s5_tip.ts writes (DUMP=<dir>).

  python s5_cmp.py <out.png> <dirA,dirB,...> <eye,eye,...> [scale] [maze]
"""
import sys
from PIL import Image

vs = sys.argv[2].split(',')
eyes = sys.argv[3].split(',')
s = float(sys.argv[4]) if len(sys.argv) > 4 else 1.0
mz = sys.argv[5] if len(sys.argv) > 5 else 'L'
rows = []
for eye in eyes:
    ims = [Image.open(f'{v}/{mz}_{eye}.pgm') for v in vs]
    h = max(i.size[1] for i in ims)
    w = sum(i.size[0] for i in ims) + 10 * len(ims)
    row = Image.new('L', (w, h), 0)
    x = 0
    for i in ims:
        row.paste(i, (x, 0))
        x += i.size[0] + 10
    rows.append(row)
W = max(r.size[0] for r in rows)
H = sum(r.size[1] for r in rows) + 10 * len(rows)
out = Image.new('L', (W, H), 0)
y = 0
for r in rows:
    out.paste(r, (0, y))
    y += r.size[1] + 10
if s != 1:
    out = out.resize((int(W * s), int(H * s)))
out.save(sys.argv[1])
print(out.size)
