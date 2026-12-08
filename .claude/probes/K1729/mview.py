# K1729 s1: still | mirror ink | flags side by side around a point (scan.mts strips), to check the mirror and a candidate.
#   python mview.py <still.png> <out.png> cx cy half zoom <strip.bin> [...]
# Mirror panel: ink as black on white; flags panel: still in grey, DEEP red, FAINT blue (scan.py's rules).
import sys
import numpy as np
from PIL import Image

png, out = sys.argv[1], sys.argv[2]
cx, cy, half, z = map(int, sys.argv[3:7])
strips = []
for f in sys.argv[7:]:
    b = open(f, "rb").read()
    x0, y0, w, h, _ = np.frombuffer(b[:20], np.int32)
    H, W, aa, sc = np.frombuffer(b[20:36], np.float32)
    n = w * h
    strips.append((y0, x0, np.frombuffer(b[36:36 + 4 * n], np.float32).reshape(h, w), np.frombuffer(b[36 + 4 * n:36 + 8 * n], np.float32).reshape(h, w)))
strips.sort(key=lambda s: s[0])
X0, Y0 = int(strips[0][1]), int(strips[0][0])
ink = np.vstack([s[2] for s in strips]); dep = np.vstack([s[3] for s in strips])
bx = (cx - half - X0, cy - half - Y0)
sl = np.s_[bx[1]:bx[1] + 2 * half, bx[0]:bx[0] + 2 * half]
ik, dp = ink[sl], dep[sl]
st = np.asarray(Image.open(png).convert("RGB"))[cy - half:cy + half, cx - half:cx + half]
m = (255 * (1 - np.clip(ik, 0, 1))).astype(np.uint8)
mi = np.stack([m, m, m], -1)
g = st.mean(-1).astype(np.uint8); fl = np.stack([g, g, g], -1).copy()
deep = (ik > 0.5) & (dp > W + 3 * aa); faint = (ik > 0.12) & (ik < 0.75)
fl[faint] = (60, 120, 255); fl[deep] = (255, 40, 40)
tiles = [Image.fromarray(a).resize((2 * half * z, 2 * half * z), Image.NEAREST) for a in (st, mi, fl)]
S = Image.new("RGB", (3 * 2 * half * z + 12, 2 * half * z), (255, 0, 255))
for i, t in enumerate(tiles):
    S.paste(t, (i * (2 * half * z + 6), 0))
S.save(out); print(out, S.size)
