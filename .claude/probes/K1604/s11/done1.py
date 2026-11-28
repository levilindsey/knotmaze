# K1604 s11 Done 1: the port's captures against master (same session), the mirror's inh images and m0;
# changed px split by distance to the flagged arcs (bake11 --dump: the end-chain stretches with inherited windows)
import json, sys, numpy as np
from PIL import Image, ImageDraw
S = sys.argv[1]
def load(p): return np.asarray(Image.open(p).convert('RGB')).astype(np.int16)
def mask(dump, shape, R):
    d = json.load(open(dump)); A = d['toDevA']
    im = Image.new('L', (shape[1], shape[0]), 0); dr = ImageDraw.Draw(im)
    r = R * abs(A[0])
    for pl in d['arcs']:
        pts = [(x * A[0] + A[4], y * A[3] + A[5]) for x, y in pl]
        if len(pts) > 1: dr.line(pts, fill=255, width=int(2 * r))
        for (x, y) in pts: dr.ellipse([x - r, y - r, x + r, y + r], fill=255)
    return np.asarray(im) > 0, r
rows = []
for m in sys.argv[2:]:
    P = load(f'{S}/out/port/{m}/gf_b2.png'); M = load(f'{S}/out/master/{m}/gf_b2.png')
    I = load(f'{S}/out/mir_inh/{m}/gf_b2.png'); M0 = load(f'{S}/out/m0/{m}/gf_b2.png')
    near, r = mask(f'{S}/out/dump_{m}.json', P.shape, 1.5)
    out = {'maze': m, 'r_px': round(r, 1), 'near_px': int(near.sum())}
    for name, a, b in [('port-master', P, M), ('port-mirror', P, I), ('mirror-m0', I, M0), ('master-m0', M, M0)]:
        d = np.abs(a - b).max(2)
        for t in (0, 6):
            c = d > t
            out[f'{name}>{t}'] = [int((c & near).sum()), int((c & ~near).sum())]
    rows.append(out)
    # where the off-arc changes are (port vs master), for crops
    d = np.abs(P - M).max(2) > 0; off = d & ~near
    ys, xs = np.nonzero(off)
    if len(xs): out['off_bbox'] = [int(xs.min()), int(ys.min()), int(xs.max()), int(ys.max())]
for o in rows: print(json.dumps(o))