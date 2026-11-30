# K1635 s1: a crop of a capture with the scene's centrelines (colour per chain, label = chain id, ticks every 0.5
# of arc) drawn over it, x6.   python ovl.py <capDir> <x> <y> <out.png> [half=50] [zoom=6]
import json, os, sys
import numpy as np
from PIL import Image, ImageDraw
d, X, Y, out = sys.argv[1], float(sys.argv[2]), float(sys.argv[3]), sys.argv[4]
R = int(sys.argv[5]) if len(sys.argv) > 5 else 50; Z = int(sys.argv[6]) if len(sys.argv) > 6 else 6
sc = json.load(open(os.path.join(d, 'scene_gf.json')))
vp = os.path.join(d, 'gf_b2view.txt')
v = [float(x) for x in open(vp).read().split('\n')[1].split(',')] if os.path.exists(vp) else sc['camera']['worldToCss']  # line 2 = gf_b2.png's view
dpr = sc['camera']['dpr']
im = Image.open(os.path.join(d, 'gf_b2.png')).convert('RGB').crop((int(X) - R, int(Y) - R, int(X) + R, int(Y) + R)).resize((2 * R * Z, 2 * R * Z), Image.NEAREST)
dr = ImageDraw.Draw(im)
cols = [(230, 40, 40), (40, 160, 40), (40, 80, 230), (200, 120, 0), (160, 40, 200), (0, 170, 170)]
x0, y0 = int(X) - R, int(Y) - R
for ci, c in enumerate(sc['chains']):
    P = np.asarray(c['pts']).reshape(-1, 2)
    dx = dpr * (v[0] * P[:, 0] + v[4]); dy = dpr * (v[3] * P[:, 1] + v[5])
    m = (dx > x0 - 20) & (dx < x0 + 2 * R + 20) & (dy > y0 - 20) & (dy < y0 + 2 * R + 20)
    if not m.any(): continue
    col = cols[ci % len(cols)]
    pts = [((a - x0) * Z, (b - y0) * Z) for a, b in zip(dx, dy)]
    dr.line(pts, fill=col, width=1)
    seg = np.hypot(np.diff(P[:, 0]), np.diff(P[:, 1])); s = np.concatenate([[0], np.cumsum(seg)])
    nxt = 0.0
    for k in range(len(s)):
        if s[k] >= nxt:
            if m[k]: dr.ellipse([pts[k][0] - 2, pts[k][1] - 2, pts[k][0] + 2, pts[k][1] + 2], fill=col)
            if m[k] and abs(nxt / 2 - round(nxt / 2)) < 1e-6: dr.text((pts[k][0] + 3, pts[k][1] + 3), '%d:%.0f' % (ci, nxt), fill=col)
            nxt += 0.5
for j in sc['junctions']:
    a = dpr * (v[0] * j['c'][0] + v[4]); b = dpr * (v[3] * j['c'][1] + v[5])
    if x0 <= a < x0 + 2 * R and y0 <= b < y0 + 2 * R: dr.text(((a - x0) * Z, (b - y0) * Z), j['id'], fill=(0, 0, 0))
im.save(out)
