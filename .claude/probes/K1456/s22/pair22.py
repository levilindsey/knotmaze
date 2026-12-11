# K1456 S22: quick | full pictures. Usage:
#   python pair22.py side <quick.png> <full.png> <out.png>          side by side at native resolution, labelled
#   python pair22.py diff <quick.png> <full.png> [win=96] [n=8]      px differing (any channel > 2 levels), top windows
#   python pair22.py crop <quick.png> <full.png> <out.png> <cx> <cy> [half=60] [scale=4]   x4 crop pair (nearest)
import sys
from PIL import Image, ImageDraw, ImageChops

def load(p):
    return Image.open(p).convert("RGB")

def label(im, text):
    d = ImageDraw.Draw(im)
    d.rectangle([0, 0, 8 * len(text) + 12, 22], fill=(0, 0, 0))
    d.text((6, 5), text, fill=(255, 255, 255))

def side(a, b, out):
    A, B = load(a), load(b)
    W = A.width + 8 + B.width
    S = Image.new("RGB", (W, max(A.height, B.height)), (255, 0, 255))
    S.paste(A, (0, 0)); S.paste(B, (A.width + 8, 0))
    label(S, "quick tier"); d = ImageDraw.Draw(S)
    d.rectangle([A.width + 8, 0, A.width + 8 + 8 * 9 + 12, 22], fill=(0, 0, 0)); d.text((A.width + 14, 5), "full look", fill=(255, 255, 255))
    S.save(out)

def diff(a, b, win=96, n=8):
    A, B = load(a), load(b)
    D = ImageChops.difference(A, B).convert("L").point(lambda v: 255 if v > 2 else 0)
    px = sum(1 for v in D.getdata() if v)
    print(f"size {A.width}x{A.height} differ {px} px ({100 * px / (A.width * A.height):.2f}%)")
    wins = []
    for y in range(0, A.height - win + 1, win // 2):
        for x in range(0, A.width - win + 1, win // 2):
            c = sum(1 for v in D.crop((x, y, x + win, y + win)).getdata() if v)
            if c: wins.append((c, x + win // 2, y + win // 2))
    wins.sort(reverse=True)
    kept = []
    for c, x, y in wins:
        if all(abs(x - kx) > win or abs(y - ky) > win for _, kx, ky in kept): kept.append((c, x, y))
        if len(kept) >= n: break
    for c, x, y in kept: print(f"  window at {x},{y}: {c} px")

def crop(a, b, out, cx, cy, half=60, scale=4):
    A, B = load(a), load(b)
    box = (cx - half, cy - half, cx + half, cy + half)
    ca = A.crop(box).resize((2 * half * scale, 2 * half * scale), Image.NEAREST)
    cb = B.crop(box).resize((2 * half * scale, 2 * half * scale), Image.NEAREST)
    S = Image.new("RGB", (ca.width * 2 + 8, ca.height), (255, 0, 255))
    S.paste(ca, (0, 0)); S.paste(cb, (ca.width + 8, 0))
    label(S, f"quick x{scale} @{cx},{cy}"); d = ImageDraw.Draw(S)
    d.rectangle([ca.width + 8, 0, ca.width + 8 + 8 * 10 + 12, 22], fill=(0, 0, 0)); d.text((ca.width + 14, 5), "full look", fill=(255, 255, 255))
    S.save(out)

cmd = sys.argv[1]
if cmd == "side": side(*sys.argv[2:5])
elif cmd == "diff": diff(sys.argv[2], sys.argv[3], *[int(v) for v in sys.argv[4:6]])
elif cmd == "crop": crop(sys.argv[2], sys.argv[3], sys.argv[4], *[int(v) for v in sys.argv[5:9]])
