# K1635 s1: a contact sheet of a finder's hits: python sheet.py <capDir> <a|b> <out.png> [first=0] [count=12] [half=40] [zoom=3]
# each tile = the capture (gf_b2.png) around the hit, x zoom, a red tick at the hit, its index and place written under it
import sys, json, os
from PIL import Image, ImageDraw
d, kind, out = sys.argv[1], sys.argv[2], sys.argv[3]
f0 = int(sys.argv[4]) if len(sys.argv) > 4 else 0; n = int(sys.argv[5]) if len(sys.argv) > 5 else 12
R = int(sys.argv[6]) if len(sys.argv) > 6 else 40; Z = int(sys.argv[7]) if len(sys.argv) > 7 else 3
H = json.load(open(os.path.join(d, 'find.json')))[kind][f0:f0 + n]
im = Image.open(os.path.join(d, 'gf_b2.png')).convert('RGB'); T = 2 * R * Z; cols = 4
sh = Image.new('RGB', (cols * (T + 6), ((len(H) + cols - 1) // cols) * (T + 22)), 'white'); dr = ImageDraw.Draw(sh)
for i, hh in enumerate(H):
    x, y = int(hh['x']), int(hh['y'])
    t = im.crop((x - R, y - R, x + R, y + R)).resize((T, T), Image.NEAREST)
    td = ImageDraw.Draw(t); td.line([(T // 2 - 14, T // 2), (T // 2 - 5, T // 2)], fill=(255, 0, 0), width=2)
    td.line([(T // 2 + 5, T // 2), (T // 2 + 14, T // 2)], fill=(255, 0, 0), width=2)
    px, py = (i % cols) * (T + 6), (i // cols) * (T + 22)
    sh.paste(t, (px, py)); dr.text((px + 2, py + T + 4), '%d (%d,%d) %s' % (f0 + i, x, y, hh.get('grey', hh.get('len', ''))), fill=(0, 0, 0))
sh.save(out)
