# K1604 s9: side-by-side crops (nearest-neighbour zoom) of several images around one device pixel, with labels.
#   python side.py <out.png> <cx> <cy> <half> <zoom> <label=img.png> ... [--mark x,y ...]
# --mark draws a small red cross at each device pixel listed (for my own reading, never on Levi's pages).
import sys
from PIL import Image, ImageDraw
a = sys.argv[1:]; marks = []
if '--mark' in a:
    i = a.index('--mark'); marks = [tuple(map(int, s.split(','))) for s in a[i + 1:]]; a = a[:i]
out, cx, cy, hf, z = a[0], int(a[1]), int(a[2]), int(a[3]), int(a[4])
items = [s.split('=', 1) for s in a[5:]]
n = 2 * hf + 1; tile = n * z
sheet = Image.new('RGB', (len(items) * (tile + 8), tile + 22), (255, 255, 255)); d = ImageDraw.Draw(sheet)
for k, (lab, p) in enumerate(items):
    im = Image.open(p).convert('RGB').crop((cx - hf, cy - hf, cx + hf + 1, cy + hf + 1)).resize((tile, tile), Image.NEAREST)
    x0 = k * (tile + 8); sheet.paste(im, (x0, 22)); d.text((x0 + 2, 4), lab, fill=(0, 0, 0))
    for (mx, my) in marks:
        u, v = x0 + (mx - cx + hf) * z + z // 2, 22 + (my - cy + hf) * z + z // 2
        d.line((u - 2 * z, v, u + 2 * z, v), fill=(255, 0, 0)); d.line((u, v - 2 * z, u, v + 2 * z), fill=(255, 0, 0))
sheet.save(out); print('ok', out, sheet.size)
