# K1656 s1 (copied from K1635): a page of places, one row each: run A at x3 (half 60 px) and x8 (half 20 px), then run B the same, the
# row's label under it.   python page.py <out.png> <tagA> <tagB> "<maze>:<x>:<y>:<label>" [...]
import os, sys
from PIL import Image, ImageDraw
here = os.path.dirname(os.path.abspath(__file__)); O = os.path.join(here, 'out')
out, A, B, rows = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4:]
T = 360; LAB = 18; GAP = 8
im = Image.new('RGB', (4 * T + 5 * GAP, len(rows) * (T + LAB + 2 * GAP) + 24), 'white'); dr = ImageDraw.Draw(im)
dr.text((GAP, 4), '%s x3 | %s x8 | %s x3 | %s x8' % (A, A, B, B), fill='black')
for r, s in enumerate(rows):
    m, x, y, lab = s.split(':', 3); x, y = int(float(x)), int(float(y)); y0 = 24 + r * (T + LAB + 2 * GAP)
    for c, (t, h) in enumerate([(A, 60), (A, 20), (B, 60), (B, 20)]):
        p = os.path.join(O, t, m, 'gf_b2.png')
        if not os.path.exists(p): dr.text((GAP + c * (T + GAP) + 4, y0 + 4), 'no capture %s %s' % (t, m), fill='red'); continue
        tile = Image.open(p).convert('RGB').crop((x - h, y - h, x + h, y + h)).resize((T, T), Image.NEAREST)
        im.paste(tile, (GAP + c * (T + GAP), y0))
    dr.text((GAP, y0 + T + 2), '%d  %s (%d,%d)  %s' % (r + 1, m, x, y, lab), fill='black')
im.save(out)
