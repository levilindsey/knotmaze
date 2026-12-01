# K1656 s1: side-by-side crops of two captures of one maze (e.g. coloured threads | border look), same frozen state.
#   python pair.py <out.png> <maze> <tagA> <tagB> <scale> <half> x,y[,label] ...   (tags = dirs under out/, gf_b2.png)
#   env EDGES=1 adds a third panel: tagB with the scene's centrelines (thin red) and thread edges at +-halfWidth (blue)
# Rows are places; each panel is a (2*half)^2 crop magnified by <scale> (nearest).
import json, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont
here = os.path.dirname(os.path.abspath(__file__)); O = os.path.join(here, 'out')
out, mz, A, B, sc, hf = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4], int(sys.argv[5]), int(sys.argv[6])
pts = [p.split(',') for p in sys.argv[7:]]
EDGES = os.environ.get('EDGES') == '1'
def load(t): return Image.open(os.path.join(O, t, mz, 'gf_b2.png')).convert('RGB')
ia, ib = load(A), load(B)
S = json.load(open(os.path.join(O, B, mz, 'scene_gf.json'))) if EDGES else None
W = 2 * hf * sc; npn = 3 if EDGES else 2; pad = 8; lab = 22
try: font = ImageFont.truetype('arial.ttf', 16)
except Exception: font = ImageFont.load_default()
img = Image.new('RGB', (npn * W + (npn + 1) * pad, len(pts) * (W + lab + pad) + pad + lab), 'white')
dr = ImageDraw.Draw(img)
dr.text((pad, 4), '%s  %s | %s%s   x%d, %d px around' % (mz, A, B, ' | edges' if EDGES else '', sc, 2 * hf), fill='black', font=font)
def edges_panel(x, y):
    im = ib.crop((x - hf, y - hf, x + hf, y + hf)).resize((W, W), Image.NEAREST); d = ImageDraw.Draw(im)
    cam = S['camera']; k = cam['pxPerUnit'] * cam['dpr']; tx, ty = cam['worldToCss'][4] * cam['dpr'], cam['worldToCss'][5] * cam['dpr']
    h = S['look']['halfWidth']
    for c in S['chains']:
        P = np.array(c['pts'], dtype=np.float64).reshape(-1, 2)
        if c['closed']: P = np.vstack([P, P[:1]])
        I = np.c_[P[:, 0] * k + tx, P[:, 1] * k + ty]
        if not np.any((np.abs(I[:, 0] - x) < hf + 40) & (np.abs(I[:, 1] - y) < hf + 40)): continue
        T = np.gradient(P, axis=0); T /= np.maximum(np.hypot(T[:, 0], T[:, 1]), 1e-9)[:, None]; N = np.c_[-T[:, 1], T[:, 0]]
        for off, col in ((0, (220, 0, 0)), (h, (0, 90, 255)), (-h, (0, 90, 255))):
            Q = P + N * off; J = np.c_[(Q[:, 0] * k + tx - (x - hf)) * sc, (Q[:, 1] * k + ty - (y - hf)) * sc]
            d.line([tuple(v) for v in J], fill=col, width=1)
    return im
for r, p in enumerate(pts):
    x, y = int(p[0]), int(p[1]); top = lab + pad + r * (W + lab + pad)
    for i, im in enumerate([ia, ib]):
        img.paste(im.crop((x - hf, y - hf, x + hf, y + hf)).resize((W, W), Image.NEAREST), (pad + i * (W + pad), top))
    if EDGES: img.paste(edges_panel(x, y), (pad + 2 * (W + pad), top))
    dr.text((pad, top + W + 2), '%d  %s (%d,%d) %s' % (r + 1, mz, x, y, p[2] if len(p) > 2 else ''), fill='black', font=font)
img.save(out); print(out, img.size)
