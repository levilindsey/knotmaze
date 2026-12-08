# K1729 s1: a sheet of crops around given points of one or more stills, side by side per point (e.g. still | mirror,
# or master | old build), each row labelled. Points are given in the FIRST image's px; SC scales them for the others.
#   python tipsheet.py <out.png> <half> <zoom> <img1[@scale]>[,<img2[@scale]>...] <label:x,y> [...]
# e.g. python tipsheet.py s.png 60 2 A_4_m.png,mir_A4.png "j110:734,2294" "j87:1352,2227"
import sys
from PIL import Image, ImageDraw

out, half, z = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
ims = []
for s in sys.argv[4].split(","):
    p, _, sc = s.partition("@")
    ims.append((Image.open(p).convert("RGB"), float(sc or 1)))
pts = []
for a in sys.argv[5:]:
    lab, _, xy = a.rpartition(":")
    x, y = map(int, xy.split(","))
    pts.append((lab, x, y))
import os
NC = int(os.environ.get("COLS", "1"))  # points per sheet row
T = 2 * half * z; G = 6; LH = 16; CW = len(ims) * (T + G) + 10
NR = (len(pts) + NC - 1) // NC
S = Image.new("RGB", (NC * CW, NR * (T + LH + G)), (255, 0, 255))
d = ImageDraw.Draw(S)
for r, (lab, x, y) in enumerate(pts):
    ox0 = (r % NC) * CW; oy = (r // NC) * (T + LH + G)
    d.rectangle((ox0, oy, ox0 + CW - 11, oy + LH - 1), fill=(255, 255, 255))
    d.text((ox0 + 3, oy + 2), f"{lab} @{x},{y}", fill=(200, 0, 0))
    for c, (im, sc) in enumerate(ims):
        X, Y, H = round(x * sc), round(y * sc), max(1, round(half * sc))
        cr = im.crop((X - H, Y - H, X + H, Y + H)).resize((T, T), Image.NEAREST)
        S.paste(cr, (ox0 + c * (T + G), oy + LH))
S.save(out); print(out, S.size)
