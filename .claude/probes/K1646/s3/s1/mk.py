# K1696: place<N>.png = x3 crop (144 px, x8 window marked red) | x8 crop (56 px). python mk.py <name> <maze> <x> <y>
import sys
from PIL import Image, ImageDraw
n, m, x, y = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4])
im = Image.open(f'out/m/{m}/gf_b2.png').convert('RGB')
def cr(w, s):
    c = im.crop((x - w // 2, y - w // 2, x + w // 2, y + w // 2)); return c.resize((w * s, w * s), Image.NEAREST)
a = cr(144, 3); d = ImageDraw.Draw(a); o = (144 - 56) * 3 // 2; d.rectangle([o, o, o + 56 * 3 - 1, o + 56 * 3 - 1], outline=(255, 0, 0), width=1)
b = cr(56, 8); out = Image.new('RGB', (a.width + 8 + b.width, max(a.height, b.height)), (255, 0, 255)); out.paste(a, (0, 0)); out.paste(b, (a.width + 8, 0))
out.save(f'out/{n}.png'); print(n, m, x, y, out.size)
