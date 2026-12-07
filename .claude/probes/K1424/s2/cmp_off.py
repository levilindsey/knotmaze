# K1424 s1 (copied to s2): one junction, x4: today on | today off | gf on | gf off (off = routes [], caps kept).
#   python cmp_off.py <outRoot> <build> <maze> <ji> <out.png> [CH]
import sys, json, os
import numpy as np
from PIL import Image

root, b, mz, ji, outp = sys.argv[1:6]
CH = int(sys.argv[6]) if len(sys.argv) > 6 else 32
ji = int(ji)
L = lambda md, n: np.asarray(Image.open(os.path.join(root, b, mz, md, n + '.png')).convert('RGB')).astype(np.int16)
cen = json.load(open(os.path.join(root, b, mz, 'today', 'census.json')))
pt = [j for j in cen['data']['jn'] if j['ji'] == ji][0]['pt']
H, W = L('today', 'on').shape[:2]
X0 = min(max(pt[0] - CH, 0), W - 2 * CH); Y0 = min(max(pt[1] - CH, 0), H - 2 * CH)
sl = (slice(Y0, Y0 + 2 * CH), slice(X0, X0 + 2 * CH))
tiles = []
for md in ('today', 'gf'):
    ng = L(md, 'nogold')
    for n in ('on', 'off'):
        im = L(md, n)
        g = (np.abs(im - ng).max(axis=2) > 16)[sl]
        print(md, n, int(g.sum()))
        tiles.append(im[sl])
s = np.concatenate([np.kron(t, np.ones((4, 4, 1), np.int16)) for t in tiles], axis=1)
tw = 2 * CH * 4
for k in range(1, 4):
    s[:, k * tw - 2:k * tw + 2] = (255, 0, 255)
Image.fromarray(s.clip(0, 255).astype(np.uint8)).save(outp)
print(outp)
