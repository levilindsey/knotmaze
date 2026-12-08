# K1646 s2 follow-up: sheets of many places, before | after (the GPU captures' gf_b2.png), five rows a sheet. Each crop is the
# place's whole box (out/places_<A>_<B>.json) padded 4 px, square, at least 32 px, centred on the box, drawn 256 px wide: x8 for
# a box up to 23 px, less for a larger one (the label gives the scale).
#   python sheet2.py <tagA> <tagB> <list.json> <outdir under out/> <prefix>
#   list.json: [[maze, x, y, label], ...]; writes <outdir>/<prefix>_01.png, _02.png, ... and prints how many.
import os, sys, json
from PIL import Image, ImageDraw
here = os.path.dirname(os.path.abspath(__file__)); out = os.path.join(here, 'out')
ta, tb, lst, od, pre = sys.argv[1:6]
items = json.load(open(lst)); dst = os.path.join(out, od); os.makedirs(dst, exist_ok=True)
PL = json.load(open(os.path.join(out, 'places_%s_%s.json' % (ta, tb))))
IM = {}
def img(t, m):
    if (t, m) not in IM: IM[(t, m)] = Image.open(os.path.join(out, t, m, 'gf_b2.png')).convert('RGB')
    return IM[(t, m)]
def box(m, x, y):
    for p in PL[m]['places']:
        if p['x'] == x and p['y'] == y:
            w = max(32, max(p['x1'] - p['x0'], p['y1'] - p['y0']) + 9); return (p['x0'] + p['x1'] + 1) // 2, (p['y0'] + p['y1'] + 1) // 2, w
    return x, y, 32
def crop(im, cx, cy, w): return im.crop((cx - w // 2, cy - w // 2, cx - w // 2 + w, cy - w // 2 + w)).resize((256, 256), Image.NEAREST)
n = 0
for k in range(0, len(items), 5):
    rows = items[k:k + 5]; W = 150 + 2 * (256 + 6); H = len(rows) * (256 + 6)
    S = Image.new('RGB', (W, H), (255, 0, 255)); d = ImageDraw.Draw(S); y = 0
    for j, (m, x, yy, lab) in enumerate(rows):
        bx, by, w = box(m, x, yy)
        d.rectangle((0, y, 148, y + 256), fill=(255, 255, 255))
        d.text((4, y + 4), '%d. %s\n(%d,%d)\n%s\n\nbefore | after\nx%.1f (%d px crop)' % (k + j + 1, m, x, yy, lab, 256 / w, w), fill=(0, 0, 0))
        S.paste(crop(img(ta, m), bx, by, w), (150, y)); S.paste(crop(img(tb, m), bx, by, w), (150 + 262, y)); y += 262
    n += 1; S.save(os.path.join(dst, '%s_%02d.png' % (pre, n)))
print(n, 'sheets,', len(items), 'places ->', dst)
