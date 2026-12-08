# K1729 s1: crops around points, zoomed (nearest), optionally side by side with labels.
#   python crop.py <out.png> <half> <zoom> <img>:<cx>:<cy>[:<label>] [...]
# Each crop is (2*half) px square around (cx, cy), scaled by zoom; crops go left to right.
import sys
from PIL import Image, ImageDraw

out, half, zoom = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
tiles = []
for spec in sys.argv[4:]:
    parts = spec.rsplit(":", 3) if spec.count(":") >= 3 and not spec[1:3] == ":\\" else None
    # Windows paths carry a drive colon: split from the right
    bits = spec.split(":")
    if len(bits[0]) == 1:  # drive letter
        bits = [bits[0] + ":" + bits[1]] + bits[2:]
    path, cx, cy = bits[0], int(float(bits[1])), int(float(bits[2]))
    label = bits[3] if len(bits) > 3 else ""
    im = Image.open(path).convert("RGB")
    c = im.crop((cx - half, cy - half, cx + half, cy + half)).resize((2 * half * zoom, 2 * half * zoom), Image.NEAREST)
    if label:
        d = ImageDraw.Draw(c)
        d.rectangle((0, 0, 8 * len(label) + 8, 16), fill=(255, 255, 255))
        d.text((4, 2), label, fill=(200, 0, 0))
    tiles.append(c)
W = sum(t.width for t in tiles) + 6 * (len(tiles) - 1)
H = max(t.height for t in tiles)
sheet = Image.new("RGB", (W, H), (255, 0, 255))
x = 0
for t in tiles:
    sheet.paste(t, (x, 0))
    x += t.width + 6
sheet.save(out)
print(out, sheet.size)
