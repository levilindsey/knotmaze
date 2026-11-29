# K1626 s6: one page from seq6.ps1's per-maze sheets (compose4.py), stacked top to bottom with a title.
#   python .claude/probes/K1626/s6_page.py <out.png> <sheet.png>=<title> [...]
import sys
from PIL import Image, ImageDraw, ImageFont
out = sys.argv[1]
items = [a.split('=', 1) for a in sys.argv[2:]]
try:
    font = ImageFont.truetype('arial.ttf', 28)
except OSError:
    font = ImageFont.load_default()
ims = [(Image.open(p).convert('RGB'), t) for p, t in items]
W = max(im.width for im, _ in ims)
H = sum(im.height + 44 for im, _ in ims) + 56
page = Image.new('RGB', (W, H), (250, 250, 250))
d = ImageDraw.Draw(page)
d.text((12, 12), 'K1626 s6: master | stage 6, rp=gf&gfh=1, medium x3 (3 x the fit scale), same build pair per row', fill=(0, 0, 0), font=font)
y = 56
for im, t in ims:
    d.text((12, y + 8), t, fill=(0, 0, 0), font=font)
    page.paste(im, (0, y + 44))
    y += im.height + 44
page.save(out)
print(out, page.size)
