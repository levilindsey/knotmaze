# K1656 s1: a close crop of one or more captures with a 5 px grid (image coordinates labelled every 10 px).
#   python zoom.py <out.png> <maze> <x> <y> <half> <scale> <tag>[,<tag>...]   (tags = dirs under out/)
import os, sys
from PIL import Image, ImageDraw, ImageFont
O = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'out')
out, mz, X, Y, hf, sc, tags = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]), int(sys.argv[5]), int(sys.argv[6]), sys.argv[7].split(',')
W = 2 * hf * sc; pad = 30
try: font = ImageFont.truetype('arial.ttf', 12)
except Exception: font = ImageFont.load_default()
img = Image.new('RGB', (len(tags) * (W + pad) + pad, W + 2 * pad), 'white'); d = ImageDraw.Draw(img)
for i, t in enumerate(tags):
    im = Image.open(os.path.join(O, t, mz, 'gf_b2.png')).convert('RGB').crop((X - hf, Y - hf, X + hf, Y + hf)).resize((W, W), Image.NEAREST)
    g = ImageDraw.Draw(im)
    for v in range(X - hf, X + hf + 1):
        if v % 5 == 0: g.line([((v - X + hf) * sc, 0), ((v - X + hf) * sc, W)], fill=(0, 170, 255) if v % 10 else (255, 60, 60), width=1)
    for v in range(Y - hf, Y + hf + 1):
        if v % 5 == 0: g.line([(0, (v - Y + hf) * sc), (W, (v - Y + hf) * sc)], fill=(0, 170, 255) if v % 10 else (255, 60, 60), width=1)
    ox = pad + i * (W + pad); img.paste(im, (ox, pad)); d.text((ox, 2), '%s %s' % (t, mz), fill='black', font=font)
    for v in range(X - hf, X + hf + 1):
        if v % 10 == 0: d.text((ox + (v - X + hf) * sc - 8, pad + W + 2), str(v), fill='black', font=font)
    for v in range(Y - hf, Y + hf + 1):
        if v % 10 == 0 and i == 0: d.text((0, pad + (v - Y + hf) * sc - 6), str(v), fill='black', font=font)
img.save(out); print(out, img.size)
