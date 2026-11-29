# K1604 s14: side-by-side zoom of captures around a place. python zoom14.py out.png cx cy half scale <png> [<png> ...]
import sys
from PIL import Image, ImageDraw
a = sys.argv[1:]; out, cx, cy, h, sc = a[0], int(float(a[1])), int(float(a[2])), int(a[3]), int(a[4]); ps = a[5:]
tiles = [Image.open(p).convert('RGB').crop((cx - h, cy - h, cx + h, cy + h)).resize((2 * h * sc, 2 * h * sc), Image.NEAREST) for p in ps]
W = sum(t.width for t in tiles) + 8 * (len(tiles) - 1); S = Image.new('RGB', (W, tiles[0].height + 16), (255, 0, 255))
x = 0; d = ImageDraw.Draw(S)
for p, t in zip(ps, tiles):
    S.paste(t, (x, 16)); d.text((x + 2, 2), p[-40:], fill=(0, 0, 0))
    for k in range(0, 2 * h + 1, 10): d.line([(x + k * sc, 16), (x + k * sc, 20)], fill=(255, 0, 0))
    x += t.width + 8
S.save(out); print(out, S.size, 'x0', cx - h, 'y0', cy - h)
