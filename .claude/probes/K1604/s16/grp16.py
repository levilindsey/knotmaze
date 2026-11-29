# K1604 s16: master | version 1 | version 1 with a group's added-cut pixels marked, close crop.  python grp16.py name E O half scale out.png
import json, sys
from PIL import Image, ImageDraw
nm, E, Oo, hf, sc, out = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), int(sys.argv[4]), int(sys.argv[5]), sys.argv[6]
exec(open('places16.py').read()); pl = [p for p in P if p[1] == nm][0]; m, cx, cy = pl[2], pl[3], pl[4]
D = json.load(open('out/dg16_%s.json' % nm)); pts = []
for r in D['rows']:
    if r['ink0'] <= 0.5 or r['lab'] != E: continue
    for f in r['farI'] or []:
        if f.get('o') == Oo and 'cut0' in f and (f['cut'] - (f['cut0'] if f['e'] > 0 else 0)) > 0.03: pts.append((r['x'], r['y']))
box = (cx - hf, cy - hf, cx + hf, cy + hf)
ims = [Image.open('../s14/out/%s/%s/gf_b2.png' % (t, m)).convert('RGB').crop(box).resize((2 * hf * sc, 2 * hf * sc), Image.NEAREST) for t in ('mnow', 's14')]
mk = ims[1].copy(); d = ImageDraw.Draw(mk)
for x, y in pts: d.rectangle(((x - box[0]) * sc, (y - box[1]) * sc, (x - box[0] + 1) * sc - 1, (y - box[1] + 1) * sc - 1), outline=(255, 0, 0))
W = Image.new('RGB', (3 * 2 * hf * sc + 20, 2 * hf * sc), 'white')
for i, im in enumerate(ims + [mk]): W.paste(im, (i * (2 * hf * sc + 10), 0))
W.save(out); print(len(pts), 'px marked')
