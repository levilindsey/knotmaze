# K1729 s1: a crop with a labelled coordinate grid (source px), to read positions off an image.
#   python grid.py <in.png> <out.png> x0 y0 x1 y1 zoom [step] [px,py ...marks]
import sys
from PIL import Image, ImageDraw

src, out = sys.argv[1], sys.argv[2]
x0, y0, x1, y1, z = map(int, sys.argv[3:8])
step = int(sys.argv[8]) if len(sys.argv) > 8 else 25
marks = [tuple(map(float, m.split(","))) for m in sys.argv[9:]]
im = Image.open(src).convert("RGB").crop((x0, y0, x1, y1)).resize(((x1 - x0) * z, (y1 - y0) * z), Image.NEAREST)
d = ImageDraw.Draw(im)
for gx in range((x0 // step + 1) * step, x1, step):
    X = (gx - x0) * z
    d.line((X, 0, X, im.height), fill=(0, 200, 255), width=1)
    d.text((X + 2, 2), str(gx), fill=(0, 120, 255))
for gy in range((y0 // step + 1) * step, y1, step):
    Y = (gy - y0) * z
    d.line((0, Y, im.width, Y), fill=(0, 200, 255), width=1)
    d.text((2, Y + 2), str(gy), fill=(0, 120, 255))
for (mx, my) in marks:
    X, Y = (mx - x0 + 0.5) * z, (my - y0 + 0.5) * z
    d.ellipse((X - 6, Y - 6, X + 6, Y + 6), outline=(255, 0, 0), width=2)
im.save(out)
print(out, im.size)
