# K1656 s1: a capture crop with chosen chains drawn from the scene: centreline (solid), thread edges at +-halfWidth
# and the border band's inner line at +-(halfWidth - band) (dotted), one colour per chain, ids written at the ends.
#   python chains.py <out.png> <capDir> <x> <y> <half> <scale> <chain>[,<chain>...]
import json, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont
out, D, X, Y, hf, sc = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]), int(sys.argv[5]), int(sys.argv[6])
want = [int(c) for c in sys.argv[7].split(',')]
S = json.load(open(os.path.join(D, 'scene_gf.json')))
cam = S['camera']; k = cam['pxPerUnit'] * cam['dpr']; tx, ty = cam['worldToCss'][4] * cam['dpr'], cam['worldToCss'][5] * cam['dpr']
h, W = S['look']['halfWidth'], S['look']['band']
im = Image.open(os.path.join(D, 'gf_b2.png')).convert('RGB').crop((X - hf, Y - hf, X + hf, Y + hf)).resize((2 * hf * sc,) * 2, Image.NEAREST)
d = ImageDraw.Draw(im)
try: font = ImageFont.truetype('arial.ttf', 18)
except Exception: font = ImageFont.load_default()
COL = [(230, 0, 0), (0, 160, 0), (0, 80, 255), (230, 140, 0), (160, 0, 200)]
def J(Q): return [((q[0] * k + tx - (X - hf)) * sc, (q[1] * k + ty - (Y - hf)) * sc) for q in Q]
for i, cid in enumerate(want):
    c = S['chains'][cid]; col = COL[i % len(COL)]
    P = np.array(c['pts'], dtype=np.float64).reshape(-1, 2)
    if c['closed']: P = np.vstack([P, P[:1]])
    T = np.gradient(P, axis=0); T /= np.maximum(np.hypot(T[:, 0], T[:, 1]), 1e-9)[:, None]; N = np.c_[-T[:, 1], T[:, 0]]
    d.line(J(P), fill=col, width=2)
    for off in (h, -h): d.line(J(P + N * off), fill=col, width=1)
    for off in (h - W, -(h - W)):
        for a, b in zip(J(P + N * off)[::2], J(P + N * off)[1::2]): d.line([a, b], fill=col, width=1)
    for e, nm in ((P[0], 's'), (P[-1], 'e')):
        p = J([e])[0]
        if 0 <= p[0] < im.width and 0 <= p[1] < im.height: d.text((p[0] + 4, p[1] + 4), '%d%s' % (cid, nm), fill=col, font=font)
    inb = [j for j, p in enumerate(J(P)) if 20 <= p[0] < im.width - 40 and 20 <= p[1] < im.height - 30]
    if inb: p = J([P[inb[len(inb) // 2]]])[0]; d.text((p[0] + 4, p[1] - 22), str(cid), fill=col, font=font)
im.save(out); print(out, im.size)
