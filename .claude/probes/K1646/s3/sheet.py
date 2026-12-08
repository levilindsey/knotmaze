# K1646 s2: a viewing sheet of chosen places, before x3 | before x8 | after x3 | after x8 | changed px on after x8 (red lost ink, blue gained) (GPU captures' gf_b2.png).
#   python sheet.py <tagA> <tagB> <out.png> <maze:x:y[:label]> ...   (at most five rows a sheet)
import os, sys
from PIL import Image, ImageDraw
here = os.path.dirname(os.path.abspath(__file__)); out = os.path.join(here, 'out')
ta, tb, dst, items = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4:]
IM = {}
def img(t, m):
    if (t, m) not in IM: IM[(t, m)] = Image.open(os.path.join(out, t, m, 'gf_b2.png')).convert('RGB')
    return IM[(t, m)]
def dif(m, cx, cy, w, s):  # x8 after, px stepped > 8 levels: lost ink red, gained ink blue
    a, b = img(ta, m), img(tb, m); c = b.crop((cx - w // 2, cy - w // 2, cx - w // 2 + w, cy - w // 2 + w)).copy(); pa = a.load(); pb = b.load(); pc = c.load()
    for j in range(w):
        for i in range(w):
            u, v = pa[cx - w // 2 + i, cy - w // 2 + j], pb[cx - w // 2 + i, cy - w // 2 + j]
            if max(abs(u[k] - v[k]) for k in range(3)) > 8: pc[i, j] = (230, 30, 30) if sum(v) > sum(u) else (30, 60, 230)
    return c.resize((w * s, w * s), Image.NEAREST)
def crop(im, cx, cy, w, s): return im.crop((cx - w // 2, cy - w // 2, cx - w // 2 + w, cy - w // 2 + w)).resize((w * s, w * s), Image.NEAREST)
rows = []
for it in items:
    p = it.split(':'); m, x, y = p[0], int(p[1]), int(p[2]); lab = p[3] if len(p) > 3 else ''
    rows.append(('%s (%d,%d) %s' % (m, x, y, lab), [crop(img(ta, m), x, y, 64, 3), crop(img(ta, m), x, y, 32, 8), crop(img(tb, m), x, y, 64, 3), crop(img(tb, m), x, y, 32, 8), dif(m, x, y, 32, 8)]))
W = 110 + sum(im.width + 6 for im in rows[0][1]); H = sum(max(i.height for i in r[1]) + 6 for r in rows)
S = Image.new('RGB', (W, H), (255, 0, 255)); d = ImageDraw.Draw(S); y = 0
for lab, ims in rows:
    d.rectangle((0, y, 108, y + 60), fill=(255, 255, 255)); d.text((3, y + 3), lab.replace(' ', '\n', 2), fill=(0, 0, 0)); x = 110
    for im in ims: S.paste(im, (x, y)); x += im.width + 6
    y += max(i.height for i in ims) + 6
S.save(os.path.join(out, dst))
