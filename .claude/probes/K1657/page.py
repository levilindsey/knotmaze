# K1657 s1 (from K1656's page.py): a page of places, one row each: master coloured x3 (half 60 px), master border x8
# (half 20 px), stage coloured x3, stage border x8, the row's label under it. A red box marks the x8 crop on the x3 tiles.
#   python page.py <out.png> <colA> <borA> <colB> <borB> "<maze>:<x>:<y>:<label>" [...]
# env STAGE names the right-hand pair in the title (default "stage 1"; stage 2 passes "stage 2")
import os, sys
from PIL import Image, ImageDraw
here = os.path.dirname(os.path.abspath(__file__)); O = os.path.join(here, 'out')
out, cA, bA, cB, bB, rows = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4], sys.argv[5], sys.argv[6:]
T = 360; LAB = 18; GAP = 8
im = Image.new('RGB', (4 * T + 5 * GAP, len(rows) * (T + LAB + 2 * GAP) + 24), 'white'); dr = ImageDraw.Draw(im)
st = os.environ.get('STAGE', 'stage 1')
dr.text((GAP, 4), 'master coloured x3 | master border x8 | %s coloured x3 | %s border x8   (%s %s %s %s)' % (st, st, cA, bA, cB, bB), fill='black')
for r, s in enumerate(rows):
    m, x, y, lab = s.split(':', 3); x, y = int(float(x)), int(float(y)); y0 = 24 + r * (T + LAB + 2 * GAP)
    for c, (t, h) in enumerate([(cA, 60), (bA, 20), (cB, 60), (bB, 20)]):
        p = os.path.join(O, t, m, 'gf_b2.png'); x0 = GAP + c * (T + GAP)
        if not os.path.exists(p): dr.text((x0 + 4, y0 + 4), 'no capture %s %s' % (t, m), fill='red'); continue
        tile = Image.open(p).convert('RGB').crop((x - h, y - h, x + h, y + h)).resize((T, T), Image.NEAREST)
        im.paste(tile, (x0, y0))
        if h == 60: dr.rectangle((x0 + 120, y0 + 120, x0 + 240, y0 + 240), outline=(230, 40, 40))
    dr.text((GAP, y0 + T + 2), '%d  %s (%d,%d)  %s' % (r + 1, m, x, y, lab), fill='black')
im.save(out)
