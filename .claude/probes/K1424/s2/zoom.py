# K1424 s1 (copied to s2): one junction's on.png from several builds side by side, zoomed.
#   python zoom.py <outRoot> <maze> <ji> <out.png> <build:mode>[,<build:mode>...] [--z 8] [--ch 20] [--dx 0] [--dy 0] [--shot on]
# Centre = today's census screen point of <ji> (from the first build's today census), shifted by dx, dy.
import sys, json, os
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
root, mz, ji, outp, specs = args[0], args[1], int(args[2]), args[3], args[4].split(',')
Z = int(opts.get('z', 8)); CH = int(opts.get('ch', 20)); dx = int(opts.get('dx', 0)); dy = int(opts.get('dy', 0))
shot = opts.get('shot', 'on')
b0 = specs[0].split(':')[0]
cen = json.load(open(os.path.join(root, b0, mz, 'today', 'census.json')))
pt = [j for j in cen['data']['jn'] if j['ji'] == ji][0]['pt']
cx, cy = pt[0] + dx, pt[1] + dy
tiles = []
for sp in specs:
    b, md = sp.split(':')
    im = np.asarray(Image.open(os.path.join(root, b, mz, md, shot + '.png')).convert('RGB'))
    H, W = im.shape[:2]
    x0 = min(max(cx - CH, 0), W - 2 * CH); y0 = min(max(cy - CH, 0), H - 2 * CH)
    t = im[y0:y0 + 2 * CH, x0:x0 + 2 * CH]
    tiles.append(np.kron(t, np.ones((Z, Z, 1), np.uint8)))
s = np.concatenate(tiles, axis=1)
tw = 2 * CH * Z
for k in range(1, len(tiles)):
    s[:, k * tw - 1:k * tw + 1] = (255, 0, 255)
Image.fromarray(s).save(outp)
print(outp, cx, cy)
