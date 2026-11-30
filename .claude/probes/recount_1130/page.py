# recount 1130 pages: rows json [{label, img (capture dir), x, y, read, img2?(second capture dir), n1?, n2?}] ->
# per row: x3 (120 px square) and x8 (44 px square) crops side by side (and a second capture's pair when img2).
#   python -I page.py rows.json out.png "title"
import sys, json, os
from PIL import Image, ImageDraw, ImageFont
rows = json.load(open(sys.argv[1], encoding='utf-8')); out = sys.argv[2]; title = sys.argv[3] if len(sys.argv) > 3 else ''
MR, MS, CR, CS, G = 60, 3, 22, 8, 12
f = ImageFont.truetype('C:/Windows/Fonts/segoeui.ttf', 20); sm = ImageFont.truetype('C:/Windows/Fonts/segoeui.ttf', 16)
tm, tc = 2 * MR * MS, 2 * CR * CS
npair = 2 if any(r.get('img2') for r in rows) else 1
W = npair * (tm + tc + 2 * G) + G; HDR, LAB = 30, 26
H = 46 + len(rows) * (HDR + max(tm, tc) + LAB + G)
pg = Image.new('RGB', (W, H), (255, 255, 255)); d = ImageDraw.Draw(pg); d.text((G, 10), title, fill=(0, 0, 0), font=f)
cache = {}
def img(p):
    if p not in cache: cache[p] = Image.open(os.path.join(p, 'gf_b2.png')).convert('RGB')
    return cache[p]
def cut(p, x, y, r, s):
    im = img(p); X, Y = int(round(x)), int(round(y))
    c = Image.new('RGB', (2 * r, 2 * r), (60, 60, 60))
    x0, y0 = max(X - r, 0), max(Y - r, 0); x1, y1 = min(X + r, im.width), min(Y + r, im.height)
    c.paste(im.crop((x0, y0, x1, y1)), (x0 - (X - r), y0 - (Y - r)))
    return c.resize((2 * r * s, 2 * r * s), Image.NEAREST)
y0 = 46
for i, R in enumerate(rows):
    d.text((G, y0), f"{i + 1}. {R['label']}", fill=(0, 0, 0), font=f)
    if R.get('read'): d.text((G, y0 + HDR + max(tm, tc) + 3), R['read'], fill=(40, 40, 120), font=sm)
    x = G
    for key, nk in (('img', 'n1'), ('img2', 'n2')):
        if not R.get(key): continue
        for (r, s, nm) in ((MR, MS, 'x3'), (CR, CS, 'x8')):
            t = cut(R[key], R['x'], R['y'], r, s); pg.paste(t, (x, y0 + HDR))
            d.rectangle((x - 1, y0 + HDR - 1, x + t.width, y0 + HDR + t.height), outline=(160, 160, 160))
            d.text((x + 4, y0 + HDR + 2), (R.get(nk) or '') + ' ' + nm, fill=(200, 0, 0), font=sm); x += t.width + G
        x += G
    y0 += HDR + max(tm, tc) + LAB + G
pg.save(out); print('page', out, pg.size, len(rows), 'rows')
