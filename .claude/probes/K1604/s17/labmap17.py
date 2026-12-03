# K1604 s17: which label (chain, kind, arc) owns each inked pixel of a gapmir --diag map; cut pixels outlined.
#   python labmap17.py <dg.json> <out.png> [scale=12]
import json, sys
from PIL import Image, ImageDraw
D = json.load(open(sys.argv[1])); sc = int(sys.argv[3]) if len(sys.argv) > 3 else 12
cx, cy, hf = D['cx'], D['cy'], D['hf']; W = 2 * hf + 1
pal = [(230, 25, 75), (60, 180, 75), (0, 130, 200), (245, 130, 48), (145, 30, 180), (70, 200, 200), (240, 50, 230), (128, 128, 0), (0, 0, 128), (170, 110, 40)]
keys = {}
im = Image.new('RGB', (W * sc, W * sc + 140), (255, 255, 255)); dr = ImageDraw.Draw(im)
for r in D['rows']:
    x, y = r['x'] - cx + hf, r['y'] - cy + hf
    if r['ink0'] < 0.3:
        v = int(255 - 120 * r['ink']); dr.rectangle((x * sc, y * sc, x * sc + sc - 1, y * sc + sc - 1), fill=(v, v, v)); continue
    k = (r['lab'], (r['kind'] or '').split(' ')[0])
    if k not in keys: keys[k] = pal[len(keys) % len(pal)]
    c = keys[k]; f = 0.35 + 0.65 * r['ink']
    dr.rectangle((x * sc, y * sc, x * sc + sc - 1, y * sc + sc - 1), fill=tuple(int(255 - (255 - ch) * f) for ch in c))
    if r['g'][0] > 0.05: dr.rectangle((x * sc, y * sc, x * sc + sc - 1, y * sc + sc - 1), outline=(0, 0, 0))
    if (r['x'] - cx) % 6 == 0 and (r['y'] - cy) % 6 == 0 and r.get('labArc') is not None: dr.text((x * sc + 1, y * sc), '%.1f' % r['labArc'], fill=(0, 0, 0))
for i, (k, c) in enumerate(keys.items()): dr.text((4 + 240 * (i // 8), W * sc + 4 + 16 * (i % 8)), 'c%s %s' % k, fill=c)
im.save(sys.argv[2])
