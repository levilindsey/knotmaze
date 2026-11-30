# K1635 s2: the wedge rule's terms (gf_look.ts lkWdg, the outline-band reach, + lkCut's kk) at the grey pixels of a box, from a capture's
# scene_gf.json polylines (not the shader's vertex table: a check of the geometry, not a bit-exact mirror).
#   python wdg.py <capDir> <x0> <y0> <x1> <y1> <E chain> <O chain> <sinX> [lo=70] [hi=200]
# Per pixel: L, dE (E centreline), dO, e = dO - h - gap, fw, kk, lkWd, e + lkWd (E's ink reach past the cut edge), the
# rule's factor on kk, and the cut before / after (window factors left out).
import json, os, sys
import numpy as np
from PIL import Image
H, GAP, FADE, W = 0.4, 0.07, 0.14, 0.152
d = sys.argv[1]; x0, y0, x1, y1 = map(int, sys.argv[2:6]); CE, CO = int(sys.argv[6]), int(sys.argv[7]); SX = float(sys.argv[8])
lo = int(sys.argv[9]) if len(sys.argv) > 9 else 70; hi = int(sys.argv[10]) if len(sys.argv) > 10 else 200
sc = json.load(open(os.path.join(d, 'scene_gf.json')))
v = [float(x) for x in open(os.path.join(d, 'gf_b2view.txt')).read().split('\n')[1].split(',')]; dpr = sc['camera']['dpr']
im = np.asarray(Image.open(os.path.join(d, 'gf_b2.png')).convert('L')).astype(int)
AA = 0.5 / (v[0] * dpr) if False else None
def poly(ci):
    c = sc['chains'][ci]; P = np.asarray(c['pts']).reshape(-1, 2)
    return np.vstack([P, P[:1]]) if c.get('closed') else P
PE, PO = poly(CE), poly(CO)
def wpt(x, y): return np.asarray(((x / dpr - v[4]) / v[0], (y / dpr - v[5]) / v[3]))
def foot(P, q):
    a, b = P[:-1], P[1:]; ab = b - a; t = np.clip(((q - a) * ab).sum(1) / np.maximum((ab * ab).sum(1), 1e-12), 0, 1)
    f = a + ab * t[:, None]; dd = np.hypot(*(f - q).T); k = int(dd.argmin())
    tu = ab[k] / max(np.hypot(*ab[k]), 1e-12); return f[k], tu, dd[k]
pxw = 2.0 * 0.011880591228240875
fw = max(FADE * max(SX, 0.2), pxw)
ss = lambda k: k * k * (3 - 2 * k)
for y in range(y0, y1 + 1):
    for x in range(x0, x1 + 1):
        L = im[y, x]
        if not (lo <= L <= hi): continue
        p = wpt(x + 0.5, y + 0.5)
        fE, tu, dE = foot(PE, p); fO, _, dO = foot(PO, p)
        g = p - fO; l = np.hypot(*g); g = g / l if l > 1e-6 else g * 0
        n = np.array([-tu[1], tu[0]]); b = (p - fE) @ n; a = (-1.0 if b < 0 else 1.0) * (n @ g); r = abs(b)
        wd = max(H - r if a > 0 else r - H + W, 0.0) / max(abs(a), 1e-3); tg = abs(tu @ g); s = min(max((tg - 0.2) / 0.15, 0), 1); gate = s * s * (3 - 2 * s)
        e = dO - H - GAP
        kk = min(max((e + 0.5 * pxw) / max(fw, pxw), 0), 1)
        f = min(max((e + wd - fw) / pxw + 1, 0), 1) * (1 - gate) + gate
        print('(%d,%d) L%3d dE %.3f dO %.3f a %+.2f tg %.2f e %+.3f fw %.3f kk %.2f wd %+.3f reach %+.3f f %.2f cut %.2f -> %.2f'
              % (x, y, L, dE, dO, a, abs(tu @ g), e, fw, kk, wd, e + wd, f, 1 - ss(kk), 1 - ss(kk * f)))
