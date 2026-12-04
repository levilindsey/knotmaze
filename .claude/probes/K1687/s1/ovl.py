# K1687 s1: a crop of a capture with the scene drawn on it: each chain's centreline (colour per chain, label with
# its id and arc s ticks), its +-halfWidth edges (thin), crossings (O over / U under labels), junction centres.
#   python ovl.py <capDir> <out.png> <x0> <y0> <w> <h> <scale> [png=gf_b2.png]
import json, os, sys, colorsys
import numpy as np
from PIL import Image, ImageDraw, ImageFont
D, O = sys.argv[1], sys.argv[2]; x0, y0, w, h, sc = map(int, sys.argv[3:8])
png = sys.argv[8] if len(sys.argv) > 8 else 'gf_b2.png'
S = json.load(open(os.path.join(D, 'scene_gf.json')))
cam = S['camera']; k = cam['pxPerUnit']; dpr = cam['dpr']; tx, ty = cam['worldToCss'][4], cam['worldToCss'][5]
hw = S['look']['halfWidth']
def w2c(p):  # world -> crop px (scaled)
    return (((p[0] * k + tx) * dpr - x0) * sc, ((p[1] * k + ty) * dpr - y0) * sc)
im = Image.open(os.path.join(D, png)).convert('RGB').crop((x0, y0, x0 + w, y0 + h)).resize((w * sc, h * sc), Image.NEAREST)
im = Image.blend(im, Image.new('RGB', im.size, (255, 255, 255)), 0.35)
dr = ImageDraw.Draw(im)
try: F = ImageFont.truetype('arial.ttf', 14)
except Exception: F = ImageFont.load_default()
def inside(q, m=0): return -m <= q[0] <= w * sc + m and -m <= q[1] <= h * sc + m
for c in S['chains']:
    P = np.array(c['pts'], dtype=np.float64).reshape(-1, 2)
    if c['closed']: P = np.vstack([P, P[:1]])
    Q = [w2c(p) for p in P]
    if not any(inside(q, 40) for q in Q): continue
    PAL = {1: (0, 160, 0), 24: (220, 0, 200), 44: (0, 90, 255)}; col = PAL.get(c['id'], tuple(int(255 * v) for v in colorsys.hsv_to_rgb((c['id'] * 0.37) % 1, 0.9, 0.85)))
    seg = np.hypot(*np.diff(P, axis=0).T); A = np.concatenate([[0], np.cumsum(seg)])
    d = np.gradient(P, axis=0); n = np.stack([-d[:, 1], d[:, 0]], 1); n /= np.maximum(np.hypot(n[:, 0], n[:, 1]), 1e-12)[:, None]
    for sgn in (1, -1):
        E = [w2c(p) for p in P + sgn * hw * n]
        dr.line(E, fill=col, width=1)
    dr.line(Q, fill=col, width=2)
    lab = None
    for i, q in enumerate(Q):
        if inside(q):
            if lab is None or (q[0]-lab[0])**2 + (q[1]-lab[1])**2 > 160**2: lab = q; dr.text((q[0] + 4, q[1] - 16), 'c%d s%.2f' % (c['id'], A[i]), fill=col, font=F)
    # arc ticks every 0.25
    for s in np.arange(0, A[-1], 0.25):
        i = int(np.clip(np.searchsorted(A, s) - 1, 0, len(A) - 2)); f = (s - A[i]) / max(A[i + 1] - A[i], 1e-12)
        q = w2c(P[i] + (P[i + 1] - P[i]) * f)
        if inside(q): dr.ellipse((q[0] - 2, q[1] - 2, q[0] + 2, q[1] + 2), fill=col)
    if not c['closed']:
        for nm, e in (('S', P[0]), ('E', P[-1])):
            q = w2c(e)
            if inside(q): dr.rectangle((q[0] - 4, q[1] - 4, q[0] + 4, q[1] + 4), outline=col, width=2); dr.text((q[0] + 5, q[1] + 2), 'c%d%s' % (c['id'], nm), fill=col, font=F)
arc = {}
for c in S['chains']:
    P = np.array(c['pts'], dtype=np.float64).reshape(-1, 2)
    if c['closed']: P = np.vstack([P, P[:1]])
    seg = np.hypot(*np.diff(P, axis=0).T); arc[c['id']] = (P, np.concatenate([[0], np.cumsum(seg)]))
def at(ch, s):
    P, A = arc[ch]; i = int(np.clip(np.searchsorted(A, s) - 1, 0, len(A) - 2)); f = (s - A[i]) / max(A[i + 1] - A[i], 1e-12)
    return P[i] + (P[i + 1] - P[i]) * f
for x in S['crossings']:
    q = w2c(at(x['a']['chain'], x['a']['s']))
    if inside(q):
        ov = x['a'] if x['over'] == 'a' else x['b']; un = x['b'] if x['over'] == 'a' else x['a']
        dr.ellipse((q[0] - 5, q[1] - 5, q[0] + 5, q[1] + 5), outline=(0, 0, 0), width=2)
        dr.text((q[0] + 6, q[1] + 4), 'X O%d U%d' % (ov['chain'], un['chain']), fill=(0, 0, 0), font=F)
for j in S['junctions']:
    if 'c' in j:
        q = w2c(j['c'])
        if inside(q): dr.rectangle((q[0] - 6, q[1] - 6, q[0] + 6, q[1] + 6), outline=(200, 0, 200), width=3); dr.text((q[0] + 8, q[1] - 6), j['id'], fill=(200, 0, 200), font=F)
im.save(O)
