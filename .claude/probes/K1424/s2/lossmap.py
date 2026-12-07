# K1424 s2: where a gf band loses gold against today's fill-look band. Per junction a crop (x Z) of
# today's gold mask vs gf's: red = today gold only, green = gf gold only, yellow = both. Masks = |on - nogold| > 16.
#   python lossmap.py <todayDir> <gfDir> <ji,ji|all> <out.png> [--z 3] [--ch 40]
# Each dir holds on.png, nogold.png, census.json; each crop is centred on its own census's point.
import sys, json
import numpy as np
from PIL import Image

av = sys.argv[1:]; args = []; opts = {}; i = 0
while i < len(av):
    if av[i].startswith('--'): opts[av[i][2:]] = av[i + 1]; i += 2
    else: args.append(av[i]); i += 1
tD, gD, jis, out = args
Z = int(opts.get('z', 3)); CH = int(opts.get('ch', 40))
def load(dr):
    on = np.asarray(Image.open(dr + '/on.png').convert('RGB')).astype(int)
    ng = np.asarray(Image.open(dr + '/nogold.png').convert('RGB')).astype(int)
    return np.abs(on - ng).max(2) > 16, json.load(open(dr + '/census.json'))
mt, ct = load(tD); mg, cg = load(gD)
pt = lambda C, ji: next(((j.get('pt') or j.get('center')) for j in C['data']['jn'] if j['ji'] == ji), None)
ids = [j['ji'] for j in ct['data']['jn'] if j.get('pt') or j.get('center')] if jis == 'all' else [int(x) for x in jis.split(',')]
rows = []
for ji in ids:
    a, b = pt(ct, ji), pt(cg, ji)
    def cut(m, c):
        cx, cy = int(round(c[0])), int(round(c[1]))
        t = np.zeros((2 * CH, 2 * CH), bool)
        H, W = m.shape; y0, x0 = cy - CH, cx - CH
        ys, xs = max(0, y0), max(0, x0); ye, xe = min(H, cy + CH), min(W, cx + CH)
        t[ys - y0:ye - y0, xs - x0:xe - x0] = m[ys:ye, xs:xe]
        return t
    A, B = cut(mt, a), cut(mg, b)
    img = np.full((2 * CH, 2 * CH, 3), 245, np.uint8)
    img[A & ~B] = (220, 30, 30); img[B & ~A] = (30, 170, 30); img[A & B] = (235, 200, 40)
    print(ji, 'today', int(A.sum()), 'gf', int(B.sum()), 'today-only', int((A & ~B).sum()), 'gf-only', int((B & ~A).sum()))
    rows.append(np.repeat(np.repeat(img, Z, 0), Z, 1))
    rows.append(np.full((4, 2 * CH * Z, 3), 30, np.uint8))
Image.fromarray(np.concatenate(rows[:-1], 0)).save(out)
