# K1729 s1: a sheet of scan.py candidates: per candidate, the still crop | the same with the flagged px tinted.
#   python csheet.py <still.png> <scan.json> <deep|faint> <out.png> [first=0] [count=12] [half=48] [zoom=3] [minn=0] <strip.bin>...
import sys, json
import numpy as np
from PIL import Image, ImageDraw

png, sj, kind, out = sys.argv[1:5]
first, count, half, z, minn = map(int, sys.argv[5:10])
bins = sys.argv[10:]
strips = []
for f in bins:
    b = open(f, "rb").read()
    x0, y0, w, h, _ = np.frombuffer(b[:20], np.int32)
    H, W, aa, sc = np.frombuffer(b[20:36], np.float32)
    n = w * h
    strips.append((y0, x0, np.frombuffer(b[36:36 + 4 * n], np.float32).reshape(h, w), np.frombuffer(b[36 + 4 * n:36 + 8 * n], np.float32).reshape(h, w)))
strips.sort(key=lambda s: s[0])
X0, Y0 = int(strips[0][1]), int(strips[0][0])
ink = np.vstack([s[2] for s in strips]); dep = np.vstack([s[3] for s in strips])
flag = (ink > 0.5) & (dep > W + 3 * aa) if kind == "deep" else (ink > 0.12) & (ink < 0.75)
im = np.asarray(Image.open(png).convert("RGB"))
C = [c for c in json.load(open(sj))[kind] if c["n"] >= minn][first:first + count]
T = 2 * half * z; cols = 3
S = Image.new("RGB", (cols * (2 * T + 12), ((len(C) + cols - 1) // cols) * (T + 6)), (255, 0, 255))
for k, c in enumerate(C):
    cx, cy = c["c"]
    st = im[cy - half:cy + half, cx - half:cx + half].copy()
    fl = np.zeros((2 * half, 2 * half), bool)
    ya, xa = cy - half - Y0, cx - half - X0
    sub = flag[max(0, ya):ya + 2 * half, max(0, xa):xa + 2 * half]
    fl[max(0, -ya):max(0, -ya) + sub.shape[0], max(0, -xa):max(0, -xa) + sub.shape[1]] = sub
    ov = st.copy(); ov[fl] = (ov[fl] * 0.4 + np.array([255, 0, 0]) * 0.6).astype(np.uint8)
    ox, oy = (k % cols) * (2 * T + 12), (k // cols) * (T + 6)
    S.paste(Image.fromarray(st).resize((T, T), Image.NEAREST), (ox, oy))
    S.paste(Image.fromarray(ov).resize((T, T), Image.NEAREST), (ox + T + 4, oy))
    d = ImageDraw.Draw(S); d.rectangle((ox, oy, ox + 150, oy + 12), fill=(255, 255, 255))
    d.text((ox + 2, oy + 1), f"#{first + k} j{c['ji']} n{c['n']} @{cx},{cy}", fill=(200, 0, 0))
S.save(out); print(out, S.size)
