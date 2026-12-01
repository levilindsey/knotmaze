# K1656 s1: maps of a p_dC capture's terms beside the border-look capture, per 2x2 block (block = 2 px).
# Panels: border look (tag dir) | label (hue per chain, light = piece, dark = corner) | lkg (black = 1) | wm (strongest
# cut's window, grey ramp 0..1, red = no cut) | ink before the cut (black = 1). 5 px grid, labels every 10 px.
#   python dmap.py <out.png> <dbgCapDir> <borderCapDir> <x> <y> <half> <scale>
import colorsys, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont
out, DD, DB = sys.argv[1], sys.argv[2], sys.argv[3]; X, Y, hf, sc = map(int, sys.argv[4:8])
A = np.asarray(Image.open(os.path.join(DD, 'gf_b2.png')).convert('RGB')).astype(float) / 255.0
B = np.asarray(Image.open(os.path.join(DB, 'gf_b2.png')).convert('RGB'))
H = A.shape[0]
def q(x, y): return (x % 2) + 2 * ((H - 1 - y) % 2)
n = 2 * hf
P = [np.zeros((n, n, 3), np.uint8) for _ in range(5)]
for yy in range(n):
    for xx in range(n):
        x, y = X - hf + xx, Y - hf + yy
        bx, by = x - x % 2, y - y % 2; v = {}
        for a in (by, by + 1):
            for b in (bx, bx + 1): v[q(b, a)] = A[a, b]
        P[0][yy, xx] = B[y, x]
        if v[1][0] == 0 and v[1][1] == 0 and v[0].sum() == 0: P[1][yy, xx] = P[2][yy, xx] = P[3][yy, xx] = P[4][yy, xx] = 255; continue
        lab = int(round(v[1][0] * 128)); kd = v[1][1]
        hue = (lab * 0.618) % 1.0; r, g, b_ = colorsys.hsv_to_rgb(hue, 0.8, 0.95 if 0.25 < kd < 0.75 else 0.45)
        P[1][yy, xx] = (int(r * 255), int(g * 255), int(b_ * 255))
        P[2][yy, xx] = int(255 * (1 - v[0][0]))
        wm = v[0][1] * 1.3 - 0.3
        P[3][yy, xx] = (255, 80, 80) if v[0][1] < 0.005 else (int(255 * np.clip(1 - wm, 0, 1)),) * 3
        P[4][yy, xx] = int(255 * (1 - v[2][2]))
try: font = ImageFont.truetype('arial.ttf', 12)
except Exception: font = ImageFont.load_default()
W = n * sc; pad = 30; names = ['border look', 'label (dark = corner)', 'lkg (outline cut)', 'wm of the strongest cut', 'ink before the cut']
img = Image.new('RGB', (5 * (W + pad) + pad, W + 2 * pad), 'white'); d = ImageDraw.Draw(img)
for i, p in enumerate(P):
    im = Image.fromarray(p).resize((W, W), Image.NEAREST); g = ImageDraw.Draw(im)
    for v in range(-hf, hf + 1):
        if (X + v) % 5 == 0: g.line([((v + hf) * sc, 0), ((v + hf) * sc, W)], fill=(0, 170, 255) if (X + v) % 10 else (255, 60, 60))
        if (Y + v) % 5 == 0: g.line([(0, (v + hf) * sc), (W, (v + hf) * sc)], fill=(0, 170, 255) if (Y + v) % 10 else (255, 60, 60))
    ox = pad + i * (W + pad); img.paste(im, (ox, pad)); d.text((ox, 4), names[i], fill='black', font=font)
    for v in range(-hf, hf + 1):
        if (X + v) % 10 == 0: d.text((ox + (v + hf) * sc - 8, pad + W + 2), str(X + v), fill='black', font=font)
        if (Y + v) % 10 == 0 and i == 0: d.text((0, pad + (v + hf) * sc - 6), str(Y + v), fill='black', font=font)
img.save(out); print(out, img.size)
