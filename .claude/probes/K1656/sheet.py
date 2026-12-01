# K1656 s1: a contact sheet of finder hits: crops (+-R px) of a border-look capture around sampled hits, x4, the hit
# marked with a red tick, numbered. python sheet.py <capDir> <hits.json> <out.png> [n] [seed] [R]
import json, os, random, sys
from PIL import Image, ImageDraw
D, HJ, OUT = sys.argv[1:4]; n = int(sys.argv[4]) if len(sys.argv) > 4 else 12; seed = int(sys.argv[5]) if len(sys.argv) > 5 else 1
R = int(sys.argv[6]) if len(sys.argv) > 6 else 20; Z = 4
H = json.load(open(HJ)); random.Random(seed).shuffle(H); H = H[:n]
im = Image.open(os.path.join(D, 'gf_b2.png')).convert('RGB')
cols = 4; rows = (len(H) + cols - 1) // cols; c = 2 * R * Z
sheet = Image.new('RGB', (cols * (c + 6), rows * (c + 20)), 'white'); d = ImageDraw.Draw(sheet)
for i, h in enumerate(H):
    cr = im.crop((h['x'] - R, h['y'] - R, h['x'] + R, h['y'] + R)).resize((c, c), Image.NEAREST)
    g = ImageDraw.Draw(cr); g.line([(R * Z - 10, R * Z), (R * Z - 3, R * Z)], fill=(255, 0, 0), width=2); g.line([(R * Z + 3, R * Z), (R * Z + 10, R * Z)], fill=(255, 0, 0), width=2)
    ox, oy = (i % cols) * (c + 6), (i // cols) * (c + 20)
    sheet.paste(cr, (ox, oy + 18)); d.text((ox + 2, oy + 2), '%d (%d,%d) ch%d %.2f>%.2f' % (i, h['x'], h['y'], h['chain'], h['hi'], h['lo']), fill='black')
sheet.save(OUT); print(OUT, sheet.size, len(H))
