# K1656 s1 finder: a border whose ink drops by more than half within 2 px along its length beside a faded strip.
# Walks every chain's two border bands (the band's middle line, halfWidth - band/2 off the centreline, from
# scene_gf.json) in a border-look capture at 0.5 px of arc, reading ink (0 paper .. 1 border, bilinear). A hit: the ink
# (the mean across the band's inside) falls by >= 0.45 (about half; sampling blurs it) within 2 px, the high side holds >= 0.75 for 2 px before the drop,
# and the low side is a FADED STRIP (mean ink 0.08..0.6 over the 5 px past the drop, min >= 0.03, max <= 0.75): grey, not paper (a crossing's gap) and not a
# border that ends. Both walk directions. Hits within 8 px merge. Prints one line per hit (x, y, chain, side, the
# ink before/after); writes <out>.json.
#   python finder.py <capDir> [out.json]
import json, os, sys
import numpy as np
from PIL import Image
D = sys.argv[1]; OUT = sys.argv[2] if len(sys.argv) > 2 else None
S = json.load(open(os.path.join(D, 'scene_gf.json')))
cam = S['camera']; k = cam['pxPerUnit'] * cam['dpr']; tx, ty = cam['worldToCss'][4] * cam['dpr'], cam['worldToCss'][5] * cam['dpr']
h, W = S['look']['halfWidth'] * k, S['look']['band'] * k
L = np.asarray(Image.open(os.path.join(D, 'gf_b2.png')).convert('L')).astype(float)
Hh, Ww = L.shape
paper = np.median(L); dark = np.percentile(L, 0.5)
INK = np.clip((paper - L) / max(paper - dark, 1.0), 0.0, 1.0)
def samp(x, y):
    x = np.clip(x - 0.5, 0, Ww - 1.001); y = np.clip(y - 0.5, 0, Hh - 1.001)
    x0 = np.floor(x).astype(int); y0 = np.floor(y).astype(int); fx = x - x0; fy = y - y0
    return (INK[y0, x0] * (1 - fx) * (1 - fy) + INK[y0, x0 + 1] * fx * (1 - fy) + INK[y0 + 1, x0] * (1 - fx) * fy + INK[y0 + 1, x0 + 1] * fx * fy)
# body count: how many threads' bodies (centreline +- h - 0.5) cover each pixel; a sample inside another thread's
# body (count >= 2) is not this thread's own border (a walk crossing an over reads ITS border and gap fade)
from PIL import ImageDraw
CNT = np.zeros((Hh, Ww), np.uint8)
for c in S['chains']:
    P = np.array(c['pts'], dtype=np.float64).reshape(-1, 2)
    if c['closed']: P = np.vstack([P, P[:1]])
    m = Image.new('L', (Ww, Hh), 0); ImageDraw.Draw(m).line([(x * k + tx, y * k + ty) for x, y in P], fill=1, width=int(2 * h - 1), joint='curve')
    CNT += np.asarray(m, np.uint8)
def cnt(x, y): return CNT[np.clip(np.round(y - 0.5).astype(int), 0, Hh - 1), np.clip(np.round(x - 0.5).astype(int), 0, Ww - 1)]
STEP = 0.5; N2 = int(2 / STEP); NH = int(2 / STEP); NL = int(5 / STEP)
hits = []
for c in S['chains']:
    P = np.array(c['pts'], dtype=np.float64).reshape(-1, 2)
    if c['closed']: P = np.vstack([P, P[:1]])
    I = np.c_[P[:, 0] * k + tx, P[:, 1] * k + ty]
    seg = np.hypot(*np.diff(I, axis=0).T)
    if len(seg) < 2: continue
    arc = np.concatenate([[0], np.cumsum(seg)])
    s = np.arange(0, arc[-1], STEP)
    X = np.interp(s, arc, I[:, 0]); Y = np.interp(s, arc, I[:, 1])
    T = np.c_[np.gradient(X), np.gradient(Y)]; T /= np.maximum(np.hypot(T[:, 0], T[:, 1]), 1e-9)[:, None]
    Nn = np.c_[-T[:, 1], T[:, 0]]
    for side in (1, -1):
        OFF = np.linspace(h - W + 1.0, h - 1.0, 7)  # inside the band, clear of its AA edges: the border's ink is the mean across
        bx = X + side * Nn[:, 0] * (h - W / 2); by = Y + side * Nn[:, 1] * (h - W / 2)
        ok = (bx > h) & (bx < Ww - h) & (by > h) & (by < Hh - h) & (cnt(bx, by) <= 1)
        v = np.mean([samp(X + side * Nn[:, 0] * o, Y + side * Nn[:, 1] * o) for o in OFF], axis=0)
        for dr in (1, -1):
            vv = v if dr == 1 else v[::-1]; oo = ok if dr == 1 else ok[::-1]
            n = len(vv)
            for i in range(NH, n - N2 - NL):
                if not oo[i - NH:i + N2 + NL + 1].all(): continue
                hi = vv[i - NH:i + 1]; lo = vv[i + N2:i + N2 + NL]
                if vv[i] - vv[i + 1:i + N2 + 1].min() < 0.45 or hi.min() < 0.75: continue
                if not (0.08 <= lo.mean() <= 0.6) or lo.min() < 0.03 or lo.max() > 0.75: continue
                j = i if dr == 1 else n - 1 - i
                jx = j + (N2 if dr == 1 else -N2)
                hits.append((float(bx[j]), float(by[j]), c['id'], side, float(vv[i]), float(lo.mean()), float(bx[jx]), float(by[jx])))
# merge within 8 px
hits.sort(key=lambda t: (t[0], t[1])); M = []
for t in hits:
    if any(np.hypot(t[0] - m[0], t[1] - m[1]) < 8 for m in M): continue
    M.append(t)
print('%s: paper L %.0f, ink L %.0f, h %.1f W %.1f px; raw %d, merged %d' % (D, paper, dark, h, W, len(hits), len(M)))
for t in M: print('  (%d,%d) chain %d side %+d  ink %.2f -> strip %.2f  (step to (%d,%d))' % (round(t[0]), round(t[1]), t[2], t[3], t[4], t[5], round(t[6]), round(t[7])))
if OUT: json.dump([dict(x=round(t[0]), y=round(t[1]), chain=t[2], side=t[3], hi=t[4], lo=t[5]) for t in M], open(OUT, 'w'))
