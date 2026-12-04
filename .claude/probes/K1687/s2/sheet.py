# K1687 s2: a viewing sheet of page rows: before x3 | after x3 | before x8 | after x8, one row per place, labelled.
#   python sheet.py <imgDir> <out.png> <label> <maze#row> [<maze#row> ...]   (label: a text per row via maze#row=text)
import os, sys
from PIL import Image, ImageDraw
d, outp = sys.argv[1], sys.argv[2]; items = sys.argv[3:]
rows = []
for it in items:
    key, _, txt = it.partition('=')
    m, i = key.split('#'); i = int(i)
    ims = [Image.open(os.path.join(d, '%s_%02d_%s.png' % (m, i, s))).convert('RGB') for s in ('b3', 'a3', 'b8', 'a8')]
    rows.append(('%s #%d %s' % (m, i, txt), ims))
W = max(sum(im.width for im in ims) + 10 * 5 for _, ims in rows); H = sum(max(im.height for im in ims) + 22 for _, ims in rows) + 4
S = Image.new('RGB', (W, H), (255, 0, 255)); D = ImageDraw.Draw(S); y = 2
for lab, ims in rows:
    D.rectangle((0, y, W, y + 18), fill=(255, 255, 255)); D.text((4, y + 3), lab, fill=(0, 0, 0)); y += 20; x = 4
    for im in ims: S.paste(im, (x, y)); x += im.width + 10
    y += max(im.height for im in ims) + 2
S.save(outp)
