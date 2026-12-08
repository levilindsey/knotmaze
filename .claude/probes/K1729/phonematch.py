# K1729 s1: find where Levi's (pinch-zoomed) phone screenshot sits in a dsf2 still of the same link: scale sweep
# + FFT cross-correlation of blurred dark masks (numpy only). Prints the best zoom and offset, and maps given
# phone points into the still's px (and the nearest census junctions).
#   python phonematch.py <phone.png> <still.png> <still.json> y0 y1 zmin zmax zstep x,y [...]
# phone px -> still px: X = (x - px0) * f + ox, f = 2 / (2.625 * zoom); (px0, py0) the phone crop's corner.
import sys, json
import numpy as np
from PIL import Image, ImageFilter

ph_p, st_p, js = sys.argv[1:4]
y0, y1 = int(sys.argv[4]), int(sys.argv[5])
zmin, zmax, zst = map(float, sys.argv[6:9])
pts = [tuple(map(int, a.split(","))) for a in sys.argv[9:]]


def mask(im, thr, blur):
    g = im.convert("L")
    m = Image.fromarray(((np.asarray(g) < thr) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(blur))
    a = np.asarray(m, np.float64) / 255
    return a - a.mean()


st = Image.open(st_p)
S = mask(st, 90, 2.0)
ph = Image.open(ph_p).crop((0, y0, 1080, y1))
best = None
for z in np.arange(zmin, zmax + 1e-9, zst):
    f = 2 / (2.625 * z)
    w, h = max(8, round(1080 * f)), max(8, round((y1 - y0) * f))
    P = mask(ph.resize((w, h), Image.LANCZOS), 90, 2.0)
    H, W = S.shape
    F = np.fft.rfft2(S) * np.conj(np.fft.rfft2(P, s=(H, W)))
    C = np.fft.irfft2(F, s=(H, W))
    C[H - h:, :] = -1e9; C[:, W - w:] = -1e9  # the template must sit inside the still
    k = int(np.argmax(C)); oy, ox = divmod(k, W)
    sc = C[oy, ox] / (np.sqrt((P * P).sum()) + 1e-9)
    if best is None or sc > best[0]:
        best = (sc, z, f, ox, oy)
    print(f"zoom {z:.2f} score {sc:.3f} at {ox},{oy}")
sc, z, f, ox, oy = best
print(f"BEST zoom {z:.2f} f {f:.4f} offset {ox},{oy} score {sc:.3f}")
cen = json.load(open(js))["census"]
Pj = np.array([j["pt"] for j in cen], np.float64)
for (x, y) in pts:
    X, Y = x * f + ox, (y - y0) * f + oy
    d = np.hypot(Pj[:, 0] - X, Pj[:, 1] - Y); o = np.argsort(d)[:3]
    print(f"phone {x},{y} -> still {X:.0f},{Y:.0f}: " + ", ".join(f"j{cen[i]['ji']} ({d[i]:.0f})" for i in o))
