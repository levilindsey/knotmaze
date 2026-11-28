# K1604 s9: Levi's pages, master | exact rule variants | pW. One row per place: medium (5x of 96 src px), then close
# (12x of 40 src px) centred on the CHANGED pixels (|exact - master| > 40 grey in any exact variant, else |pW - master|:
# the changed pixels within 16 px of the one nearest the place, inside the medium window). pW's panels are shown only
# where pW differs from master in that window (else a note). Nearest-neighbour, colour as captured, no overlay or mark.
# --anchor r2 (Levi's rows): the close crop centres instead on master's stub, the checker's r2 pixels within 30 px.
#   python sheet9.py <places.json> <outPrefix> [--per 10] [--title "..."] [--cols 'master=m0;exact=ex;pW=pw'] [--anchor r2]
# places.json: [{m, x, y, head}] (device px of gf_b2.png).
import sys, os, json
import numpy as np
from PIL import Image, ImageDraw, ImageFont
a = sys.argv[1:]
opt = lambda n, d: a[a.index(n) + 1] if n in a else d
here = os.path.dirname(os.path.abspath(__file__)); O = os.path.join(here, 'out')
P = json.load(open(a[0])); pre = a[1]; PER = int(opt('--per', 10)); TITLE = opt('--title', '')
# --cols 'label=tag;label=tag;...' (the first is master, pW's tag is pw, the others are exact-rule variants)
R = [tuple(s.split('=')) for s in opt('--cols', 'master=m0;exact rule=ex;pW=pw').split(';')]
EXS = [t for _, t in R if t not in ('m0', 'pw')]
PW = 480; SPEC = [(5, 96), (12, 40)]
try: fb = ImageFont.truetype('arialbd.ttf', 26); fr = ImageFont.truetype('arial.ttf', 22)
except Exception: fb = fr = ImageFont.load_default()
cache = {}
def img(tag, m):
    k = (tag, m)
    if k not in cache:
        im = Image.open(os.path.join(O, tag, m, 'gf_b2.png')).convert('RGB'); cache[k] = (np.asarray(im), np.asarray(im.convert('L')).astype(np.float32))
    return cache[k]
def panel(rgb, cx, cy, sc, src):
    x0, y0 = int(round(cx)) - src // 2, int(round(cy)) - src // 2
    c = np.full((src, src, 3), 30, np.uint8); H, W = rgb.shape[:2]
    xa, ya = max(0, x0), max(0, y0); xb, yb = min(W, x0 + src), min(H, y0 + src)
    c[ya - y0:yb - y0, xa - x0:xb - x0] = rgb[ya:yb, xa:xb]
    return Image.fromarray(c).resize((src * sc, src * sc), Image.NEAREST).crop((0, 0, PW, PW))
def changed_centre(m, cx, cy, tags):
    _, g0 = img('m0', m); hf = SPEC[0][1] // 2
    x0, y0 = int(cx) - hf, int(cy) - hf
    d = np.zeros((2 * hf, 2 * hf), bool)
    for tag in tags:
        _, g1 = img(tag, m); d |= np.abs(g1[y0:y0 + 2 * hf, x0:x0 + 2 * hf] - g0[y0:y0 + 2 * hf, x0:x0 + 2 * hf]) > 40
    if d.sum() < 2: return None, 0
    ys, xs = np.nonzero(d)
    # the changed pixels within 16 px of the changed pixel nearest the place
    k = np.argmin((xs + x0 - cx) ** 2 + (ys + y0 - cy) ** 2); sel = (xs - xs[k]) ** 2 + (ys - ys[k]) ** 2 <= 256
    return (xs[sel].mean() + x0, ys[sel].mean() + y0), int(d.sum())
def stub_centre(m, cx, cy):
    # --anchor r2: the master checker's r2 pixels (pure red in out/chk_m0_masks/<m>.png) within 30 px of the place
    k = ('mask', m)
    if k not in cache: cache[k] = np.asarray(Image.open(os.path.join(O, 'chk_m0_masks', m + '.png')).convert('RGB')).astype(int)
    a_ = cache[k]; x0, y0 = int(cx) - 30, int(cy) - 30; c = a_[y0:y0 + 61, x0:x0 + 61]
    r = (c[..., 0] == 255) & (c[..., 1] == 0) & (c[..., 2] == 0); ys, xs = np.nonzero(r)
    sel = (xs - 30) ** 2 + (ys - 30) ** 2 <= 900
    if sel.sum() < 3: return None
    return xs[sel].mean() + x0, ys[sel].mean() + y0
ANCH = opt('--anchor', 'change')
LB = 64; TB = 52 if TITLE else 0; RH = PW + LB + 6; G = 12; NP = 2 * len(R); W = NP * PW + (NP + 1) * G
outs = []
for si in range(0, len(P), PER):
    chunk = P[si:si + PER]
    sh = Image.new('RGB', (W, TB + len(chunk) * RH), (34, 34, 34)); D = ImageDraw.Draw(sh)
    if TITLE: D.text((G, 12), TITLE, fill=(230, 230, 230), font=fb)
    for r, p in enumerate(chunk):
        y0 = TB + r * RH
        ce, nE = changed_centre(p['m'], p['x'], p['y'], EXS); cw, nW = changed_centre(p['m'], p['x'], p['y'], ['pw'])
        close = (stub_centre(p['m'], p['x'], p['y']) if ANCH == 'r2' else None) or ce or cw or (p['x'], p['y'])
        D.text((G, y0 + 4), p['head'], fill=(255, 235, 120), font=fb)
        for i, (sc, src) in enumerate(SPEC):
            cx, cy = (p['x'], p['y']) if i == 0 else close
            for j, (lab, tag) in enumerate(R):
                X = G + (len(R) * i + j) * (PW + G)
                if tag == 'pw' and nW == 0:
                    D.text((X, y0 + 38), 'pW, %dx' % sc, fill=(200, 200, 200), font=fr)
                    D.text((X + 20, y0 + LB + PW // 2 - 12), 'pW = master here', fill=(160, 160, 160), font=fr); continue
                D.text((X, y0 + 38), '%s, %dx' % (lab, sc), fill=(200, 200, 200), font=fr)
                sh.paste(panel(img(tag, p['m'])[0], cx, cy, sc, src), (X, y0 + LB))
    f = '%s_%d.png' % (pre, si // PER + 1); sh.save(f); outs.append((f, sh.size))
for f, s in outs: print(f, s)
