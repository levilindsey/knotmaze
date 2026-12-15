# K1805 s11a (sheet11.py): a contact sheet of shots, each scaled and labelled with its file name.
#   python -I sheet11.py <out.png> <cols> <scale, e.g. 0.33> <png> [<png> ...]
import sys
from os.path import basename
from PIL import Image, ImageDraw

out, cols, scale, files = sys.argv[1], int(sys.argv[2]), float(sys.argv[3]), sys.argv[4:]
ims = [Image.open(f).convert("RGB") for f in files]
w = max(int(i.width * scale) for i in ims)
h = max(int(i.height * scale) for i in ims)
rows = (len(ims) + cols - 1) // cols
sheet = Image.new("RGB", (cols * w, rows * (h + 18)), (255, 255, 255))
d = ImageDraw.Draw(sheet)
for k, (f, im) in enumerate(zip(files, ims)):
    x, y = (k % cols) * w, (k // cols) * (h + 18)
    sheet.paste(im.resize((int(im.width * scale), int(im.height * scale))), (x, y + 18))
    d.text((x + 4, y + 3), basename(f), fill=(0, 0, 0))
sheet.save(out)
