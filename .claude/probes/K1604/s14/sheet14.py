# K1604 s14: s11's sheet11.py on s14's out/ (master now | stage 14: --a mnow --b s14).
# K1604 s11: copy of s10/sheet10.py, reading s11's out/.
# K1604 s10 pages: master | yours, medium then close, the close crop centred on the changed pixels.
#   python sheet10.py <places.json> <out prefix> [--a m0] [--b inh] [--per 6] [--title "..."]
# places: [{m, x, y, head}] (stage 9's places9_*.json form). Each row: a header line (the place, the checker's numbers for
# the crossings within 1.5 world, master -> yours), then master | yours at medium zoom (+-60 px, x3, the close window framed
# in red) and master | yours at close zoom (+-20 px, x8) centred on the centroid of the pixels the rule changed within 60 px
# (the place itself when nothing changed: "no change"). Both sides are the same renderer composite: m0's capture, and m0
# with the rule's changed pixels redrawn by the mirror's cut (drive10.py), i.e. the renderer's own fade.
import sys, os, json
import numpy as np
from PIL import Image, ImageDraw, ImageFont
here = os.path.dirname(os.path.abspath(__file__)); O = os.path.join(here, 'out')
a = sys.argv[1:]; opt = lambda n, d: a[a.index(n) + 1] if n in a else d
PL = json.load(open(a[0], encoding='utf-8-sig')); PRE = a[1]; TA, TB = opt('--a', 'mnow'), opt('--b', 's14'); PER = int(opt('--per', '6')); O = opt('--out', O); TITLE = opt('--title', '')
MH, MZ, CH, CZ = 60, 3, 20, 8; GAP = 10
try: FT = ImageFont.truetype('arial.ttf', 18); FS = ImageFont.truetype('arial.ttf', 15)
except Exception: FT = FS = ImageFont.load_default()
IM = {}
def img(t, m):
    k = (t, m)
    if k not in IM: IM[k] = np.asarray(Image.open(os.path.join(O, t, m, 'gf_b2.png')).convert('RGB'))
    return IM[k]
def ld(t):
    p = os.path.join(O, 'chk_%s.json' % t)
    return {(q['m'], q['x']): q for q in json.load(open(p))} if os.path.exists(p) else {}
CA, CB = ld(TA), ld(TB)
def crop(A, cx, cy, h, z):
    H, W = A.shape[:2]; out = np.full((2 * h, 2 * h, 3), 255, np.uint8)
    x0, y0 = cx - h, cy - h; sx0, sy0 = max(x0, 0), max(y0, 0); sx1, sy1 = min(cx + h, W), min(cy + h, H)
    out[sy0 - y0:sy1 - y0, sx0 - x0:sx1 - x0] = A[sy0:sy1, sx0:sx1]
    return Image.fromarray(out).resize((2 * h * z, 2 * h * z), Image.NEAREST)
rows = []
for P in PL:
    m, x, y = P['m'], int(round(P['x'])), int(round(P['y']))
    A, B = img(TA, m), img(TB, m)
    d = np.abs(A.astype(int) - B.astype(int)).max(-1)
    y0, y1, x0, x1 = max(y - MH, 0), y + MH, max(x - MH, 0), x + MH
    ys, xs = np.nonzero(d[y0:y1, x0:x1] > 8)
    if len(xs):
        w = d[y0:y1, x0:x1][ys, xs].astype(float); cx, cy = int(round((xs * w).sum() / w.sum())) + x0, int(round((ys * w).sum() / w.sum())) + y0; note = '%d px changed within 60 px' % len(xs)
    else: cx, cy, note = x, y, 'no change within 60 px'
    near = [k for k, q in CB.items() if k[0] == m and np.hypot(q['cx'] - x, q['cy'] - y) < 1.5 * 42.6]
    sc = '; '.join('x%d %s->%s' % (k[1], [CA[k][f] for f in ('r2', 'r2f', 'r3', 'r4l', 'r4s')] if k in CA else '-', [CB[k][f] for f in ('r2', 'r2f', 'r3', 'r4l', 'r4s')]) for k in sorted(near))
    tiles = []
    for T in (A, B):
        t = crop(T, x, y, MH, MZ); dr = ImageDraw.Draw(t)
        fx, fy = (cx - CH - x + MH) * MZ, (cy - CH - y + MH) * MZ; dr.rectangle((fx, fy, fx + 2 * CH * MZ, fy + 2 * CH * MZ), outline=(230, 0, 0))
        tiles.append(t)
    for T in (A, B): tiles.append(crop(T, cx, cy, CH, CZ))
    wid = sum(t.width for t in tiles) + GAP * 5; hh = max(t.height for t in tiles)
    R = Image.new('RGB', (wid, hh + 54), (255, 255, 255)); dr = ImageDraw.Draw(R)
    dr.text((4, 2), '%s   (%d, %d)   %s' % (P['head'], x, y, note), fill=(0, 0, 0), font=FT)
    dr.text((4, 26), 'checker r2 r2f r3 r4l r4s, %s -> %s: %s' % (TA, TB, sc or 'no scored crossing within 1.5'), fill=(60, 60, 60), font=FS)
    xx = 0
    for i, t in enumerate(tiles):
        if i == 2: xx += 2 * GAP
        R.paste(t, (xx, 54)); dr.text((xx + 4, 56), [TA, TB, TA + ' (close)', TB + ' (close)'][i], fill=(230, 0, 0), font=FS); xx += t.width + GAP
    rows.append(R)
pages = [rows[i:i + PER] for i in range(0, len(rows), PER)]
for pi, pg in enumerate(pages):
    W = max(r.width for r in pg); Hh = sum(r.height + 16 for r in pg) + 40
    S = Image.new('RGB', (W, Hh), (255, 255, 255)); dr = ImageDraw.Draw(S)
    dr.text((4, 8), '%s  (page %d/%d)   left pair: medium, x3; right pair: close, x8, centred on the changed pixels' % (TITLE, pi + 1, len(pages)), fill=(0, 0, 0), font=FT)
    yy = 40
    for r in pg: S.paste(r, (0, yy)); yy += r.height + 16
    assert S.height < 7000
    fn = '%s_%d.png' % (PRE, pi + 1); S.save(fn); print(fn, S.size)
