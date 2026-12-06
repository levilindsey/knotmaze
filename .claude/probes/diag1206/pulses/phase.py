# diag1206 E, cause 2: do the crests of an arm that is lit before AND after a move keep their world place?
# Two strips.mjs captures of one stand, one move apart (A = before, B = after), compared at the same pinned
# paint clock (frame f<k>, fade 1). Per edge lit in both: crest positions along the run (world arc from the
# run's f=0 end), from the headroom-normalised pulse delta (frame - base) / (255 - base); the shift between A and
# B; and the move's run length L with L mod spacing (the jump the head-relative phase predicts).
#   python phase.py <dirA> <dirB> [frames=0,4,8,12]
import json, sys
import numpy as np
from PIL import Image

A, B = sys.argv[1], sys.argv[2]
FR = [int(x) for x in (sys.argv[3] if len(sys.argv) > 3 else '0,4,8,12').split(',')]
DSF = 2
lum = lambda a: a @ np.array([0.2126, 0.7152, 0.0722])


def load(d):
    m = json.load(open(f'{d}/meta.json'))
    return m, {p['eid']: np.array(p['pts'], float) for p in m['polys']}


def bilin(img, x, y):
    x0 = np.clip(np.floor(x).astype(int), 0, img.shape[1] - 2); y0 = np.clip(np.floor(y).astype(int), 0, img.shape[0] - 2)
    fx, fy = x - x0, y - y0
    return (img[y0, x0] * (1 - fx) * (1 - fy) + img[y0, x0 + 1] * fx * (1 - fy) + img[y0 + 1, x0] * (1 - fx) * fy + img[y0 + 1, x0 + 1] * fx * fy)


def profile(d, m, pts, k):
    ppw = m['scene']['pxPerWorld']
    seg = np.r_[0, np.cumsum(np.hypot(*np.diff(pts, axis=0).T))] / ppw
    s = np.arange(0, seg[-1], 0.02)
    x = np.interp(s, seg, pts[:, 0]) * DSF; y = np.interp(s, seg, pts[:, 1]) * DSF
    b = lum(np.asarray(Image.open(f'{d}/base.png').convert('RGB')).astype(float))
    f = lum(np.asarray(Image.open(f'{d}/f{k}.png').convert('RGB')).astype(float))
    lb = bilin(b, x, y)
    w = (bilin(f, x, y) - lb) / np.maximum(255 - lb, 25)
    return s, w, seg[-1]


def crests(s, w):
    out = []
    for i in range(3, len(w) - 3):
        if w[i] > 0.45 and w[i] == w[i - 3:i + 4].max():
            if not out or s[i] - out[-1] > 0.6:
                out.append(round(float(s[i]), 2))
    return out


mA, pA = load(A); mB, pB = load(B)
iA = {i['edge']: i for i in mA['scene']['items']}; iB = {i['edge']: i for i in mB['scene']['items']}
sp = mA['params']['pulseSpacing']
moved = [e for e in mB['scene'].get('pathEdges', []) if e not in mA['scene'].get('pathEdges', [])]
L = [round(float(iB[e]['span']), 2) if e in iB and isinstance(iB[e]['span'], (int, float)) else None for e in moved]
print(f'heads {mA["scene"]["head"]} -> {mB["scene"]["head"]}; run(s) moved {moved} L {L}; spacing {sp}'
      + (f'; L mod spacing {[round(l % sp, 2) for l in L if l]}' if any(L) else ''))
for e in sorted(set(iA) & set(iB)):
    a, b = iA[e], iB[e]
    tag = f'e{e} near {a["near"]}->{b["near"]} inward {a["inward"]}->{b["inward"]} two {a["two"]}->{b["two"]} dist0 {a["dist0"]:.2f}->{b["dist0"]:.2f}'
    rows = []
    for k in FR:
        sa, wa, LA = profile(A, mA, pA[e], k); sb, wb, LB = profile(B, mB, pB[e], k)
        ca, cb = crests(sa, wa), crests(sb, wb)
        # shift = median over A's crests of the nearest B crest's offset (scaled by the runs' length ratio)
        sh = [min((y * LA / LB - x for y in cb), key=abs) for x in ca] if ca and cb else []
        rows.append(f'f{k}: A {ca} B {[round(float(y * LA / LB), 2) for y in cb]} shift {round(float(np.median(sh)), 2) if sh else None}')
    print(tag + f' len {LA:.2f}/{LB:.2f}\n   ' + '\n   '.join(rows))
