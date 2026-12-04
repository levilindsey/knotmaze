# K1688 s2: a strip of crops to view: python viewc.py <out.png> <maze> <x> <y> <half> <zoom> <tag>... [diff:<t1>:<t2>] [specks:<tag>]
#   diff:<t1>:<t2> = |t1 - t2| (max channel) x4 in red on t1's gray; specks:<tag> = that tag with chk2's specks in magenta
import sys, os
import numpy as np
from PIL import Image, ImageDraw
here = os.path.dirname(os.path.abspath(__file__)); O = os.path.join(here, 'out')
out, m, x, y, h, z = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]), int(sys.argv[5]), int(sys.argv[6])
def img(t): return np.asarray(Image.open(os.path.join(O, t, m, 'gf_b2.png')).convert('RGB')).astype(np.int16)
def crop(A):
    return Image.fromarray(np.clip(A[y - h:y + h, x - w0:x + w0], 0, 255).astype(np.uint8)).resize((2 * w0 * z, 2 * h * z), Image.NEAREST)
w0 = h; tiles = []
for t in sys.argv[7:]:
    if t.startswith('diff:'):
        _, a, b = t.split(':'); A, B = img(a), img(b); d = np.abs(A - B).max(2)
        g = (A[..., 0] * 3 + A[..., 1] * 6 + A[..., 2]) // 10; C = np.stack([g, g, g], 2) // 2 + 64
        C[d > 0] = np.stack([np.minimum(255, 128 + d[d > 0] * 4), d[d > 0] * 0, d[d > 0] * 0], 1); tiles.append((t, crop(C)))
    elif t.startswith('specks:'):
        tg = t.split(':')[1]; A = img(tg).copy(); p = os.path.join(O, 'specks_%s_%s.npy' % (tg, m))
        if os.path.exists(p):
            for sx, sy in np.load(p): A[sy, sx] = [255, 0, 255]
        tiles.append((t, crop(A)))
    else: tiles.append((t, crop(img(t))))
W = sum(t.width for _, t in tiles) + 8 * (len(tiles) - 1); R = Image.new('RGB', (W, tiles[0][1].height + 18), (255, 255, 255)); dr = ImageDraw.Draw(R); xx = 0
for l, t in tiles: R.paste(t, (xx, 18)); dr.text((xx + 2, 3), l, fill=(0, 0, 0)); xx += t.width + 8
R.save(out); print(out, R.size)
