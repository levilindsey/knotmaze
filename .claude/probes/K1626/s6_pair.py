# K1626 s6: master | stage 6 close-up of one eye: the centre R px (device) of each build's eye shot, scaled
# up S times, side by side with a label.
#   python .claude/probes/K1626/s6_pair.py <out.png> <eyeName> <dirMaster> <dirS6> [R=300] [S=2]
import sys
from PIL import Image, ImageDraw, ImageFont
out, eye, dm, ds = sys.argv[1:5]
R = int(sys.argv[5]) if len(sys.argv) > 5 else 300
S = int(sys.argv[6]) if len(sys.argv) > 6 else 2
try: font = ImageFont.truetype('arial.ttf', 22)
except OSError: font = ImageFont.load_default()
ims = []
for d in (dm, ds):
    im = Image.open(f'{d}/eye_{eye}.png').convert('RGB')
    cx, cy = im.width // 2, im.height // 2
    c = im.crop((cx - R // 2, cy - R // 2, cx + R // 2, cy + R // 2)).resize((R * S, R * S), Image.LANCZOS)
    ims.append(c)
page = Image.new('RGB', (2 * R * S + 20, R * S + 34), (40, 40, 40))
d = ImageDraw.Draw(page)
for i, (c, t) in enumerate(zip(ims, ('master', 'K1626 s6'))):
    page.paste(c, (i * (R * S + 20), 34))
    d.text((i * (R * S + 20) + 6, 6), f'{t}  {eye}  (centre {R} px x{S})', fill=(255, 255, 160), font=font)
    d.line((i * (R * S + 20) + R * S // 2 - 8, 34 + R * S // 2, i * (R * S + 20) + R * S // 2 + 8, 34 + R * S // 2), fill=(255, 0, 0))
    d.line((i * (R * S + 20) + R * S // 2, 34 + R * S // 2 - 8, i * (R * S + 20) + R * S // 2, 34 + R * S // 2 + 8), fill=(255, 0, 0))
page.save(out)
print(out, page.size, 'eye size', Image.open(f'{dm}/eye_{eye}.png').size)
