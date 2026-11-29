# K1585 s1: stack tip sheets into one labelled page.  python compose.py <out.png> "<label>=<sheet.png>" ...
import sys
from PIL import Image, ImageDraw, ImageFont
out = sys.argv[1]; parts = [a.split('=', 1) for a in sys.argv[2:]]
ims = [(l, Image.open(p).convert('RGB')) for l, p in parts]
try: font = ImageFont.truetype('arial.ttf', 22)
except OSError: font = ImageFont.load_default()
W = max(i.width for _, i in ims); H = sum(i.height + 34 for _, i in ims)
pg = Image.new('RGB', (W, H), (255, 255, 255)); d = ImageDraw.Draw(pg); y = 0
for l, i in ims:
    d.text((6, y + 5), l, fill=(0, 0, 0), font=font); pg.paste(i, (0, y + 34)); y += i.height + 34
pg.save(out); print(out, pg.size)
