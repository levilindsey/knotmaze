# K1424 s2: one junction from several shots side by side, zoomed (nearest).
#   python crops.py <census.json> <ji|all> <out.png> <img>[,<img>...] [--z 6] [--ch 24] [--dx 0] [--dy 0]
# Centre = the census screen point of <ji>; `all` stacks every routed junction as a row.
import sys, json
import numpy as np
from PIL import Image

av = sys.argv[1:]
args = []; opts = {}
i = 0
while i < len(av):
    if av[i].startswith('--'):
        opts[av[i][2:]] = av[i + 1]; i += 2
    else:
        args.append(av[i]); i += 1
cen, ji, out, imgs = args[0], args[1], args[2], args[3].split(',')
Z = int(opts.get('z', 6)); CH = int(opts.get('ch', 24))
dx = float(opts.get('dx', 0)); dy = float(opts.get('dy', 0))
C = json.load(open(cen))
# an image given as <png>@<census.json> is centred on that census's point for the junction (its own view)
own = [json.load(open(p.split('@')[1])) if '@' in p else None for p in imgs]
ims = [np.asarray(Image.open(p.split('@')[0]).convert('RGB')) for p in imgs]
jns = [j for j in C['data']['jn'] if j.get('center')] if ji == 'all' else [j for j in C['data']['jn'] if str(j['ji']) in ji.split(',')]
rows = []
for j in jns:
    tiles = []
    for a, oc in zip(ims, own):
        jj = next((x for x in oc['data']['jn'] if x['ji'] == j['ji']), j) if oc else j
        c = jj.get('pt') or jj['center']
        cx = int(round(c[0] + dx)); cy = int(round(c[1] + dy))
        H, W, _ = a.shape
        t = np.zeros((2 * CH, 2 * CH, 3), np.uint8)
        y0, x0 = cy - CH, cx - CH
        ys, xs = max(0, y0), max(0, x0); ye, xe = min(H, cy + CH), min(W, cx + CH)
        t[ys - y0:ye - y0, xs - x0:xe - x0] = a[ys:ye, xs:xe]
        t = np.repeat(np.repeat(t, Z, 0), Z, 1)
        tiles.append(t); tiles.append(np.full((t.shape[0], 4, 3), (255, 0, 255), np.uint8))
    rows.append(np.concatenate(tiles[:-1], 1)); rows.append(np.full((4, rows[-1].shape[1], 3), 30, np.uint8))
Image.fromarray(np.concatenate(rows[:-1], 0)).save(out)
print(out, [j['ji'] for j in jns])
