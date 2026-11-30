# K1538: side-by-side crops of one capture's shots (debug views).  python quad.py <c-dir> x0,y0,x1,y1 <out.png> [zoom] [names,...]
import sys
from PIL import Image
d = sys.argv[1]; x0, y0, x1, y1 = map(int, sys.argv[2].split(","))
Z = int(sys.argv[4]) if len(sys.argv) > 4 else 2
names = sys.argv[5].split(",") if len(sys.argv) > 5 else ["rest", "p0.08", "p0.08_ov", "p0.08_nopl"]
ims = [Image.open(f"{d}/{n}.png").convert("RGB").crop((x0, y0, x1, y1)) for n in names]
W = (x1 - x0) * Z; H = (y1 - y0) * Z
out = Image.new("RGB", (W * len(ims) + 10 * (len(ims) - 1), H), (255, 0, 255))
for i, im in enumerate(ims): out.paste(im.resize((W, H), Image.NEAREST), (i * (W + 10), 0))
out.save(sys.argv[3])
