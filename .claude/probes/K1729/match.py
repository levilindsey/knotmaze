# K1729 s1: find where a phone screenshot's view sits in a fit-view still (layouts differ per load, so this is
# a best guess by normalized cross-correlation of ink masks over a range of scales).
#   python match.py <phone.png> <still.png> x0 y0 x1 y1 sMin sMax sStep [px,py ...]
# (x0..y1: the phone image's region to use, actual px; s: phone px per still px). Prints the best few
# (scale, offset) and maps each px,py (phone actual px) into still px under the best.
import sys
import numpy as np
from PIL import Image

ph, st = sys.argv[1], sys.argv[2]
x0, y0, x1, y1 = map(int, sys.argv[3:7])
s0, s1, ds = map(float, sys.argv[7:10])
pts = [tuple(map(float, a.split(","))) for a in sys.argv[10:]]
P = Image.open(ph).convert("L").crop((x0, y0, x1, y1))
S = np.asarray(Image.open(st).convert("L"), dtype=np.float64)
import os
BL = float(os.environ.get("BLUR", "0"))  # Gaussian sigma in still px on both masks: tolerate a different settle


def blur(a):
    if BL <= 0:
        return a
    r = int(3 * BL)
    k = np.exp(-0.5 * (np.arange(-r, r + 1) / BL) ** 2)
    k /= k.sum()
    a = np.apply_along_axis(lambda v: np.convolve(v, k, mode="same"), 0, a)
    return np.apply_along_axis(lambda v: np.convolve(v, k, mode="same"), 1, a)


I = blur((S < 90).astype(np.float64))
H, W = I.shape
c1 = np.pad(I, ((1, 0), (1, 0))).cumsum(0).cumsum(1)
c2 = np.pad(I * I, ((1, 0), (1, 0))).cumsum(0).cumsum(1)
best = []
s = s0
while s <= s1 + 1e-9:
    tw, th = int(round(P.width / s)), int(round(P.height / s))
    T = blur((np.asarray(P.resize((tw, th), Image.BILINEAR), dtype=np.float64) < 90).astype(np.float64))
    T = T - T.mean()
    tn = np.sqrt((T * T).sum())
    F = np.fft.rfft2(I, s=(H + th, W + tw))
    G = np.fft.rfft2(T[::-1, ::-1], s=(H + th, W + tw))
    C = np.fft.irfft2(F * G, s=(H + th, W + tw))[th - 1:H, tw - 1:W]  # valid placements, top-left (y, x)
    n = tw * th
    ssum = c1[th:, tw:] - c1[:-th, tw:] - c1[th:, :-tw] + c1[:-th, :-tw]
    s2 = c2[th:, tw:] - c2[:-th, tw:] - c2[th:, :-tw] + c2[:-th, :-tw]
    var = s2 - ssum * ssum / n
    Z = C / (tn * np.sqrt(np.maximum(var, 1e-9)))
    k = np.argmax(Z)
    yy, xx = divmod(k, Z.shape[1])
    best.append((Z[yy, xx], s, xx, yy))
    s += ds
best.sort(reverse=True)
for b in best[:5]:
    print(f"score {b[0]:.3f} scale {b[1]:.2f} topleft ({b[2]},{b[3]})")
z, s, xx, yy = best[0]
for (px, py) in pts:
    print(f"phone ({px:.0f},{py:.0f}) -> still ({xx + (px - x0) / s:.1f},{yy + (py - y0) / s:.1f})")
