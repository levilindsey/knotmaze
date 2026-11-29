# K1636 s1 page: master | stage 1 under rp=gf&gfh=1 at the former loop-mouth places, medium zoom (+-60 px, x3) of
# gf_b2.png, plus the whole A_3 maze side by side. The lattice is the same in both builds (only the splice set moved),
# so a place is a lattice point mapped through each capture's own world->device affine (sites_gf.json toDevA); the
# two splice-end junctions are looked up in each build's junction sites (nearest, in world units) to show whether a
# junction is still there.
#   python sheet1636.py <places.json> <out.png> [--a m] [--b s]
# places: [{m, head, p: [x, y], q: [x, y][, read]}] (p, q: the splice's two ends, lattice coords)
import sys, os, json, math
import numpy as np
from PIL import Image, ImageDraw, ImageFont
here = os.path.dirname(os.path.abspath(__file__)); O = os.path.join(here, 'out', 'cap')
a = sys.argv[1:]; opt = lambda n, d: a[a.index(n) + 1] if n in a else d
# "default" = the stage's six places (master's loop-mouth splices: A_3 Levi's, then the five lowest settled radii).
DEFAULT = [('A_3', [4.5, 33.25], [5.5, 32.5]), ('A_6', [18.5, 21.5], [19.25, 20.5]), ('A_9', [23.5, 10.5], [22.75, 11.5]),
           ('A_c', [28.75, 20.5], [29.5, 21.5]), ('A_a', [2.5, 18.75], [3.5, 19.5]), ('A_7', [23.5, 34.5], [22.5, 35.25])]
PL = [{'m': m, 'head': m, 'p': p, 'q': q} for m, p, q in DEFAULT] if a[0] == 'default' else json.load(open(a[0], encoding='utf-8-sig'))
OUT = a[1]; TA, TB = opt('--a', 'm'), opt('--b', 's')
NA, NB = 'master', 'stage 1'
MH, MZ, GAP = 60, 3, 10
WH, WZ = 150, 12 # context tiles: +-150 px at x1.2 (WZ tenths), the medium window framed in red
try: FT = ImageFont.truetype('arial.ttf', 18); FS = ImageFont.truetype('arial.ttf', 15)
except Exception: FT = FS = ImageFont.load_default()
def load(t, m):
    d = os.path.join(O, t, m)
    S = json.load(open(os.path.join(d, 'sites_gf.json'), encoding='utf-8-sig'))
    return np.asarray(Image.open(os.path.join(d, 'gf_b2.png')).convert('RGB')), S
def dev(S, x, y):
    A = S['toDevA']; return A[0] * x + A[2] * y + A[4], A[1] * x + A[3] * y + A[5]
def nearest(S, x, y):
    best = None
    for s in S['sites']:
        if s.get('kind') != 'junction' or s.get('wx') is None: continue
        d = math.hypot(s['wx'] - x, s['wy'] - y)
        if best is None or d < best[0]: best = (d, s)
    return best
def crop(A, cx, cy, h, z):
    H, W = A.shape[:2]; out = np.full((2 * h, 2 * h, 3), 255, np.uint8)
    x0, y0 = cx - h, cy - h; sx0, sy0 = max(x0, 0), max(y0, 0); sx1, sy1 = min(cx + h, W), min(cy + h, H)
    if sx1 > sx0 and sy1 > sy0: out[sy0 - y0:sy1 - y0, sx0 - x0:sx1 - x0] = A[sy0:sy1, sx0:sx1]
    return Image.fromarray(out).resize((2 * h * z, 2 * h * z), Image.NEAREST)
rows = []; log = []
for P in PL:
    m = P['m']; (px, py), (qx, qy) = P['p'], P['q']; mx, my = (px + qx) / 2, (py + qy) / 2
    tiles = []; notes = []; wides = []
    for t, nm in ((TA, NA), (TB, NB)):
        A, S = load(t, m)
        cx, cy = dev(S, mx, my); cx, cy = int(round(cx)), int(round(cy))
        jp, jq = nearest(S, px, py), nearest(S, qx, qy)
        notes.append('%s: ends %.2f / %.2f from a junction' % (nm, jp[0], jq[0]))
        tl = crop(A, cx, cy, MH, MZ); dr = ImageDraw.Draw(tl)
        for (lx, ly) in ((px, py), (qx, qy)):
            ex, ey = dev(S, lx, ly); ex, ey = (ex - cx + MH) * MZ, (ey - cy + MH) * MZ
            dr.ellipse((ex - 7, ey - 7, ex + 7, ey + 7), outline=(230, 0, 0), width=2)
        tiles.append((tl, nm))
        wide = crop(A, cx, cy, WH, 1).resize((2 * WH * WZ // 10, 2 * WH * WZ // 10), Image.LANCZOS); dw = ImageDraw.Draw(wide)
        f0, f1 = (WH - MH) * WZ / 10, (WH + MH) * WZ / 10; dw.rectangle((f0, f0, f1, f1), outline=(230, 0, 0), width=2)
        wides.append((wide, nm + ' (context)'))
        log.append('%s %s %s dev (%d, %d) %s' % (m, P['head'], nm, cx, cy, notes[-1]))
    tiles += wides
    wid = sum(t.width for t, _ in tiles) + GAP * 5; hh = max(t.height for t, _ in tiles)
    R = Image.new('RGB', (wid, hh + 54), (255, 255, 255)); dr = ImageDraw.Draw(R)
    dr.text((4, 2), '%s   lattice (%.2f, %.2f)|(%.2f, %.2f)   %s' % (P['head'], px, py, qx, qy, '; '.join(notes)), fill=(0, 0, 0), font=FT)
    if P.get('read'): dr.text((4, 26), P['read'], fill=(60, 60, 60), font=FS)
    xx = 0
    for i, (t, nm) in enumerate(tiles):
        if i == 2: xx += 2 * GAP
        R.paste(t, (xx, 54)); ImageDraw.Draw(R).text((xx + 4, 56), nm, fill=(230, 0, 0), font=FS); xx += t.width + GAP
    rows.append(R)
# The whole A_3 maze, side by side, downscaled, the place ringed.
P0 = next(P for P in PL if P['m'] == 'A_3'); mx, my = (P0['p'][0] + P0['q'][0]) / 2, (P0['p'][1] + P0['q'][1]) / 2
whole = []
for t, nm in ((TA, NA), (TB, NB)):
    A, S = load(t, 'A_3'); im = Image.fromarray(A); k = 1100 / im.width
    im = im.resize((1100, int(round(im.height * k))), Image.LANCZOS); dr = ImageDraw.Draw(im)
    cx, cy = dev(S, mx, my); cx, cy = cx * k, cy * k; dr.ellipse((cx - 22, cy - 22, cx + 22, cy + 22), outline=(230, 0, 0), width=3)
    dr.text((8, 8), 'A_3 whole, ' + nm, fill=(230, 0, 0), font=FT); whole.append(im)
WR = Image.new('RGB', (whole[0].width + whole[1].width + GAP, max(w.height for w in whole)), (255, 255, 255))
WR.paste(whole[0], (0, 0)); WR.paste(whole[1], (whole[0].width + GAP, 0))
WREAD = opt('--wread', '')
if WREAD:
    WT = Image.new('RGB', (WR.width, WR.height + 28), (255, 255, 255)); WT.paste(WR, (0, 28))
    ImageDraw.Draw(WT).text((4, 4), WREAD, fill=(60, 60, 60), font=FS); WR = WT
W = max([r.width for r in rows] + [WR.width]); Hh = sum(r.height + 16 for r in rows) + WR.height + 60
Sh = Image.new('RGB', (W, Hh), (255, 255, 255)); dr = ImageDraw.Draw(Sh)
dr.text((4, 8), 'K1636 stage 1: master | stage 1 at the former loop-mouth splices, rp=gf&gfh=1, medium x3 (red rings: the former splice ends)', fill=(0, 0, 0), font=FT)
yy = 40
for r in rows: Sh.paste(r, (0, yy)); yy += r.height + 16
Sh.paste(WR, (0, yy))
Sh.save(OUT); print(OUT, Sh.size)
open(os.path.splitext(OUT)[0] + '.txt', 'w', encoding='utf-8').write('\n'.join(log) + '\n'); print('\n'.join(log))
